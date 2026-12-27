import type { Area } from "./shibuya";
export type Endpoint = { area: Area; stop: Stop };
export function approach(area: Area, endpoint: Endpoint | null) {
  return endpoint?.area === area ? endpoint.stop : null;
}
export function floorFocus(
  width: number,
  height: number,
  context: string,
  level: string,
) {
  return (
    context === "station" &&
    level !== "all" &&
    width < 520 &&
    height > width * 1.2
  );
}
export function networkFrame(points: Point[]) {
  const bounds = [0, 1, 2].map((i) => {
    const values = points.map((p) => p[i]);
    const min = Math.min(...values),
      max = Math.max(...values);
    return { center: (min + max) / 2, size: max - min };
  });
  return {
    x: bounds[0].center,
    z: bounds[1].center,
    level: bounds[2].center,
    levels: bounds[2].size,
    span: Math.hypot(bounds[0].size, bounds[1].size),
  };
}
export const kinds = {
  exit: "Exits",
  bus: "Local bus",
  coach: "Highway bus",
  platform: "Platforms",
  station: "Stations",
  gate: "Gates",
  lift: "Lifts",
  taxi: "Taxi",
  car: "Car",
  bike: "Bike",
} as const;
export type Kind = keyof typeof kinds;
export type Filter = Kind | "all";
export type Stop = {
  id: string;
  kind: Kind;
  name: string;
  ja: string;
  ref: string;
  operator?: string;
  routes?: string;
  dropOff?: boolean;
  plaza?: string;
  terminal?: "busta" | "yaesuA" | "yaesuB";
  destination?: string;
  keywords?: string;
  note?: string;
  guide?: string;
  x: number;
  z: number;
  lat: number;
  lon: number;
  levels: number[];
  signed?: string;
  access: number[];
};
export type Point = [east: number, south: number, level: number];
export type Network = {
  date: string;
  nodes: Point[];
  lines: [WalkKind | "road" | "rail" | "wall" | "passage", number[], number][];
  areas: [
    "platform" | "platformEdge" | "concourse" | "terminal",
    Point[],
    string,
  ][];
  stops: Stop[];
};
export function filterStops(
  stops: Stop[],
  kind: Filter,
  query: string,
  level: number | null,
) {
  const search = query.normalize("NFKC").trim().toLowerCase();
  const bay = /^bay\s+([a-z]?\d+)$/.exec(search)?.[1];
  const track = /^platform\s+(\d+)$/.exec(search)?.[1];
  const terms = search.split(/\s+/);
  return stops.filter((s) => {
    if (kind !== "all" && s.kind !== kind) return false;
    if (level !== null && !s.levels.includes(level)) return false;
    if (track)
      return (
        s.kind === "platform" &&
        s.ref
          .normalize("NFKC")
          .split(";")
          .some((value) => value.match(/\d+$/)?.[0] === track)
      );
    if (bay)
      return (
        (s.kind === "bus" || s.kind === "coach") &&
        s.ref.normalize("NFKC").toLowerCase().split(";").includes(bay)
      );
    const label = [
      s.ref,
      s.destination,
      s.keywords,
      s.name,
      s.ja,
      s.operator,
      s.routes,
      s.note,
      kinds[s.kind],
      s.signed,
      title(s),
    ]
      .join(" ")
      .normalize("NFKC")
      .toLowerCase();
    return terms.every((term) => label.includes(term));
  });
}
export function title(s: Stop) {
  const prefix =
    s.kind === "exit"
      ? "Exit"
      : s.kind === "platform"
        ? "Platform"
        : s.kind === "bus" || s.kind === "coach"
          ? "Bay"
          : "";
  if (s.ref && prefix) return prefix + " " + s.ref.replaceAll(";", " / ");
  return s.name || s.ja || kinds[s.kind];
}
export function departureTitle(s: Stop) {
  const label = title(s);
  if (
    s.kind !== "exit" ||
    !s.name ||
    s.name === "Station entrance" ||
    label === s.name
  )
    return label;
  return label + " · " + s.name;
}
type WalkKind = "walk" | "steps" | "lift" | "crossing" | "escalator";
export type WalkSection = {
  path: number[];
  kind: WalkKind;
  heading: string;
  metres: number;
  fromLevel: number;
  toLevel: number;
};

function sections(net: Network, path: number[], types: WalkKind[]) {
  const result: WalkSection[] = [];
  const compass = [
    "east",
    "southeast",
    "south",
    "southwest",
    "west",
    "northwest",
    "north",
    "northeast",
  ];
  let total = 0,
    rounded = 0;
  types.forEach((kind, i) => {
    const [x, z, fromLevel] = net.nodes[path[i]],
      [u, v, toLevel] = net.nodes[path[i + 1]];
    const length = Math.hypot(u - x, v - z);
    const heading = length
      ? compass[(8 + Math.round((Math.atan2(v - z, u - x) * 4) / Math.PI)) % 8]
      : "";
    const last = result.at(-1);
    // Keep transitions separate from flat stretches even when the bearing is unchanged.
    const slope = Math.sign(toLevel - fromLevel);
    total += length;
    const metres = Math.round(total) - rounded;
    rounded += metres;
    if (
      last &&
      last.kind === kind &&
      last.heading === heading &&
      Math.sign(last.toLevel - last.fromLevel) === slope
    ) {
      last.path.push(path[i + 1]);
      last.metres += metres;
      last.toLevel = toLevel;
    } else
      result.push({
        kind,
        heading,
        metres,
        path: [path[i], path[i + 1]],
        fromLevel,
        toLevel,
      });
  });
  return result;
}

