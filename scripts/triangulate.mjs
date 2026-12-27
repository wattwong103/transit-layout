import * as THREE from "three";

// Triangulate in the plane with the largest projected area, including courtyard holes.
export function triangulate(rings) {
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
