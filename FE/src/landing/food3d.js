// Procedural ingredients. Every food in the catalogue maps to one of a handful of
// shapes (a heap of grains, sliced fillet, cubes, a bowl…) dressed in its own colours.
// Each builder returns a group sitting on y = 0 with a footprint of roughly 0.5 units.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const geo = {
  sphere: new THREE.SphereGeometry(1, 20, 14),
  lowSphere: new THREE.SphereGeometry(1, 10, 7),
  dome: new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
  halfUp: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
  lump: new THREE.IcosahedronGeometry(1, 1),
  cube: new RoundedBoxGeometry(1, 1, 1, 3, 0.16),
  disc: new THREE.CylinderGeometry(1, 1, 1, 28),
  stick: new THREE.CylinderGeometry(0.85, 1, 1, 10),
  ring: new THREE.TorusGeometry(1, 0.32, 8, 22, Math.PI * 1.45),
  cone: new THREE.ConeGeometry(1, 1.4, 12),
};

const mats = new Map();
export function mat(color, roughness = 0.68, extra = {}) {
  const key = color + roughness + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness, ...extra }));
  return mats.get(key);
}

// Deterministic randomness so a food always looks the same.
function rng(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function mesh(g, m, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const o = new THREE.Mesh(g, m);
  o.position.set(...pos); o.scale.set(...scale); o.rotation.set(...rot);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}

const dummy = new THREE.Object3D();
const tint = new THREE.Color();

// A heap of small pieces: higher in the middle, thinning towards the edge.
function pile({ shape, colors, count, radius = 0.42, height = 0.22, size, base = 0, flat = false, rand = rng(count) }) {
  const im = new THREE.InstancedMesh(shape, mat("#ffffff", 0.66), count);
  im.castShadow = true; im.receiveShadow = true;
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt((i + 0.5) / count) * radius * (0.85 + rand() * 0.2);
    const a = i * 2.39996 + rand() * 0.4;
    const lift = height * Math.sqrt(Math.max(0, 1 - (r / radius) ** 2));
    const rest = shape === geo.stick ? size[0] : size[1];
    dummy.position.set(Math.cos(a) * r, base + lift * (0.7 + rand() * 0.3) + rest, Math.sin(a) * r);
    if (shape === geo.stick) dummy.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.3, rand() * Math.PI * 2, 0, "YXZ");
    else if (flat) dummy.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI * 2, (rand() - 0.5) * 0.5, "XYZ");
    else dummy.rotation.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI, "XYZ");
    const s = 0.8 + rand() * 0.4;
    dummy.scale.set(size[0] * s, size[1] * s, size[2] * s);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    im.setColorAt(i, tint.set(colors[Math.floor(rand() * colors.length)]));
  }
  return im;
}

// ---- builders ---------------------------------------------------------------

function mound(o, rand) {
  const g = new THREE.Group();
  const h = o.height ?? 0.26;
  g.add(mesh(geo.dome, mat(o.base), [0, 0, 0], [0.46, h, 0.46]));
  g.add(pile({ shape: o.shape ?? geo.sphere, colors: o.colors, count: o.count ?? 110, radius: 0.44, height: h,
    size: o.size ?? [0.055, 0.022, 0.022], flat: o.flat, rand }));
  return g;
}

function heap(o, rand) {
  const g = new THREE.Group();
  g.add(pile({ shape: o.shape, colors: o.colors, count: o.count, radius: o.radius ?? 0.36, height: o.height ?? 0.16,
    size: o.size, flat: o.flat, rand }));
  return g;
}

function slices(o, rand) {
  const g = new THREE.Group();
  const n = o.count ?? 5;
  for (let i = 0; i < n; i++) {
    const t = i - (n - 1) / 2;
    const s = mesh(geo.sphere, mat(o.colors[i % o.colors.length], 0.55),
      [t * 0.15, o.size[1] * 0.75, Math.abs(t) * -0.03], o.size, [0, 0.12 * t, 0.5]);
    g.add(s);
    if (o.marks) for (const z of [-0.12, 0, 0.12]) {
      g.add(mesh(geo.cube, mat(o.marks, 0.9), [t * 0.15 - 0.045, o.size[1] * 1.6, z + Math.abs(t) * -0.03],
        [0.012, 0.01, 0.13], [0, 0.12 * t + 0.5, 0.5]));
    }
  }
  g.rotation.y = rand() * 0.6 - 0.3;
  return g;
}

