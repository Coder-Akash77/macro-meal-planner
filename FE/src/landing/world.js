import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import gsap from "gsap";
import { buildFood, disposeFood } from "./food3d";

export const MACRO_COLORS = { protein: "#b8432a", carbs: "#d29a35", fat: "#6f7c2c", fiber: "#2f5f6e" };
export const CATEGORY_COLORS = { Protein: "#b8432a", Carbs: "#d29a35", Fat: "#6f7c2c", Dairy: "#e4dccb", Vegetable: "#2d6440" };
export const CATEGORIES = ["Protein", "Carbs", "Fat", "Dairy", "Vegetable"];

// Places on the plate. A suggestion has five foods (protein, carb, fat, vegetable, fibre);
// meals edited in the planner can have fewer or more, so the ring of places adapts to the count.
const MAX_SLOTS = 8;
function slotHome(i, n) {
  if (n <= 1) return new THREE.Vector3(0, 0.015, 0);
  const a = -Math.PI / 2 + 0.35 + i * (Math.PI * 2 / n);
  const r = n > 5 ? 0.98 : 0.82;
  return new THREE.Vector3(Math.cos(a) * r, 0.015, Math.sin(a) * r);
}

const RING_R = 2.12;
const MACROS = ["protein", "carbs", "fat", "fiber"];

