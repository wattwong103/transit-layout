import districts from "../data/districts.json";
import type { ExplorerDataset } from "../types/explorer";

// Names and IDs from the Shibuya 2023 CityGML sample. No inferred exit coordinates.
export const districtLandmarks = [
  {
    id: "hikarie",
    name: "Shibuya Hikarie",
    ja: "渋谷ヒカリエ",
    gmlId: "bldg_9ad5b600-360f-4627-8a89-fca39aad5576",
  },
  {
    id: "stream",
    name: "Shibuya Stream",
    ja: "渋谷ストリーム",
    gmlId: "bldg_1db9c375-4ff6-4e3a-8c05-3a5c37e4580d",
  },
  {
    id: "mark-city",
    name: "Mark City",
    ja: "マークシティ",
    gmlId: "bldg_884b7aea-8fa7-4447-8d45-d691cfec7237",
  },
  {
    id: "cerulean",
    name: "Cerulean Tower",
    ja: "セルリアンタワー東急ホテル",
    gmlId: "bldg_9c42ff7c-c8bf-456a-ada2-4c416a2dc965",
  },
] as const;

export type Area = keyof typeof districts;
export type Landmark = { id: string; name: string; ja: string; gmlId: string };
export const places: Record<Area, readonly Landmark[]> = {
  shibuya: districtLandmarks,
  tokyo: [
    {
      id: "tokyo",
      name: "Tokyo Station",
      ja: "東京駅",
      gmlId: "bldg_ee9399f7-2000-42f7-b2d3-1442504b4374",
    },
    {
      id: "maru",
      name: "Marunouchi Building",
      ja: "丸の内ビルディング",
      gmlId: "bldg_a98349a1-56c0-4ec4-b22c-abe49301bd04",
    },
    {
      id: "jp",
      name: "JP Tower",
      ja: "JPタワー",
      gmlId: "bldg_f0028aa3-e666-4608-8b70-4e981a45d6b5",
    },
    {
      id: "north",
      name: "GranTokyo North",
      ja: "グラントウキョウ ノースタワー",
      gmlId: "bldg_b5b4d7d4-a078-4ca9-8ec3-87e5bdc63cde",
    },
  ],
  shinjuku: [
    {
      id: "miraina",
      name: "Miraina Tower",
      ja: "新宿ミライナタワー",
      gmlId: "bldg_6a5be1be-eea6-45ce-80cb-5a228581b362",
    },
    {
      id: "cocoon",
      name: "Cocoon Tower",
      ja: "モード学園コクーンタワー",
      gmlId: "bldg_4e9cedb2-e1b8-48f6-9c04-b862aca365f1",
    },
  ],
};
export const base =
  process.env.NODE_ENV === "production" ? "/transit-layout/" : "/";

export function stationLink(data: ExplorerDataset, place: Landmark) {
  for (const exit of data.exits) {
    const destination = exit.destinations.find(
      (d) => d.buildingId === place.id,
    );
    if (destination) return { exit, relationship: destination.relationship };
  }
}

// Match the local, latitude-scaled Web Mercator frame of the GLB. +X east, +Z south.
export function districtTiles(
  area: Area = "shibuya",
  zoom: 17 | 18 = 17,
  center = { x: 0, z: 0 },
) {
  const latitude = (districts[area].lat * Math.PI) / 180;
  const longitude = districts[area].lon;
  const n = 2 ** zoom;
  const tx = ((longitude + 180) / 360) * n;
  const ty = ((1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2) * n;
  const width = (2 * Math.PI * 6378137 * Math.cos(latitude)) / n;
  return Array.from({ length: 16 }, (_, i) => {
    const x = Math.round(tx + center.x / width) - 2 + (i % 4),
      y = Math.round(ty + center.z / width) - 2 + Math.floor(i / 4);
    return {
      x: (x + 0.5 - tx) * width,
      z: (y + 0.5 - ty) * width,
      width,
      url: `https://cyberjapandata.gsi.go.jp/xyz/pale/${zoom}/${x}/${y}.png`,
    };
  });
}

type Pin = { x: number; y: number; w: number; h: number };
// Pins are anchored at their bottom center. Try small nudges before hiding a collision.
export function cityLabelPosition(
  x: number,
  y: number,
  w: number,
  h: number,
  width: number,
  placed: Pin[],
  height = Infinity,
): Pin | undefined {
  const cx = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, x));
  for (const dy of [0, -10, 10, -22, 22, -h - 4, h + 4]) {
    const cy = y + dy;
    if (cy < h + 4 || cy > height - 4) continue;
    if (
      placed.every(
        (p) =>
          Math.abs(p.x - cx) >= (p.w + w) / 2 + 4 ||
          p.y + 4 <= cy - h ||
          cy + 4 <= p.y - p.h,
      )
    )
      return { x: cx, y: cy, w, h };
  }
}
