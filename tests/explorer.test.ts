import test from "node:test";
import { passageParts, showPart } from "../src/lib/west";
import {
  concourseFocus,
  concourseParts,
  undergroundViews,
  undergroundHash,
} from "../src/lib/west";
test("each district opens its own PLATEAU cutaway in its own local frame", () => {
  for (const area of ["shibuya", "tokyo", "shinjuku"] as const) {
    const views = undergroundViews[area];
    assert.equal(views.length, 5);
    for (const p of views) assert.equal(concourseFocus(p.x, p.z, area), p.id);
  }
  assert.equal(undergroundHash("shibuya"), "#underground");
  assert.equal(undergroundHash("tokyo"), "#tokyo-underground");
  assert.equal(undergroundHash("shinjuku"), "#shinjuku-underground");
});
test("underground focus uses horizontal coordinates independent of floor height", () => {
  for (const part of concourseParts)
    assert.equal(concourseFocus(part.x, part.z), part.id);
  assert.equal(concourseFocus(-120, -110), "west");
  assert.equal(concourseFocus(65, -305), "north");
});

test("West cutaway excludes duplicate room volumes and shell and keeps all floor faces", () => {
  assert.equal(passageParts.length, 4);
  for (const part of passageParts) {
    assert.ok(showPart("inside", "FloorSurface", part.id, part.id));
    assert.ok(!showPart("inside", "Room", part.id, null));
    assert.ok(!showPart("inside", "WallSurface", null, part.id));
    assert.ok(showPart("outside", "WallSurface", null, null));
    assert.ok(showPart("locate", "FloorSurface", part.id, null));
  }
  assert.ok(
    !showPart("inside", "FloorSurface", passageParts[0].id, passageParts[1].id),
  );
  assert.ok(
    showPart("inside", "IntBuildingInstallation", null, passageParts[0].id),
  );
  assert.ok(
    !showPart("inside", "IntBuildingInstallation", null, passageParts[2].id),
  );
});
import assert from "node:assert/strict";
import { b2Interior } from "../src/data/interior";
import { approach, floorFocus, networkFrame } from "../src/lib/mobility";
import { boardingGuide, terminalGroup } from "../src/lib/boarding";
import { platformGuide } from "../src/lib/platforms";
import { streetViews, streetViewFor, streetPins } from "../src/lib/streets";
test("street pins prioritize the trip and exclude underground-only and distant places", () => {
  const view = streetViews[0];
  const bay = {
    ...stop(1, "bus"),
    id: "a",
    ref: "56",
    x: view.x,
    z: view.z,
    levels: [],
  };
  const exit = {
    ...stop(2),
    id: "b",
    ref: "B2",
    x: view.x,
    z: view.z,
    levels: [-2, 0],
  };
  assert.deepEqual(
    streetPins(
      view,
      [
        exit,
        bay,
        { ...exit, id: "d", levels: [-1] },
        { ...bay, id: "e", x: 500 },
        { ...bay, id: "f", ref: "" },
      ],
      bay,
    ),
    [bay, exit],
  );
});
import { streetLabel } from "../src/lib/streets";
test("closely spaced coach bay labels stay available without moving their anchor points", () => {
  const placed: { x: number; y: number; w: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const x = 248 - 17 * i,
      y = 218 + 12 * i;
    const label = streetLabel(x, y, 25, 360, 700, placed);
    assert.ok(label);
    assert.equal(label.x, x);
    assert.ok(Math.abs(label.y - y) <= 32);
    assert.ok(
      !placed.some(
        (p) => Math.abs(p.x - x) < 28 && Math.abs(p.y - label.y) < 25,
      ),
    );
    placed.push(label);
  }
  assert.equal(streetLabel(-1, 250, 25, 360, 700, placed), null);
});

test("district street views separate surface bays from underground coaches and upper decks", () => {
  const jr = {
    ...stop(0, "coach"),
    ja: "東京駅八重洲口",
    ref: "5",
    x: 93,
    z: 154,
    levels: [],
  };
  assert.equal(streetViewFor("tokyo", jr)?.id, "yaesu");
  assert.equal(streetViewFor("shibuya", jr), undefined);
  const below = { ...jr, levels: [-2], ref: "B11" };
  assert.equal(streetViewFor("tokyo", below), undefined);
  assert.deepEqual(streetPins(streetViewFor("tokyo", jr)!, [below, jr], null), [
    jr,
  ]);
  const west = { ...stop(0, "bus"), ref: "21", x: -163, z: -97 };
  assert.equal(streetViewFor("shinjuku", west)?.id, "west");
  assert.equal(streetViewFor("shinjuku", { ...west, levels: [3] }), undefined);
  assert.equal(
    streetViewFor("shinjuku", {
      ...west,
      ref: "A1",
      kind: "coach",
      levels: [3],
      x: 2,
      z: 147,
    }),
    undefined,
  );
  assert.equal(
    streetViewFor("shinjuku", { ...stop(0), ref: "P", x: 96, z: -203 })?.id,
    "north-east",
  );
});

test("west plaza links use the surveyed street blocks and separate the north and south approaches", () => {
  const bay = { ...stop(1, "bus"), ja: "渋谷駅", ref: "5", x: -124, z: -20 };
  assert.equal(streetViewFor("shibuya", bay)?.id, "plaza-south");
  const plaza = streetViewFor("shibuya", bay)!;
  assert.deepEqual(
    streetPins(
      plaza,
      [bay, { ...bay, ref: "8", z: 46 }, { ...bay, ref: "7", z: 23 }],
      null,
    ),
    [bay],
  );
  assert.equal(
    streetViewFor("shibuya", { ...bay, ref: "22", x: -114, z: -85 })?.id,
    "plaza-north",
  );
  assert.equal(
    streetViewFor("shibuya", { ...bay, ref: "8", z: 46 }),
    undefined,
  );
  assert.equal(streetViewFor("shibuya", { ...bay, x: 140 }), undefined);
});
test("street view links are restricted to surveyed approaches and matching references", () => {
  const east = {
    ...stop(1, "bus"),
    id: "node/2674504693",
    ref: "56",
    x: 42,
    z: -140,
  };
  assert.equal(streetViewFor("shibuya", east)?.id, "east");
  assert.equal(streetViewFor("shinjuku", east), undefined);
  assert.equal(streetViewFor("shibuya", { ...east, kind: "exit" }), undefined);
  assert.equal(
    streetViewFor("shibuya", { ...east, x: -138, ref: "8" }),
    undefined,
  );
  assert.equal(new Set(streetViews.map((v) => v.id)).size, streetViews.length);
});

