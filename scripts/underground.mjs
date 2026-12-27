import * as T from "three";
import { triangulate } from "./triangulate.mjs";
const palette = {
  FloorSurface: "#dfb86e",
  InteriorWallSurface: "#8fa7a4",
  Door: "#be5134",
  Window: "#75afc2",
  IntBuildingInstallation: "#257066",
};

export function underground(batches) {
  const scene = new T.Scene();
  for (const { room, type, count, vertices, faces } of batches) {
    const points = faces
      ? faces.flatMap((face) =>
          face.length === 3
            ? face.flat()
            : triangulate([face]).flatMap((p) => p.toArray()),
        )
      : vertices;
    if (
      !Object.hasOwn(palette, type) ||
      !room ||
      !count ||
      !points?.length ||
      points.length % 9 ||
      !points.every(Number.isFinite)
    )
      throw Error("Invalid underground surface");
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: palette[type],
        roughness: 0.9,
        side: T.DoubleSide,
      }),
    );
    mesh.name = type + " " + room.slice(-8);
    mesh.userData = { key: room + "-" + type, room, type, count };
    scene.add(mesh);
  }
  return scene;
}
