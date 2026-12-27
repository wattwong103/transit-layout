import * as T from "three";
const palette = {
  FloorSurface: "#dfb86e",
  InteriorWallSurface: "#8fa7a4",
  Door: "#be5134",
  Window: "#75afc2",
  IntBuildingInstallation: "#257066",
};

export function underground(batches) {
  const scene = new T.Scene();
  for (const { room, type, count, vertices } of batches) {
    if (
      !Object.hasOwn(palette, type) ||
      !room ||
      !count ||
      !vertices.length ||
      vertices.length % 9 ||
      !vertices.every(Number.isFinite)
    )
      throw Error("Invalid underground surface");
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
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