function bowl(o, rand) {
  const g = new THREE.Group();
  const profile = [[0, 0], [0.24, 0], [0.27, 0.03], [0.4, 0.2], [0.42, 0.26], [0.4, 0.26], [0.37, 0.21],
    [0.24, 0.05], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y));
  const b = mesh(new THREE.LatheGeometry(profile, 48), mat(o.bowl ?? "#ece4d3", 0.35));
  g.add(b);
  g.add(mesh(geo.disc, mat(o.fill, o.gloss ?? 0.45), [0, 0.19, 0], [0.37, 0.01, 0.37]));
  if (o.top) g.add(pile({ ...o.top, radius: 0.28, height: 0.05, base: 0.19, rand }));
  return g;
}

function ramekin(o, rand) {
  const g = new THREE.Group();
  g.add(mesh(geo.disc, mat("#e9e2d2", 0.32), [0, 0.07, 0], [0.2, 0.14, 0.2]));
  g.add(mesh(geo.dome, mat(o.fill, o.gloss ?? 0.4), [0, 0.135, 0], [0.18, o.dome ?? 0.05, 0.18]));
  g.scale.setScalar(1.1);
  return g;
}

function eggs(o, rand) {
  const g = new THREE.Group();
  const n = o.count;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const e = new THREE.Group();
    e.add(mesh(geo.halfUp, mat("#f7f3ea", 0.4), [0, 0.12, 0], [0.13, 0.12, 0.18]));
    e.add(mesh(geo.disc, mat("#f7f3ea", 0.4), [0, 0.12, 0], [0.13, 0.004, 0.18]));
    if (o.yolk) e.add(mesh(geo.sphere, mat("#efa82c", 0.5), [0, 0.125, 0.01], [0.075, 0.03, 0.08]));
    e.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
    e.rotation.y = -a + rand() * 0.3;
    g.add(e);
  }
  return g;
}

function florets(o, rand) {
  const g = new THREE.Group();
  const n = o.count ?? 5;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rand(), r = i ? 0.2 + rand() * 0.12 : 0;
    const f = new THREE.Group();
    f.add(mesh(geo.stick, mat(o.stem, 0.7), [0, 0.07, 0], [0.04, 0.14, 0.04]));
    for (let k = 0; k < 4; k++) {
      f.add(mesh(geo.lump, mat(o.colors[k % o.colors.length], 0.85, { flatShading: true }),
        [(k % 2 - 0.5) * 0.07, 0.17 + (k > 1 ? 0.03 : 0), (k > 1 ? 0.05 : -0.03)], [0.075, 0.06, 0.075]));
    }
    f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    f.rotation.set((rand() - 0.5) * 0.6, rand() * 6, (rand() - 0.5) * 0.6);
    f.scale.setScalar(o.scale ?? 1);
    g.add(f);
  }
  return g;
}

function tomatoes(o, rand) {
  const g = new THREE.Group();
  const n = o.count ?? 4;
  for (let i = 0; i < n; i++) {
    const a = i * 2.3, r = i ? 0.2 : 0;
    g.add(mesh(geo.sphere, mat(o.color ?? "#d8402a", 0.32), [Math.cos(a) * r, 0.1, Math.sin(a) * r], [0.11, 0.1, 0.11]));
    g.add(mesh(geo.sphere, mat("#4f6b2c", 0.8), [Math.cos(a) * r, 0.2, Math.sin(a) * r], [0.04, 0.008, 0.03]));
  }
  return g;
}

