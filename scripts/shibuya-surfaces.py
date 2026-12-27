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

UNDERGROUND = {
    "shibuya": (53393596, 467812947, 3373573, "4e0bb57eca7facdbdca9150247ce29e37118a6578636c20ccd1383191edbc193"),
    "tokyo": (53394611, 1918776597, 2182574, "d4490cee4bbadf44ff80e327defe3298a783baf503f891b2ebe61cd147f0dec0"),
    "shinjuku": (53394536, 386355719, 4073265, "37e91af3276c2ee8fc61369409c8d54f85af0e796458474da99abedaa8c9ae3a"),
}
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
    tile, *source = UNDERGROUND[AREA]
    root = ET.fromstring(extract(f"{tile} ubld", source))
    # Shinjuku stores boundaries outside Room. Keep building-level installations
    # in Tokyo too. Shibuya's three room groups have their own interior fixtures.
    grouping = "Room" if AREA == "shibuya" else "UndergroundBuilding"
    batches = []
    for room in root.findall(".//{*}" + grouping):
        key = room.attrib["{http://www.opengis.net/gml}id"]
        for kind in ("FloorSurface", "InteriorWallSurface", "Door", "Window", "IntBuildingInstallation"):
            faces = []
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
                    faces.append(ring(positions[0]))
            if faces:
                batches.append(dict(type=kind, room=key, count=count, faces=faces))
    json.dump(batches, sys.stdout, separators=(",", ":"), allow_nan=False)


SHIBUYA_STREETS = {
    "53393585 tran": (431682759, 1028753, "b334679bd61192a6ebac496766421319349ef132012ecd6c03965d3cb3727c56"),
    "53393586 tran": (432711592, 1640293, "f22ad7390adb32147bbb7622e98d0f23e19b12bf6f737c46c73ed27a4c4adcd2"),
    "53393595 tran": (434850657, 1406383, "a1f5660ee4f7d95db8e36fe33b4708d5d5f32815f35936a11c1a41b4f6c900ec"),
    "53393596 tran": (436257120, 2592307, "49aa262555659a5eebbf8909c9718a19e7a97c4776f52307fb1dfb3ecc85991c"),
    "53393586 frn": (471239000, 1751804, "50fe1d1b8835f7efa3307059f296adc10ec3afd90f17342b87b8c518865467f4"),
    "53393596 frn": (473082124, 4943734, "7c7dfe4aa00f45b0427870c15b1161307396c022a6099ffd18bdd6ff9af783b9"),
}


STREET_TILES = {
    "shibuya": SHIBUYA_STREETS,
    "tokyo": {
        "53394611 tran": (1899721303, 4467690, "75cc490adf30be4b00416f0e52b2a923c372415caaf5025691e270d30528e2b8"),
        "53394621 tran": (1905034774, 4014318, "6741043184353c24e52b1c6c279e6cafb0c10bb5e5fd7b0973e9450a4758fd80"),
        "53394611 frn": (974344372, 12022652, "6d59f7ef6ce2e36e41f0ab070c7208409b36d24bdd8925251b4f3291305774f2"),
        "53394621 frn": (986517851, 2219051, "3ede995e67e420bf5f0707d98737d29655a10f31045019a5937c7e7c686105a3"),
    },
    "shinjuku": {
        "53394525 tran": (757190628, 4272349, "66039580cb2b6854bf46203ff2de097e48f9d9a2ed0d82eca516b5cb52871bf5"),
        "53394526 tran": (761463057, 1292339, "6c0ed105b29c9a34d9988378d4b8d260ad349bddc66ec60ce33473ed16eadcde"),
        "53394535 tran": (763832076, 3786854, "440a0ad7a6b7e5e1aceb121c1e078269d96327161c6f0498a2b5d6ebb8619e07"),
        "53394536 tran": (767619010, 2837691, "92a58d90d50dcad82439a61938333032c51fe41c52cb8631044f5b8e56898225"),
        "53394525 frn": (18595926, 206765, "8954ab3f03b4af4c5aa1637a619fe6237f06847841619a8e909e5ebad73fea56"),
        "53394526 frn": (19000230, 4992854, "753b9c5be94192ccd7cab1c16b422cbf6b27411a97455a291fee266a866e6714"),
        "53394535 frn": (24011445, 341965, "60b5c4271b5c27d6b5ea49af89a8d1013cfc56abd5a1ac306c452956941f25ce"),
        "53394536 frn": (24691648, 14984882, "1765e330edce1d3d88722b42edb10bef62f060b275040eefb784ea3ebad7460d"),
    },
}


def streets():
    # Functions from the archive's TrafficArea, AuxiliaryTrafficArea and
    # CityFurniture dictionaries. The flat LoD2 copies are omitted.
    road = {"1000": "road", "1020": "intersection", "2000": "sidewalk", "3000": "island"}
    furniture = {
        "1110": "crossing", "1030": "marking", "1120": "marking", "1010": "marking",
        "1040": "marking", "4020": "entrance", "8010": "bus", "8150": "tactile",
        "4900": "signal", "4200": "lamp", "2000": "barrier", "4800": "column",
    }
    vertices = {}
    for name, source in STREET_TILES[AREA].items():
        data = extract(name, source)
        for _, feature in ET.iterparse(io.BytesIO(data), events=("end",)):
            tag = feature.tag.split("}")[-1]
            if tag not in ("TrafficArea", "AuxiliaryTrafficArea", "CityFurniture"):
                continue
            item = tag == "CityFurniture"
            kind = (furniture if item else road).get(feature.findtext("{*}function"))
            if kind:
                prop = "lod3Geometry" if item else "lod3MultiSurface"
                for polygon in feature.findall("{*}" + prop + "//{*}Polygon"):
                    triangle = ring(polygon.find(".//{*}posList"))
                    if not any(abs(x) <= 320 and abs(z) <= 270 for x, _, z in triangle):
                        continue
                    if len(triangle) != 3 or polygon.find("{*}interior") is not None:
                        raise ValueError("Expected LoD3 triangles in " + name)
                    vertices.setdefault(kind, []).extend(v for p in triangle for v in p)
            feature.clear()
    json.dump(vertices, sys.stdout, separators=(",", ":"), allow_nan=False)


def main():
    if sys.argv[2:] == ["streets"]:
        streets()
        return
    if sys.argv[2:] == ["underground"]:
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
