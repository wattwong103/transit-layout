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
