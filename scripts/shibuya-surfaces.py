"""Extract a small, fixed PLATEAU subset for the static website using Python 3.10+."""
import hashlib
import io
import json
import math
import subprocess
import sys
import xml.etree.ElementTree as ET
import zlib

# Tokyo Metropolitan Government / PLATEAU, Shibuya 2023 v4 CityGML.
# These DEFLATE byte ranges avoid fetching the full 636 MB city archive.
URL = ("https://assets.cms.plateau.reearth.io/assets/e5/"
       "29b4f5-f0bf-433d-8f98-deb594bfbebd/13113_shibuya-ku_pref_2023_citygml_2_op.zip")
TILES = {
    53393585: (108775053, 8383186, "fc9b3851026c789dcb67d85afedd025858e2ad5d8283805c60ff97f5c3b3a056"),
    53393586: (137763125, 7225404, "23310d4245ac1511338ce59f4dcbb9ddf0ee461afe2b18066d124a7c015edee2"),
    53393595: (179962243, 8324611, "49d36ac0cecdf2506102e50a389e4369b43854866299e82f22bc8e54468fe4f4"),
    53393596: (217928999, 10369017, "2459c957119416c4f9bdba1067b19496eb4686bf8413a2b49383b6f933e996ff"),
}
SOURCES = {
    "shibuya": (35.6581, 139.7016, URL, TILES),
    "tokyo": (35.6812, 139.7671,
        "https://assets.cms.plateau.reearth.io/assets/f0/8694c9-c697-4c07-96fc-720b6f61b06b/13101_chiyoda-ku_pref_2023_citygml_2_op.zip", {
        53394611: (1347167427, 20182692, "119420dbb9c0a2fc096ae21fad24d4b75bb2ecdf74c2161bbab7b7064734d45f"),
        53394621: (1436668612, 30691764, "97f0700b0b6da0de2e66eddb661a5eecabe71f8ddd36c08f94caafc6ad1bc83b"),
    }),
    "shinjuku": (35.6896, 139.7006,
        "https://assets.cms.plateau.reearth.io/assets/b5/dd5300-732c-4585-b4c6-d90415832a11/13104_shinjuku-ku_pref_2023_citygml_2_op.zip", {
        53394525: (450656836, 9441359, "95308e1e64f0f26ee32b7bf11873f9cbaf21e1faac0397a35f87cbae1cf41aff"),
        53394526: (478701905, 6044265, "3f5c2a2f45f0d5a4962e1dd1c76031160b7c0548ffb73f7f7ac0b0279aadbf39"),
        53394535: (541683904, 11955539, "0ecdc0f35b69455a648be8500c2316bcbacf4172ccf276927c01458172196534"),
        53394536: (586981659, 13488998, "ac3442daf29818d9f5ce4d0926de075263492e06d16dd2ccca8ab248a159e5a9"),
    }),
}

UNDERGROUND = (467812947, 3373573, "4e0bb57eca7facdbdca9150247ce29e37118a6578636c20ccd1383191edbc193")
AREA = sys.argv[1] if len(sys.argv) > 1 else "shibuya"
latitude, LON, archive, tiles = SOURCES[AREA]
LAT = math.radians(latitude)
SCALE = 6378137 * math.cos(LAT)
NORTH = math.asinh(math.tan(LAT))


def ring(node):
    """EPSG:6697 lat, lon, height to local east, height, south in metres."""
    values = iter(map(float, node.text.split()))
    points = [
        (round(math.radians(lon - LON) * SCALE, 3), height,
         round((NORTH - math.asinh(math.tan(math.radians(lat)))) * SCALE, 3))
        for lat, lon, height in zip(values, values, values, strict=True)
    ]
    return points[:-1] if points[0] == points[-1] else points


def sample(building):
    edge = building.find(".//{*}lod0RoofEdge//{*}posList")
    if edge is None:
        edge = building.find(".//{*}lod1Solid//{*}posList")
    if edge is None:
        return None
    xs, _, zs = zip(*ring(edge))
    if abs(max(xs) + min(xs)) / 2 > 320 or abs(max(zs) + min(zs)) / 2 > 270:
        return None
    polygons = building.findall(".//{*}lod2MultiSurface//{*}Polygon")
    lod = 2 if polygons else 1
    if not polygons:
        polygons = building.findall(".//{*}lod1Solid//{*}Polygon")
    return {
        "lod": lod,
        "key": building.attrib["{http://www.opengis.net/gml}id"],
        "name": building.findtext("{*}name", ""),
        "surfaces": [[ring(p) for p in poly.findall(".//{*}posList")] for poly in polygons],
    }


def extract(mesh, source):
    start, length, digest = source
    print(f"Reading PLATEAU {mesh}", file=sys.stderr)
    compressed = subprocess.check_output([
        "curl", "-fsSL", "--retry", "2", "--max-time", "90",
        "--max-filesize", str(length), "--range", f"{start}-{start+length-1}", archive,
    ])
    data = zlib.decompressobj(-15).decompress(compressed, 270_000_000)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected PLATEAU source for {mesh}")
    return data


def underground():
    root = ET.fromstring(extract("53393596 ubld", UNDERGROUND))
    # The audited file has triangulated lod4 polygons. A wall can consist
    # entirely of openings, so avoid recursing into doors when reading walls.
    batches = []
    for room in root.findall(".//{*}Room"):
        key = room.attrib["{http://www.opengis.net/gml}id"]
        for kind in ("FloorSurface", "InteriorWallSurface", "Door", "Window", "IntBuildingInstallation"):
            vertices = []
            count = 0
            prop = "lod4Geometry" if kind == "IntBuildingInstallation" else "lod4MultiSurface"
            for feature in room.findall(".//{*}" + kind):
                polygons = feature.findall("{*}" + prop + "//{*}Polygon")
                if polygons:
                    count += 1
                for polygon in polygons:
                    positions = polygon.findall(".//{*}posList")
                    if len(positions) != 1:
                        raise ValueError("Unexpected interior rings")
                    triangle = ring(positions[0])
                    if len(triangle) != 3:
                        raise ValueError("Expected triangular interior surfaces")
                    vertices.extend(v for p in triangle for v in p)
            if vertices:
                batches.append(dict(type=kind, room=key, count=count, vertices=vertices))
    json.dump(batches, sys.stdout, separators=(",", ":"), allow_nan=False)


def main():
    if sys.argv[1:] == ["shibuya", "underground"]:
        underground()
        return
    result = {}
    for mesh, source in tiles.items():
        data = extract(mesh, source)
        for _, item in ET.iterparse(io.BytesIO(data), events=("end",)):
            if item.tag.endswith("}Building"):
                record = sample(item)
                if record:
                    result.setdefault(record["key"], record)
                item.clear()
    if not result or not all(item["surfaces"] for item in result.values()):
        raise ValueError("Missing PLATEAU building surfaces")
    json.dump(list(result.values()), sys.stdout, separators=(",", ":"))


if __name__ == "__main__":
    main()
