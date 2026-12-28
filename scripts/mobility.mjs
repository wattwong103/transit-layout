// Keep OSM-derived data in a separate downloadable database (ODbL).
const rad = Math.PI / 180;
const round = (n) => Math.round(n * 100) / 100;
export const formatVersion = 9;
const isWalkable = (kind) =>
  ["walk", "steps", "crossing", "escalator"].includes(kind);
function levels(t) {
  return (t.level || "")
    .split(";")
    .filter(Boolean)
    .map(Number)
    .filter(Number.isFinite);
}
function category(t) {
  if (t.railway === "platform") return "platform";
  if (["subway_entrance", "train_station_entrance"].includes(t.railway))
    return "exit";
  if (
    t.highway === "bus_stop" ||
    t.amenity === "bus_station" ||
    (t.bus === "yes" && t.public_transport === "platform")
  ) {
    const text = [t.name, t["name:en"], t.operator, t.alt_name].join(" ");
    return /バスタ新宿|バスターミナル東京八重洲|渋谷マークシティ|東京駅八重洲南口|高速バス|Expressway|Kajibashi Bus Terminal|ジェイアールバス関東|Intercity Buses/i.test(
      text,
    )
      ? "coach"
      : "bus";
  }
  if (t.public_transport === "station" || t.railway === "station")
    return "station";
  if (t.barrier === "turnstile" || t.barrier === "ticket_validator")
    return "gate";
  if (t.highway === "elevator") return "lift";
  if (t.amenity === "taxi") return "taxi";
  if (t.amenity === "bicycle_parking") return "bike";
  if (["parking", "parking_entrance", "car_rental"].includes(t.amenity))
    return "car";
}
const same = (a, b) => a.lat === b.lat && a.lon === b.lon;
function outlines(e) {
  if (e.type === "node") return [[e]];
  if (e.geometry) return [e.geometry];
  // Platform multipolygons can be split across several outer ways.
  const parts = (e.members || [])
    .filter((m) => m.role === "outer" && m.geometry?.length)
    .map((m) => m.geometry.slice());
  const loops = [];
  while (parts.length) {
    const ring = parts.pop();
    while (!same(ring[0], ring.at(-1))) {
      const end = ring.at(-1);
      const i = parts.findIndex((p) => same(p[0], end) || same(p.at(-1), end));
      if (i < 0) break;
      const [next] = parts.splice(i, 1);
      if (!same(next[0], end)) next.reverse();
      ring.push(...next.slice(1));
    }
    loops.push(ring);
  }
  return loops;
}
function closed(t = {}) {
  return (
    ["private", "no"].includes(t.access) ||
    t.foot === "no" ||
    /閉鎖|工事中|廃止|休止|\bclosed\b/i.test(
      [t.ref, t.name, t["name:en"]].join(" "),
    )
  );
}
function lineType(t) {
  if (["rail", "subway", "light_rail"].includes(t.railway)) return "rail";
  if (t.indoor === "wall") return "wall";
  if (
    ["footway", "path", "steps", "pedestrian", "corridor"].includes(
      t.highway,
    ) &&
    t.area !== "yes"
  ) {
    if (
      closed(t) ||
      ["customers", "permit"].includes(t.foot || t.access) ||
      (t.conveying && !["no", "forward", "backward"].includes(t.conveying)) ||
      t.access === "ticket"
    )
      return "passage";
    if (t.highway === "steps")
      return ["forward", "backward"].includes(t.conveying)
        ? "escalator"
        : "steps";
    return t.footway === "crossing" ? "crossing" : "walk";
  }
  if (
    /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street)(_link)?$/.test(
      t.highway,
    )
  )
    return "road";
}

// Some station stairs carry only one landing level. Use a second level
// only when unambiguous paths at both ends agree with the tagged incline.
// Never infer a floor from layer, proximity or an untagged surface path.
function stairLevels(elements) {
  const landings = new Map();
  for (const e of elements) {
    if (e.type !== "way" || lineType(e.tags ?? {}) !== "walk") continue;
    const lv = levels(e.tags);
    if (lv.length !== 1) continue;
    for (const id of e.nodes) {
      if (!landings.has(id)) landings.set(id, lv[0]);
      else if (landings.get(id) !== lv[0]) landings.set(id, null);
    }
  }
  return (e, lv) => {
    if (lv.length !== 1 || e.tags.highway !== "steps") return lv;
    const a = landings.get(e.nodes[0]),
      b = landings.get(e.nodes.at(-1));
    if (a == null || b == null || a === b || (a !== lv[0] && b !== lv[0]))
      return lv;
    return e.tags.incline === (b > a ? "up" : "down") ? [a, b] : lv;
  };
}

