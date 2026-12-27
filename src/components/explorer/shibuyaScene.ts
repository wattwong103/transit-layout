import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  cityLabelPosition,
  places,
  base,
  type Area,
  districtTiles,
  type Landmark,
} from "../../lib/shibuya";

import districts from "../../data/districts.json";
import type { Network, Stop, Walk } from "../../lib/mobility";
import { levelHeight, sectionLayer, transferLayer } from "./transferScene";
import { networkFrame, type Point } from "../../lib/mobility";
import { streetLabel, type StreetView } from "../../lib/streets";
import { bayCamera } from "../../lib/boarding";

export type CityMode = "3d" | "top" | "map" | "transfer";
export type CityStatus = "loading" | "ready" | "error";

export function dispose(root: T.Object3D) {
  const materials = new Set<T.Material>();
  const shapes = new Set<T.BufferGeometry>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return;
    shapes.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material])
      materials.add(m);
  });
  shapes.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  });
}

// Keep individual landmarks pickable. Merge the remaining buildings by finish.
function batchDistrict(source: T.Group, area: Area) {
  const districtLandmarks = places[area];
  const city = new T.Group();
  const anchors = new Map<string, T.Vector3>();
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  for (const building of source.children) {
    const elevation = building.userData.z0;
    if (Number.isFinite(elevation) && !building.userData.elevated)
      building.position.y += elevation;
  }
  source.updateMatrixWorld(true);
  for (const building of source.children) {
    const place = districtLandmarks.find(
      (p) => p.gmlId === building.userData.key,
    );
    if (place) {
      const box = new T.Box3().setFromObject(building);
      const anchor = box.getCenter(new T.Vector3());
      anchor.y = box.max.y + 7;
      anchors.set(place.id, anchor);
    }
    building.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const geometry = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geometry.applyMatrix4(o.matrixWorld);
      if (place) {
        const part = new T.Mesh(geometry, o.material.clone());
        part.userData.place = place;
        city.add(part);
      } else {
        const batch = batches.get(o.material) ?? [];
        batch.push(geometry);
        batches.set(o.material, batch);
      }
    });
  }
  for (const [material, parts] of Array.from(batches)) {
    const geometry = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    city.add(new T.Mesh(geometry, material.clone()));
  }
  if (
    anchors.size !== districtLandmarks.length ||
    source.children.length !== districts[area].buildings
  ) {
    dispose(city);
    throw new Error("Unexpected district model");
  }
  return { city, anchors };
}

