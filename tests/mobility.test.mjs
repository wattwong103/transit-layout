import test from "node:test";
import assert from "node:assert/strict";
import { compile } from "../scripts/mobility.mjs";

const point = (id, x, z, tags) => ({
  type: "node",
  id,
  lon: x / 111319.49,
  lat: -z / 111319.49,
  tags,
});
const path = (id, pts, tags) => ({
  type: "way",
  id,
  tags,
  geometry: pts,
  nodes: pts.map((p) => p.id),
});
const make = (...elements) =>
  compile(
    { elements, osm3s: { timestamp_osm_base: "2026-01-02T00:00:00Z" } },
    { lat: 0, lon: 0 },
  );
const a = point(1, 0, 0),
  b = point(2, 100, 0);
const walk = path(10, [a, b], { highway: "footway" });
const bay = (id, x, z, level) =>
  point(id, x, z, { highway: "bus_stop", local_ref: String(id), level });

const square = (tags = {}, corner = b) =>
  path(
    42,
    [corner, point(9, 140, 0), point(10, 140, 20), point(11, 100, 20), corner],
    {
      highway: "pedestrian",
      area: "yes",
      ...tags,
    },
  );
test("an isolated bay in a pedestrian plaza can use a shared sidewalk end without extending the path", () => {
  const n = make(
    square(),
    walk,
    bay(5, 120, 10),
    bay(6, 120, -1),
    bay(7, 120, 10, "1"),
  );
  const [inside, outside, upstairs] = n.stops;
  assert.deepEqual(inside.access, [1]);
  assert.equal(inside.plaza, "way/42");
  assert.deepEqual(outside.access, []);
  assert.deepEqual(upstairs.access, []);
  assert.deepEqual(n.lines, [["walk", [0, 1], 0]]);
});
test("a plaza approach requires a public pedestrian area and a real shared walk node", () => {
  const stop = bay(5, 120, 10);
  for (const plaza of [
    square({ access: "private" }),
    square({ access: "customers" }),
    square({ foot: "no" }),
    square({ level: "1" }),
    square({ highway: "service" }),
    square({}, point(999, 100, 0)),
  ])
    assert.deepEqual(make(walk, plaza, stop).stops[0].access, []);
  for (const tags of [{ footway: "crossing" }, { access: "private" }])
    assert.deepEqual(
      make(path(10, [a, b], { highway: "footway", ...tags }), square(), stop)
        .stops[0].access,
      [],
    );
  assert.deepEqual(
    make(
      walk,
      square(),
      point(2, 100, 0, { barrier: "turnstile" }),
      stop,
    ).stops.find((s) => s.kind === "bus").access,
    [],
  );
});

test("Busta taxi stand never borrows a ground path when its mapped level is missing", () => {
  const n = make(
    walk,
    point(3996889220, 20, 1, { amenity: "taxi", name: "バスタ新宿" }),
  );
  assert.deepEqual(n.stops[0].access, []);
});
test("parking ramps distinguish one-way egress, inbound access and pedestrian links", () => {
  const ramp = (id, x, tags = {}) =>
    point(id, x, 5, { amenity: "parking_entrance", ...tags });
  const out = ramp(3, 10),
    entry = ramp(4, 20),
    foot = ramp(5, 30),
    signed = ramp(6, 40, { name: "区役所側出庫口" });
  const service = { highway: "service", oneway: "yes" };
  const n = make(
    out,
    entry,
    foot,
    signed,
    path(20, [out, a], service),
    path(21, [b, entry], service),
    path(22, [a, foot], { highway: "footway" }),
    point(7, 50, 5, { amenity: "parking", access: "customers" }),
    point(8, 60, 5, { amenity: "car_rental" }),
  );
  assert.deepEqual(
    n.stops.map((s) => s.carUse),
    ["exit", "entry", "pedestrian", "exit", "restricted", "rental"],
  );
});
test("vehicle restrictions override entry labels and reversed one-way ramps use the correct end", () => {
  const entry = point(3, 5, 5, { amenity: "parking_entrance", name: "入庫口" });
  const ramp = point(4, 10, 5, { amenity: "parking_entrance" });
  const n = make(
    entry,
    ramp,
    path(20, [a, entry], { highway: "service", access: "private" }),
    path(21, [ramp, b], { highway: "service", oneway: "-1" }),
  );
  assert.deepEqual(
    n.stops.map((s) => s.carUse),
    ["restricted", "entry"],
  );
});
test("Hachiko bay 29 is a local shuttle, Mark City is a coach terminal", () => {
  const data = make(
    point(1, 3, 7, {
      highway: "bus_stop",
      name: "渋谷駅ハチ公口",
      local_ref: "29",
      operator: "富士急バス",
    }),
    point(2, 5, 6, { amenity: "bus_station", name: "渋谷マークシティ" }),
  );
  assert.equal(data.stops.find((s) => s.ref === "29").kind, "bus");
  assert.equal(
    data.stops.find((s) => s.ja === "渋谷マークシティ").kind,
    "coach",
  );
});