function carUse(e, ways) {
  const t = e.tags;
  const restricted = (tags) =>
    [tags.access, tags.vehicle, tags.motor_vehicle, tags.motorcar].some(
      (v) => v && !["yes", "public", "permissive", "designated"].includes(v),
    );
  if (restricted(t)) return "restricted";
  if (t.amenity === "car_rental") return "rental";
  if (t.amenity === "parking") return "parking";
  if (t.entrance === "exit" || /出庫口|exit only/i.test(t.name)) return "exit";
  if (e.type !== "node") return "unknown";
  const links = ways.filter((w) => w.nodes.includes(e.id));
  const drives = links.filter((w) => lineType(w.tags) === "road");
  if (!drives.length && links.some((w) => isWalkable(lineType(w.tags))))
    return "pedestrian";
  if (drives.some((w) => restricted(w.tags))) return "restricted";
  if (/入庫口/.test(t.name)) return "entry";
  // Classify a ramp only at the sole endpoint of a one-way service road.
  const w = drives[0];
  if (
    drives.length !== 1 ||
    w.tags.highway !== "service" ||
    !["yes", "-1"].includes(w.tags.oneway)
  )
    return "unknown";
  const reverse = w.tags.oneway === "-1";
  if (w.nodes[0] === e.id) return reverse ? "entry" : "exit";
  if (w.nodes.at(-1) === e.id) return reverse ? "exit" : "entry";
  return "unknown";
}