let sliceGeo;
function breadSlices(o) {
  const g = new THREE.Group();
  if (!sliceGeo) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.2, -0.22); shape.lineTo(0.2, -0.22); shape.lineTo(0.2, 0.08);
    shape.bezierCurveTo(0.27, 0.12, 0.27, 0.26, 0.1, 0.25);
    shape.bezierCurveTo(0.05, 0.3, -0.05, 0.3, -0.1, 0.25);
    shape.bezierCurveTo(-0.27, 0.26, -0.27, 0.12, -0.2, 0.08); shape.closePath();
    sliceGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  }
  for (let i = 0; i < (o.count ?? 2); i++) {
    const s = new THREE.Mesh(sliceGeo, [mat(o.crumb, 0.9), mat(o.crust, 0.75)]);
    s.castShadow = s.receiveShadow = true;
    s.rotation.set(-Math.PI / 2 + 0.12, 0, 0.3 * i);
    s.position.set(0.08 * i - 0.04, 0.04 + 0.06 * i, 0.05 * i);
    g.add(s);
  }
  return g;
}

function flatbread(o) {
  const g = new THREE.Group();
  for (let i = 0; i < (o.count ?? 2); i++) {
    g.add(mesh(geo.disc, [mat(o.edge ?? o.color, 0.8), mat(o.color, 0.85), mat(o.color, 0.85)],
      [0.04 * i, 0.012 + 0.025 * i, -0.03 * i], [o.r ?? 0.36, o.h ?? 0.018, o.r ?? 0.36], [0.04 * i, 0, 0.03]));
  }
  return g;
}

function glass(o) {
  const g = new THREE.Group();
  g.add(mesh(geo.disc, mat("#dfe6e2", 0.05, { transparent: true, opacity: 0.35 }), [0, 0.2, 0], [0.16, 0.4, 0.16]));
  g.add(mesh(geo.disc, mat(o.fill, 0.35), [0, 0.16, 0], [0.145, 0.3, 0.145]));
  return g;
}

function cubesOf(o, rand) {
  return heap({ shape: geo.cube, colors: o.colors, count: o.count ?? 9, radius: 0.3, height: 0.16,
    size: [o.size ?? 0.13, o.size ?? 0.13, o.size ?? 0.13], flat: true }, rand);
}

function avocado(o, rand) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const t = i - 2;
    g.add(mesh(geo.sphere, [mat("#bccb6a", 0.55)][0], [t * 0.09, 0.05, Math.abs(t) * -0.03], [0.04, 0.05, 0.22], [0, t * 0.22, 0]));
    g.add(mesh(geo.sphere, mat("#33421f", 0.6), [t * 0.09 + 0.012, 0.045, Math.abs(t) * -0.03 + 0.012], [0.035, 0.045, 0.215], [0, t * 0.22, 0]));
  }
  return g;
}

// ---- catalogue → builder ----------------------------------------------------

