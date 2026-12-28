import * as THREE from "three";
import {
  envelopeEdges,
  exteriorPlazas,
  illustrativeFrontage,
} from "../../lib/exterior";
import type {
  ExplorerBuilding,
  ExplorerDataset,
  Point2,
} from "../../types/explorer";

const stone = "#f8f6ed";
const glass = ["#587080", "#485f71", "#657d89"];
const foliage = ["#809d4e", "#6d914e", "#a4b65b", "#507a4f"];
const cube = new THREE.BoxGeometry().toNonIndexed();
const crown = new THREE.DodecahedronGeometry(1);

// Bake transforms and linear colors once. A window or leaf never needs its own draw call.
class Batch {
  private positions: number[] = [];
  private colors: number[] = [];
  private point = new THREE.Vector3();
  private tint = new THREE.Color();

  private add(
    shape: THREE.BufferGeometry,
    color: string,
    matrix: THREE.Matrix4,
  ) {
    const vertices = shape.getAttribute("position");
    const { r, g, b } = this.tint.set(color);
    for (let i = 0; i < vertices.count; i++) {
      const { x, y, z } = this.point
        .fromBufferAttribute(vertices, i)
        .applyMatrix4(matrix);
      this.positions.push(x, y, z);
      this.colors.push(r, g, b);
    }
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    angle = 0,
  ) {
    const matrix = new THREE.Matrix4().makeRotationY(-angle);
    matrix.scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z);
    this.add(cube, color, matrix);
  }

  slab(points: Point2[], base: number, height: number, color: string) {
    const outline = new THREE.Shape(
      points.map(([x, z]) => new THREE.Vector2(x, -z)),
    );
    const shape = new THREE.ExtrudeGeometry(outline, {
      depth: height,
      bevelEnabled: false,
    });
    // Map shape (x, -z, depth) to the station's (x, height, z) axes.
    const matrix = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(0, 1, 0),
    );
    this.add(shape, color, matrix.setPosition(0, base, 0));
    shape.dispose();
  }

  tree(x: number, z: number, index: number) {
    const r = 2 + (index % 4) * 0.27;
    this.box(x, 1.8, z, 0.55, 3.6, 0.55, "#756550");
    const matrix = new THREE.Matrix4().makeRotationY(index);
    matrix.scale(new THREE.Vector3(r, r * 1.32, r)).setPosition(x, 2.6 + r, z);
    this.add(crown, foliage[index % foliage.length], matrix);
  }

  finish(id?: string) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(this.positions, 3),
    );
    geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(this.colors, 3),
    );
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true }),
    );
    mesh.userData = {
      id,
      selectId: id,
      category: id ? "architecture" : "streetscape",
    };
    mesh.castShadow = mesh.receiveShadow = true;
    if (!id) mesh.raycast = () => {};
    return mesh;
  }
}

// The eight diagram footprints are convex and clockwise in the X/Z plan.
function facade(
  batch: Batch,
  polygon: Point2[],
  base: number,
  height: number,
  variant: number,
) {
  batch.slab(polygon, base, height, stone);
  const floors = Math.max(1, Math.round(height / 4.6));
  const pitch = height / floors;
  const frontage = illustrativeFrontage(polygon);
  for (const [a, b] of envelopeEdges(polygon)) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const width = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    const strip = (
      t: number,
      y: number,
      w: number,
      h: number,
      depth: number,
      color: string,
    ) => batch.box(a[0] + dx * t, y, a[1] + dz * t, w, h, depth, color, angle);
    const bays = Math.max(1, Math.round(width / (variant % 2 ? 4.1 : 5.6)));
    for (let floor = 0; floor < floors; floor++) {
      const y = base + (floor + 0.5) * pitch;
      const shop = base === 0 && floor === 0;
      strip(
        0.5,
        y,
        width - 1.3,
        pitch * (shop ? 0.88 : 0.68),
        0.34,
        shop ? "#354957" : glass[(variant + (floor % 2)) % glass.length],
      );
      if (shop || floor % 4 === 3)
        strip(0.5, y + pitch * 0.46, width, 0.45, 1.5, stone);
      if (shop && a === frontage?.[0])
        strip(0.5, y + pitch * 0.35, width * 0.62, 0.55, 5, "#ab5944");
    }
    for (let i = 1; i < bays; i++)
      strip(
        i / bays,
        base + height / 2,
        i % 3 ? 0.52 : 0.94,
        height,
        0.8,
        stone,
      );
    strip(0.5, base + height + 0.44, width, 0.9, 1.12, stone);
  }
}

