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
  lines: [
    "walk" | "steps" | "lift" | "road" | "rail" | "wall" | "passage",
    number[],
    number,
  ][];
  areas: ["platform" | "concourse" | "terminal", Point[]][];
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
  const terms = search.split(/\s+/);
  return stops.filter((s) => {
    if (kind !== "all" && s.kind !== kind) return false;
    if (level !== null && !s.levels.includes(level)) return false;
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
export type Walk = {
  path: number[];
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
  const links = new Map<number, Array<[number, number, string]>>();
  function add(i: number, j: number, kind: string) {
    const [x, z, l] = net.nodes[i],
      [a, b, h] = net.nodes[j];
    const list = links.get(i) ?? [];
    list.push([j, Math.hypot(a - x, b - z) + Math.abs(l - h) * 4, kind]);
    links.set(i, list);
  }
  for (const [kind, ids, dir] of net.lines) {
    if (kind !== "walk" && kind !== "steps" && kind !== "lift") continue;
    for (let i = 1; i < ids.length; i++) {
      if (dir >= 0) add(ids[i - 1], ids[i], kind);
      if (dir <= 0) add(ids[i], ids[i - 1], kind);
    }
  }
  const distance = new Map<number, number>();
  const before = new Map<number, [number, string]>();
  const queue = new Set<number>();
  for (const id of from.access) {
    distance.set(id, 0);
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
    if (to.access.includes(best)) {
      const path = [best];
      let steps = false,
        lift = false,
        metres = 0;
      while (before.has(best)) {
        const [prev, kind] = before.get(best)!;
        const [x, z] = net.nodes[best],
          [a, b] = net.nodes[prev];
        metres += Math.hypot(x - a, z - b);
        steps ||= kind === "steps";
        lift ||= kind === "lift";
        path.push(prev);
        best = prev;
      }
      if (path.length < 2) return null;
      path.reverse();
      const gap = (id: number, s: Stop) =>
        Math.round(Math.hypot(s.x - net.nodes[id][0], s.z - net.nodes[id][1]));
      return {
        path,
        metres: Math.round(metres),
        steps,
        lift,
        gaps: [gap(path[0], from), gap(path[path.length - 1], to)],
      };
    }
    for (const [next, length, kind] of links.get(best) ?? []) {
      if (cost + length >= (distance.get(next) ?? Infinity)) continue;
      distance.set(next, cost + length);
      before.set(next, [best, kind]);
      queue.add(next);
    }
  }
  return null;
}