const S = geo;
const rules = [
  [/psyllium/, () => ramekin({ fill: "#e6dbc2", gloss: 0.95, dome: 0.07 })],
  [/egg white|omelet/, () => flatbread({ color: "#f6f0df", edge: "#efe4c4", r: 0.3, h: 0.06, count: 1 })],
  [/egg, scrambled/, r => heap({ shape: S.lump, colors: ["#f3cf5a", "#f0c349", "#f6db7c"], count: 22, size: [0.07, 0.05, 0.07], height: 0.12 }, r)],
  [/egg/, (r, g) => eggs({ count: Math.max(2, Math.min(6, Math.round(g / 27))), yolk: true }, r)],
  [/drumstick/, () => slices({ count: 2, colors: ["#b86b33"], size: [0.12, 0.11, 0.24] }, rng(3))],
  [/liver/, r => heap({ shape: S.lump, colors: ["#5c2a22", "#6c3329"], count: 8, size: [0.1, 0.05, 0.13], flat: true }, r)],
  [/mince|ground beef/, r => heap({ shape: S.lump, colors: ["#8d5a3a", "#7a4c30", "#a06a45"], count: 60, size: [0.045, 0.035, 0.045] }, r)],
  [/tuna|sardines, canned/, r => heap({ shape: S.lump, colors: ["#c9a48e", "#d8b8a2", "#b88f78"], count: 40, size: [0.06, 0.035, 0.05], flat: true }, r)],
  [/sardine|mackerel/, () => slices({ count: 3, colors: ["#8e979b", "#7b858a"], size: [0.07, 0.06, 0.26] }, rng(5))],
  [/shrimp|prawn/, r => heap({ shape: S.ring, colors: ["#ee8a5c", "#f29a6b"], count: 9, size: [0.09, 0.09, 0.09], flat: true, height: 0.1 }, r)],
  [/salmon/, () => slices({ count: 3, colors: ["#e98a5f", "#ee9a6f"], size: [0.12, 0.1, 0.25], marks: /grill/.test(nameNow) ? "#6b3a20" : null }, rng(7))],
  [/cod|tilapia/, () => slices({ count: 3, colors: ["#f1e9d8", "#ebe1cc"], size: [0.12, 0.09, 0.25] }, rng(8))],
  [/beef|steak|mutton|goat/, () => slices({ count: 5, colors: ["#7a3d28", "#86452d"], size: [0.06, 0.1, 0.24], marks: "#3b1d12" }, rng(9))],
  [/pork/, () => slices({ count: 5, colors: ["#d9b394", "#ccA283"], size: [0.06, 0.1, 0.22] }, rng(10))],
  [/chicken|turkey/, () => slices({ count: 5, colors: ["#e3b27a", "#d9a265"], size: [0.065, 0.1, 0.24], marks: /grill|roast/.test(nameNow) ? "#7a4a22" : null }, rng(11))],
  [/paneer/, r => cubesOf({ colors: ["#f6efdc", "#f1e5c8", "#e9cf98"] }, r)],
  [/tofu/, r => cubesOf({ colors: ["#f1e9d1", "#ece0c2"] }, r)],
  [/tempeh/, r => cubesOf({ colors: ["#c8a46b", "#b8925a"], size: 0.14 }, r)],
  [/seitan|quorn|soy chunks/, r => heap({ shape: S.lump, colors: ["#b98d5e", "#a97c4f", "#c79c6c"], count: 14, size: [0.08, 0.06, 0.08] }, r)],
  [/whey/, () => bowl({ fill: "#efe2c8", gloss: 0.95 })],
  [/chana dal|moong dal|split/, () => bowl({ fill: "#e3b23c", gloss: 0.4 })],
  [/red lentil/, () => bowl({ fill: "#d4793a" })],
  [/lentil/, () => bowl({ fill: "#9d6a32", top: { shape: S.lowSphere, colors: ["#8a5a2a", "#a3733a"], count: 50, size: [0.025, 0.012, 0.025] } })],
  [/chickpea/, () => bowl({ fill: "#c9944f", top: { shape: S.lowSphere, colors: ["#dcb373", "#d3a862"], count: 26, size: [0.045, 0.04, 0.045] } })],
  [/kidney/, () => bowl({ fill: "#6e2b22", top: { shape: S.lowSphere, colors: ["#7d2a25", "#8e3429"], count: 24, size: [0.05, 0.025, 0.03] } })],
  [/black bean/, () => bowl({ fill: "#2a2422", top: { shape: S.lowSphere, colors: ["#24201f", "#322b28"], count: 28, size: [0.04, 0.02, 0.026] } })],
  [/navy|black-eyed/, () => bowl({ fill: "#d8ccb0", top: { shape: S.lowSphere, colors: ["#efe6d2", "#e6dbc1"], count: 28, size: [0.035, 0.02, 0.025] } })],
  [/mung/, () => bowl({ fill: "#6f7d3a", top: { shape: S.lowSphere, colors: ["#6d8b3e", "#5e7a34"], count: 50, size: [0.025, 0.018, 0.02] } })],
  [/edamame/, r => heap({ shape: S.sphere, colors: ["#7fa94a", "#8fb85a"], count: 40, size: [0.045, 0.035, 0.035] }, r)],
  [/yogurt|labneh|curd|kefir|cottage|ricotta/, () => bowl({ fill: "#f7f4ec", gloss: 0.3 })],
  [/milk/, () => glass({ fill: /almond|oat/.test(nameNow) ? "#efe3cd" : "#f8f6f0" })],
  [/cheddar/, r => cubesOf({ colors: ["#f0a83a", "#eba032"], size: 0.12 }, r)],
  [/feta|mozzarella|parmesan/, r => cubesOf({ colors: ["#faf7ec", "#f2ebd5"], size: 0.12 }, r)],
  // carbs
  [/brown rice|brown basmati/, r => mound({ base: "#c9a77a", colors: ["#c09a6a", "#cfae80", "#b78f5f"] }, r)],
  [/wild rice/, r => mound({ base: "#5b4535", colors: ["#3a2d24", "#6b5644", "#cfae80"], size: [0.065, 0.018, 0.018] }, r)],
  [/rice cake/, () => flatbread({ color: "#efe0bd", edge: "#e3cf9f", r: 0.22, h: 0.06, count: 3 })],
  [/rice noodle|soba|buckwheat noodle/, r => mound({ base: /soba|buck/.test(nameNow) ? "#8e7a5e" : "#f4ede0",
    colors: /soba|buck/.test(nameNow) ? ["#857158", "#9a8569"] : ["#f6f0e3", "#ece3d0"], shape: S.stick, count: 70, size: [0.012, 0.16, 0.012] }, r)],
  [/rice/, r => mound({ base: "#f1e6cf", colors: ["#fbf6ea", "#f5ecda", "#fffaf0"] }, r)],
  [/quinoa|millet|couscous|bulgur|buckwheat|farro|barley/, r => mound({ base: "#dcc38e", colors: ["#e2cf9e", "#d4b97f", "#ead9ad"], size: [0.026, 0.022, 0.026], count: 220 }, r)],
  [/oatmeal|polenta|porridge/, () => bowl({ fill: /polenta/.test(nameNow) ? "#efc85a" : "#dcc597", gloss: 0.6 })],
  [/oats|granola|muesli|cornflakes|cornmeal/, r => heap({ shape: S.disc, colors: ["#d8bf8f", "#cdb17d", "#e3cda0"], count: 90, size: [0.05, 0.006, 0.04], height: 0.2, radius: 0.38 }, r)],
  [/pasta/, r => mound({ base: "#efcf86", colors: ["#f0d08a", "#e8c477"], shape: S.disc, count: 70, size: [0.03, 0.1, 0.03] }, r)],
  [/roti|chapati|tortilla|pita/, () => flatbread({ color: "#e3c08a", edge: "#c99a5c", count: 3 })],
  [/rye/, () => breadSlices({ crumb: "#9f7650", crust: "#5b3a22" })],
  [/bread|sourdough|muffin/, () => breadSlices({ crumb: /whole/.test(nameNow) ? "#d4b27f" : "#efdfb8", crust: "#9a6131" })],
  [/sweet potato/, r => heap({ shape: S.cube, colors: ["#e3863a", "#da7a2f"], count: 9, size: [0.11, 0.1, 0.12], flat: true }, r)],
  [/potato|cassava/, r => heap({ shape: S.cube, colors: ["#e8d39a", "#eedcab"], count: 9, size: [0.12, 0.1, 0.12], flat: true }, r)],
  [/plantain|banana/, r => heap({ shape: S.disc, colors: ["#f1e2a8", "#ecd793"], count: 12, size: [0.08, 0.02, 0.08], flat: true, height: 0.06 }, r)],
  [/corn/, r => heap({ shape: S.sphere, colors: ["#f2c53d", "#f5cf55"], count: 80, size: [0.028, 0.025, 0.028] }, r)],
  [/apple|pear/, r => heap({ shape: S.halfUp, colors: [/apple/.test(nameNow) ? "#f4e9c6" : "#eef0c4"], count: 6, size: [0.07, 0.06, 0.18], flat: true }, r)],
  [/orange/, r => heap({ shape: S.halfUp, colors: ["#f39a2c", "#f5a33a"], count: 7, size: [0.06, 0.06, 0.15], flat: true }, r)],
  [/mango|apricot/, r => heap({ shape: S.cube, colors: ["#f2a52e", "#f0b040"], count: 12, size: [0.09, 0.08, 0.09], flat: true }, r)],
  [/grape/, r => heap({ shape: S.sphere, colors: ["#8fa04a", "#9cae58"], count: 16, size: [0.07, 0.07, 0.07] }, r)],
  [/blueberr/, r => heap({ shape: S.sphere, colors: ["#2f3a6a", "#3a4678"], count: 30, size: [0.045, 0.04, 0.045] }, r)],
  [/strawberr/, r => heap({ shape: S.cone, colors: ["#cf3434", "#d94040"], count: 8, size: [0.07, 0.07, 0.07] }, r)],
  [/raisin|dates/, r => heap({ shape: S.lump, colors: ["#4a2618", "#5b2f1e"], count: /dates/.test(nameNow) ? 6 : 40, size: /dates/.test(nameNow) ? [0.06, 0.05, 0.13] : [0.025, 0.02, 0.03] }, r)],
  // fats
  [/avocado oil|olive oil|sesame oil|canola|coconut oil/, () => ramekin({ fill: "#cda73b", gloss: 0.08, dome: 0.01 })],
  [/avocado/, r => avocado({}, r)],
  [/ghee|butter$/, () => ramekin({ fill: "#f2d27a", gloss: 0.35, dome: 0.03 })],
  [/peanut butter|almond butter|cashew butter|seed butter/, () => ramekin({ fill: "#b07a44", gloss: 0.45, dome: 0.06 })],
  [/tahini|hummus/, () => ramekin({ fill: /hummus/.test(nameNow) ? "#d9bf8c" : "#cfb07c", dome: 0.06 })],
  [/mayonnaise/, () => ramekin({ fill: "#f5ecd0", dome: 0.07 })],
  [/olive/, r => heap({ shape: S.sphere, colors: ["#2b2622", "#38302a"], count: 12, size: [0.06, 0.05, 0.07] }, r)],
  [/almond/, (r, g) => heap({ shape: S.sphere, colors: ["#9b5e34", "#8a5130", "#a86a3c"], count: nuts(g, 1.2), size: [0.05, 0.026, 0.085], flat: true }, r)],
  [/walnut/, (r, g) => heap({ shape: S.lump, colors: ["#b07f49", "#9e6f3e"], count: nuts(g, 0.5), size: [0.08, 0.055, 0.075] }, r)],
  [/cashew/, (r, g) => heap({ shape: S.ring, colors: ["#ead3a2", "#e2c792"], count: nuts(g, 0.7), size: [0.055, 0.06, 0.055], flat: true }, r)],
  [/peanut|pistachio|hazelnut|macadamia|brazil/, (r, g) => heap({ shape: S.sphere,
    colors: /pistachio/.test(nameNow) ? ["#a5a865", "#b6ad73"] : /macadamia/.test(nameNow) ? ["#efdcaa"] : /brazil/.test(nameNow) ? ["#6a4630"] : ["#c79a62", "#b98a52"],
    count: nuts(g, 1.4), size: [0.045, 0.035, 0.055] }, r)],
  [/seed/, r => heap({ shape: S.sphere,
    colors: /chia/.test(nameNow) ? ["#3a3633", "#6b6660"] : /pumpkin/.test(nameNow) ? ["#6f8a3f", "#7d9849"] : /sesame|hemp/.test(nameNow) ? ["#ecdcae", "#d8c58f"] : ["#6f6a5e", "#8a5a2b"],
    count: 160, size: [0.022, 0.01, 0.032], flat: true, height: 0.08, radius: 0.24 }, r)],
  // vegetables
  [/cauliflower/, r => florets({ colors: ["#efe7cf", "#e6dcbe", "#f3ecd8"], stem: "#e2dcb9" }, r)],
  [/broccoli/, r => florets({ colors: ["#3f7a3a", "#4e8a43", "#336d33", "#5c9a49"], stem: "#9fb45c" }, r)],
  [/brussels/, r => heap({ shape: S.lump, colors: ["#6f9a40", "#5e8a36"], count: 8, size: [0.08, 0.075, 0.08] }, r)],
  [/carrot/, r => heap({ shape: S.stick, colors: ["#e8812f", "#ef8f3c", "#df7426"], count: 11, size: [0.03, 0.3, 0.03], flat: false, height: 0.06 }, r)],
  [/tomato/, r => tomatoes({}, r)],
  [/radish|beetroot/, r => heap({ shape: /beet/.test(nameNow) ? S.cube : S.sphere, colors: /beet/.test(nameNow) ? ["#7a1f3d", "#8a2747"] : ["#d24a6a", "#e8e0dc"], count: 9, size: [0.09, 0.085, 0.09], flat: true }, r)],
  [/cucumber|zucchini|eggplant/, r => heap({ shape: S.disc, colors: /eggplant/.test(nameNow) ? ["#d8caa0"] : /zucchini/.test(nameNow) ? ["#dfe2b0", "#cfd69c"] : ["#e5edc5", "#dbe7b6"],
    count: 10, size: [0.1, 0.02, 0.1], flat: true, height: 0.06 }, r)],
  [/pepper/, r => heap({ shape: S.ring, colors: /red/.test(nameNow) ? ["#d23a2a", "#c33224"] : ["#4f8a32", "#5d9a3a"], count: 12, size: [0.1, 0.1, 0.08], flat: true, height: 0.06 }, r)],
  [/green bean|asparagus|okra/, r => heap({ shape: S.stick, colors: ["#4f8a32", "#5a9a3a", "#447a2a"], count: 12, size: [0.022, 0.32, 0.022], height: 0.05 }, r)],
  [/peas|sweetcorn/, r => heap({ shape: S.sphere, colors: /corn/.test(nameNow) ? ["#f2c53d"] : ["#79a83b", "#6c9a32"], count: 90, size: [0.03, 0.03, 0.03] }, r)],
  [/mixed vegetable/, r => heap({ shape: S.cube, colors: ["#79a83b", "#e8812f", "#f2c53d", "#4f8a32"], count: 60, size: [0.04, 0.04, 0.04] }, r)],
  [/mushroom/, r => heap({ shape: S.halfUp, colors: ["#8a6a4a", "#9b7a58"], count: 9, size: [0.09, 0.06, 0.09], flat: true }, r)],
  [/spinach, raw|kale, raw|lettuce|cabbage, raw|green cabbage/, r => heap({ shape: S.sphere, colors: ["#3f6e2e", "#4f8236", "#5c9040"], count: 14, size: [0.12, 0.012, 0.08], flat: true, height: 0.12 }, r)],
  [/spinach|kale|cabbage/, r => heap({ shape: S.lump, colors: ["#2f4d22", "#3a5a28"], count: 26, size: [0.07, 0.04, 0.07] }, r)],
  [/coleslaw/, () => bowl({ fill: "#e9e4c6", top: { shape: S.stick, colors: ["#e8812f", "#c7d79a", "#f2efdd"], count: 40, size: [0.01, 0.1, 0.01] } })],
  [/onion|garlic/, r => heap({ shape: S.ring, colors: ["#dcbf8c", "#e8d3a8"], count: 10, size: [0.09, 0.09, 0.09], flat: true }, r)],
  [/pumpkin|squash/, r => heap({ shape: S.cube, colors: ["#e08a3a", "#e89a48"], count: 9, size: [0.11, 0.1, 0.11], flat: true }, r)],
];

