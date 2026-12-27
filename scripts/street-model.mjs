import * as T from "three";

const palette = {
  road: "#879096",
  intersection: "#828b92",
  sidewalk: "#d9d1c4",
  island: "#b1b8a4",
  crossing: "#fffdfa",
  marking: "#f7f4ee",
  bus: "#bd4d35",
  entrance: "#176b6a",
  signal: "#293e4d",
  lamp: "#516971",
  column: "#64767b",
  barrier: "#567373",
  tactile: "#f1c139",
};

export function streetModel(vertices) {
  const scene = new T.Scene();
  for (const [type, points] of Object.entries(vertices)) {
    if (
      !Object.hasOwn(palette, type) ||
      !points.length ||
      points.length % 9 ||
      !points.every(Number.isFinite)
    )
      throw Error("Invalid street layer " + type);
    const geometry = new T.BufferGeometry();
    // Share exact glTF coordinates. Without normals, glTF uses flat faces.
    const corners = new Map();
    const positions = [],
      indices = [];
    for (let i = 0; i < points.length; i += 3) {
      const xyz = points.slice(i, i + 3).map(Math.fround);
      const key = xyz.join(",");
      if (!corners.has(key)) {
        corners.set(key, corners.size);
        positions.push(...xyz);
      }
      indices.push(corners.get(key));
    }
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(positions, 3),
    );
    geometry.setIndex(indices);
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        color: palette[type],
        roughness: 0.85,
        side: T.DoubleSide,
      }),
    );
    mesh.name = type;
    mesh.userData = {
      key: "street-" + type,
      type,
      triangles: points.length / 9,
    };
    scene.add(mesh);
  }
  return scene;
}