export function compile(osm, origin) {
  const roads = osm.elements.filter((e) => e.type === "way" && e.tags?.highway);
  const landings = stairLevels(osm.elements);
  const scale = 6378137 * Math.cos(origin.lat * rad);
  const north = Math.asinh(Math.tan(origin.lat * rad));
  const local = ({ lat, lon }, l = 0) => [
    round((lon - origin.lon) * rad * scale),
    round((north - Math.asinh(Math.tan(lat * rad))) * scale),
    l,
  ];
  const nodes = [],
    lines = [],
    areas = [],
    stops = [],
    plazas = [],
    footprints = new Map(),
    access = new Map(),
    byId = new Map();
  const gates = new Set(
    osm.elements
      .filter((e) => e.type === "node" && category(e.tags || {}) === "gate")
      .map((e) => e.id),
  );
  const blocked = new Set(
    osm.elements
      .filter((e) => e.type === "node" && closed(e.tags))
      .map((e) => e.id),
  );
  function node(id, pt, l, walk) {
    const key = id + "/" + l;
    if (!byId.has(key)) byId.set(key, nodes.push(local(pt, l)) - 1);
    const i = byId.get(key);
    if (walk && !gates.has(id)) {
      if (!access.has(id)) access.set(id, new Set());
      access.get(id).add(i);
    }
    return i;
  }
  // A gate can be a trip endpoint from either side. Give each approach
  // its own graph node so a route cannot pass through the barrier.
  function endpoint(id, index) {
    if (!gates.has(id)) return index;
    const side = nodes.push(nodes[index]) - 1;
    if (!access.has(id)) access.set(id, new Set());
    access.get(id).add(side);
    return side;
  }
  for (const e of osm.elements) {
    const t = e.tags || {},
      lv = levels(t);
    const kind = category(t);
    if (e.type === "way" && e.geometry) {
      const type = lineType(t);
      if (type) {
        const dir =
          t.conveying === "backward" ||
          t["oneway:foot"] === "-1" ||
          t.oneway === "-1"
            ? -1
            : t.conveying === "forward" ||
                t["oneway:foot"] === "yes" ||
                t.oneway === "yes"
              ? 1
              : 0;
        const floors =
          type === "steps" || type === "escalator" ? landings(e, lv) : lv;
        const start = floors[0] ?? 0,
          end = floors.at(-1) ?? start;
        const ids = e.nodes.map((id, i) =>
          node(
            id,
            e.geometry[i],
            round(start + ((end - start) * i) / (e.nodes.length - 1)),
            isWalkable(type),
          ),
        );
        for (let i = 1; i < ids.length; i++) {
          const a = nodes[ids[i - 1]],
            b = nodes[ids[i]];
          if ([a, b].some(([x, z]) => Math.abs(x) > 590 || Math.abs(z) > 590))
            continue;
          const gated = blocked.has(e.nodes[i - 1]) || blocked.has(e.nodes[i]);
          const walkable = isWalkable(type);
          const pair =
            walkable && !gated
              ? [
                  endpoint(e.nodes[i - 1], ids[i - 1]),
                  endpoint(e.nodes[i], ids[i]),
                ]
              : [ids[i - 1], ids[i]];
          lines.push([gated && walkable ? "passage" : type, pair, dir]);
        }
      }
    }
    if (closed(t) || t["name:en"] === "Club AGEHA bus stop") continue;
    const area =
      kind === "platform"
        ? "platform"
        : t.amenity === "bus_station"
          ? "terminal"
          : t.indoor === "area" ||
              t.indoor === "corridor" ||
              (t.highway === "pedestrian" && t.area === "yes")
            ? "concourse"
            : null;
    if (!area && !kind) continue;
    const loops = outlines(e);
    if (
      e.type === "way" &&
      t.highway === "pedestrian" &&
      t.area === "yes" &&
      (!t.access || ["yes", "public", "permissive"].includes(t.access)) &&
      (!t.foot || ["yes", "designated", "permissive"].includes(t.foot)) &&
      (!t.level || lv.length === 1) &&
      !t.indoor &&
      !t.bridge &&
      !t.tunnel &&
      e.nodes.length >= 4 &&
      e.nodes[0] === e.nodes.at(-1)
    ) {
      plazas.push({
        id: "way/" + e.id,
        boundary: e.nodes,
        ring: e.geometry.map((p) => local(p)),
        level: lv[0] ?? 0,
      });
    }
    if (area)
      for (const ring of loops) {
        if (ring.length >= 4 && same(ring[0], ring.at(-1)))
          areas.push([
            area,
            ring.slice(0, -1).map((p) => local(p, lv[0])),
            e.type + "/" + e.id,
          ]);
        else if (area === "platform" && ring.length >= 2)
          areas.push([
            "platformEdge",
            ring.map((p) => local(p, lv[0])),
            e.type + "/" + e.id,
          ]);
      }
    const pts = loops.flat();
    if (!kind || !pts.length) continue;
    const lat = pts.reduce((n, p) => n + p.lat, 0) / pts.length,
      lon = pts.reduce((n, p) => n + p.lon, 0) / pts.length;
    const [x, z] = local({ lat, lon });
    if (Math.abs(x) > 550 || Math.abs(z) > 560) continue;
    if (kind === "platform" && lv.length)
      footprints.set(
        e.type + "/" + e.id,
        loops
          .filter((r) => r.length >= 4 && same(r[0], r.at(-1)))
          .map((r) => r.map((p) => local(p))),
      );
    const fallback = {
      car:
        t.amenity === "car_rental"
          ? "Car rental"
          : t.amenity === "parking_entrance"
            ? "Parking entrance"
            : "Parking",
      lift: "Lift",
      gate: "Ticket gate",
      bike: "Bike parking",
      taxi: "Taxi stand",
      platform: "Rail platform",
      exit: "Station entrance",
      bus: "Bus stop",
    };
    stops.push({
      id: e.type + "/" + e.id,
      kind,
      x,
      z,
      carUse: kind === "car" ? carUse(e, roads) : undefined,
      lat: +lat.toFixed(7),
      lon: +lon.toFixed(7),
      levels: lv,
      signed: t["level:ref"],
      name: t["name:en"] || t.name || fallback[kind] || kind,
      ja: t["name:ja"] || t.name || "",
      ref: t.local_ref || t.ref || "",
      operator: t["operator:en"] || t.operator || t["network:en"] || t.network,
      routes: t.route_ref,
      dropOff:
        ((kind === "bus" || kind === "coach") &&
          ([t.note, t.description, t.name].some((value) =>
            /^降車[専專]用$/.test(value),
          ) ||
            /drop[ -]off point/i.test(t["name:en"]))) ||
        undefined,
      access: [],
    });
  }
  const walkNodes = Array.from(
    new Set(
      lines.filter(([kind]) => isWalkable(kind)).flatMap((line) => line[1]),
    ),
  );
  const sidewalks = new Set(
    lines.filter(([kind]) => kind === "walk").flatMap((line) => line[1]),
  );
  function inside(x, z, ring) {
    let inRing = false;
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = ring[i - 1],
        [u, v] = ring[i];
      if (b > z !== v > z && x < a + ((u - a) * (z - b)) / (v - b))
        inRing = !inRing;
    }
    return inRing;
  }
  for (const s of stops) {
    // The Busta taxi rank is on the arrivals deck. An unlevelled marker
    // here must not pick up paths on the ground or the rail platforms.
    if (
      s.kind === "taxi" &&
      s.id === "node/3996889220" &&
      s.ja === "バスタ新宿" &&
      !s.levels.length
    )
      continue;
    const direct = s.id.startsWith("node/")
      ? Array.from(access.get(Number(s.id.slice(5))) || [])
      : [];
    if (s.kind === "lift") {
      direct.sort((a, b) => nodes[a][2] - nodes[b][2]);
      for (let i = 1; i < direct.length; i++)
        if (
          [direct[i - 1], direct[i]].every((j) =>
            s.levels.includes(nodes[j][2]),
          )
        )
          lines.push(["lift", [direct[i - 1], direct[i]], 0]);
    }
    if (!s.levels.length)
      s.levels = Array.from(new Set(direct.map((i) => nodes[i][2])));
    s.access = direct.filter((i) => s.levels.includes(nodes[i][2]));
    const rings = footprints.get(s.id);
    if (rings)
      s.access = walkNodes.filter((i) => {
        const [x, z, l] = nodes[i];
        return s.levels.includes(l) && rings.some((r) => inside(x, z, r));
      });
    if (
      s.access.length ||
      s.kind === "platform" ||
      s.kind === "gate" ||
      s.kind === "lift" ||
      s.kind === "station"
    )
      continue;
    // Limit approximate approaches to nearby surface markers or known levels.
    let closest = 12,
      match;
    for (const line of lines) {
      const [kind, [i, j]] = line;
      if (kind !== "walk") continue;
      const [x, z, l] = nodes[i],
        [u, v, h] = nodes[j];
      if (l !== h || (s.levels.length ? !s.levels.includes(l) : l !== 0))
        continue;
      const dx = u - x,
        dz = v - z;
      const t = Math.max(
        0,
        Math.min(1, ((s.x - x) * dx + (s.z - z) * dz) / (dx * dx + dz * dz)),
      );
      const point = [round(x + dx * t), round(z + dz * t), l];
      const d = Math.hypot(point[0] - s.x, point[1] - s.z);
      if (d < closest) {
        closest = d;
        match = { line, t, point };
      }
    }
    if (match) {
      const { line, t, point } = match;
      const [kind, [i, j], direction] = line;
      if (t === 0 || t === 1) s.access = [t === 0 ? i : j];
      else {
        const mid = nodes.push(point) - 1;
        s.access = [mid];
        line[1] = [i, mid];
        lines.push([kind, [mid, j], direction]);
      }
    } else if (
      (s.kind === "bus" || s.kind === "coach") &&
      s.id.startsWith("node/")
    ) {
      // A bay can lie deep inside a pedestrian square. Stop at a sidewalk
      // node shared with its boundary. Never draw an edge across the square.
      let distance = Infinity;
      for (const plaza of plazas) {
        if (
          s.levels.length ? !s.levels.includes(plaza.level) : plaza.level !== 0
        )
          continue;
        if (!inside(s.x, s.z, plaza.ring)) continue;
        for (const id of plaza.boundary) {
          const i = byId.get(id + "/" + plaza.level);
          if (!sidewalks.has(i) || gates.has(id) || blocked.has(id)) continue;
          const d = Math.hypot(s.x - nodes[i][0], s.z - nodes[i][1]);
          if (d < distance) {
            distance = d;
            s.access = [i];
            s.plaza = plaza.id;
          }
        }
      }
    }
  }
  stops.sort(
    (a, b) =>
      Number(!a.ref) - Number(!b.ref) ||
      a.ref.localeCompare(b.ref, "en", { numeric: true }) ||
      Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z),
  );
  return {
    formatVersion,
    date: osm.osm3s.timestamp_osm_base.slice(0, 10),
    source:
      "© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright",
    origin,
    nodes,
    lines,
    areas,
    stops,
  };
}