let nameNow = "";
function nuts(grams, perGram) { return Math.max(6, Math.min(40, Math.round(grams * perGram))); }

const fallback = {
  Protein: r => slices({ count: 4, colors: ["#d9b394"], size: [0.07, 0.1, 0.22] }, r),
  Carbs: r => mound({ base: "#efe0bd", colors: ["#f2e6c9"] }, r),
  Fat: () => ramekin({ fill: "#c9a24a" }),
  Dairy: () => bowl({ fill: "#f7f4ec" }),
  Vegetable: r => heap({ shape: S.lump, colors: ["#4f8236", "#5c9040"], count: 14, size: [0.07, 0.05, 0.07] }, r),
};

// Typical serving the base model is sized for; bigger portions grow by volume.
const reference = { Protein: 130, Carbs: 160, Fat: 20, Dairy: 170, Vegetable: 110 };

export function buildFood(food, grams) {
  nameNow = food.name.toLowerCase();
  const rand = rng(Number(food.id) || nameNow.length);
  const rule = rules.find(([re]) => re.test(nameNow));
  const group = rule ? rule[1](rand, grams) : (fallback[food.category] ?? fallback.Vegetable)(rand);
  const s = Math.min(1.22, Math.max(0.78, Math.cbrt(grams / (reference[food.category] ?? 120))));
  const holder = new THREE.Group();
  holder.add(group);
  group.scale.multiplyScalar(s);
  return holder;
}

export function shortName(name) {
  return name.replace(/\s*\(.*?\)/g, "").split(",")[0].replace(/\/.*/, "").trim();
}

export function disposeFood(group) {
  group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
}
