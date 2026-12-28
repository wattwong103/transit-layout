import type { Network } from "./mobility";

export type Interior = "underground" | "west";
export const defaultLayers = {
  buildings: true,
  facades: true,
  streets: true,
  paint: true,
  furniture: true,
  shadows: true,
  map: true,
  landmarks: true,
  underground: false,
  west: false,
  shell: false,
  walls: true,
  fixtures: true,
  platforms: false,
  halls: false,
  facilities: false,
  walks: false,
  rail: false,
  stairs: false,
  route: true,
  pins: true,
  results: false,
};
export type Layers = typeof defaultLayers;
export type Layer = keyof Layers;
export function initialLayers(interior: Interior | null) {
  return interior
    ? { ...defaultLayers, [interior]: true }
    : { ...defaultLayers };
}

export function lineLayer(kind: Network["lines"][number][0]): Layer {
  switch (kind) {
    case "road":
      return "streets";
    case "rail":
      return "rail";
    case "steps":
    case "escalator":
      return "stairs";
    case "lift":
      return "facilities";
    case "wall":
      return "halls";
    default:
      return "walks";
  }
}

export function streetLayer(type: string): Layer {
  if (["road", "sidewalk", "island", "intersection"].includes(type))
    return "streets";
  if (["tactile", "crossing", "marking"].includes(type)) return "paint";
  return "furniture";
}

// A district can name a street "west" as well as having west-side rooms.
export function zoomTarget(
  value: string,
): { kind: Interior; id?: string } | { street: string } | null {
  const [kind, id] = value.split("/");
  if (kind === "street" && id) return { street: id };
  if (kind === "underground" || kind === "west") return { kind, id };
  return null;
}

export function interiorShortcut(focus: { kind: Interior } | null): Interior {
  return focus?.kind ?? "underground";
}
