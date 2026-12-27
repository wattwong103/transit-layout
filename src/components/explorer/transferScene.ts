import * as T from "three";
import type { Network, Point, Walk } from "../../lib/mobility";

// Explode levels for readability. Only horizontal dimensions are geographic.
export const levelHeight = 12;
export function transferLayer(
  net: Network,
  level: number | null,
  walk: Walk | null,
  street: boolean,
  selectedPlatform?: string,
) {
  const group = new T.Group();
  const batches = new Map<string, number[]>();
  function vertices(color: string) {
    const array = batches.get(color) ?? [];
    batches.set(color, array);
    return array;
  }
  function face(
    color: string,
    a: number[],
    b: number[],
    c: number[],
    d: number[],
  ) {
    vertices(color).push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  function strip(
    a: Point,
    b: Point,
    width: number,
    color: string,
    h: number,
    height = 0,
  ) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const x = ((-dz / len) * width) / 2,
      z = ((dx / len) * width) / 2;
    const left = [a[0] + x, a[2] * levelHeight + h, a[1] + z],
      right = [a[0] - x, left[1], a[1] - z],
      end = [b[0] - x, b[2] * levelHeight + h, b[1] - z],
      far = [b[0] + x, end[1], b[1] + z];
    face(color, left, right, end, far);
    if (height) {
      const down = ([x, y, z]: number[]) => [x, y - height, z];
      face(color, left, far, down(far), down(left));
      face(color, right, end, down(end), down(right));
    }
  }
  const lineStyle = {
    walk: [2.2, "#299186", 0.3],
    crossing: [2.8, "#176b6e", 0.32],
    escalator: [2.6, "#89509b", 0.55],
    passage: [1.8, "#91a5a1", 0.22],
    steps: [2.6, "#ce703d", 0.55],
    road: [6, "#d5cec3", 0.02],
    rail: [2.3, "#596574", 0.12],
    wall: [0.45, "#56666a", 3],
    lift: [1, "#ba6a38", 1],
  } as const;
  for (const [type, [i, j]] of net.lines) {
    const a = net.nodes[i],
      b = net.nodes[j];
    if (street && (type !== "road" || a[2] !== 0)) continue;
    if (
      level !== null &&
      (level < Math.min(a[2], b[2]) || level > Math.max(a[2], b[2]))
    )
      continue;
    const [width, color, h] = lineStyle[type];
    strip(
      a,
      b,
      width,
      color,
      h,
      type === "wall" ? 3 : type === "steps" || type === "escalator" ? 0.6 : 0,
    );
  }
  if (!street) {
    for (const [type, points, id] of net.areas) {
      const l = points[0][2];
      if (level !== null && level !== l) continue;
      const height = levelHeight * l + (type === "concourse" ? 0.18 : 0.24);
      const color =
        selectedPlatform && id === selectedPlatform
          ? "#ad3e23"
          : type === "platform" || type === "platformEdge"
            ? "#eab75c"
            : type === "terminal"
              ? "#b4b9db"
              : "#c8ded4";
      if (type === "platformEdge") {
        for (let i = 1; i < points.length; i++)
          strip(points[i - 1], points[i], 2.4, color, 0.24);
        continue;
      }
      const outline = points.map(([x, z]) => new T.Vector2(x, z));
      for (const tri of T.ShapeUtils.triangulateShape(outline, [])) {
        for (const i of tri)
          vertices(color).push(points[i][0], height, points[i][1]);
      }
      if (type !== "concourse")
        points.forEach(([x, z], i) => {
          const [u, v] = points[(i + 1) % points.length];
          face(
            "#ae8854",
            [x, height, z],
            [u, height, v],
            [u, height - 1.4, v],
            [x, height - 1.4, z],
          );
        });
    }
    for (const s of net.stops) {
      if (s.kind !== "gate" && s.kind !== "lift") continue;
      if (level !== null && !s.levels.includes(level)) continue;
      const base = level ?? Math.min(...(s.levels.length ? s.levels : [0]));
      const h =
        s.kind === "gate"
          ? 1.3
          : 3 +
            (level === null && s.levels.length
              ? (Math.max(...s.levels) - base) * levelHeight
              : 0);
      strip(
        [s.x - 1.4, s.z, base],
        [s.x + 1.4, s.z, base],
        2.1,
        s.kind === "gate" ? "#1f535b" : "#ba6a38",
        h,
        h,
      );
    }
    if (walk)
      walk.path.slice(1).forEach((end, i) => {
        const a = net.nodes[walk.path[i]],
          b = net.nodes[end];
        strip(a, b, 6, "#ffffff", 1);
        strip(a, b, 3.6, "#c32056", 1.1);
      });
  }
  batches.forEach((xyz, color) => {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    const selected = color === "#ad3e23";
    const highlight = selected || color === "#c32056" || color === "#ffffff";
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        color,
        side: T.DoubleSide,
        depthTest: !highlight,
        transparent: highlight,
      }),
    );
    if (highlight)
      mesh.renderOrder = selected ? 4 : color === "#ffffff" ? 5 : 6;
    group.add(mesh);
  });
  return group;
}

// A vertical lift edge has zero width in plan. Keep both its shaft and
// the arrival dot visible when inspecting the segment in 3D.
export function sectionLayer(path: Point[]) {
  const group = new T.Group();
  const material = new T.MeshBasicMaterial({
    color: "#153f53",
    depthTest: false,
    transparent: true,
  });
  const points = path.map(
    ([x, z, l]) => new T.Vector3(x, l * levelHeight + 1.3, z),
  );
  const up = new T.Vector3(0, 1, 0);
  points.forEach((p, i) => {
    const previous = points[i - 1];
    if (!previous) return;
    const delta = p.clone().sub(previous);
    if (!delta.lengthSq()) return;
    const line = new T.Mesh(
      new T.CylinderGeometry(1.1, 1.1, delta.length(), 8),
      material,
    );
    line.position.lerpVectors(previous, p, 0.5);
    line.quaternion.setFromUnitVectors(up, delta.normalize());
    line.renderOrder = 7;
    group.add(line);
  });
  const end = new T.Mesh(new T.SphereGeometry(2.1, 12, 8), material);
  end.position.copy(points[points.length - 1]);
  end.renderOrder = 8;
  group.add(end);
  return group;
}