test("alighting hints survive without publishing freeform map notes", () => {
  const stops = make(
    ...["降車専用", "降車專用", "General stop"].map((note, i) =>
      point(30 + i, 8, 0, { highway: "bus_stop", note }),
    ),
    point(50, 10, 0, { highway: "bus_stop", description: "降車専用" }),
  ).stops;
  assert.equal(stops.filter((s) => s.dropOff).length, 3);
  assert.ok(stops.every((s) => !("note" in s) && !("description" in s)));
});
test("a crossing is traversable but never a guessed bay approach", () => {
  const net = make(
    path(10, [a, b], { highway: "footway", footway: "crossing" }),
    bay(4, 50, 1),
  );
  assert.deepEqual(net.stops[0].access, []);
  assert.equal(net.lines[0][0], "crossing");
});
const landing = (id, corner, level) =>
  path(id, [corner, point(id + 30, 0, 8)], { highway: "footway", level });
const stairs = (tags = {}) =>
  path(20, [a, b], { highway: "steps", level: "-2", incline: "down", ...tags });
test("single-level stairs connect shared landings with agreeing floor and slope tags", () => {
  const n = make(stairs(), landing(11, a, "-2"), landing(12, b, "-3"));
  const [[kind, [start, end]], left, right] = n.lines;
  assert.equal(kind, "steps");
  assert.equal(start, left[1][0]);
  assert.equal(end, right[1][0]);
  assert.equal(n.nodes[end][2], -3);
  const escalator = make(
    landing(11, a, "-2"),
    landing(12, b, "-3"),
    stairs({ level: "-3", conveying: "backward" }),
  );
  assert.deepEqual(escalator.lines.at(-1), ["escalator", [0, 2], -1]);
});
test("ambiguous, inconsistent and coincident landings do not create new floor transitions", () => {
  const l = landing(11, a, "-2"),
    r = landing(12, b, "-3");
  for (const lines of [
    [stairs({ incline: "up" }), l, r],
    [stairs({ incline: undefined }), l, r],
    [stairs({ level: "-4" }), l, r],
    [stairs(), l, r, landing(13, b, "0")],
    [stairs(), l, landing(12, point(999, 100, 0), "-3")],
    [stairs(), l, { ...r, tags: { ...r.tags, access: "private" } }],
  ]) {
    const n = make(...lines);
    assert.equal(n.nodes[n.lines[0][1][1]][2], Number(lines[0].tags.level));
  }
});
test("directional escalators retain their direction and ambiguous belts stay outside routing", () => {
  const n = make(
    ...["forward", "backward", "reversible", "yes", "both", "parallel"].map(
      (conveying, i) => path(10 + i, [a, b], { highway: "steps", conveying }),
    ),
  );
  assert.deepEqual(
    n.lines.map(([type, , dir]) => [type, dir]),
    [
      ["escalator", 1],
      ["escalator", -1],
      ["passage", 0],
      ["passage", 0],
      ["passage", 0],
      ["passage", 0],
    ],
  );
});

test("open platform lines stay unclosed and grant no polygon access", () => {
  const net = make(
    walk,
    path(54, [a, b, point(5, 100, 45)], { railway: "platform", level: "0" }),
  );
  assert.equal(net.areas[0][0], "platformEdge");
  assert.equal(net.areas[0][1].length, 3);
  assert.deepEqual(net.stops[0].access, []);
});
test("mapped platform polygons carry a stable ID for three-dimensional selection", () => {
  const platform = path(42, [a, b, point(9, 50, 10), a], {
    railway: "platform",
    level: "1",
  });
  const n = make(platform);
  assert.equal(n.areas[0][2], n.stops[0].id);
});
test("a nearby bay uses the closest point on the sidewalk without crossing levels", () => {
  const n = make(
    walk,
    bay(3, 40, 5),
    bay(4, 65, 3),
    bay(5, 50, 16),
    bay(6, 70, 3, "-1"),
  );
  assert.deepEqual(
    n.stops.map((s) => s.access.map((i) => n.nodes[i])),
    [[[40, 0, 0]], [[65, 0, 0]], [], []],
  );
  assert.equal(n.lines.length, 3);
});
test("touching a platform requires a footway in its footprint on the same level", () => {
  const ring = [
    point(4, -2, -2),
    point(5, 4, -2),
    point(6, 4, 2),
    point(7, -2, 2),
  ];
  const platform = (level) =>
    path(30 + level, [...ring, ring[0]], {
      level: String(level),
      railway: "platform",
    });
  const n = make(walk, platform(0), platform(2));
  assert.equal(n.stops.find((s) => s.levels[0] === 0).access.length, 1);
  assert.equal(n.stops.find((s) => s.levels[0] === 2).access.length, 0);
});
test("gate approaches stop on each side and private paths and tracks remain excluded", () => {
  const gate = point(3, 50, 0, { barrier: "turnstile" });
  const n = make(
    gate,
    path(11, [a, gate, b], { highway: "footway" }),
    path(12, [a, b], { highway: "path", access: "private" }),
    path(13, [a, b], { railway: "rail" }),
  );
  const links = n.lines.filter(([kind]) => kind === "walk");
  assert.equal(links.length, 2);
  assert.notEqual(links[0][1][1], links[1][1][0]);
  assert.deepEqual(n.stops[0].access, [links[0][1][1], links[1][1][0]]);
});
test("closed exit references cannot be offered or used for a shortcut", () => {
  const closed = point(4, 50, 0, {
    railway: "subway_entrance",
    ref: "B7(閉鎖中)",
  });
  const n = make(closed, path(8, [a, closed, b], { highway: "footway" }));
  assert.equal(n.stops.length, 0);
  assert.ok(!n.lines.some(([kind]) => kind === "walk"));
});
