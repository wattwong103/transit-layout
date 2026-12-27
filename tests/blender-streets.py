"""Run in Blender on the saved Shibuya district scene, before manual editing."""

import bpy

streets = bpy.data.collections["PLATEAU | Streets"]
assert len(streets.objects) == 13
assert len([o for o in bpy.data.objects if o.get("elevated")]) == 489
# Blender merges identical indexed faces on import.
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
print("Verified Shibuya buildings, street surfaces and paint separation")