test("platform searches distinguish stations, operators and paired tracks", () => {
  const platform = (id: string, ref: string) =>
    platformGuide({ ...stop(0, "platform"), id, ref });
  const yamanote = platform("relation/18546084", "1;2");
  const chuo = platform("relation/12550238", "1;2");
  const keiyo = platform("way/682970623", "京葉1;京葉2");
  const limited = platform("way/155285277", "9;10");
  const stops = [yamanote, chuo, keiyo, limited];
  assert.match(yamanote.note!, /Shinjuku/);
  assert.match(chuo.guide!, /1039/);
  assert.deepEqual(filterStops(stops, "platform", "山手線", null), [yamanote]);
  assert.deepEqual(filterStops(stops, "platform", "Platform ２", null), [
    yamanote,
    chuo,
    keiyo,
  ]);
  assert.deepEqual(filterStops(stops, "all", "platform 1", null), [
    yamanote,
    chuo,
    keiyo,
  ]);
  assert.deepEqual(filterStops(stops, "all", "Keiyo Maihama", null), [keiyo]);
  assert.match(limited.name, /Chuo/);
  assert.equal(platform("way/155285277", "10;11").guide, undefined);
  assert.equal(platform("way/664527472", "2").signed, "B3F");
  assert.equal(platform("way/664521491", "4").signed, "B5F");
  assert.match(platform("way/670713242", "1").name, /Toei/);
  assert.match(platform("way/670711179", "1").name, /Marunouchi/);
  assert.match(platform("way/661300620", "3").name, /Otemachi/);
});

test("Shibuya terminal bays and local shuttles keep distinct destinations", () => {
  const mark = boardingGuide({
    ...stop(2, "coach"),
    id: "node/2619511165",
    ref: "",
    access: [],
  });
  for (const term of [
    "河口湖",
    "Kawaguchiko",
    "Kisarazu",
    "Narita",
    "Haneda",
    "bay 91",
    "bay 92",
  ]) {
    assert.deepEqual(filterStops([mark], "coach", term, null), [mark]);
  }
  assert.match(mark.routes!, /91.*Kawaguchiko.*92.*Narita/);
  assert.deepEqual(mark.access, []);
  assert.equal(
    boardingGuide({ ...mark, ref: "93", routes: undefined }).routes,
    undefined,
  );
  const bus = (id: string, ref: string) =>
    boardingGuide({ ...stop(0, "bus"), id: "node/" + id, ref });
  assert.match(bus("2850364795", "3").destination!, /Chofu/);
  assert.match(bus("12538875588", "29").destination!, /Owada/);
  assert.equal(bus("12538875588", "30").destination, undefined);
});

test("a destination finds the right Shibuya bay without changing unrelated or renumbered stops", () => {
  const bay = {
    ...stop(1, "bus"),
    id: "node/1681663773",
    ref: "51",
    routes: "都01(T01);RH01",
  };
  const east = boardingGuide(bay);
  assert.ok(east.guide?.includes("kotsu.metro"));
  for (const query of [
    "Shimbashi",
    "新橋",
    "Roppongi",
    "ＲＨ０１",
    "east 51",
  ]) {
    assert.deepEqual(filterStops([east], "bus", query, null), [east]);
  }
  for (const changed of [
    { ...bay, id: "node/2" },
    { ...bay, ref: "52" },
    { ...bay, kind: "exit" as const },
  ]) {
    assert.deepEqual(boardingGuide(changed), changed);
  }
});

test("exact bay codes are distinct from route numbers and similarly numbered bays", () => {
  const bay = { ...stop(1, "bus"), ref: "5" };
  const others = [
    { ...stop(2, "bus"), ref: "51" },
    { ...stop(3, "bus"), ref: "6", routes: "渋5" },
  ];
  assert.deepEqual(filterStops([bay, ...others], "all", "Bay ５", null), [bay]);
  assert.deepEqual(
    filterStops([{ ...bay, ref: "91;92" }], "coach", "bay 92", null),
    [],
  );
  assert.equal(
    filterStops(
      [{ ...bay, kind: "coach", ref: "91;92" }],
      "all",
      "bay 92",
      null,
    ).length,
    1,
  );
});

