// Rebuild a compatible GLB on fresh Pages builds, or use an existing Blender export.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as THREE from "three";
import { exportGLB } from "./export-glb.mjs";
import { underground } from "./underground.mjs";
import { streetModel } from "./street-model.mjs";
import { triangulate } from "./triangulate.mjs";

function validate(bytes, count) {
  const json = JSON.parse(
    bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString(),
  );
  const ids = new Set(json.nodes.map((n) => n.extras?.key).filter(Boolean));
  if (
    bytes.toString("ascii", 0, 4) !== "glTF" ||
    bytes.readUInt32LE(8) !== bytes.length ||
    ids.size !== count
  )
    throw new Error(
      "Expected a district GLB with the configured PLATEAU building IDs",
    );
}

async function generate(area) {
  const payload = execFileSync(
    "python3",
    ["scripts/shibuya-surfaces.py", area],
    {
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  const scene = new THREE.Scene();
  const finishes = [
    "#edece4",
    "#d1d3ce",
    "#8ba2a8",
    "#d5d7d5",
    "#b86550",
    "#a6ba75",
  ].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.87 }));
  for (const { key, name, lod, surfaces } of JSON.parse(payload)) {
    const points = surfaces.flatMap(triangulate);
    if (!points.length) throw new Error("Missing surfaces for " + key);
    const bounds = new THREE.Box3().setFromPoints(points);
    const z0 = bounds.min.y;
    const finish = name ? 4 : bounds.max.y - z0 > 53 ? 2 : 0;
    const walls = [],
      roofs = [];
    for (let i = 0; i < points.length; i += 3) {
      const [a, b, c] = points.slice(i, i + 3);
      const normal = THREE.Triangle.getNormal(a, b, c, new THREE.Vector3());
      (normal.y > 0.6 ? roofs : walls).push(a, b, c);
    }
    for (const point of new Set(points)) point.y -= z0;
    const geometry = new THREE.BufferGeometry().setFromPoints(
      walls.concat(roofs),
    );
    geometry.computeVertexNormals();
    geometry.addGroup(0, walls.length, 0);
    if (roofs.length) geometry.addGroup(walls.length, roofs.length, 1);
    const mesh = new THREE.Mesh(geometry, finishes.slice(finish, finish + 2));
    mesh.name = name || key;
    mesh.userData = { key, name, z0, lod };
    scene.add(mesh);
  }
  return exportGLB(scene);
}

const districts = JSON.parse(await readFile("src/data/districts.json", "utf8"));
for (const [area, { buildings: count }] of Object.entries(districts)) {
  const target = new URL("../public/" + area + "-2023.glb", import.meta.url);
  const override = process.env[area.toUpperCase() + "_GLB"];
  const cached = await readFile(target).catch((err) => {
    if (err.code !== "ENOENT") throw err;
  });
  const bytes = override
    ? await readFile(override)
    : (cached ?? (await generate(area)));
  validate(bytes, count);
  if (override || !cached) {
    await mkdir(new URL(".", target), { recursive: true });
    await writeFile(target, bytes);
  }
  console.log(area, count, "buildings ready");
}

async function detail(area, layer, convert, verify) {
  const target = new URL(
    "../public/" + area + "-" + layer + ".glb",
    import.meta.url,
  );
  const cached = await readFile(target).catch((err) => {
    if (err.code !== "ENOENT") throw err;
  });
  const bytes =
    cached ??
    (await exportGLB(
      convert(
        JSON.parse(
          execFileSync(
            "python3",
            ["scripts/shibuya-surfaces.py", area, layer],
            { maxBuffer: 32 * 1024 * 1024, encoding: "utf8" },
          ),
        ),
      ),
    ));
  const { nodes } = JSON.parse(
    bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)),
  );
  verify(nodes);
  validate(bytes, nodes.length);
  if (!cached) await writeFile(target, bytes);
  console.log(area, layer, nodes.length, "batches ready");
}

const coverage = {
  shibuya: [145, 188, 5, 1802, 23, 3],
  tokyo: [25, 26, 26, 25, 2, 1],
  shinjuku: [1911, 1364, 1, 5476, 62, 1],
};
for (const [
  area,
  [floors, doors, fixtures, walls, windows, groups],
] of Object.entries(coverage)) {
  await detail(area, "underground", underground, (nodes) => {
    const totals = {};
    for (const {
      extras: { type, count },
    } of nodes)
      totals[type] = (totals[type] ?? 0) + count;
    if (
      totals.FloorSurface !== floors ||
      totals.Door !== doors ||
      totals.IntBuildingInstallation !== fixtures ||
      totals.InteriorWallSurface !== walls ||
      totals.Window !== windows ||
      new Set(nodes.map((n) => n.extras.room)).size !== groups
    )
      throw Error("Unexpected underground coverage in " + area);
  });
}
const streetCoverage = {
  shibuya: {
    count: 13,
    bus: 1068,
    entrance: 2684,
    sidewalk: 13978,
    crossing: 3757,
  },
  tokyo: { count: 13, bus: 968, entrance: 1978, sidewalk: 6148, crossing: 661 },
  shinjuku: { count: 11, bus: 0, entrance: 855, sidewalk: 9187, crossing: 894 },
};
for (const [area, expected] of Object.entries(streetCoverage)) {
  await detail(area, "streets", streetModel, (nodes) => {
    const layers = Object.fromEntries(
      nodes.map(({ extras }) => [extras.type, extras.triangles]),
    );
    if (
      nodes.length !== expected.count ||
      (layers.bus ?? 0) !== expected.bus ||
      layers.entrance !== expected.entrance ||
      layers.sidewalk !== expected.sidewalk ||
      layers.crossing !== expected.crossing
    )
      throw Error("Unexpected street coverage in " + area);
  });
}
