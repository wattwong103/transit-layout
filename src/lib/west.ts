import type { Area } from "./shibuya";

// Labels describe the mesh. The facility archive contains no floor names.
export const passageParts = [
  {
    id: "room_3975db54-9a56-4ce7-afce-b35f027b0b1d",
    name: "East stairs",
    detail: "Three flights · 7.8 m rise",
    color: "#b8583c",
  },
  {
    id: "room_e0689409-f75a-4a24-a467-ce69623db041",
    name: "Main passage",
    detail: "Level corridor · south branch",
    color: "#d4ad64",
  },
  {
    id: "room_2819cbae-8dca-42a8-8dac-b9c8f7cdf795",
    name: "West slope",
    detail: "Inclined floor · 2.1 m rise",
    color: "#348079",
  },
  {
    id: "room_49f77b99-b32f-40b8-8e8b-c2a94fc111fb",
    name: "West landing",
    detail: "Level floor · west end",
    color: "#4a6386",
  },
];
export type WestMode = "inside" | "outside" | "locate";
export const undergroundHash = (area: Area) =>
  area === "shibuya" ? "#underground" : "#" + area + "-underground";
// These are camera centres in the local Shibuya frame, not exit locations.
export const concourseParts = [
  {
    id: "dogenzaka",
    x: -216,
    z: -145,
    span: 134,
    name: "Dogenzaka",
    detail: "Western corridor · 道玄坂",
    color: "#b8583c",
  },
  {
    id: "west",
    x: -104,
    z: -127,
    span: 114,
    name: "Hachiko side",
    detail: "West hall · ハチ公方面",
    color: "#996320",
  },
  {
    id: "central",
    x: -10,
    z: -148,
    span: 110,
    name: "Central link",
    detail: "East–west passage",
    color: "#348079",
  },
  {
    id: "east",
    x: 79,
    z: -115,
    span: 149,
    name: "Miyamasuzaka",
    detail: "East hall · 宮益坂方面",
    color: "#4a6386",
  },
  {
    id: "north",
    x: 74,
    z: -264,
    span: 178,
    name: "North passage",
    detail: "Toward Miyashita Park",
    color: "#804764",
  },
];
export const undergroundViews: Record<Area, typeof concourseParts> = {
  shibuya: concourseParts,
  tokyo: [
    {
      id: "north",
      x: 152,
      z: -126,
      span: 167,
      name: "Northern approach",
      detail: "Yaesu side · north",
      color: "#b8583c",
    },
    {
      id: "east",
      x: 224,
      z: -22,
      span: 160,
      name: "Eastern stairs",
      detail: "North-east entrances",
      color: "#996320",
    },
    {
      id: "central",
      x: 143,
      z: 74,
      span: 195,
      name: "Central hall",
      detail: "B1 passage network",
      color: "#348079",
    },
    {
      id: "south",
      x: 107,
      z: 223,
      span: 188,
      name: "Southern corridor",
      detail: "South end of the model",
      color: "#4a6386",
    },
    {
      id: "branch",
      x: 335,
      z: 164,
      span: 196,
      name: "East branch",
      detail: "Passage toward the east",
      color: "#804764",
    },
  ],
  shinjuku: [
    {
      id: "west",
      x: -148,
      z: -311,
      span: 185,
      name: "West hall",
      detail: "West side of the model",
      color: "#b8583c",
    },
    {
      id: "station",
      x: 17,
      z: -205,
      span: 194,
      name: "Station side",
      detail: "Southern approaches",
      color: "#996320",
    },
    {
      id: "center",
      x: 50,
      z: -315,
      span: 150,
      name: "Central link",
      detail: "East–west passage",
      color: "#348079",
    },
    {
      id: "east",
      x: 190,
      z: -367,
      span: 209,
      name: "East hall",
      detail: "Eastern branches",
      color: "#4a6386",
    },
    {
      id: "north",
      x: 47,
      z: -475,
      span: 249,
      name: "North passage",
      detail: "Northern approaches",
      color: "#804764",
    },
  ],
};
export function concourseFocus(x: number, z: number, area: Area = "shibuya") {
  const distance = (p: (typeof concourseParts)[number]) =>
    Math.hypot(x - p.x, z - p.z);
  return undergroundViews[area].reduce((a, b) =>
    distance(a) < distance(b) ? a : b,
  ).id;
}
export const westSource =
  "https://www.geospatial.jp/ckan/dataset/plateau-uc24-13/resource/8e5c37d1-4749-416d-988a-4d15f0fb926c";
export function showPart(
  mode: WestMode,
  type: string,
  room: string | null,
  selected: string | null,
) {
  if (mode === "outside")
    return [
      "WallSurface",
      "OuterFloorSurface",
      "OuterCeilingSurface",
      "GroundSurface",
      "BuildingInstallation",
    ].includes(type);
  if (mode === "locate") return type === "FloorSurface";
  // The unparented interior fixtures all fall inside the east stair envelope.
  if (type === "IntBuildingInstallation")
    return !selected || selected === passageParts[0].id;
  return (
    (type === "FloorSurface" || type === "InteriorWallSurface") &&
    (!selected || room === selected)
  );
}