test("alighting stops are searchable and never presented as a regular departure", () => {
  const s = boardingGuide({
    ...stop(1, "bus"),
    ref: "21",
    ja: "渋谷駅",
    dropOff: true,
  });
  assert.match(s.note!, /alighting/i);
  assert.deepEqual(filterStops([s], "bus", "降車", null), [s]);
  assert.deepEqual(filterStops([s], "all", "Bay 21", null), [s]);
});
import { nearbyParking, roadGuide } from "../src/lib/road";
test("parking suggestions exclude exit ramps, pedestrian links, rentals and customer parking", () => {
  const spaces = (
    [
      "exit",
      "entry",
      "pedestrian",
      "restricted",
      "rental",
      "parking",
      "unknown",
    ] as const
  ).map((carUse, i) => ({
    ...stop(0, "car"),
    id: String(i),
    x: 100 - i * 10,
    carUse,
  }));
  assert.deepEqual(
    nearbyParking(spaces, stop(0, "taxi")).map((s) => s.id),
    ["5", "1"],
  );
  assert.match(roadGuide(spaces[0]).note!, /exit/i);
  assert.match(
    roadGuide({ ...spaces[1], name: "Parking entrance", x: 60, z: -80 }).name,
    /100 m NE/,
  );
  const rank = roadGuide({
    ...stop(0, "taxi"),
    levels: [],
    access: [],
    id: "node/3996889220",
    ja: "バスタ新宿",
  });
  assert.equal(rank.signed, "3F");
  assert.deepEqual(rank.levels, [2]);
  assert.match(rank.note!, /private cars/i);
});
test("Toei west services have an unnumbered boarding point distinct from east bays 71 and 72", () => {
  const west = boardingGuide({
    ...stop(0, "bus"),
    ref: "",
    id: "node/2232061779",
    ja: "渋谷駅西口",
    routes: "早81;池86",
  });
  assert.match(west.destination!, /Waseda/);
  assert.deepEqual(filterStops([west], "bus", "west Ikebukuro", null), [west]);
  assert.equal(west.ref, "");
});
test("Tokyo underground terminal guides distinguish A and B from JR surface coaches", () => {
  for (const [ref, ja] of [
    ["A01", "バスターミナル東京八重洲 地下A"],
    ["B16", "バスターミナル東京八重洲 地下B"],
    ["1", "東京駅八重洲口"],
  ]) {
    const s = boardingGuide({ ...stop(1, "coach"), ref, ja });
    assert.ok(s.guide?.includes(ref === "1" ? "jrbuskanto" : "bt-tokyoyaesu"));
    assert.ok(s.note?.includes(ref === "1" ? "South" : ref[0]));
  }
});

test("terminal layouts keep each signed departure floor separate and skip unrelated or changed bays", () => {
  const bay = (id: number, ja: string, ref: string, l: number) =>
    boardingGuide({
      ...stop(0, "coach"),
      id: "node/" + id,
      ja,
      ref,
      levels: [l],
    });
  const a = bay(1, "バスターミナル東京八重洲 地下A", "A01", -1);
  const b = bay(2, "バスターミナル東京八重洲 地下B", "B16", -2);
  const c = bay(3, "バスタ新宿", "A1", 3);
  const d = bay(4, "バスタ新宿", "D12", 3);
  const stops = [
    a,
    b,
    c,
    d,
    bay(5, "バスタ新宿", "A3", 2),
    bay(6, "バスタ新宿", "D13", 3),
    bay(7, "Other", "C9", 3),
  ];
  assert.deepEqual(
    stops.map((s) => s.signed),
    ["B1F", "B2F", "4F", "4F", undefined, undefined, undefined],
  );
  assert.deepEqual(terminalGroup(stops, d), [d, c]);
  assert.deepEqual(terminalGroup(stops, a), [a]);
  assert.deepEqual(terminalGroup(stops, stops[5]), []);
  assert.deepEqual(terminalGroup(stops, null), []);
  assert.deepEqual(filterStops(stops, "coach", "new south gate", null), [c, d]);
  assert.deepEqual(filterStops(stops, "coach", "Midtown", null), [b]);
  assert.deepEqual(filterStops([a, b], "coach", "Yaechika", null), [a, b]);
  assert.deepEqual(filterStops([a, b], "coach", "Yaechika", -2), [b]);
});

import { tripHash, readTrip, resolveStop } from "../src/lib/trip";
test("transfer links restore current graph records and the stair option without sharing geometry", () => {
  const from = {
    area: "shibuya" as const,
    stop: { ...stop(0), id: "node/112", ref: "A8" },
  };
  const to = {
    area: "shibuya" as const,
    stop: { ...stop(1, "bus"), id: "node/224", ref: "5" },
  };
  const link = tripHash(to, from, true);
  const trip = readTrip(link)!;
  assert.equal(trip.avoidStairs, true);
  assert.equal(trip.from?.area, "shibuya");
  assert.equal(link.includes("139."), false);
  assert.deepEqual(
    resolveStop(trip.to, [{ ...to.stop, access: [313] }])?.stop.access,
    [313],
  );
  assert.equal(resolveStop(trip.to, [{ ...to.stop, ref: "7" }]), null);
  assert.equal(resolveStop(trip.to, [{ ...to.stop, kind: "exit" }]), null);
  assert.equal(resolveStop(trip.to, []), null);
});
test("single place and interstation links preserve district, relation IDs and paired signed references", () => {
  const to = {
    area: "tokyo" as const,
    stop: { ...stop(1, "platform"), id: "relation/81", ref: "京葉1;京葉2" },
  };
  const origin = {
    area: "shibuya" as const,
    stop: { ...stop(0), id: "way/222", ref: "" },
  };
  const place = readTrip(tripHash(to, null, false))!;
  assert.equal(place.from, null);
  assert.deepEqual(resolveStop(place.to, [to.stop]), to);
  const transfer = readTrip(tripHash(to, origin, false))!;
  assert.equal(transfer.to.area, "tokyo");
  assert.deepEqual(resolveStop(transfer.from!, [origin.stop]), origin);
});
test("trip parsing rejects unknown districts, malformed endpoints and unsupported options", () => {
  const to = {
    area: "tokyo" as const,
    stop: { ...stop(1, "bus"), id: "node/33" },
  };
  const link = tripHash(to, null, false);
  for (const hash of [
    "#plan",
    "#tokyo",
    "#trip?",
    link.replace("tokyo", "constructor"),
    link.replace("node", "../../"),
    link + "&from=bad",
    link + "&stairs=maybe",
    tripHash(to, to, false),
  ])
    assert.equal(readTrip(hash), null);
});
test("one district cannot use another district's graph indices", () => {
  assert.equal(approach("tokyo", { area: "shibuya", stop: stop(1) }), null);
  assert.equal(
    approach("tokyo", { area: "tokyo", stop: stop(1) })?.id,
    "node/1",
  );
});
test("portrait B2 focuses the concourse without rotating city or overview", () => {
  assert.ok(floorFocus(390, 730, "station", "B2"));
  assert.ok(!floorFocus(390, 730, "both", "B2"));
  assert.ok(!floorFocus(390, 730, "station", "all"));
  assert.ok(!floorFocus(940, 700, "station", "B2"));
});
test("frame a detour even if endpoints are side by side", () => {
  const frame = networkFrame([
    [0, 0, 0],
    [200, 0, 0],
    [0, 10, 0],
  ]);
  assert.equal(frame.x, 100);
  assert.ok(frame.span >= 200);
});
import {
  cityLabelPosition,
  districtLandmarks,
  districtTiles,
  stationLink,
} from "../src/lib/shibuya";
import { buildDistrict } from "../src/components/explorer/district";
import { explorerData as data } from "../src/data/explorer";
import {
  envelopeEdges,
  roofLabelPositions,
  exteriorGuideHeights,
  illustrativeFrontage,
  exteriorPlazas,
} from "../src/lib/exterior";
import {
  pointInPolygon,
  getSelection,
  getVisibleFeatures,
  getSpaceOpenings,
  placeBuildingLabels,
} from "../src/lib/explorer";
import type { ExplorerDataset, ExplorerSpace } from "../src/types/explorer";