export function mountCity(
  canvas: HTMLCanvasElement,
  area: Area,
  onModel: (s: CityStatus) => void,
  onMap: (s: CityStatus) => void,
  onSelect: (place: Landmark) => void,
  onStreets: (s: CityStatus) => void,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, canvas });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;
  const streetCut = [new T.Plane(new T.Vector3(0, -1, 0), 0)];
  const scene = new T.Scene();
  const background = new T.Scene();
  renderer.setClearColor("#f7f6f2");
  renderer.autoClear = false;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.65;
  controls.maxZoom = 24;
  controls.maxPolarAngle = 1.43;
  controls.minPolarAngle = 0.0001;
  controls.screenSpacePanning = false;
  const light = new T.DirectionalLight("#fff5e8", 2.25);
  light.position.set(-220, 590, 320);
  scene.add(light, new T.HemisphereLight("#fff", "#d6d7df", 1.8));
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -520,
    right: 520,
    top: 520,
    bottom: -520,
    near: 5,
    far: 1700,
  });
  light.shadow.camera.updateProjectionMatrix();
  const resolution = canvas.clientWidth < 600 ? 1024 : 2048;
  light.shadow.mapSize.set(resolution, resolution);
  light.shadow.normalBias = 0.42;
  light.shadow.bias = -0.00018;

  const labels = Array.from(
    canvas.parentElement!.querySelectorAll<HTMLElement>("[data-landmark]"),
  );
  let model: ReturnType<typeof batchDistrict> | undefined;
  let mode: CityMode = "3d",
    selected: Landmark | null = null,
    opacity = 1;
  let network: T.Group | undefined;
  let roads: T.Group | undefined;
  let streetView: StreetView | null = null;
  let roadFallback = false;
  let section: T.Group | undefined;
  let markers: HTMLElement[] = [];
  let route: Point[] = [];
  let bayLayout = false;
  let focus: Stop | null = null,
    origin: Stop | null = null;
  function positionMarkers() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const used: { x: number; y: number; w: number }[] = [];
    const p = new T.Vector3();
    for (const label of markers) {
      p.set(
        Number(label.dataset.x),
        streetView
          ? Number(label.dataset.streetHeight ?? streetView.y) + 1
          : Number(label.dataset.l) * levelHeight + 1,
        Number(label.dataset.z),
      ).project(camera);
      const x = ((p.x + 1) * w) / 2,
        y = ((1 - p.y) * h) / 2;
      const prioritized = label.dataset.endpoint;
      const width = label.dataset.ref
        ? Math.min(74, 18 + label.dataset.ref.length * 7)
        : 18;
      if (streetView || bayLayout) {
        const slot = streetLabel(x, y, width, w, h, used);
        label.hidden = !slot;
        if (!slot) continue;
        used.push(slot);
        label.style.left = slot.x + "px";
        label.style.top = slot.y + "px";
        label.dataset.stem = slot.y < y ? "down" : slot.y > y ? "up" : "";
        continue;
      }
      delete label.dataset.stem;
      label.hidden =
        x < 5 ||
        x > w - 5 ||
        y < 5 ||
        y > h - 5 ||
        (!prioritized &&
          used.some(
            (o) =>
              Math.abs(x - o.x) < (o.w + width) / 2 + 3 &&
              Math.abs(y - o.y) < 25,
          ));
      if (label.hidden) continue;
      used.push({ x, y, w: width });
      label.style.left = x + "px";
      label.style.top = y + "px";
    }
  }
  let frame = 0,
    closed = false;
  function draw() {
    if (frame || closed) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderer.clear();
      renderer.render(background, camera);
      renderer.clearDepth();
      renderer.render(scene, camera);
      positionMarkers();
      const placed: NonNullable<ReturnType<typeof cityLabelPosition>>[] = [];
      const ordered = selected
        ? [...labels].sort(
            (a, b) =>
              Number(b.dataset.landmark === selected?.id) -
              Number(a.dataset.landmark === selected?.id),
          )
        : labels;
      for (const label of ordered) {
        const point = model?.anchors.get(label.dataset.landmark!);
        if (!point || streetView || mode === "map" || mode === "transfer") {
          label.hidden = true;
          continue;
        }
        const p = point.clone().project(camera);
        label.hidden = Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.94;
        if (label.hidden) continue;
        const pin = cityLabelPosition(
          ((1 + p.x) * canvas.clientWidth) / 2,
          ((1 - p.y) * canvas.clientHeight) / 2,
          label.offsetWidth,
          label.offsetHeight,
          canvas.clientWidth,
          placed,
        );
        if (!pin) {
          label.hidden = true;
          continue;
        }
        label.style.left = pin.x + "px";
        label.style.top = pin.y + "px";
        placed.push(pin);
      }
    });
  }
  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const units = Math.max(850 / w, 720 / h);
    camera.left = (-w * units) / 2;
    camera.right = -camera.left;
    camera.top = (h * units) / 2;
    camera.bottom = -camera.top;
    if (bayLayout) return show(mode, selected);
    camera.updateProjectionMatrix();
    draw();
  }
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  controls.addEventListener("change", draw);

  const tiles = districtTiles(area);
  const width = tiles[0].width;
  const square = new T.PlaneGeometry(width, width).rotateX(-Math.PI / 2);
  const loader = new T.TextureLoader();
  let loaded = 0;
  const mapMaterials = tiles.map((tile) => {
    const texture = loader.load(
      tile.url,
      () => {
        if (closed) return;
        if (++loaded === tiles.length) onMap("ready");
        draw();
      },
      undefined,
      () => {
        if (!closed) {
          panel.visible = false;
          onMap("error");
          draw();
        }
      },
    );
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: texture, transparent: true });
    const panel = new T.Mesh(square, mat);
    panel.position.set(tile.x, -0.12, tile.z);
    panel.renderOrder = -2;
    background.add(panel);
    return mat;
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(4 * width, 4 * width).rotateX(-Math.PI / 2),
    new T.ShadowMaterial({ opacity: 0.21 }),
  );
  shadow.position.set(
    tiles[0].x + 1.5 * width,
    -0.04,
    tiles[0].z + 1.5 * width,
  );
  shadow.receiveShadow = true;
  shadow.renderOrder = -1;
  scene.add(shadow);

  function style() {
    const cutaway = mode === "map" || mode === "transfer";
    if (roads) roads.visible = !cutaway;
    if (network) network.visible = !roadFallback || !roads;
    for (const mat of mapMaterials)
      mat.opacity =
        mode === "map"
          ? 0.72
          : mode === "transfer"
            ? 0.18
            : mode === "top"
              ? 0.65
              : 0.32;
    shadow.visible = mode === "3d" && !streetView && opacity > 0.95;
    if (model) {
      model.city.visible = !cutaway;
      for (const part of model.city.children) {
        const m = (part as T.Mesh).material as T.MeshStandardMaterial;
        m.side = T.DoubleSide;
        m.clippingPlanes = streetView ? streetCut : null;
        m.transparent = opacity < 1;
        m.opacity = opacity;
        m.depthWrite = opacity === 1;
        m.emissive.set(
          selected && part.userData.place === selected ? "#823521" : "#000000",
        );
        part.castShadow = part.receiveShadow = shadow.visible;
      }
    }
    draw();
  }
  function show(
    next: CityMode,
    place: Landmark | null,
    street: StreetView | null = null,
  ) {
    streetView = street;
    mode = next;
    selected = place;
    const plan = mode === "top" || mode === "map";
    controls.enableRotate = !plan;
    const point = place && model?.anchors.get(place.id);
    controls.target.set(0, plan ? 0 : 18, 0);
    if (point) controls.target.set(point.x, plan ? 0 : point.y * 0.52, point.z);
    const coords = (s: Stop): Point => [
      s.x,
      s.z,
      s.levels.includes(0) ? 0 : (s.levels[0] ?? 0),
    ];
    const bounds = section
      ? networkFrame(route)
      : focus &&
        networkFrame([coords(focus), coords(origin || focus), ...route]);
    if (bounds)
      controls.target.set(bounds.x, bounds.level * levelHeight, bounds.z);
    camera.position
      .set(plan ? 0 : -390, plan ? 1400 : 1022, plan ? 0.18 : 990)
      .add(controls.target);
    camera.zoom = point ? 2.2 : mode === "transfer" ? 1.44 : 1;
    if (bounds) {
      const dist = plan
        ? bounds.span
        : Math.hypot(bounds.span, bounds.levels * levelHeight);
      camera.zoom = Math.min(
        section ? 15 : 4.8,
        (Math.min(camera.right, camera.top) * 1.45) /
          (dist + (section ? 36 : 96)),
      );
    }
    if (bayLayout && canvas.clientWidth && canvas.clientHeight) {
      const view = bayCamera(
        route,
        canvas.clientWidth,
        canvas.clientHeight,
        plan,
      );
      controls.target.x = view.x;
      controls.target.z = view.z;
      camera.position.set(0, 1000, 1000 * view.slope).add(controls.target);
      camera.zoom = Math.min(
        controls.maxZoom,
        (2 * camera.right * view.scale) / canvas.clientWidth,
      );
    }
    if (street) {
      streetCut[0].constant = street.y + 5;
      controls.target.set(street.x, street.y, street.z);
      camera.position
        .set(plan ? 0 : 340, plan ? 1400 : 930, plan ? 0.18 : 840)
        .add(controls.target);
      camera.zoom = Math.min(
        controls.maxZoom,
        (2 * Math.min(camera.right, camera.top)) / street.span,
      );
    }
    camera.updateProjectionMatrix();
    controls.update();
    style();
  }
  const abort = new AbortController();
  async function load() {
    const response = await fetch(base + area + "-2023.glb", {
      signal: abort.signal,
    });
    if (!response.ok) throw new Error("Missing district GLB");
    const { scene: source } = await new GLTFLoader().parseAsync(
      await response.arrayBuffer(),
      "",
    );
    try {
      if (closed) return;
      model = batchDistrict(source, area);
      scene.add(model.city);
      show(mode, selected, streetView);
      onModel("ready");
    } finally {
      dispose(source);
    }
  }
  load().catch(() => {
    if (!closed) onModel("error");
  });
  async function loadStreets() {
    const res = await fetch(base + area + "-streets.glb", {
      signal: abort.signal,
    });
    if (!res.ok) throw Error("Street detail unavailable");
    const { scene: root } = await new GLTFLoader().parseAsync(
      await res.arrayBuffer(),
      "",
    );
    if (closed) {
      dispose(root);
      return;
    }
    roads = root;
    for (const part of root.children) {
      if (!(part instanceof T.Mesh)) continue;
      part.receiveShadow = true;
      const { type } = part.userData;
      if (["tactile", "crossing", "marking"].includes(type)) {
        part.material.polygonOffset = true;
        part.material.polygonOffsetFactor = -2;
        part.material.polygonOffsetUnits = -2;
      }
    }
    scene.add(root);
    style();
    onStreets("ready");
  }
  loadStreets().catch(() => {
    if (!closed) onStreets("error");
  });

  let start: PointerEvent | undefined;
  function down(event: PointerEvent) {
    start = event.isPrimary && event.button === 0 ? event : undefined;
  }
  function up(event: PointerEvent) {
    const press = start;
    start = undefined;
    if (
      streetView ||
      !model?.city.visible ||
      !press ||
      press.pointerId !== event.pointerId ||
      Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >
        5
    )
      return;
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((event.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((event.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    );
    const hit = ray.intersectObjects(model.city.children)[0];
    if (hit?.object.userData.place) onSelect(hit.object.userData.place);
  }
  const lost = () => onModel("error");
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  fit();
  show("3d", null);
  return {
    show,
    draw,
    refreshMarkers() {
      markers = Array.from(
        canvas.parentElement!.querySelectorAll<HTMLElement>("[data-stop]"),
      );
      if (streetView && roads) {
        // Sample only street surfaces. A shelter roof would lift the pin above the curb.
        const surfaces = roads.children.filter((p) =>
          ["road", "sidewalk", "intersection", "island"].includes(
            p.userData.type,
          ),
        );
        const ray = new T.Raycaster();
        ray.ray.direction.set(0, -1, 0);
        for (const label of markers) {
          ray.ray.origin.set(
            Number(label.dataset.x),
            streetView.y + 5,
            Number(label.dataset.z),
          );
          label.dataset.streetHeight = String(
            ray.intersectObjects(surfaces)[0]?.point.y ?? streetView.y,
          );
        }
      }
      draw();
    },
    locate(
      a: Stop | null,
      b: Stop | null,
      path: Point[] = [],
      inspect = false,
      departures = false,
    ) {
      bayLayout = departures;
      if (section) {
        scene.remove(section);
        dispose(section);
        section = undefined;
      }
      if (inspect && path.length > 1) {
        section = sectionLayer(path);
        scene.add(section);
      }
      route = path;
      origin = a;
      focus = b || a;
    },
    layer(
      net: Network | null,
      level: number | null,
      walk: Walk | null,
      street: boolean,
      selectedArea?: string,
    ) {
      if (network) {
        scene.remove(network);
        dispose(network);
        network = undefined;
      }
      if (net) {
        network = transferLayer(net, level, walk, street, selectedArea);
        roadFallback = street;
        network.visible = !street || !roads;
        scene.add(network);
      }
      draw();
    },
    setOpacity(value: number) {
      opacity = value;
      style();
    },
    dispose() {
      closed = true;
      abort.abort();
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      controls.removeEventListener("change", draw);
      controls.dispose();
      cancelAnimationFrame(frame);
      dispose(background);
      dispose(scene);
      light.dispose();
      renderer.dispose();
    },
  };
}
