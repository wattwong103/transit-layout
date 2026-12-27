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
    for kind, ring in network["areas"]:
        mesh = bpy.data.meshes.new(kind)
        mesh.from_pydata([xyz(p) for p in ring], [], [list(range(len(ring)))])
        mesh.validate()
        mesh.update()
        attach(platforms, kind, mesh, palette.get(kind, (.54, .70, .68)))
    for stop in network["stops"]:
        marker = bpy.data.objects.new(
            " ".join((stop["kind"], stop["ref"], stop["name"])), None
        )
        marker.location = xyz((stop["x"], stop["z"], (stop["levels"] or [0])[0]))
        marker.empty_display_type = "CIRCLE"
        marker.empty_display_size = 2
        marker["osm"] = "https://www.openstreetmap.org/" + stop["id"]
        markers.objects.link(marker)


def main():
    if not bpy.app.background:
        raise RuntimeError("Use a separate Blender background process")
    district, target = sys.argv[sys.argv.index("--") + 1:]
    output = Path(target).resolve()
    if output.suffix != ".blend" or output.exists():
        raise ValueError("Provide a new .blend path")
    root = Path(__file__).resolve().parents[1]
    meta = json.loads((root / "src/data/districts.json").read_text())[district]
    network = json.loads((root / f"public/{district}-mobility.json").read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = meta["name"]
    scene.unit_settings.system = "METRIC"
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
    bpy.ops.object.select_all(action="DESELECT")
    transfers(network)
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