test("Hikarie and Scramble Square labels clear their exit badges at desktop and mobile scales", () => {
  const before = JSON.stringify(data);
  const visible = getVisibleFeatures(data, "both", "B2");
  for (const scale of [0.75, 1.6, 3]) {
    const positions = placeBuildingLabels(
      visible.buildings,
      visible.exits,
      scale,
    );
    for (const code of ["B5", "B6"]) {
      const exit = visible.exits.find((item) => item.code === code)!;
      const label = positions.get(exit.destinations[0].buildingId)!;
      assert.ok(
        Math.abs(label[1] - exit.position[1]) * scale >= 20,
        `${code} badge must not cover its destination name at scale ${scale}`,
      );
    }
  }
  assert.equal(
    JSON.stringify(data),
    before,
    "Label placement must not edit canonical geometry",
  );
});

test("all selectable features resolve and all exit destinations and floor references exist", () => {
  const features = [
    ...data.spaces,
    ...data.connectors,
    ...data.buildings,
    ...data.exits,
  ];
  assert.equal(
    new Set(features.map((item) => item.id)).size,
    features.length,
    "IDs must be globally unique for shared selection",
  );
  const levels = new Set(data.levels.map((item) => item.id));
  for (const feature of features) {
    const selection = getSelection(data, feature.id);
    assert.ok(
      selection.exit ||
        selection.space ||
        selection.building ||
        selection.connector,
      `Unresolved pick: ${feature.id}`,
    );
  }
  for (const exit of data.exits) {
    assert.ok(levels.has(exit.levelId));
    assert.equal(
      data.spaces.find((space) => space.id === exit.spaceId)?.levelId,
      exit.levelId,
    );
    assert.equal(new URL(exit.sourceUrl).protocol, "https:");
    assert.ok(exit.sourceDate);
    for (const destination of exit.destinations)
      assert.ok(
        data.buildings.some(
          (building) => building.id === destination.buildingId,
        ),
      );
  }
  for (const space of data.spaces) {
    assert.ok(levels.has(space.levelId));
    assert.ok(space.polygon.length >= 3);
    assert.ok(space.polygon.every((point) => point.every(Number.isFinite)));
    const area = space.polygon.reduce((sum, [x, y], i, points) => {
      const next = points[(i + 1) % points.length];
      return sum + x * next[1] - next[0] * y;
    }, 0);
    assert.ok(Math.abs(area) > 1, `Degenerate space ${space.id}`);
  }
  for (const connector of data.connectors) {
    assert.ok(
      levels.has(connector.from.levelId) && levels.has(connector.to.levelId),
    );
    assert.notEqual(connector.from.levelId, connector.to.levelId);
    assert.ok(connector.width > 0);
  }
});

test("building selection reveals only its own association when an exit serves multiple destinations", () => {
  const markCity = getSelection(data, "mark-city");
  assert.deepEqual(
    markCity.connections.map((link) => [
      link.exit.code,
      link.buildingId,
      link.relationship,
    ]),
    [["A5", "mark-city", "toward"]],
  );
  assert.equal(markCity.highlightedIds.has("fukuras"), false);
  const a5 = getSelection(data, "exit-a5");
  assert.equal(a5.connections.length, 2);
  assert.ok(a5.connections.every((link) => link.relationship === "toward"));
  assert.equal(
    getSelection(data, "exit-b5").connections[0].relationship,
    "direct",
  );
  assert.equal(
    getSelection(data, "exit-b5").connections[0].buildingId,
    "hikarie",
  );
  assert.equal(
    getSelection(data, "exit-a0").connections.length,
    0,
    "Unmapped exit must not invent a destination",
  );
});

test("context toggles retain canonical coordinates and selected floor exits", () => {
  const original = JSON.stringify(data);
  for (const mode of ["station", "buildings", "both"] as const) {
    for (const level of data.levels) {
      const visible = getVisibleFeatures(data, mode, level.id);
      assert.ok(visible.spaces.every((space) => space.levelId === level.id));
      assert.ok(visible.exits.every((exit) => exit.levelId === level.id));
      assert.ok(
        visible.connectors.every(
          (connector) =>
            connector.from.levelId === level.id ||
            connector.to.levelId === level.id,
        ),
      );
      assert.equal(
        visible.buildings.length,
        mode === "station" ? 0 : data.buildings.length,
      );
      if (mode === "buildings")
        assert.equal(visible.spaces.length + visible.connectors.length, 0);
      for (const space of visible.spaces)
        assert.equal(
          space,
          data.spaces.find((item) => item.id === space.id),
        );
    }
  }
  assert.equal(
    JSON.stringify(data),
    original,
    "Display filtering must never rewrite source coordinates",
  );
  assert.equal(
    getVisibleFeatures(data, "both", "all").spaces.length,
    data.spaces.length,
  );
});