export function createWorld(canvas, { reducedMotion, onFrame, fit = "window" }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight("#fff5e4", "#7d7a68", 0.7));
  const sun = new THREE.DirectionalLight("#fff0da", 2.6);
  sun.position.set(-4.5, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 30 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.14 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---- plate --------------------------------------------------------------
  const stage = new THREE.Group();
  scene.add(stage);
  const plate = new THREE.Group();
  stage.add(plate);
  const profile = [[0, -0.2], [0.85, -0.2], [0.92, -0.16], [1.12, 0.0], [1.68, 0.02], [1.78, 0.16],
    [1.76, 0.2], [1.68, 0.19], [1.43, 0.08], [1.12, 0.015], [0, 0.015]].map(([r, y]) => new THREE.Vector2(r, y));
  const dish = new THREE.Mesh(new THREE.LatheGeometry(profile, 96),
    new THREE.MeshPhysicalMaterial({ color: "#f5f0e3", roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 }));
  dish.castShadow = dish.receiveShadow = true;
  plate.add(dish);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.716, 0.014, 8, 120), new THREE.MeshStandardMaterial({ color: "#1f4d36", roughness: 0.5 }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.202;
  plate.add(rim);

  let count = 5, crowd = 1;
  const slots = Array.from({ length: MAX_SLOTS }, (_, i) => {
    const node = new THREE.Group();
    plate.add(node);
    return { node, home: slotHome(i, count), key: null, holder: null, i };
  });

  // ---- macro dial around the plate ------------------------------------------
  const dial = new THREE.Group();
  dial.position.y = 0.02;
  stage.add(dial);
  const arcMats = Object.values(MACRO_COLORS).map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, transparent: true }));
  const arcs = arcMats.map(m => {
    const a = new THREE.Mesh(new THREE.BufferGeometry(), m);
    a.rotation.x = -Math.PI / 2;
    a.castShadow = true;
    dial.add(a);
    return a;
  });
  const tickMat = new THREE.MeshStandardMaterial({ color: "#2a2823", roughness: 0.7, transparent: true });
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), tickMat, 120);
  const d = new THREE.Object3D();
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * Math.PI * 2, long = i % 10 === 0;
    d.position.set(Math.cos(a) * (RING_R + 0.2 + (long ? 0.04 : 0)), 0, Math.sin(a) * (RING_R + 0.2 + (long ? 0.04 : 0)));
    d.rotation.set(0, -a, 0);
    d.scale.set(long ? 0.16 : 0.08, 0.008, 0.012);
    d.updateMatrix();
    ticks.setMatrixAt(i, d.matrix);
  }
  dial.add(ticks);
  const fractions = { protein: 0.25, carbs: 0.25, fat: 0.25, fiber: 0.25 };

  function drawArcs() {
    const gap = 0.04;
    let start = Math.PI / 2;
    MACROS.forEach((k, i) => {
      const arc = Math.max(0.001, fractions[k] * Math.PI * 2 - gap);
      arcs[i].geometry.dispose();
      arcs[i].geometry = new THREE.TorusGeometry(RING_R, 0.055, 8, Math.max(8, Math.round(arc * 40)), arc);
      arcs[i].rotation.z = start;
      start += fractions[k] * Math.PI * 2;
    });
  }
  drawArcs();

  // ---- pantry chart -------------------------------------------------------
  let pantry = null;
  const block = new RoundedBoxGeometry(0.26, 0.26, 0.26, 2, 0.05);
  const pantryMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const barTops = [];

  function setPantry(foods) {
    if (pantry) { scene.remove(pantry.mesh); pantry.mesh.dispose(); }
    const mesh = new THREE.InstancedMesh(block, pantryMat, foods.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.visible = false;
    const items = [];
    barTops.length = 0;
    CATEGORIES.forEach((cat, c) => {
      const list = foods.filter(f => f.category === cat);
      const x0 = (c - 2) * 1.15;
      list.forEach((food, k) => {
        const layer = Math.floor(k / 6), cell = k % 6;
        const to = new THREE.Vector3(x0 + (cell % 3 - 1) * 0.29, -0.2 + 0.145 + layer * 0.29, (Math.floor(cell / 3) - 0.5) * 0.29);
        const r = Math.random;
        items.push({ food, to, from: new THREE.Vector3(to.x + (r() - 0.5) * 3, to.y + 7 + r() * 5, to.z + (r() - 0.5) * 3),
          spin: new THREE.Euler(r() * 6, r() * 6, r() * 6), delay: layer * 0.06 + r() * 0.35,
          color: new THREE.Color(CATEGORY_COLORS[cat]).offsetHSL(0, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08) });
      });
      barTops.push({ cat, count: list.length, point: new THREE.Vector3(x0, -0.2 + Math.ceil(list.length / 6) * 0.29 + 0.18, 0) });
    });
    items.forEach((it, i) => mesh.setColorAt(i, it.color));
    scene.add(mesh);
    pantry = { mesh, items, drawn: -1, hover: -1, span: 1.1 + Math.max(...items.map(it => it.delay)) };
  }

  const q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4(), p3 = new THREE.Vector3();
  function drawPantry(t) {
    if (!pantry || pantry.drawn === t) return;
    pantry.drawn = t;
    pantry.mesh.visible = t > 0.001;
    pantry.items.forEach((it, i) => {
      const local = Math.min(1, Math.max(0, (t * pantry.span - it.delay) / 1.1));
      const k = 1 - (1 - local) ** 3;
      p3.lerpVectors(it.from, it.to, k);
      e.set(it.spin.x * (1 - k), it.spin.y * (1 - k), it.spin.z * (1 - k));
      m4.compose(p3, q.setFromEuler(e), s1);
      pantry.mesh.setMatrixAt(i, m4);
    });
    pantry.mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- meals --------------------------------------------------------------
  function setMeal(list, { instant = reducedMotion } = {}) {
    const items = list.slice(0, MAX_SLOTS);
    if (items.length !== count) {
      count = items.length;
      crowd = count > 5 ? 0.78 : 1;
      slots.forEach((slot, i) => { slot.home = slotHome(i, count); });
    }
    slots.forEach((slot, i) => {
      const item = items[i];
      const key = item ? item.food.id + ":" + item.quantity : null;
      if (slot.key === key) return;
      slot.key = key;
      const old = slot.holder;
      if (old) {
        gsap.killTweensOf([old.scale, old.position]);
        const drop = () => { slot.node.remove(old); disposeFood(old); };
        if (instant) drop();
        else gsap.to(old.scale, { x: 0, y: 0, z: 0, duration: 0.28, ease: "power2.in", onComplete: drop });
      }
      slot.holder = null;
      if (!item) return;
      let holder;
      try { holder = buildFood(item.food, item.quantity); }
      catch (error) { console.warn("Could not model", item.food.name, error); return; }
      slot.node.add(holder);
      slot.holder = holder;
      if (!instant) {
        holder.scale.setScalar(0.001);
        holder.position.y = 0.7;
        gsap.to(holder.scale, { x: 1, y: 1, z: 1, duration: 0.55, delay: 0.16 + i * 0.05, ease: "back.out(1.7)" });
        gsap.to(holder.position, { y: 0, duration: 0.6, delay: 0.16 + i * 0.05, ease: "bounce.out" });
      }
    });
  }

  function setRing(next) {
    const total = next.protein + next.carbs + next.fat + next.fiber || 1;
    const goal = Object.fromEntries(Object.entries(next).map(([k, v]) => [k, v / total]));
    if (reducedMotion) { Object.assign(fractions, goal); drawArcs(); return; }
    gsap.to(fractions, { ...goal, duration: 0.7, ease: "power3.out", overwrite: true, onUpdate: drawArcs });
  }

  // ---- camera rig (tweened by the page's scroll timelines) ------------------
  const rig = { offX: 0, offY: 0, polar: 1, az: 0.5, dist: 8.4, ty: 0.2, explode: 1, foods: 1, ring: 0,
    labels: 0, plateY: 0, pantry: 0, spin: 0.12, intro: reducedMotion ? 1 : 0 };

  let w = 1, h = 1, onScreen = true;
  function resize() {
    const box = fit === "parent" ? canvas.parentElement : null;
    w = Math.max(1, box ? box.clientWidth : innerWidth);
    h = Math.max(1, box ? box.clientHeight : innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);
  const sizer = fit === "parent" ? new ResizeObserver(resize) : null;
  sizer?.observe(canvas.parentElement);
  // Panels inside the app can scroll away or sit in a hidden tab; don't draw them then.
  const seen = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
  seen.observe(canvas);

  const anchors = { slots: slots.map(() => ({ x: 0, y: 0, on: false })), bars: [] };
  const tmp = new THREE.Vector3();
  function toScreen(v, out) {
    tmp.copy(v).project(camera);
    out.x = (tmp.x + 1) / 2 * w;
    out.y = (1 - tmp.y) / 2 * h;
    out.on = tmp.z < 1;
    return out;
  }

  const clock = new THREE.Clock();
  let time = 0, raf = 0, plateSpin = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    if (!reducedMotion) plateSpin += rig.spin * dt;
    stage.rotation.y = plateSpin;

    const intro = rig.intro;
    plate.position.y = rig.plateY + (1 - intro) * -0.6;
    plate.scale.setScalar(0.85 + 0.15 * intro);
    dish.material.opacity = 1;

    slots.forEach((slot, i) => {
      const ex = rig.explode;
      const bob = reducedMotion ? 0 : Math.sin(time * 1.3 + i * 1.7) * 0.05 * ex;
      slot.node.position.set(slot.home.x * (1 + 0.45 * ex), slot.home.y + ex * (1.05 + (i % 3) * 0.22) + bob, slot.home.z * (1 + 0.45 * ex));
      slot.node.rotation.set(ex * 0.35 * Math.sin(i * 2.1), ex * (time * 0.25 + i), ex * 0.25 * Math.cos(i * 1.3));
      const shown = Math.min(1, Math.max(0, rig.foods * intro * 1.6 - i * 0.12));
      slot.node.scale.setScalar(Math.max(0.0001, shown * crowd));
      slot.node.visible = shown > 0.002;
    });

    dial.visible = rig.ring > 0.01;
    dial.scale.setScalar(0.88 + 0.12 * rig.ring);
    arcMats.forEach(m => { m.opacity = rig.ring; });
    tickMat.opacity = rig.ring * 0.7;

    drawPantry(rig.pantry);

    const r = rig.dist;
    camera.position.set(Math.sin(rig.polar) * Math.sin(rig.az) * r, rig.ty + Math.cos(rig.polar) * r, Math.sin(rig.polar) * Math.cos(rig.az) * r);
    camera.lookAt(0, rig.ty, 0);
    camera.setViewOffset(w, h, -rig.offX * w / 2, rig.offY * h / 2, w, h);

    slots.forEach((slot, i) => {
      slot.node.getWorldPosition(tmp);
      tmp.y += 0.42;
      toScreen(tmp, anchors.slots[i]);
      anchors.slots[i].on = anchors.slots[i].on && !!slot.holder;
    });
    anchors.bars = barTops.map(b => ({ ...toScreen(b.point, {}), cat: b.cat, count: b.count }));

    if (!onScreen || w < 2 || h < 2) return;
    renderer.render(scene, camera);
    onFrame?.(anchors, rig);
  }
  frame();

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    if (!pantry || rig.pantry < 0.98) return null;
    ndc.set(x / w * 2 - 1, -(y / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(pantry.mesh)[0];
    const id = hit ? hit.instanceId : -1;
    if (id !== pantry.hover) {
      if (pantry.hover >= 0) pantry.mesh.setColorAt(pantry.hover, pantry.items[pantry.hover].color);
      if (id >= 0) pantry.mesh.setColorAt(id, new THREE.Color("#f4efe4"));
      pantry.mesh.instanceColor.needsUpdate = true;
      pantry.hover = id;
    }
    return id >= 0 ? pantry.items[id].food : null;
  }

  return {
    rig, setMeal, setRing, setPantry, pick,
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      sizer?.disconnect();
      seen.disconnect();
      gsap.killTweensOf(fractions);
      renderer.dispose();
      pmrem.dispose();
    },
  };
}
