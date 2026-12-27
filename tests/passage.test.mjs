import assert from "node:assert/strict";
import test from "node:test";
import { coordinates, leaves, decodeTile } from "../scripts/passage.mjs";
import { underground } from "../scripts/underground.mjs";

test("underground export batches by room and type, keeping wall openings separate", () => {
  const row = (type, coords) => ({
    type,
    room: "room1",
    count: 1,
    vertices: coords,
  });
  const tri = [0, 4, 0, 1, 4, 0, 1, 4, 1];
  const model = underground([row("FloorSurface", tri), row("Door", tri)]);
  assert.equal(model.children.length, 2);
  assert.equal(model.children[0].geometry.getAttribute("position").getY(1), 4);
  assert.equal(model.children[1].userData.type, "Door");
  assert.throws(() => underground([row("FloorSurface", tri.slice(1))]));
  assert.throws(() => underground([row("Room", tri)]));
});

test("replacement tiles contribute just their most detailed children", () => {
  const tile = (uri) => ({ refine: "REPLACE", content: { uri } });
  const tree = {
    ...tile("root"),
    children: [tile("a"), { ...tile("b"), children: [tile("detail")] }],
  };
  assert.deepEqual(
    leaves(tree).map((t) => t.content.uri),
    ["a", "detail"],
  );
  assert.throws(() => leaves({ ...tree, refine: "ADD" }));
});
test("glTF y-up to Earth-centred coordinates uses true north and height", () => {
  // At the Greenwich equator X increases height, Y east and Z north.
  const origin = { lat: 0, lon: 0 };
  const [east, height, south] = coordinates(
    [6378137, 0, 0],
    [5, 7, -11],
    origin,
  );
  assert.ok(Math.abs(east - 11) < 0.001);
  assert.ok(Math.abs(height - 5) < 0.001);
  assert.ok(Math.abs(south + 7.0472) < 0.001);
});
test("bad tile headers fail before decompression", () => {
  assert.throws(() => decodeTile(Buffer.alloc(64), null), /b3dm/);
});