test("stair voids cut the upper floor and lift voids pass through intermediate floors", () => {
  const base: ExplorerSpace = {
    id: "room",
    name: "Room",
    levelId: "B1",
    kind: "concourse",
    color: "#fff",
    labelPosition: [0, 0],
    polygon: [
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ],
  };
  const fixture: ExplorerDataset = {
    levels: data.levels,
    spaces: [base],
    buildings: [],
    exits: [],
    connectors: [
      {
        id: "stairs",
        kind: "stairs",
        from: { levelId: "B1", position: [0, 0] },
        to: { levelId: "B2", position: [0, 10] },
        width: 4,
      },
    ],
  };
  assert.equal(
    getSpaceOpenings(fixture, base).length,
    1,
    "Stairs may be stored top-to-bottom",
  );
  assert.equal(
    getSpaceOpenings(fixture, { ...base, levelId: "B2" }).length,
    0,
    "Stair landing must not puncture its bottom floor",
  );
  fixture.connectors[0] = {
    id: "lift",
    kind: "lift",
    from: { levelId: "B3", position: [0, 0] },
    to: { levelId: "B1", position: [0, 0] },
    width: 4,
  };
  assert.equal(getSpaceOpenings(fixture, { ...base, levelId: "B2" }).length, 1);
  assert.equal(getSpaceOpenings(fixture, { ...base, levelId: "B3" }).length, 0);
  assert.equal(
    getSpaceOpenings(fixture, {
      ...base,
      polygon: [
        [1, 1],
        [8, 1],
        [8, 8],
        [1, 8],
      ],
    }).length,
    0,
    "Shaft outside a room must not create a corrupt hole",
  );
});

test("exterior outlines follow each building footprint without changing its geometry", () => {
  const before = JSON.stringify(data.buildings);
  for (const building of data.buildings) {
    const edges = envelopeEdges(building.polygon);
    assert.equal(edges.length, building.polygon.length);
    assert.deepEqual(edges[0], [building.polygon[0], building.polygon[1]]);
    assert.deepEqual(edges.at(-1), [
      building.polygon.at(-1),
      building.polygon[0],
    ]);
    assert.ok(edges.every(([a, b]) => a[0] !== b[0] || a[1] !== b[1]));
  }
  assert.equal(JSON.stringify(data.buildings), before);
});

test("building facade guides stay within each schematic envelope", () => {
  for (const building of data.buildings) {
    const heights = exteriorGuideHeights(building.displayHeight);
    assert.equal(heights.length, 2);
    assert.ok(
      heights.every((height) => height > 0 && height < building.displayHeight),
    );
    assert.ok(heights[0] < heights[1]);
  }
  assert.deepEqual(exteriorGuideHeights(0), []);
});

test("illustrative frontage uses the footprint edge nearest the diagram center", () => {
  const polygon = [
    [10, -10],
    [30, -10],
    [30, 10],
    [10, 10],
  ] as const;
  const points = polygon.map(([x, z]) => [x, z] as const);
  const before = JSON.stringify(points);
  assert.deepEqual(illustrativeFrontage(points), [
    [10, 10],
    [10, -10],
  ]);
  assert.equal(JSON.stringify(points), before);
  assert.equal(illustrativeFrontage([]), null);
  assert.equal(
    illustrativeFrontage([
      [0, 0],
      [1, 0],
    ]),
    null,
  );
});

test("exterior plaza context reuses only existing ground-level plaza geometry", () => {
  const before = JSON.stringify(data);
  const plazas = exteriorPlazas(data.spaces);
  assert.deepEqual(
    plazas.map((space) => space.id),
    ["ground-west", "ground-east"],
  );
  assert.ok(
    plazas.every((space) => space.levelId === "1F" && space.kind === "plaza"),
  );
  assert.ok(plazas.every((space) => data.spaces.includes(space)));
  assert.equal(JSON.stringify(data), before);
});

