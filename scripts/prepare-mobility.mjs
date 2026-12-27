import { execFileSync } from "node:child_process";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { compile, formatVersion } from "./mobility.mjs";
const query = ({ lat, lon }) => {
  const box = [lat - 0.005, lon - 0.006, lat + 0.005, lon + 0.006]
    .map((v) => Number(v).toFixed(5))
    .join(",");
  return (
    "[out:json][timeout:60][bbox:" +
    box +
    '];(nwr["public_transport"];nwr["highway"="bus_stop"];nwr["railway"~"^(subway_entrance|platform|station|halt|tram_stop|rail|subway|light_rail)$"];nwr["amenity"~"^(taxi|bus_station|parking|parking_entrance|bicycle_parking|car_rental)$"];nwr["barrier"~"ticket|turnstile"];node["entrance"];node["highway"="elevator"];way["indoor"];way["highway"];);out body geom;'
  );
};
const districts = JSON.parse(await readFile("src/data/districts.json", "utf8"));
await mkdir("public", { recursive: true });
for (const [id, { lat, lon }] of Object.entries(districts)) {
  const path = "public/" + id + "-mobility.json";
  const folder = process.env.TRANSIT_OSM_DIR;
  if (
    !folder &&
    !process.env.REFRESH_OSM &&
    (await readFile(path, "utf8")
      .then((raw) => JSON.parse(raw).formatVersion)
      .catch(() => null)) === formatVersion
  )
    continue;
  const raw = folder
    ? await readFile(join(folder, id + "-osm.json"), "utf8")
    : execFileSync(
        "curl",
        [
          "-fsSL",
          "--retry",
          "3",
          "--retry-delay",
          "5",
          "--max-time",
          "100",
          "-A",
          "TransitLayout station atlas (https://github.com/wattwong103/transit-layout)",
          "-G",
          "https://overpass-api.de/api/interpreter",
          "--data-urlencode",
          "data=" + query({ lat, lon }),
        ],
        { maxBuffer: 24 * 1024 * 1024, encoding: "utf8" },
      );
  const osm = JSON.parse(raw);
  if (osm.remark) throw Error(osm.remark);
  const data = compile(osm, { lat, lon });
  for (const kind of [
    "exit",
    "bus",
    "coach",
    "platform",
    "station",
    "car",
    "lift",
    "taxi",
  ]) {
    if (!data.stops.some((s) => s.kind === kind))
      throw Error("Missing " + kind + " in " + id);
  }
  await writeFile(path, JSON.stringify(data));
  console.log(
    id,
    data.stops.length,
    "points",
    data.lines.length,
    "segments",
    data.areas.length,
    "areas",
  );
}
