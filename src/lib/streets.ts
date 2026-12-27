import type { Stop } from "./mobility";
import type { Area } from "./shibuya";

// Camera targets only. These do not identify the boarding position.
export const streetViews = [
  { id: "east", label: "East bays", x: 50, z: -142, y: 17, span: 78 },
  { id: "meiji", label: "Meiji-dori", x: 123, z: -74, y: 17, span: 84 },
  { id: "north", label: "B2 / B3 exits", x: 69, z: -205, y: 17, span: 94 },
  { id: "miyashita", label: "Bays 71 / 72", x: 56, z: -236, y: 17, span: 70 },
  { id: "crossing", label: "Scramble", x: -91, z: -166, y: 16, span: 162 },
];
export type StreetView = (typeof streetViews)[number];
export function streetPins(
  view: StreetView,
  stops: Stop[],
  selected: Stop | null,
) {
  return stops
    .filter(
      (s) =>
        (s.kind === "bus" || s.kind === "exit") &&
        s.ref &&
        (!s.levels.length || s.levels.includes(0)) &&
        Math.hypot(s.x - view.x, s.z - view.z) <= view.span * 0.8,
    )
    .sort(
      (a, b) => Number(b.id === selected?.id) - Number(a.id === selected?.id),
    );
}
export function streetViewFor(area: Area, stop: Stop | null) {
  if (area !== "shibuya" || stop?.kind !== "bus") return;
  const view = streetViews.find(
    (v) =>
      v.id ===
      (
        {
          "56": "east",
          "58": "east",
          "52": "meiji",
          "53": "meiji",
          "71": "miyashita",
          "72": "miyashita",
        } as Record<string, string>
      )[stop.ref],
  );
  if (view && Math.hypot(stop.x - view.x, stop.z - view.z) < view.span / 2)
    return view;
}
