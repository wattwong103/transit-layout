import type { Stop } from "./mobility";

export const parkingGuides = {
  shibuya: [
    "Mark City parking",
    "https://www.s-markcity.co.jp/access/?content=about_parking",
  ],
  tokyo: ["Yaesu parking", "https://www.yaechika.com/access/"],
  shinjuku: ["Subnade parking", "https://www.subnade.co.jp/about/parking/"],
};

export function roadGuide(s: Stop): Stop {
  if (s.kind === "taxi") {
    if (s.id === "node/3996889220" && s.ja === "バスタ新宿")
      return {
        ...s,
        name: "Busta taxi rank",
        signed: "3F",
        keywords: "taxi arrivals タクシー乗り場",
        levels: s.levels.length ? s.levels : [2],
        note: "Arrivals deck · No private cars · Check taxi signs",
        guide: "https://www.ktr.mlit.go.jp/toukoku/toukoku00002.html",
      };
    if (["node/11393698165", "node/2135532265"].includes(s.id))
      return {
        ...s,
        name:
          s.id === "node/11393698165"
            ? "Taxi · South of Shibuya Station"
            : "Taxi · North of Shibuya Station",
        note: "West plaza rank suspended during works. Confirm this pickup on site.",
        guide: "https://www.tokyo-tc.or.jp/news/driver/000442/",
      };
    return { ...s, note: "Taxi pickup · Check current stand signs" };
  }
  if (!s.carUse || s.kind !== "car") return s;
  const label = {
    entry: "Vehicle entrance",
    exit: "Vehicle exit",
    pedestrian: "Pedestrian access",
    restricted: "Restricted parking",
    rental: "Car rental",
    parking: "Parking",
    unknown: "Parking access",
  }[s.carUse];
  const note = {
    entry: "Mapped inbound access · Verify ramp signs",
    exit: "Exit only · Find another entrance",
    pedestrian: "On foot · Check the path to the garage",
    restricted: "Check customer or permit restrictions",
    rental: "Check rental office and return instructions",
    parking: "Area marker · Check entry, fees and availability",
    unknown: "Vehicle entry unconfirmed · Check signs",
  }[s.carUse];
  const mark = s.id === "node/5925771554";
  const bearing = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"][
    (8 + Math.round((Math.atan2(s.z, s.x) * 4) / Math.PI)) % 8
  ];
  const offset = Math.round(Math.hypot(s.x, s.z));
  const anonymous = ["Parking entrance", "Parking", "Car rental"].includes(
    s.name,
  );
  return {
    ...s,
    name: mark
      ? "Mark City parking"
      : anonymous
        ? label + " · " + offset + " m " + bearing
        : s.name,
    keywords: label + " parking",
    note: anonymous && !mark ? note + " · Offset from map center" : note,
    guide: mark
      ? parkingGuides.shibuya[1]
      : s.ja.includes("新宿サブナード")
        ? parkingGuides.shinjuku[1]
        : undefined,
  };
}

export function canDrive(s: Stop) {
  return (
    s.kind === "car" &&
    (s.carUse === "entry" || s.carUse === "parking" || s.carUse === "rental")
  );
}

export function nearbyParking(stops: Stop[], to: Stop) {
  const distance = (s: Stop) => Math.hypot(to.x - s.x, to.z - s.z);
  return stops
    .filter((s) => canDrive(s) && s.carUse !== "rental" && s.id !== to.id)
    .sort((a, b) => distance(a) - distance(b));
}
