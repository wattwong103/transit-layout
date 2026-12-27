"""Run in Blender on a saved district scene, before manual editing."""

import bpy

streets = bpy.data.collections["PLATEAU | Streets"]
name = bpy.context.scene.name
layers, buildings = {"Shibuya": (13, 489), "Tokyo": (13, 175), "Shinjuku": (11, 436)}[name]
assert len(streets.objects) == layers
assert len([o for o in bpy.data.objects if o.get("elevated")]) == buildings
# Blender merges identical indexed faces on import.
if name == "Shibuya":
    assert sum(len(o.data.polygons) for o in streets.objects) == 73226
paint = set()
for obj in streets.objects:
    modifier = obj.modifiers.get("Paint separation")
    if obj["type"] in {"crossing", "tactile", "marking"}:
        assert modifier and modifier.direction == "Z"
        assert modifier.mid_level == 0
        if obj["type"] == "crossing":
            assert 0.062 < modifier.strength < 0.08
        else:
            assert 0 < modifier.strength < 0.02
        assert not obj.visible_shadow
        paint.add(obj["type"])
    else:
        assert modifier is None
assert len(paint) == 3
print("Verified", name, "buildings, street surfaces and paint separation")
