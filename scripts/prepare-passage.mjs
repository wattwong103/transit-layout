import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import * as T from "three";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import draco from "draco3dgltf";
import { decodeTile, leaves } from "./passage.mjs";
import { exportGLB } from "./export-glb.mjs";

const target = "public/shibuya-west.glb";
const readJSON = async (path) => JSON.parse(await readFile(path, "utf8"));
const audit = await readJSON("docs/spatial-recovery/plateau-inspection.json");
const source = (
  await readJSON("docs/spatial-recovery/source-register.json")
).sources.find((s) => s.id === audit.sourceId);
const origin = (await readJSON("src/data/districts.json")).shibuya;
const colors = {
  FloorSurface: "#e3cc9c",
  InteriorWallSurface: "#c6d5d1",
  IntBuildingInstallation: "#1b695e",
  OuterFloorSurface: "#d3c6b4",
  WallSurface: "#b5c6c9",
  BuildingInstallation: "#477e83",
  GroundSurface: "#ada89f",
  CeilingSurface: "#ede9e3",
  OuterCeilingSurface: "#d6d5cb",
  Room: "#b6c7c4",
};

function validate(bytes) {
  const json = JSON.parse(
    bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)),
  );
  const features = json.nodes.map((n) => n.extras);
  if (
    bytes.toString("ascii", 0, 4) !== "glTF" ||
    bytes.readUInt32LE(8) !== bytes.length ||
    features.length !== 342 ||
    new Set(features.map((f) => f.key)).size !== 342 ||
    !audit.roomIds.every((id) =>
      features.some((f) => f.type === "Room" && f.key === id),
    )
  )
    throw Error("Unexpected Shibuya west passage model");
}

async function generate() {
  const zip = process.env.SHIBUYA_WEST_ZIP
    ? await readFile(process.env.SHIBUYA_WEST_ZIP)
    : execFileSync(
        "curl",
        [
          "-fsSL",
          "--retry",
          "2",
          "--max-time",
          "60",
          "--max-filesize",
          String(audit.archiveBytes),
          source.downloadUrl,
        ],
        { maxBuffer: audit.archiveBytes + 1 },
      );
  if (createHash("sha256").update(zip).digest("hex") !== audit.archiveSha256)
    throw Error("PLATEAU west passage archive changed");
  const files = unzipSync(zip);
  const tiles = leaves(JSON.parse(Buffer.from(files["tileset.json"])).root);
  if (tiles.length !== audit.leafTileCount)
    throw Error("Unexpected tile hierarchy");
  const decoder = await draco.createDecoderModule({});
  const scene = new T.Scene();
  const materials = new Map();
  const bounds = new T.Box3();
  for (const t of tiles) {
    const features = decodeTile(
      Buffer.from(files[t.content.uri]),
      decoder,
      origin,
    );
    for (const { vertices, key, type, room } of features) {
      if (!vertices.length || !vertices.every(Number.isFinite) || !colors[type])
        throw Error("Invalid feature " + key);
      const geometry = new T.BufferGeometry();
      geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(vertices, 3),
      );
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      bounds.union(geometry.boundingBox);
      if (!materials.has(type))
        materials.set(
          type,
          new T.MeshStandardMaterial({
            color: colors[type],
            roughness: 0.86,
            side: T.DoubleSide,
          }),
        );
      const mesh = new T.Mesh(geometry, materials.get(type));
      mesh.name = type + " " + key.slice(-8);
      mesh.userData = { key, type, room };
      scene.add(mesh);
    }
  }
  // Compare the transformed extrema with the independent tile region metadata.
  const [west, south, east, north, low, high] =
    audit.allTileBoundsDegreesAndEllipsoidMetres;
  const rad = Math.PI / 180,
    scale = 6378137 * Math.cos(origin.lat * rad);
  const x = (lon) => (lon - origin.lon) * rad * scale;
  const z = (lat) =>
    scale *
    (Math.asinh(Math.tan(origin.lat * rad)) - Math.asinh(Math.tan(lat * rad)));
  const expected = [x(west), low, z(north), x(east), high, z(south)];
  const error = Math.max(
    ...bounds.min
      .toArray()
      .concat(bounds.max.toArray())
      .map((v, i) => Math.abs(v - expected[i])),
  );
  console.log(
    "West passage · largest deviation from archive bounds",
    error.toFixed(4),
    "m",
  );
  if (error > 0.1) throw Error("Unregistered passage geometry");
  return exportGLB(scene);
}
const cached = await readFile(target).catch((err) => {
  if (err.code !== "ENOENT") throw err;
});
const bytes =
  !cached || process.env.SHIBUYA_WEST_ZIP ? await generate() : cached;
validate(bytes);
if (bytes !== cached) {
  await mkdir("public", { recursive: true });
  await writeFile(target, bytes);
}
console.log("Shibuya west passage · 342 features ready");
