import * as T from "three";
import type { Interior, Layers } from "../../lib/layers";
import { passageParts, showPart } from "../../lib/west";

// Repeating finishes are illustrative. Keep them on the existing triangles so
// zooming out uses mipmaps instead of rendering thousands of window meshes.
function finish(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function glazing() {
  return finish((c) => {
    c.fillStyle = "#fcfcf9";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      c.fillStyle = "#a4aaac";
      c.fillRect(0, y + 57, 256, 4);
      for (let x = 0; x < 256; x += 32) {
        const g = c.createLinearGradient(0, y, 0, y + 50);
        const shade = (x / 32 + y / 16) % 5;
        g.addColorStop(0, shade === 1 ? "#929fa7" : "#768994");
        g.addColorStop(1, shade === 3 ? "#eee4cd" : "#cedce0");
        c.fillStyle = g;
        c.fillRect(x + 1, y + 6, 29, 42);
        c.fillStyle = "#ffffff85";
        c.fillRect(x + 2, y + 7, 1, 40);
      }
    }
  });
}

export function facadeUV(geometry: T.BufferGeometry, ground: number) {
  const pos = geometry.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    normal = new T.Vector3();
  // batchDistrict has already expanded indices and applied the world transform.
  for (let i = 0; i < pos.count; i += 3) {
    T.Triangle.getNormal(
      a.fromBufferAttribute(pos, i),
      b.fromBufferAttribute(pos, i + 1),
      c.fromBufferAttribute(pos, i + 2),
      normal,
    );
    const scale = Math.hypot(normal.x, normal.z);
    if (Math.abs(normal.y) > 0.45 || scale < 0.01) continue; // white texel on roof planes
    for (let j = i; j < i + 3; j++) {
      uv[j * 2] =
        (pos.getX(j) * normal.z - pos.getZ(j) * normal.x) / (scale * 16);
      uv[j * 2 + 1] = (pos.getY(j) - ground) / 16;
    }
  }
  geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
}

function terrazzo() {
  return finish((c) => {
    c.fillStyle = "#e6ddd0";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64)
      for (let x = 0; x < 256; x += 64) {
        c.fillStyle = x === 0 || y === 0 ? "#e8e3d9" : "#f7f3ea";
        c.fillRect(x + 1, y + 1, 62, 62);
      }
  });
}

export function prepareInterior(root: T.Group, kind: Interior) {
  const tiles = terrazzo();
  const old = new Set<T.Material>();
  const trim = new T.LineBasicMaterial({
    color: "#3e585a",
    transparent: true,
    opacity: 0.44,
  });
  const regions = new Map<string, T.Box3>();
  const bounds = new T.Box3();
  const floors: T.Mesh[] = [];
  for (const mesh of root.children) {
    if (!(mesh instanceof T.Mesh)) continue;
    const { type, room } = mesh.userData;
    mesh.receiveShadow =
      type === "FloorSurface" || type === "InteriorWallSurface";
    mesh.castShadow =
      type === "InteriorWallSurface" ||
      type === "IntBuildingInstallation" ||
      type === "Door";
    if (type === "FloorSurface") {
      floors.push(mesh);
      old.add(mesh.material);
      mesh.material = mesh.material.clone();
      const box = new T.Box3().setFromObject(mesh);
      bounds.union(box);
      if (room) {
        const region = regions.get(room) ?? new T.Box3();
        regions.set(room, region.union(box));
      }
      const pos = mesh.geometry.getAttribute("position");
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = pos.getX(i) / 4;
        uv[i * 2 + 1] = pos.getZ(i) / 4;
      }
      mesh.geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
      mesh.material.map = tiles;
      const accent = passageParts.find((p) => p.id === room)?.color;
      mesh.material.color.set(accent ?? "#fff4df");
      if (accent) mesh.material.color.lerp(new T.Color("#fffbec"), 0.42);
    }
    if (type === "InteriorWallSurface") {
      mesh.material.color.set("#8eb5b6");
      mesh.material.transparent = true;
      mesh.material.opacity = 0.46;
      mesh.material.depthWrite = false;
    }
    if (
      type === "FloorSurface" ||
      type === "InteriorWallSurface" ||
      type === "WallSurface"
    )
      mesh.add(
        new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 25), trim),
      );
  }
  old.forEach((m) => m.dispose());
  return { root, kind, regions, bounds, floors };
}
export type InteriorModel = ReturnType<typeof prepareInterior>;
export function styleInterior({ root, kind }: InteriorModel, layers: Layers) {
  root.visible = layers[kind] || (kind === "west" && layers.shell);
  for (const mesh of root.children) {
    const { type, room } = mesh.userData;
    const outside = kind === "west" && showPart("outside", type, room, null);
    mesh.visible = outside
      ? layers.shell
      : layers[kind] &&
        (type === "FloorSurface" ||
          (type === "InteriorWallSurface" && layers.walls) ||
          (layers.fixtures &&
            ["Door", "Window", "IntBuildingInstallation"].includes(type)));
  }
}
