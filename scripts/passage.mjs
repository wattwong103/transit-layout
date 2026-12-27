// Adapter for the audited Shibuya UC24-13 archive. This is deliberately
// limited to its REPLACE hierarchy and b3dm/Draco/glTF representation.
export function leaves(tile) {
  if (tile.refine !== "REPLACE" || tile.transform)
    throw Error("Unexpected refinement or transform");
  return tile.children?.length ? tile.children.flatMap(leaves) : [tile];
}

const a = 6378137,
  b = a * (1 - 1 / 298.257223563),
  e2 = 1 - (b * b) / (a * a);
const rad = Math.PI / 180;
export function coordinates(center, position, origin) {
  // glTF Y up → tile Z up. CESIUM_RTC is an offset in ECEF metres.
  const x = center[0] + position[0],
    y = center[1] - position[2],
    z = center[2] + position[1];
  const p = Math.hypot(x, y);
  const theta = Math.atan2(z * a, p * b);
  const lat = Math.atan2(
    z + (e2 / (1 - e2)) * b * Math.sin(theta) ** 3,
    p - e2 * a * Math.cos(theta) ** 3,
  );
  const lon = Math.atan2(y, x);
  const h = p / Math.cos(lat) - a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
  const scale = a * Math.cos(origin.lat * rad);
  return [
    (lon - origin.lon * rad) * scale,
    h,
    (Math.asinh(Math.tan(origin.lat * rad)) - Math.asinh(Math.tan(lat))) *
      scale,
  ];
}

function primitive(draco, bytes, attributes, center, origin, features) {
  const decoder = new draco.Decoder(),
    mesh = new draco.Mesh(),
    buffer = new draco.DecoderBuffer();
  const indices = new draco.DracoInt32Array(),
    values = new draco.DracoFloat32Array();
  try {
    buffer.Init(
      new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      bytes.byteLength,
    );
    const result = decoder.DecodeBufferToMesh(buffer, mesh);
    if (!result.ok()) throw Error(result.error_msg());
    const read = (id, n) => {
      const attr = decoder.GetAttributeByUniqueId(mesh, id);
      if (
        !attr.ptr ||
        attr.num_components() !== n ||
        !decoder.GetAttributeFloatForAllPoints(mesh, attr, values)
      )
        throw Error("Invalid Draco attribute");
      return Array.from({ length: mesh.num_points() * n }, (_, i) =>
        values.GetValue(i),
      );
    };
    const xyz = read(attributes.POSITION, 3);
    const batch = read(attributes._BATCHID, 1);
    const points = batch.map((_, i) =>
      coordinates(center, xyz.slice(3 * i, 3 * i + 3), origin),
    );
    for (let i = 0; i < mesh.num_faces(); i++) {
      decoder.GetFaceFromMesh(mesh, i, indices);
      const [u, v, w] = [0, 1, 2].map((j) => indices.GetValue(j));
      const entry = features[batch[u]];
      if (!entry || batch[u] !== batch[v] || batch[u] !== batch[w])
        throw Error("Mixed feature triangle");
      entry.vertices.push(...points[u], ...points[v], ...points[w]);
    }
  } finally {
    for (const obj of [values, indices, mesh, buffer, decoder])
      draco.destroy(obj);
  }
}

export function decodeTile(bytes, draco, origin) {
  const int = (i) => bytes.readUInt32LE(i);
  const json = (i, n) => JSON.parse(bytes.toString("utf8", i, i + n));
  if (
    bytes.length < 28 ||
    bytes.toString("ascii", 0, 4) !== "b3dm" ||
    int(4) !== 1 ||
    int(8) !== bytes.length
  )
    throw Error("Invalid b3dm");
  const start = 28 + int(12) + int(16);
  const batch = json(start, int(20));
  const offset = start + int(20) + int(24);
  if (
    bytes.toString("ascii", offset, offset + 4) !== "glTF" ||
    int(offset + 4) !== 2 ||
    offset + int(offset + 8) !== bytes.length
  )
    throw Error("Invalid glTF");
  const size = int(offset + 12),
    gltf = json(offset + 20, size);
  const binary = offset + 28 + size;
  const center = gltf.extensions.CESIUM_RTC.center;
  if (
    gltf.nodes.length !== 1 ||
    Object.keys(gltf.nodes[0]).join() !== "mesh" ||
    gltf.nodes[0].mesh !== 0
  )
    throw Error("Unexpected scene transform");
  const features = batch.gml_id.map((key, i) => ({
    key,
    type: batch.feature_type[i].replace("bldg:", ""),
    room: batch.attributes[i].ancestors?.find(
      (a) => a.feature_type === "bldg:Room",
    )?.["gml:id"],
    vertices: [],
  }));
  for (const p of gltf.meshes[0].primitives) {
    const { bufferView, attributes } = p.extensions.KHR_draco_mesh_compression;
    const view = gltf.bufferViews[bufferView],
      start = binary + (view.byteOffset ?? 0);
    primitive(
      draco,
      bytes.subarray(start, start + view.byteLength),
      attributes,
      center,
      origin,
      features,
    );
  }
  return features;
}
