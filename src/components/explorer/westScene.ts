import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  base,
  cityLabelPosition,
  districtTiles,
  type Area,
} from "@/lib/shibuya";
import {
  passageParts,
  showPart,
  undergroundViews,
  concourseFocus,
  type WestMode,
} from "@/lib/west";
import { dispose, type CityStatus } from "./shibuyaScene";

export function mountWest(
  canvas: HTMLCanvasElement,
  status: (value: CityStatus) => void,
  missing: () => void,
  select: (id: string) => void,
  underground: boolean,
  area: Area,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new T.Scene();
  scene.background = new T.Color("#f8f7f3");
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1500);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.5;
  controls.maxZoom = 14;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.screenSpacePanning = false;
  const sun = new T.DirectionalLight("#fff7ee", 2.2);
  sun.position.set(-60, 108, 65);
  scene.add(sun, new T.HemisphereLight("#ffffff", "#dbdad4", 1.85));
  const map = new T.Group();
  scene.add(map);
  const abort = new AbortController();
  const pins = Array.from(
    canvas.parentElement!.querySelectorAll<HTMLElement>("[data-room]"),
  );
  let model: T.Group | undefined,
    closed = false,
    frame = 0;
  let mode: WestMode = "inside",
    room: string | null = null;
  const regions = new Map<string, T.Box3>();
  const full = new T.Box3();
  const floors: T.Mesh[] = [];
  function draw() {
    if (closed || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderer.render(scene, camera);
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const placed: NonNullable<ReturnType<typeof cityLabelPosition>>[] = [];
      for (const pin of pins) {
        const bounds = regions.get(pin.dataset.room!);
        pin.hidden = !!room || mode === "outside" || !bounds;
        if (!bounds || pin.hidden) continue;
        const p = bounds.getCenter(new T.Vector3()).project(camera);
        pin.hidden = Math.abs(p.x) > 0.93 || Math.abs(p.y) > 0.91;
        if (pin.hidden) continue;
        const slot = cityLabelPosition(
          ((1 + p.x) * width) / 2,
          ((1 - p.y) * height) / 2 + 15,
          30,
          30,
          width,
          placed,
          height,
        );
        pin.hidden = !slot;
        if (!slot) continue;
        placed.push(slot);
        pin.style.left = slot.x + "px";
        pin.style.top = slot.y - 15 + "px";
      }
    });
  }
  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const bounds = (room && regions.get(room)) || full;
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new T.Vector3());
    const plan = mode === "locate" || (underground && mode === "outside");
    controls.enableRotate = !plan;
    controls.target.copy(center);
    const offset = plan
      ? new T.Vector3(0, 400, 0.01)
      : underground
        ? new T.Vector3(-92, 520, 352)
        : new T.Vector3(-110, 186, 218);
    if (room === passageParts[0].id || room === passageParts[2].id)
      offset.set(84, 130, 238);
    camera.position.copy(center).add(offset);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const viewBounds = bounds
      .clone()
      .applyMatrix4(camera.matrixWorldInverse)
      .getSize(new T.Vector3());
    const scale =
      plan && !underground
        ? Math.max(240 / w, 220 / h)
        : Math.max(viewBounds.x / (w * 0.88), viewBounds.y / (h * 0.85));
    camera.left = (-w * scale) / 2;
    camera.right = -camera.left;
    camera.top = (h * scale) / 2;
    camera.bottom = -camera.top;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  controls.addEventListener("change", draw);
  function mapTiles() {
    if (map.children.length) return;
    const loader = new T.TextureLoader();
    for (const tile of districtTiles(
      area,
      underground ? 17 : 18,
      full.getCenter(new T.Vector3()),
    )) {
      const texture = loader.load(tile.url, draw, undefined, () => {
        if (!closed) missing();
      });
      texture.colorSpace = T.SRGBColorSpace;
      const panel = new T.Mesh(
        new T.PlaneGeometry(tile.width, tile.width).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: 0.72,
        }),
      );
      panel.position.set(tile.x, full.min.y - 1, tile.z);
      map.add(panel);
    }
  }
  function show(next: WestMode, id: string | null) {
    mode = next;
    room = mode === "inside" ? id : null;
    map.visible = mode === "locate";
    if (!model) return;
    if (map.visible) mapTiles();
    for (const child of model.children) {
      const { type, room: region } = child.userData;
      child.visible = underground
        ? mode === "inside" || type === "FloorSurface"
        : showPart(mode, type, region, room);
    }
    fit();
  }
  async function load() {
    const response = await fetch(
      base + (underground ? area + "-underground.glb" : "shibuya-west.glb"),
      {
        signal: abort.signal,
      },
    );
    if (!response.ok) throw Error("Missing west passage");
    const { scene: root } = await new GLTFLoader().parseAsync(
      await response.arrayBuffer(),
      "",
    );
    if (closed) {
      dispose(root);
      return;
    }
    model = root;
    scene.add(root);
    const trim = new T.LineBasicMaterial({
      color: "#3c5450",
      transparent: true,
      opacity: 0.48,
    });
    const finishes = new Map<string, T.MeshStandardMaterial>();
    const old = new Set<T.Material>();
    for (const child of model.children) {
      if (!(child instanceof T.Mesh)) continue;
      const { type, room: region } = child.userData;
      if (type === "Room") {
        const box = new T.Box3().setFromObject(child);
        full.union(box);
        regions.set(child.userData.key, box);
      }
      const wall = type === "InteriorWallSurface";
      const floor = type === "FloorSurface";
      if (floor) floors.push(child);
      const finish = floor && !underground ? region : type;
      if (!finishes.has(finish)) {
        const material = child.material.clone() as T.MeshStandardMaterial;
        if (wall) {
          material.transparent = true;
          material.opacity = underground ? 0.55 : 0.25;
          material.depthWrite = false;
        }
        if (floor && !underground)
          material.color.set(passageParts.find((p) => p.id === region)!.color);
        finishes.set(finish, material);
      }
      old.add(child.material);
      child.material = finishes.get(finish);
      if (floor || wall || type === "WallSurface")
        child.add(
          new T.LineSegments(new T.EdgesGeometry(child.geometry, 25), trim),
        );
    }
    old.forEach((m) => m.dispose());
    if (underground) {
      if (floors.length !== (area === "shibuya" ? 3 : 1))
        throw Error("Incomplete underground floors");
      full.setFromObject(root);
      for (const { id, x, z, span } of undergroundViews[area]) {
        regions.set(
          id,
          new T.Box3().setFromCenterAndSize(
            new T.Vector3(x, full.getCenter(new T.Vector3()).y, z),
            new T.Vector3(span, 16, span),
          ),
        );
      }
    } else if (regions.size !== 4 || floors.length !== 10)
      throw Error("Incomplete underground model");
    show(mode, room);
    status("ready");
  }
  load().catch(() => {
    if (!closed) status("error");
  });
  let start: PointerEvent | undefined;
  function down(e: PointerEvent) {
    start = e.isPrimary ? e : undefined;
  }
  function up(e: PointerEvent) {
    const first = start;
    start = undefined;
    if (
      !first ||
      first.pointerId !== e.pointerId ||
      mode === "outside" ||
      Math.hypot(first.clientX - e.clientX, first.clientY - e.clientY) > 5
    )
      return;
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      floors.filter((f) => f.visible),
      false,
    )[0];
    if (hit)
      select(
        underground
          ? concourseFocus(hit.point.x, hit.point.z, area)
          : hit.object.userData.room,
      );
  }
  const lost = () => status("error");
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  return {
    show,
    dispose() {
      closed = true;
      abort.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      controls.removeEventListener("change", draw);
      controls.dispose();
      dispose(scene);
      renderer.dispose();
    },
  };
}