test("the exterior batches each selectable destination and keeps the street model decorative", () => {
  const before = JSON.stringify(data);
  const district = buildDistrict(data);
  assert.deepEqual(
    district
      .map((mesh) => mesh.userData.selectId)
      .filter(Boolean)
      .sort(),
    data.buildings.map((building) => building.id).sort(),
  );
  assert.equal(district.length, data.buildings.length + 1);
  for (const mesh of district) {
    const { position, color } = mesh.geometry.attributes;
    assert.equal(position.count, color.count);
    assert.ok(position.array.every(Number.isFinite));
    const building = data.buildings.find(
      (item) => item.id === mesh.userData.selectId,
    );
    if (building) {
      mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox!;
      assert.equal(bounds.min.y, 0);
      assert.ok(bounds.max.y >= building.displayHeight);
      assert.ok(bounds.max.y <= building.displayHeight + 3);
    } else {
      assert.equal(mesh.userData.category, "streetscape");
      assert.ok(!mesh.userData.selectId);
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  assert.equal(JSON.stringify(data), before);
});

test("district names clear the roof anchor and fit narrow viewports at the edges", () => {
  for (const [x, y] of [
    [10, 12],
    [350, 300],
    [180, 150],
  ]) {
    const candidates = roofLabelPositions([x, y], 116, 22, 360, 312, 1);
    assert.ok(candidates.length > 0);
    for (const [cx, cy] of candidates) {
      assert.ok(cx >= 58 && cx <= 302);
      assert.ok(cy >= 11 && cy <= 301);
      assert.ok(Math.abs(cy - y) >= 26);
    }
  }
});

test("a roof near the top edge gets a short leader above it before a label over its neighbor", () => {
  const [[, y]] = roofLabelPositions([280, 37], 80, 22, 360, 304, 1);
  assert.ok(y < 37 && y >= 15);
});

test("only confirmed PLATEAU landmarks can lead to station diagram exits", () => {
  const links = districtLandmarks.map((place) => {
    const link = stationLink(data, place);
    return [place.id, link?.exit.code, link?.exit.levelId, link?.relationship];
  });
  assert.deepEqual(links, [
    ["hikarie", "B5", "B2", "direct"],
    ["stream", "C2", "B2", "direct"],
    ["mark-city", "A5", "B1", "toward"],
    ["cerulean", undefined, undefined, undefined],
  ]);
  assert.equal(new Set(districtLandmarks.map((place) => place.gmlId)).size, 4);
  assert.equal(
    stationLink({ ...data, exits: [] }, districtLandmarks[0]),
    undefined,
  );
});

test("GSI pale tiles cover the Blender origin with north on negative Z", () => {
  const tiles = districtTiles();
  assert.equal(new Set(tiles.map((t) => t.url)).size, 16);
  const central = tiles.find((t) => t.url.endsWith("/17/116399/51623.png"))!;
  assert.ok(Math.abs(central.x + 74.61) < 0.1);
  assert.ok(Math.abs(central.z + 34.74) < 0.1);
  const east = tiles.find((t) => t.url.endsWith("/17/116400/51623.png"))!;
  const north = tiles.find((t) => t.url.endsWith("/17/116399/51622.png"))!;
  assert.ok(Math.abs(east.x - central.x - central.width) < 1e-6);
  assert.ok(Math.abs(central.z - north.z - central.width) < 1e-6);
});

test("West passage labels separate at phone width on the detailed map", () => {
  const fine = districtTiles("shibuya", 18);
  const center = fine.find((t) => t.url.endsWith("/18/232799/103247.png"))!;
  assert.ok(Math.abs(center.width * 2 - districtTiles()[0].width) < 0.001);
  const first = cityLabelPosition(90, 210, 30, 30, 360, [])!;
  const second = cityLabelPosition(73, 210, 30, 30, 360, [first], 480)!;
  assert.ok(Math.abs(first.y - second.y) >= 34);
  assert.equal(cityLabelPosition(73, 530, 30, 30, 360, [], 480), undefined);
});

test("Mark City and Cerulean Tower pins stay distinct at phone width", () => {
  const first = cityLabelPosition(72, 260, 60, 28, 360, []);
  const second = cityLabelPosition(137, 284, 88, 28, 360, [first!]);
  assert.ok(first && second);
  assert.ok(
    second.y - second.h >= first.y + 4 || first.y - first.h >= second.y + 4,
  );
  const edge = cityLabelPosition(350, 200, 118, 32, 360, []);
  assert.ok(edge && edge.x + 59 <= 360);
});

test("B2 interior decorations belong to the concourse and avoid connector openings", () => {
  const room = data.spaces.find((space) => space.id === b2Interior.spaceId)!;
  assert.equal(room.levelId, "B2");
  const openings = getSpaceOpenings(data, room);
  for (const position of [
    ...b2Interior.columns,
    ...b2Interior.gates,
    ...b2Interior.signs,
    ...b2Interior.tactile,
  ]) {
    assert.ok(
      pointInPolygon(position, room.polygon),
      `Decoration outside concourse: ${position}`,
    );
    assert.ok(
      openings.every((hole) => !pointInPolygon(position, hole)),
      `Decoration in connector opening: ${position}`,
    );
  }
});

test("B2 fixture corners stay on the floor and clear connector openings", () => {
  const room = data.spaces.find((space) => space.id === b2Interior.spaceId)!;
  const holes = getSpaceOpenings(data, room);
  const fixtures = [
    { positions: b2Interior.columns, width: 2.7, depth: 2.7 },
    { positions: b2Interior.gates, width: 1.25, depth: 4.5 },
    { positions: b2Interior.signs, width: 8.5, depth: 0.7 },
    { positions: b2Interior.tactile, width: 6.8, depth: 1.55 },
  ];
  for (const { positions, width, depth } of fixtures) {
    for (const [x, z] of positions) {
      for (const dx of [-width / 2, width / 2]) {
        for (const dz of [-depth / 2, depth / 2]) {
          const corner = [x + dx, z + dz] as const;
          assert.ok(pointInPolygon(corner, room.polygon));
          assert.ok(holes.every((hole) => !pointInPolygon(corner, hole)));
        }
      }
    }
  }
});

import {
  findWalk,
  departureTitle,
  exitOptions,
  walkFrom,
  type Network,
  type Stop,
  filterStops,
} from "../src/lib/mobility";
const waypoints: Network["nodes"] = [
  [0, 0, 0],
  [20, 0, 0],
  [20, 6, 1],
  [20, 6, -1],
  [20, 23, 1],
];
const network: Network = {
  nodes: waypoints,
  lines: [
    ["walk", [0, 1], 0],
    ["steps", [1, 2], 1],
    ["walk", [2, 4], 0],
  ],
  areas: [],
  stops: [],
  date: "2026-01-01",
};
function stop(id: number, kind: Stop["kind"] = "exit"): Stop {
  const [x, z, l] = waypoints[id];
  return {
    id: "node/" + id,
    x,
    z,
    levels: [l],
    kind,
    ref: "B" + id,
    name: "Hachiko",
    ja: "ハチ公口",
    lat: 35,
    lon: 139,
    access: [id],
  };
}
import { gatePreview } from "../src/lib/mobility";
test("preview the two sides of one fare gate without making a continuous path", () => {
  const gate = { ...stop(1, "gate"), access: [1, 2] };
  const start = stop(0, "platform"),
    end = stop(4, "bus");
  const n: Network = {
    ...network,
    nodes: waypoints.map((p, i) => (i === 2 ? waypoints[1] : p)),
    stops: [start, gate, end],
    lines: [
      ["walk", [0, 1], 0],
      ["escalator", [2, 4], 1],
    ],
  };
  assert.equal(findWalk(n, start, end), null);
  const split = gatePreview(n, start, end, false)!;
  assert.equal(split.gate.id, gate.id);
  assert.deepEqual(split.before.path, [0, 1]);
  assert.deepEqual(split.after.path, [2, 4]);
  const entrance = stop(0);
  const platform = stop(4, "platform");
  assert.deepEqual(exitOptions(n, [entrance], platform, false), [
    { exit: entrance, metres: 43, gap: 0, stairs: true, viaGate: true },
  ]);
  assert.deepEqual(exitOptions(n, [entrance], platform, true), []);
  assert.deepEqual(exitOptions(n, [stop(4)], start, false), []);
  assert.equal(gatePreview(n, end, start, false), null);
  assert.equal(gatePreview(n, start, end, true), null);
  assert.equal(gatePreview(n, { ...start, kind: "bus" }, end, false), null);
  assert.equal(
    gatePreview({ ...n, nodes: waypoints }, start, end, false),
    null,
  );
  assert.equal(
    gatePreview(
      { ...n, stops: [{ ...gate, access: [1, 2, 3] }] },
      start,
      end,
      false,
    ),
    null,
  );
  assert.equal(
    gatePreview(
      { ...n, lines: [...n.lines, ["walk", [0, 4], 0]] },
      start,
      end,
      false,
    ),
    null,
  );
});
test("walks follow connected paths with one-way stairs and respect unmapped gaps", () => {
  const walk = findWalk(network, stop(0), stop(4))!;
  assert.deepEqual(walk.path, [0, 1, 2, 4]);
  assert.equal(walk.metres, 43);
  assert.equal(walk.steps, true);
  assert.equal(findWalk(network, stop(4), stop(0)), null);
  assert.equal(findWalk(network, stop(0), stop(3)), null);
  assert.equal(findWalk(network, stop(0), { ...stop(4), access: [] }), null);
  assert.equal(findWalk(network, stop(0), stop(0)), null);
});
test("walk preview splits at crossings and level changes and reverses headings", () => {
  const net: Network = {
    ...network,
    nodes: [
      [0, 0, 0],
      [10, 0, 0],
      [30, 1, 0],
      [36, 1, 0],
      [36, 1, 1],
    ],
    lines: [
      ["walk", [0, 1, 2], 0],
      ["crossing", [2, 3], 0],
      ["lift", [3, 4], 0],
    ],
  };
  const start = stop(0),
    end = { ...stop(4), x: 36, z: 5 };
  const path = findWalk(net, start, end)!;
  assert.deepEqual(
    path.sections.map((s) => [s.kind, s.heading, s.metres, s.path]),
    [
      ["walk", "east", 30, [0, 1, 2]],
      ["crossing", "east", 6, [2, 3]],
      ["lift", "", 0, [3, 4]],
    ],
  );
  assert.deepEqual(path.gaps, [0, 4]);
  const reverse = findWalk(net, end, start)!;
  assert.equal(reverse.sections[0].fromLevel, 1);
  assert.equal(reverse.sections[0].toLevel, 0);
  assert.equal(reverse.sections[1].heading, "west");
  assert.deepEqual(reverse.gaps, [4, 0]);
});
test("one-way escalators stay distinct from stairs and the preview preserves each edge", () => {
  const net: Network = {
    ...network,
    lines: [
      ["walk", [0, 1], 0],
      ["escalator", [1, 2], 1],
      ["walk", [2, 4], 0],
    ],
  };
  const walk = findWalk(net, stop(0), stop(4))!;
  assert.equal(walk.sections[1].kind, "escalator");
  assert.equal(walk.steps, false);
  assert.equal(findWalk(net, stop(4), stop(0)), null);
  assert.deepEqual(
    walk.sections.flatMap((s) => s.path.slice(1)),
    walk.path.slice(1),
  );
});
test("one search from a start reports only reachable destinations, with optional stair exclusion", () => {
  const index = walkFrom(network, stop(0));
  assert.equal(index.distance(stop(0)), null);
  assert.equal(index.distance(stop(3)), null);
  assert.equal(index.distance(stop(1)), 20);
  assert.equal(index.distance(stop(4)), 43);
  assert.deepEqual(index.route(stop(4)), findWalk(network, stop(0), stop(4)));
  assert.equal(walkFrom(network, stop(4)).distance(stop(0)), null);
  assert.equal(walkFrom(network, stop(0), true).distance(stop(4)), null);
  const viaLift: Network = {
    ...network,
    lines: [...network.lines, ["lift", [1, 2], 0]],
  };
  const safer = walkFrom(viaLift, stop(0), true);
  assert.equal(safer.route(stop(4))?.lift, true);
  assert.equal(safer.route(stop(4))?.steps, false);
  const moving: Network = { ...network, lines: [["escalator", [0, 1], 1]] };
  assert.equal(walkFrom(moving, stop(0), true).distance(stop(1)), null);
  assert.equal(
    walkFrom(network, { ...stop(1), access: [] }).distance(stop(4)),
    null,
  );
});
test("exit suggestions distinguish numbered entrances using the line or station name", () => {
  const entry = { ...stop(0), name: "Keiyo Line Entrance", ref: "1" };
  assert.equal(departureTitle(entry), "Exit 1 · Keiyo Line Entrance");
  assert.equal(departureTitle({ ...entry, name: "Exit 1" }), "Exit 1");
  assert.equal(
    departureTitle({ ...entry, name: "Station entrance" }),
    "Exit 1",
  );
  assert.equal(
    departureTitle({ ...entry, name: "Hachiko Exit", ref: "" }),
    "Hachiko Exit",
  );
});

test("exit suggestions run toward the chosen bay and respect one-way paths and stairs", () => {
  const exits = [stop(0), stop(1), stop(2), stop(3)];
  const dest = { ...stop(4, "bus"), z: 26 };
  const options = exitOptions(network, [...exits, dest], dest, false);
  assert.deepEqual(
    options.map((o) => o.exit.id),
    ["node/2", "node/1", "node/0"],
  );
  assert.deepEqual(
    options.map((o) => o.metres),
    [17, 23, 43],
  );
  assert.deepEqual(
    options.map((o) => o.gap),
    [3, 3, 3],
  );
  assert.deepEqual(
    exitOptions(network, exits, dest, true).map((o) => o.exit.id),
    ["node/2"],
  );
  assert.deepEqual(exitOptions(network, [stop(4)], stop(0, "bus"), false), []);
  assert.deepEqual(
    exitOptions(network, exits, { ...dest, access: [] }, false),
    [],
  );
});

test("find exits and buses by full-width code, name or local floor", () => {
  const stops = [stop(1), stop(2, "bus")];
  assert.deepEqual(filterStops(stops, "bus", "Ｂ２", null), [stops[1]]);
  assert.deepEqual(filterStops(stops, "all", "ハチ公", 0), [stops[0]]);
  assert.deepEqual(filterStops(stops, "exit", "hachiko", 1), []);
});

import { defaultLayers, initialLayers, lineLayer } from "../src/lib/layers";
import { transferLayer } from "../src/components/explorer/transferScene";
import type {
  Network as LayerNetwork,
  Walk as LayerWalk,
} from "../src/lib/mobility";

test("the district starts quiet and legacy interior links add to the same scene", () => {
  for (const kind of [
    "walk",
    "rail",
    "steps",
    "crossing",
    "passage",
    "wall",
    "escalator",
    "lift",
  ] as const)
    assert.equal(defaultLayers[lineLayer(kind)], false, kind);
  assert.equal(defaultLayers.route, true);
  assert.equal(defaultLayers.buildings, true);
  assert.equal(initialLayers("underground").underground, true);
  assert.equal(initialLayers("west").west, true);
  assert.equal(initialLayers("west").buildings, true);
  assert.equal(defaultLayers.west, false);
});

test("route, rail, stairs and paths have independent mesh batches and obey level filters", () => {
  const net: LayerNetwork = {
    date: "",
    nodes: [
      [0, 0, 0],
      [8, 0, 0],
      [12, 2, 1],
    ],
    stops: [],
    areas: [],
    lines: [
      ["rail", [0, 1], 0],
      ["walk", [0, 1], 0],
      ["steps", [1, 2], 0],
    ],
  };
  const walk = { path: [0, 1, 2] } as LayerWalk;
  const keys = (level: number | null) =>
    new Set(
      transferLayer(net, level, walk).children.map((c) => c.userData.layer),
    );
  assert.deepEqual(keys(null), new Set(["rail", "walks", "stairs", "route"]));
  assert.deepEqual(keys(1), new Set(["stairs", "route"]));
});

import { streetLayer } from "../src/lib/layers";
import { facadeUV } from "../src/components/explorer/architecture";
import * as T from "three";

test("surface paint and furniture can be isolated from the street bed", () => {
  assert.equal(streetLayer("road"), "streets");
  assert.equal(streetLayer("sidewalk"), "streets");
  assert.equal(streetLayer("crossing"), "paint");
  assert.equal(streetLayer("tactile"), "paint");
  assert.equal(streetLayer("signal"), "furniture");
});
test("facades follow the wall tangent, start at source ground and leave roofs unpatterned", () => {
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 20, 0, 16, 20, 0, 16, 24, 0, 0, 24, 0, 16, 24, 0, 16, 24, 16],
      3,
    ),
  );
  facadeUV(geo, 20);
  assert.deepEqual(
    Array.from(geo.getAttribute("uv").array),
    [0, 0, 1, 0, 1, 0.25, 0, 0, 0, 0, 0, 0],
  );
});