export type Walk = {
  path: number[];
  sections: WalkSection[];
  metres: number;
  steps: boolean;
  lift: boolean;
  gaps: [number, number];
};

// Only traverse shared footway nodes. The nearest approach to a stop can be
// separate from its marker. Report those gaps without drawing connectors.
export function findWalk(net: Network, from: Stop, to: Stop): Walk | null {
  if (from.id === to.id || !from.access.length || !to.access.length)
    return null;
  return walkFrom(net, from).route(to);
}

// Compute one shortest-path tree per origin. Searching and switching
// destinations can then reuse it without traversing the district again.
export function walkFrom(net: Network, from: Stop, avoidStairs = false) {
  return walkTree(net, from, avoidStairs, false);
}

export type ExitOption = {
  exit: Stop;
  metres: number;
  gap: number;
  stairs: boolean;
};

// Search backwards once from the destination, reversing directed edges too.
// The displayed trip is always recalculated forwards from the chosen exit.
export function exitOptions(
  net: Network,
  stops: Stop[],
  target: Stop,
  avoidStairs: boolean,
): ExitOption[] {
  if (!target.access.length) return [];
  const tree = walkTree(net, target, avoidStairs, true);
  const options: ExitOption[] = [];
  for (const exit of stops) {
    if (
      exit.kind !== "exit" ||
      (!exit.ref && (!exit.name || exit.name === "Station entrance")) ||
      exit.id === "node/1681588685" ||
      exit.id === "node/12336491231"
    )
      continue;
    const route = tree.route(exit);
    if (route)
      options.push({
        exit,
        metres: route.metres,
        gap: route.gaps[0] + route.gaps[1],
        stairs:
          route.steps || route.sections.some((s) => s.kind === "escalator"),
      });
  }
  return options.sort((a, b) => a.metres + a.gap - (b.metres + b.gap));
}

function walkTree(
  net: Network,
  from: Stop,
  avoidStairs: boolean,
  reverse: boolean,
) {
  const links = new Map<number, Array<[number, number, WalkKind]>>();
  function add(i: number, j: number, kind: WalkKind) {
    const [x, z, l] = net.nodes[i],
      [a, b, h] = net.nodes[j];
    const list = links.get(i) ?? [];
    list.push([j, Math.hypot(a - x, b - z) + Math.abs(l - h) * 4, kind]);
    links.set(i, list);
  }
  for (const [kind, ids, dir] of net.lines) {
    if (avoidStairs && (kind === "steps" || kind === "escalator")) continue;
    if (
      kind === "road" ||
      kind === "rail" ||
      kind === "wall" ||
      kind === "passage"
    )
      continue;
    const direction = reverse ? -dir : dir;
    for (let i = 1; i < ids.length; i++) {
      if (direction >= 0) add(ids[i - 1], ids[i], kind);
      if (direction <= 0) add(ids[i], ids[i - 1], kind);
    }
  }
  const distance = new Map<number, number>();
  const horizontal = new Map<number, number>();
  const before = new Map<number, [number, WalkKind]>();
  const queue = new Set<number>();
  for (const id of from.access) {
    distance.set(id, 0);
    horizontal.set(id, 0);
    queue.add(id);
  }
  while (queue.size) {
    let best = -1,
      cost = Infinity;
    queue.forEach((i) => {
      const d = distance.get(i)!;
      if (d < cost) {
        cost = d;
        best = i;
      }
    });
    queue.delete(best);
    for (const [next, length, kind] of links.get(best) ?? []) {
      if (cost + length >= (distance.get(next) ?? Infinity)) continue;
      distance.set(next, cost + length);
      const [x, z] = net.nodes[best],
        [u, v] = net.nodes[next];
      horizontal.set(next, horizontal.get(best)! + Math.hypot(u - x, v - z));
      before.set(next, [best, kind]);
      queue.add(next);
    }
  }
  function closest(to: Stop) {
    if (from.id === to.id) return null;
    let end: number | null = null,
      cost = Infinity;
    for (const i of to.access) {
      const d = distance.get(i);
      if (d !== undefined && d < cost) {
        end = i;
        cost = d;
      }
    }
    return end !== null && before.has(end) ? end : null;
  }
  return {
    distance(to: Stop) {
      const end = closest(to);
      return end === null ? null : Math.round(horizontal.get(end)!);
    },
    route(to: Stop): Walk | null {
      const end = closest(to);
      if (end === null) return null;
      let best = end;
      const path = [best];
      const types: WalkKind[] = [];
      let steps = false,
        lift = false;
      while (before.has(best)) {
        const [prev, kind] = before.get(best)!;
        types.push(kind);
        steps ||= kind === "steps";
        lift ||= kind === "lift";
        path.push(prev);
        best = prev;
      }
      path.reverse();
      const gap = (id: number, s: Stop) =>
        Math.round(Math.hypot(s.x - net.nodes[id][0], s.z - net.nodes[id][1]));
      return {
        path,
        sections: sections(net, path, types.reverse()),
        metres: Math.round(horizontal.get(end)!),
        steps,
        lift,
        gaps: [gap(path[0], from), gap(path[path.length - 1], to)],
      };
    },
  };
}