function destination(building: ExplorerBuilding, index: number) {
  const batch = new Batch();
  const { polygon, displayHeight: h } = building;
  const x = polygon.reduce((sum, p) => sum + p[0], 0) / polygon.length;
  const z = polygon.reduce((sum, p) => sum + p[1], 0) / polygon.length;
  const inset = (scale: number): Point2[] =>
    polygon.map(([px, pz]) => [x + (px - x) * scale, z + (pz - z) * scale]);
  const podium = h >= 32 ? Math.round(h * 0.35) : 0;
  const scale = podium ? 0.76 : 1;
  if (podium) {
    facade(batch, polygon, 0, podium, index);
    batch.slab(inset(0.94), podium, 0.38, "#9eb75c");
  }
  const roof = inset(scale);
  facade(batch, roof, podium, h - podium, index);
  batch.slab(inset(scale * 0.92), h, 0.42, index % 2 ? "#b6c972" : "#a7c066");

  // Fit a service core and PV rack in the largest centered circle inside the roof.
  const radius = Math.min(
    ...envelopeEdges(roof).map(
      ([[ax, az], [bx, bz]]) =>
        Math.abs((bx - ax) * (az - z) - (bz - az) * (ax - x)) /
        Math.hypot(bx - ax, bz - az),
    ),
  );
  const r = radius * 0.85;
  batch.box(
    x - r * 0.49,
    h + 1.22,
    z - r * 0.34,
    r * 0.48,
    1.7,
    r * 0.48,
    stone,
  );
  batch.box(x + r * 0.34, h + 0.62, z, r * 0.81, 0.42, r * 1.27, "#dfe5df");
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 3; col++)
      batch.box(
        x + r * (0.09 + col * 0.25),
        h + 1,
        z + r * (row - 2) * 0.24,
        r * 0.21,
        0.4,
        r * 0.21,
        "#365c80",
      );
  return batch.finish(building.id);
}