test("a walking route has a fixed screen width and a continuous casing including vertical changes", () => {
  const net: LayerNetwork = {
    date: "",
    nodes: [
      [0, 0, 0],
      [10, 0, 0],
      [10, 0, 1],
    ],
    lines: [],
    stops: [],
    areas: [],
  };
  const lines = transferLayer(net, null, { path: [0, 1, 2] } as LayerWalk)
    .children as T.Mesh[];
  assert.equal(lines.length, 2);
  assert.deepEqual(
    lines.map((l) => l.geometry.getAttribute("instanceStart")?.count),
    [2, 2],
  );
  assert.deepEqual(
    lines.map(
      (l) => (l.material as T.Material & { linewidth: number }).linewidth,
    ),
    [8, 4],
  );
});

import { zoomTarget } from "../src/lib/layers";
test("Shinjuku west bays and the Shibuya west passage have distinct camera targets", () => {
  assert.deepEqual(zoomTarget("street/west"), { street: "west" });
  assert.deepEqual(zoomTarget("west"), { kind: "west", id: undefined });
  assert.deepEqual(zoomTarget("underground/west"), {
    kind: "underground",
    id: "west",
  });
  assert.equal(zoomTarget(""), null);
});

import { interiorShortcut } from "../src/lib/layers";
test("Interior toggles the passage under inspection without changing unrelated layers", () => {
  assert.equal(interiorShortcut(null), "underground");
  assert.equal(interiorShortcut({ kind: "west" }), "west");
  assert.equal(interiorShortcut({ kind: "underground" }), "underground");
});
