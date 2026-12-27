import type { Stop } from "./mobility";
import type { Area } from "./shibuya";

// Camera targets only. These do not identify the boarding position.
export const streetViews = [
  { id: "east", label: "East bays", x: 50, z: -142, y: 17, span: 78 },
  { id: "meiji", label: "Meiji-dori", x: 123, z: -74, y: 17, span: 84 },
  { id: "north", label: "B2 / B3 exits", x: 69, z: -205, y: 17, span: 94 },
  { id: "miyashita", label: "Bays 71 / 72", x: 56, z: -236, y: 17, span: 70 },
  { id: "crossing", label: "Scramble", x: -91, z: -166, y: 16, span: 162 },
  {
    id: "plaza-north",
    label: "West plaza N",
    x: -118,
    z: -96,
    y: 16,
    span: 98,
  },
  {
    id: "plaza-south",
    label: "West plaza S",
    x: -110,
    z: -24,
    y: 16,
    span: 92,
  },
];
export type StreetView = (typeof streetViews)[number];
type Label = { x: number; y: number; w: number };
// Keep the pin on its original street coordinate. When the compact label
// would collide, try the space just above or below it with a leader line.
export function streetLabel(
  x: number,
  y: number,
  w: number,
  width: number,
  height: number,
  placed: Label[],
) {
  if (x < 0 || x > width || y < 0 || y > height) return null;
  for (const offset of [0, -32, 32]) {
    const top = y + offset;
    if (x < w / 2 || x > width - w / 2 || top < 13 || top > height - 13)
      continue;
    if (
      !placed.some(
        (o) =>
          Math.abs(x - o.x) < (o.w + w) / 2 + 3 && Math.abs(top - o.y) < 25,
      )
    )
      return { x, y: top, w };
  }
  return null;
}
export const districtStreets: Record<Area, StreetView[]> = {
  shibuya: streetViews,
  tokyo: [
    { id: "yaesu", label: "Yaesu JR bays", x: 100, y: 3.5, z: 163, span: 123 },
    {
      id: "yaesu-south",
      label: "Yaesu South",
      x: 139,
      y: 3.5,
      z: 215,
      span: 83,
    },
    {
      id: "yaesu-north",
      label: "Yaesu North",
      x: 261,
      y: 3.5,
      z: -52,
      span: 117,
    },
    {
      id: "maru-south",
      label: "Marunouchi South",
      x: -196,
      y: 3.5,
      z: 30,
      span: 140,
    },
    {
      id: "maru-north",
      label: "Marunouchi North",
      x: -166,
      y: 3.5,
      z: -127,
      span: 134,
    },
  ],
  shinjuku: [
    { id: "east", label: "East plaza", x: 91, y: 37, z: -142, span: 99 },
    {
      id: "north-east",
      label: "P / R exits",
      x: 97,
      y: 37,
      z: -235,
      span: 117,
    },
    {
      id: "east-crossing",
      label: "A5 / B6 exits",
      x: 216,
      y: 37,
      z: -230,
      span: 130,
    },
    { id: "west", label: "West bays", x: -181, y: 37, z: -98, span: 134 },
    {
      id: "north-west",
      label: "West loop",
      x: -181,
      y: 37,
      z: -238,
      span: 109,
    },
  ],
};

function onStreet(s: Stop) {
  return (
    !!s.ref &&
    ["bus", "exit", "coach"].includes(s.kind) &&
    (!s.levels.length || s.levels.includes(0))
  );
}
export function streetPins(
  view: StreetView,
  stops: Stop[],
  selected: Stop | null,
) {
  return stops
    .filter(
      (s) =>
        onStreet(s) &&
        (!view.id.startsWith("plaza-") ||
          streetViewFor("shibuya", s) === view) &&
        Math.hypot(s.x - view.x, s.z - view.z) <= view.span * 0.8,
    )
    .sort(
      (a, b) => Number(b.id === selected?.id) - Number(a.id === selected?.id),
    );
}
export function streetViewFor(area: Area, stop: Stop | null) {
  if (!stop || !onStreet(stop)) return;
  if (area !== "shibuya") {
    const distance = (v: StreetView) => Math.hypot(stop.x - v.x, stop.z - v.z);
    return districtStreets[area]
      .filter((v) => distance(v) < v.span * 0.44)
      .sort((a, b) => distance(a) - distance(b))[0];
  }
  if (
    stop.kind === "exit" &&
    ["B2", "B3"].includes(stop.ref) &&
    Math.hypot(stop.x - 69, stop.z + 205) < 40
  )
    return streetViews.find((v) => v.id === "north");
  if (stop.kind !== "bus") return;
  if (/^渋谷駅(ハチ公口)?$/.test(stop.ja)) {
    const plaza = streetViews.find(
      (v) =>
        v.id ===
        (["0", "1", "2", "3", "21", "22", "23", "29", "30"].includes(stop.ref)
          ? "plaza-north"
          : "plaza-south"),
    );
    if (
      plaza &&
      Math.hypot(stop.x - plaza.x, stop.z - plaza.z) < plaza.span / 2
    )
      return plaza;
  }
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
