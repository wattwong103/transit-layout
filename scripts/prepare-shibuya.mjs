// Rebuild a compatible GLB on fresh Pages builds, or use an existing Blender export.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as THREE from "three";
import { exportGLB } from "./export-glb.mjs";
import { underground } from "./underground.mjs";
import { streetModel } from "./street-model.mjs";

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

// Triangulate in the plane with the largest projected area, including courtyard holes.
function triangulate(rings) {
  const vertices = rings.flat().map((p) => new THREE.Vector3(...p));
  const normal = new THREE.Vector3();
  const count = rings[0].length;
  for (let i = 0; i < count; i++)
    normal.add(
      new THREE.Vector3().crossVectors(vertices[i], vertices[(i + 1) % count]),
    );
  const magnitudes = normal.toArray().map(Math.abs);
  const axis = magnitudes.indexOf(Math.max(...magnitudes));
  if (magnitudes[axis] < 1e-6) return [];
  const loops = rings.map((r) =>
    r.map((p) => new THREE.Vector2(p[(axis + 1) % 3], p[(axis + 2) % 3])),
  );
  const faces = THREE.ShapeUtils.triangulateShape(loops[0], loops.slice(1));
  return faces.flatMap((face) =>
    (normal.getComponent(axis) < 0 ? face.reverse() : face).map(
      (i) => vertices[i],
    ),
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

async function detail(layer, convert, verify) {
  const target = new URL(
    "../public/shibuya-" + layer + ".glb",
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
            ["scripts/shibuya-surfaces.py", "shibuya", layer],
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
  console.log("Shibuya", layer, nodes.length, "batches ready");
}

await detail("underground", underground, (nodes) => {
  const totals = {};
  for (const {
    extras: { type, count },
  } of nodes)
    totals[type] = (totals[type] ?? 0) + count;
  if (
    totals.FloorSurface !== 145 ||
    totals.Door !== 188 ||
    totals.IntBuildingInstallation !== 5 ||
    totals.InteriorWallSurface !== 1802 ||
    totals.Window !== 23 ||
    new Set(nodes.map((n) => n.extras.room)).size !== 3
  )
    throw Error("Unexpected Shibuya underground coverage");
});
await detail("streets", streetModel, (nodes) => {
  const layers = Object.fromEntries(
    nodes.map(({ extras }) => [extras.type, extras.triangles]),
  );
  if (
    nodes.length !== 13 ||
    layers.bus !== 1068 ||
    layers.entrance !== 2684 ||
    layers.sidewalk !== 13978 ||
    layers.crossing !== 3757
  )
    throw Error("Unexpected Shibuya street coverage");
});
