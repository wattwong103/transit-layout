"""Build an editable reference scene from the exact static assets served by Pages.

Run Blender in background mode with factory settings. Pass the district and
an unused .blend output path after --. Never replace an interactive project.
"""
import json
import sys
from pathlib import Path

import bpy
import mathutils


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def attach(group, name, data, color):
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1)
    data.materials.append(material)
    return obj


def xyz(point):
    east, south, level = point
    return (east, -south, 12 * level)


def transfers(network):
    paths = collection("OSM | Paths and tracks")
    platforms = collection("OSM | Platforms and concourses")
    markers = collection("OSM | Stops and facilities")
    nodes = [xyz(p) for p in network["nodes"]]
    palette = {
        "walk": (.03, .35, .28), "steps": (.82, .22, .04),
        "crossing": (.08, .21, .25), "escalator": (.39, .15, .52),
        "rail": (.14, .20, .31), "platform": (.9, .53, .06),
        "terminal": (.25, .32, .68), "lift": (.68, .32, .08),
    }
    curves = {}
    for kind, indices, _ in network["lines"]:
        if kind not in curves:
            data = bpy.data.curves.new(kind, "CURVE")
            data.dimensions = "3D"
            data.bevel_depth = .65 if kind != "road" else 1.6
            data.bevel_resolution = 0
            curves[kind] = data
            attach(paths, kind, data, palette.get(kind, (.55, .55, .51)))
        spline = curves[kind].splines.new("POLY")
        spline.points.add(len(indices) - 1)
        for p, index in zip(spline.points, indices):
            p.co = (*nodes[index], 1)
    for kind, ring, source_id in network["areas"]:
        mesh = bpy.data.meshes.new(kind)
        edge = kind == "platformEdge"
        links = [(i, i + 1) for i in range(len(ring) - 1)] if edge else []
        faces = [] if edge else [list(range(len(ring)))]
        mesh.from_pydata([xyz(p) for p in ring], links, faces)
        mesh.validate()
        mesh.update()
        obj = attach(platforms, kind, mesh, palette.get(kind, (.54, .70, .68)))
        obj["osm"] = "https://www.openstreetmap.org/" + source_id
    for stop in network["stops"]:
        marker = bpy.data.objects.new(
            " ".join((stop["kind"], stop["ref"], stop["name"])), None
        )
        marker.location = xyz((stop["x"], stop["z"], (stop["levels"] or [0])[0]))
        marker.empty_display_type = "CIRCLE"
        marker.empty_display_size = 2
        marker["osm"] = "https://www.openstreetmap.org/" + stop["id"]
        markers.objects.link(marker)


def passage(root, scene, district):
    west = district == "west"
    city = district.removesuffix("-underground") if "-" in district else "shibuya"
    model = "west" if west else "underground"
    scene.name = "Shibuya | West passage" if west else city.title() + " | Underground"
    scene["source"] = (
        "Adapted from MLIT PLATEAU UC24-13-02 / JR East Consultants, December 2024"
        if west else f"Adapted from Tokyo Metropolitan Government / PLATEAU {city.title()} 2023"
    )
    datum = "ellipsoidal metres" if west else "EPSG:6697 height"
    scene["frame"] = city.title() + " scaled Mercator, X east, Y north, Z " + datum
    bpy.ops.import_scene.gltf(filepath=str(root / f"public/{city}-{model}.glb"))
    groups = {}
    keys = set()
    corners = []
    for obj in list(scene.objects):
        kind = obj["type"]
        keys.add(obj["key"])
        if kind not in groups:
            group = groups[kind] = collection(kind)
            group.hide_viewport = group.hide_render = west and kind not in (
                "FloorSurface", "IntBuildingInstallation"
            )
        for parent in list(obj.users_collection):
            parent.objects.unlink(obj)
        groups[kind].objects.link(obj)
        if not west or kind == "Room":
            corners.extend(obj.matrix_world @ mathutils.Vector(p) for p in obj.bound_box)
    if west and (len(keys) != 342 or len(corners) != 32 or len(groups["FloorSurface"].objects) != 10):
        raise ValueError("Incomplete passage")
    if not west:
        expected = {"shibuya": (12, 188), "tokyo": (5, 26), "shinjuku": (5, 1364)}
        if (len(keys), sum(obj["count"] for obj in groups["Door"].objects)) != expected[city]:
            raise ValueError("Incomplete underground model")
    bpy.ops.object.select_all(action="DESELECT")
    low = mathutils.Vector(map(min, zip(*corners)))
    high = mathutils.Vector(map(max, zip(*corners)))
    center = (low + high) * .5
    distance = (high - low).length
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.shading.color_type = "MATERIAL"
            view = space.region_3d
            view.view_location = center
            view.view_distance = distance
            view.view_perspective = "ORTHO"
            view.view_rotation = mathutils.Euler((.68, 0, -.45)).to_quaternion()