function streetscape(data: ExplorerDataset) {
  const ground = new Batch();
  ground.box(0, -1, 5, 350, 1.6, 270, "#dedcd4");
  // Illustrative paving and roads only. Never used for navigation or hit testing.
  for (const z of [-56, 82]) {
    const left = -175;
    const right = z < 0 ? -78.5 : 175;
    ground.box((left + right) / 2, -0.14, z, right - left, 0.16, 11, "#8c9193");
    for (let x = left + 5; x < right - 2; x += 9)
      ground.box(x, 0, z, 4, 0.14, 0.48, stone);
  }
  for (const [x, start, end] of [
    [-84, -56, 15],
    [-55, 4, 82],
    [105, -130, 82],
    [47, -130, -34],
  ]) {
    ground.box(x, -0.1, (start + end) / 2, 11, 0.14, end - start, "#8c9193");
    for (let z = start + 6; z < end - 5; z += 10)
      ground.box(x, 0, z, 0.5, 0.1, 4, stone);
  }
  for (const [x, z, length] of [
    [-69.5, 9.5, 40],
    [76, -39.5, 69],
  ]) {
    ground.box(x, -0.13, z, length, 0.18, 11, "#8c9193");
    for (let offset = -length / 2 + 10; offset < length / 2 - 6; offset += 9)
      ground.box(x + offset, 0, z, 4, 0.12, 0.48, stone);
  }
  for (const x of [-65, -45, 95, 115])
    for (let i = -4; i <= 4; i++)
      ground.box(x, 0, 82 + i * 1.21, 4, 0.16, 0.64, stone);
  for (const [x, z] of [
    [-84, -44],
    [105, -30],
    [105, 19],
    [-55, 66],
  ])
    for (let i = -4; i <= 4; i++)
      ground.box(x + i * 1.21, 0, z, 0.64, 0.16, 4, stone);

  for (const plaza of exteriorPlazas(data.spaces))
    ground.slab(plaza.polygon, -0.18, 0.24, "#c1846d");
  // Paved squares with linear planting beds and bench seats.
  for (const [x, z, w, d] of [
    [64, -11, 48, 4],
    [63, 19, 43, 4],
    [-63, -46, 4, 30],
  ]) {
    ground.box(x, 0.35, z, w, 0.65, d, stone);
    ground.box(x, 0.74, z, w - 0.7, 0.28, d - 0.7, "#8da45e");
  }
  for (const x of [49, 62, 75]) {
    ground.box(x, 0.64, -7.7, 6, 1.2, 1.4, "#946042");
    ground.box(x, 0.64, 15.7, 6, 1.2, 1.4, "#946042");
  }
  ground.box(-41, -0.06, 44, 6, 0.19, 65, "#bc735c");
  ground.box(0, -0.06, 69, 76, 0.2, 7, "#bc735c");
  const hall = data.spaces.find((s) => s.id === "ground-jr");
  if (hall) {
    ground.slab(hall.polygon, 0, 9, "#81979e");
    ground.slab(hall.polygon, 9, 1.2, stone);
    for (let x = -25; x <= 15; x += 8) {
      ground.box(x, 10.8, 4, 5.8, 1.6, 105, "#9db6bf");
      ground.box(x - 2.8, 11.7, 4, 0.6, 0.45, 105, stone);
    }
    for (let z = -44; z < 56; z += 7)
      ground.box(-5, 11.72, z, 47, 0.45, 0.55, stone);
    for (const [x, z, w] of [
      [-3, 61, 55],
      [-5, -52, 60],
    ]) {
      ground.box(x, 6.4, z, w, 0.7, 6, stone);
      for (let i = -24; i <= 24; i += 6)
        ground.box(x + i, 4.5, z, 0.9, 9, 1, stone);
    }
  }
  // Pale infill blocks form a quiet backdrop to the selectable landmarks.
  for (const [x, z, w, d, h] of [
    [-146, -15, 34, 38, 11],
    [-108, 3, 27, 32, 17],
    [-145, 109, 47, 29, 9],
    [18, -100, 31, 38, 15],
    [76, -100, 25, 41, 11],
    [146, -99, 45, 33, 18],
    [140, 36, 34, 44, 13],
    [146, 110, 31, 32, 10],
    [-10, 114, 40, 31, 13],
    [43, 115, 39, 30, 7],
  ]) {
    ground.box(x, h / 2 - 0.1, z, w, h, d, "#d4d4ce");
    for (let level = 2; level < h - 1; level += 3.6)
      ground.box(x, level, z, w + 0.15, 1.5, d + 0.15, "#bfc3c2");
    ground.box(x - w * 0.17, h + 0.67, z, w * 0.45, 1.2, d * 0.7, "#e3e2da");
    ground.box(x, h, z, w + 0.6, 0.55, d + 0.6, "#f2f1eb");
  }
  let index = 0;
  for (const [x, z, dx, dz, count] of [
    [-165, 23, 9, 0, 10],
    [-74, -46, 0, 9, 6],
    [-46, 17, 0, 9, 7],
    [-30, 74, 9, 0, 14],
    [-34, 92, 9, 0, 12],
    [116, 9, 0, 9, 8],
    [94, -112, 0, 9, 8],
    [58, -113, 0, 9, 8],
    [-29, -63, 9, 0, 8],
    [44, -11, 9, 0, 6],
    [45, 19, 9, 0, 5],
    [-63, -59, 0, 8, 5],
  ]) {
    for (let i = 0; i < count; i++)
      ground.tree(x + i * dx, z + i * dz, index++);
  }
  return ground.finish();
}

export function buildDistrict(data: ExplorerDataset) {
  return [streetscape(data), ...data.buildings.map(destination)];
}
