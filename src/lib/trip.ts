import districts from "../data/districts.json";
import type { Area } from "./shibuya";
import type { Endpoint, Stop } from "./mobility";

type StopKey = { area: Area; id: string; kind: string; ref: string };
const key = ({ area, stop }: Endpoint) =>
  [area, stop.id, stop.kind, stop.ref].join("/");

export function tripHash(
  to: Endpoint,
  from: Endpoint | null,
  avoidStairs: boolean,
) {
  const params = new URLSearchParams({ to: key(to) });
  if (from) params.set("from", key(from));
  if (avoidStairs) params.set("stairs", "skip");
  return "#trip?" + params;
}

function parseKey(value: string | null): StopKey | null {
  const match =
    /^([a-z]+)\/((?:node|way|relation)\/[1-9]\d*)\/([a-z]+)\/(.*)$/.exec(
      value ?? "",
    );
  if (!match || !Object.hasOwn(districts, match[1])) return null;
  return {
    area: match[1] as Area,
    id: match[2],
    kind: match[3],
    ref: match[4],
  };
}

export function readTrip(hash: string) {
  if (!hash.startsWith("#trip?")) return null;
  const params = new URLSearchParams(hash.slice(6));
  for (const name of Array.from(params.keys()))
    if (
      !["from", "to", "stairs"].includes(name) ||
      params.getAll(name).length !== 1
    )
      return null;
  const to = parseKey(params.get("to")),
    from = parseKey(params.get("from"));
  if (
    !to ||
    (params.has("from") && !from) ||
    (from?.area === to.area && from.id === to.id)
  )
    return null;
  if (params.has("stairs") && params.get("stairs") !== "skip") return null;
  return { to, from, avoidStairs: params.has("stairs") };
}

// OSM identifiers survive graph reindexing. Reject missing and renumbered
// stops instead of choosing another pin with a similar name or number.
export function resolveStop(key: StopKey, stops: Stop[]): Endpoint | null {
  const stop = stops.find(
    (s) => s.id === key.id && s.kind === key.kind && s.ref === key.ref,
  );
  return stop ? { area: key.area, stop } : null;
}