def main():
    if not bpy.app.background:
        raise RuntimeError("Use a separate Blender background process")
    district, target = sys.argv[sys.argv.index("--") + 1:]
    output = Path(target).resolve()
    if output.suffix != ".blend" or output.exists():
        raise ValueError("Provide a new .blend path")
    root = Path(__file__).resolve().parents[1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    if district in ("west", "underground", "tokyo-underground", "shinjuku-underground"):
        passage(root, scene, district)
        bpy.ops.wm.save_as_mainfile(filepath=str(output))
        return
    meta = json.loads((root / "src/data/districts.json").read_text())[district]
    network = json.loads((root / f"public/{district}-mobility.json").read_text())
    scene.name = meta["name"]
    scene["buildings"] = "Tokyo Metropolitan Government / PLATEAU 2023, flat bases"
    scene["mobility"] = network["source"] + " · " + network["date"]
    scene["frame"] = str(network["origin"]) + " scaled Mercator, X east Y north, 12 m per display level"
    bpy.ops.import_scene.gltf(filepath=str(root / f"public/{district}-2023.glb"))
    buildings = collection("PLATEAU | Building export")
    for obj in list(scene.objects):
        if "key" not in obj:
            continue
        for group in list(obj.users_collection):
            group.objects.unlink(obj)
        buildings.objects.link(obj)
    if len(buildings.objects) != meta["buildings"]:
        raise ValueError("Unexpected building count")
    if district == "shibuya":
        scene["buildings"] = "Tokyo Metropolitan Government / PLATEAU 2023, EPSG:6697 height"
        for obj in buildings.objects:
            if "z0" in obj and not obj.get("elevated"):
                obj.location.z += obj["z0"]
                obj["elevated"] = True
        streets = collection("PLATEAU | Streets")
        bpy.ops.import_scene.gltf(filepath=str(root / "public/shibuya-streets.glb"))
        for obj in list(scene.objects):
            if not obj.get("key", "").startswith("street-"):
                continue
            for group in list(obj.users_collection):
                group.objects.unlink(obj)
            streets.objects.link(obj)
            # Decals are often coplanar with the road. Keep raw coordinates
            # editable and let the author toggle this display offset.
            if obj["type"] in {"crossing", "marking", "tactile"}:
                offset = obj.modifiers.new("Paint separation", "DISPLACE")
                offset.direction = "Z"
                offset.mid_level = 0
                # Crossing vertices sit up to 62 mm below the road mesh.
                offset.strength = 0.075 if obj["type"] == "crossing" else 0.012
                obj.visible_shadow = False
        if len(streets.objects) != 13:
            raise ValueError("Unexpected street coverage")
    bpy.ops.object.select_all(action="DESELECT")
    transfers(network)
    if district == "shibuya":
        for group in scene.collection.children:
            if group.name.startswith("OSM |"):
                group.hide_viewport = group.hide_render = True
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.clip_end = 5000
            space.shading.color_type = "MATERIAL"
            space.region_3d.view_distance = 600
            space.region_3d.view_rotation = mathutils.Euler((.72, 0, -.32)).to_quaternion()
    bpy.ops.wm.save_as_mainfile(filepath=str(output))


if __name__ == "__main__":
    main()
