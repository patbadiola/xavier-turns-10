import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

let calm = true; // a still picture until the guest enters
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const YELLOW = 0xffd400, PURPLE = 0x7a3bff, RED = 0xff2020, INK = 0x0a0a0a;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("scene"), antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // refreshed every second frame in draw()
let quality = 1, frame = 0;

const scene = new THREE.Scene();
const AIR = new THREE.Color(0xc4e2ff), SEA = new THREE.Color(0x1487dc);
scene.fog = new THREE.Fog(AIR.clone(), 30, 95);
scene.background = scene.fog.color;
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xffffff, 0x8f86e8, 2.1));
const sun = new THREE.DirectionalLight(0xfff3d6, 2.4);
sun.position.set(-9, 18, 12);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, far: 50 });
scene.add(sun);

const clock = { value: 0 };
const plain = (color) => new THREE.MeshLambertMaterial({ color });
const inkMat = plain(INK), glass = new THREE.MeshStandardMaterial({ color: 0x8fe9ff, roughness: 0.1 });

/* ---------- Sky ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "varying vec3 p; void main(){ gl_FragColor = vec4(mix(vec3(.80,.92,1.), vec3(.16,.50,.98), smoothstep(-.02,.55,p.y)),1.); }",
}));
scene.add(sky);
const puff = new THREE.SphereGeometry(1, 16, 12);
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
const clouds = [[-34, 23, -60, 5], [30, 29, -66, 6], [4, 37, -75, 5], [-60, 34, -40, 6], [58, 20, -38, 5]].map(([x, y, z, s]) => {
  const g = new THREE.Group();
  for (const [a, b, r] of [[0, 0, 1], [1.2, -0.15, 0.75], [-1.2, -0.2, 0.7], [0.5, 0.45, 0.7], [2, -0.35, 0.45], [-2, -0.35, 0.45]]) {
    const m = new THREE.Mesh(puff, cloudMat);
    m.position.set(a, b, 0);
    m.scale.set(r, r * 0.7, r * 0.6);
    g.add(m);
  }
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  scene.add(g);
  return g;
});

/* ---------- Tiled arena blocks, like the RIVALS maps ---------- */
function tileTexture(base, line, mark) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  x.fillStyle = line; x.fillRect(0, 126, 256, 4); x.fillRect(126, 0, 4, 256);
  x.fillStyle = mark; x.fillRect(102, 122, 52, 12); x.fillRect(122, 102, 12, 52);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const tile = new THREE.MeshLambertMaterial({ map: tileTexture("#dcdefa", "#bfc3ee", "#9a9fdc") });
const poolTile = new THREE.MeshLambertMaterial({ map: tileTexture("#4fb9f5", "#8fd8ff", "#c9f0ff") });

function block(x, y, z, w, h, d, mat = tile) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * size[i >> 2][0] / 2, uv.getY(i) * size[i >> 2][1] / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}
const PX = 8, PZ = 5, DECK = 0.35, FLOOR = -3.6;
for (const s of [-1, 1]) {
  block(s * (PX + 20), FLOOR, 0, 40, DECK - FLOOR, 90);
  block(0, FLOOR, s * (PZ + 20), PX * 2, DECK - FLOOR, 40);
  block(s * (PX - 0.06), FLOOR, 0, 0.14, 3.8, PZ * 2, poolTile);
  block(0, FLOOR, s * (PZ - 0.06), PX * 2, 3.8, 0.14, poolTile);
}
for (const b of [
  [-14, -9, 8, 7, 6], [-7, -13, 8, 10, 6], [1, -15, 7, 6, 6], [8, -13, 7, 11, 6], [15, -9, 8, 6, 7], [-19, -2, 6, 12, 7], [20, -1, 6, 10, 7],
  [-12, -5, 3, 2, 3], [11.5, -5.5, 4, 1.6, 3], [-17, 9, 6, 5, 6], [18, 10, 6, 6, 6], [-26, -18, 12, 18, 10], [27, -18, 12, 16, 10], [3, -28, 16, 15, 8],
]) block(b[0], DECK, b[1], b[2], b[3], b[4]);

/* ---------- Water: a live wave grid that players, toys and jets push around ---------- */
const NX = 96, NZ = 60, CELL = PX * 2 / NX, ROW = NX + 1;
const waves = new Float32Array(ROW * (NZ + 1)), rise = new Float32Array(waves.length);
function disturb(x, z, radius, amount) {
  const cx = (x + PX) / CELL, cz = (z + PZ) / CELL, r = radius / CELL;
  for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(NZ, cz + r); j++)
    for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(NX, cx + r); i++) {
      const d = Math.hypot(i - cx, j - cz) / r;
      if (d < 1) waves[j * ROW + i] += amount * (0.5 + 0.5 * Math.cos(d * Math.PI));
    }
}
function spreadWaves() {
  for (let j = 0, k = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++, k++) {
      // Pool walls reflect: an edge cell sees itself as its missing neighbour
      const around = waves[i ? k - 1 : k] + waves[i < NX ? k + 1 : k] + waves[j ? k - ROW : k] + waves[j < NZ ? k + ROW : k];
      rise[k] = (rise[k] + (around / 4 - waves[k]) * 0.5) * 0.989;
    }
  for (let k = 0; k < waves.length; k++) waves[k] = Math.max(-0.55, Math.min(0.55, (waves[k] + rise[k]) * 0.998));
}
// Slow swell, the same three sines in the shader and here, so floating things sit on what you see
const SWELL = [[0.075, 1.1, 0.6, 1.5], [0.06, -0.7, 1.7, -1.9], [0.028, 2.9, -2.1, 2.8]];
const gridAt = (x, z) => {
  const i = THREE.MathUtils.clamp(Math.round((x + PX) / CELL), 1, NX - 1), j = THREE.MathUtils.clamp(Math.round((z + PZ) / CELL), 1, NZ - 1);
  return j * ROW + i;
};
function surface(x, z) {
  let h = waves[gridAt(x, z)];
  for (const [amp, a, b, s] of SWELL) h += amp * Math.sin(a * x + b * z + s * clock.value);
  return h;
}
const inPool = (x, z) => Math.abs(x) < PX && Math.abs(z) < PZ;

const causticGLSL = `float caustic(vec2 uv){ vec2 p = mod(uv*6.2832, 6.2832) - 250.; vec2 i = p; float c = 1.;
  for(int n=0;n<4;n++){ float t = time*.55*(1.-3.5/float(n+1));
    i = p + vec2(cos(t-i.x)+sin(t+i.y), sin(t-i.y)+cos(t+i.x));
    c += 1./length(vec2(p.x/(sin(i.x+t)/.005), p.y/(cos(i.y+t)/.005))); }
  c = 1.17 - pow(c/4., 1.4); return clamp(pow(abs(c), 8.), 0., 1.); }`;
const waterGeo = new THREE.PlaneGeometry(PX * 2, PZ * 2, NX, NZ).rotateX(-Math.PI / 2);
const waveData = new THREE.BufferAttribute(new Float32Array(waves.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
waterGeo.setAttribute("wave", waveData);
const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
  uniforms: { time: clock, pool: { value: new THREE.Vector2(PX, PZ) } },
  transparent: true, side: THREE.DoubleSide, depthWrite: false,
  vertexShader: `uniform float time; attribute vec3 wave; varying vec3 w; varying vec3 g;
    void main(){ vec3 p = position; g = wave;
      ${SWELL.map(([amp, a, b, s]) => `{ float q = ${a.toFixed(3)}*p.x + ${b.toFixed(3)}*p.z + ${s.toFixed(3)}*time; g += ${amp.toFixed(3)}*vec3(sin(q), ${a.toFixed(3)}*cos(q), ${b.toFixed(3)}*cos(q)); }`).join("\n      ")}
      p.y += g.x; w = p; gl_Position = projectionMatrix * viewMatrix * vec4(p,1.); }`,
  fragmentShader: `uniform float time; uniform vec2 pool; varying vec3 w; varying vec3 g;
    ${causticGLSL}
    void main(){
      vec2 s = g.yz + .05*vec2(sin(w.x*7.+w.z*3.+time*3.), cos(w.z*8.-w.x*2.-time*2.6));
      vec3 n = normalize(vec3(-s.x, 1., -s.y)), v = normalize(cameraPosition-w);
      if (v.y < 0.) n = -n;
      float f = pow(1.-clamp(dot(v,n),0.,1.), 3.);
      float c = caustic(w.xz*.16 - s*.22);
      vec3 col = mix(vec3(.03,.50,.90), vec3(.58,.88,1.), clamp(f*.8 + g.x*.9, 0., 1.)) + c*vec3(.5,.46,.38);
      float glint = pow(max(dot(n, normalize(normalize(vec3(-9.,18.,12.))+v)), 0.), 240.);
      col *= 1. + clamp(dot(s, vec2(-.55,.85)), -.6, .7)*.75;
      vec2 e = pool - abs(w.xz);
      float edge = 1.-smoothstep(0.,.3,min(e.x,e.y)+.08*sin(w.x*3.+w.z*3.+time*2.));
      float foam = clamp(smoothstep(.13,.3,g.x) + smoothstep(.55,1.2,length(g.yz)), 0., 1.);
      col = mix(col, vec3(1.), max(edge*.7, foam*.8)) + glint*.9;
      gl_FragColor = vec4(col, mix(.72,.96,max(max(f,edge),foam))); }`,
}));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(PX * 2, PZ * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: { time: clock },
  vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `uniform float time; varying vec3 w; ${causticGLSL}
    void main(){ gl_FragColor = vec4(mix(vec3(.05,.42,.80), vec3(.65,.95,1.), caustic(w.xz*.22)*.85), 1.); }`,
}));
floor.position.y = FLOOR + 0.02;
scene.add(water, floor);
let waveTime = 0;
function moveWater(dt) {
  for (waveTime += dt; waveTime > 1 / 60; waveTime -= 1 / 60) spreadWaves();
  const a = waveData.array;
  for (let j = 0, k = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++, k++) {
      a[k * 3] = waves[k];
      a[k * 3 + 1] = (waves[i < NX ? k + 1 : k] - waves[i ? k - 1 : k]) / (2 * CELL);
      a[k * 3 + 2] = (waves[j < NZ ? k + ROW : k] - waves[j ? k - ROW : k]) / (2 * CELL);
    }
  waveData.needsUpdate = true;
}

/* ---------- Blue pergola, borrowed from the real venue ---------- */
{
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.34, 3.6), plain(0x3aa6c4), 20);
  const m = new THREE.Object3D();
  for (let i = 0; i < 20; i++) {
    const a = i / 19;
    m.position.set(-7.6 + a * 15.2, 3.6 + Math.sin(a * Math.PI) * 0.9, -7.8);
    m.rotation.z = Math.cos(a * Math.PI) * 0.18;
    m.updateMatrix();
    slats.setMatrixAt(i, m.matrix);
  }
  slats.castShadow = true;
  scene.add(slats);
  const post = new THREE.CylinderGeometry(0.13, 0.13, 3.4, 12), white = plain(0xffffff);
  for (const x of [-7.2, 7.2]) for (const z of [-9.2, -6.8]) {
    const p = new THREE.Mesh(post, white);
    p.position.set(x, DECK + 1.7, z);
    p.castShadow = true;
    scene.add(p);
  }
}

/* ---------- Pool toys ---------- */
const toys = [];
function toy(x, z, y, thing) {
  const mesh = new THREE.Group(), tip = new THREE.Group(), turn = new THREE.Group();
  turn.add(thing); tip.add(turn); mesh.add(tip);
  mesh.position.set(x, y, z);
  thing.traverse((o) => { o.castShadow = true; });
  scene.add(mesh);
  toys.push({ mesh, tip, turn, x, z, y, vx: 0, vz: 0, spin: toys.length * 1.7 });
}
function stripes(colors, n) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 8;
  const x = c.getContext("2d");
  for (let i = 0; i < n; i++) { x.fillStyle = colors[i % colors.length]; x.fillRect(i * 256 / n, 0, 256 / n + 1, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ring = (colors) => new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.3, 16, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: stripes(colors, 8), roughness: 0.35 }));
toy(-4.6, 1.9, 0.12, ring(["#7a3bff", "#ffffff"]));
toy(5.2, 2.5, 0.12, ring(["#ff2020", "#ffffff"]));
toy(1.6, 2.9, 0.42, new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), new THREE.MeshStandardMaterial({ map: stripes(["#ffd400", "#ffffff", "#7a3bff", "#ffffff", "#ff2020", "#ffffff"], 6), roughness: 0.35 })));
{
  const duck = new THREE.Group(), y = new THREE.MeshStandardMaterial({ color: YELLOW, roughness: 0.35 });
  const ball = (r, x, h, z, mat, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat); m.position.set(x, h, z); m.scale.set(sx, sy, sz); duck.add(m); };
  ball(0.7, 0, 0.15, 0, y, 0.9, 0.65, 1.15);
  ball(0.42, 0, 0.82, 0.42, y);
  ball(0.17, 0, 0.76, 0.86, plain(0xff8a00), 1.3, 0.5, 1);
  ball(0.22, 0, 0.5, -0.78, y);
  for (const s of [-1, 1]) ball(0.065, s * 0.2, 0.94, 0.76, inkMat);
  toy(-1.5, -2.9, 0.05, duck);
}

/* ---------- XAVIER badge, built like the RIVALS logo ---------- */
function rounded(points, r, Type = THREE.Shape) {
  const s = new Type(), n = points.length;
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[(i + n - 1) % n], [bx, by] = points[(i + 1) % n];
    const la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y);
    const ra = Math.min(r, la / 2.2), rb = Math.min(r, lb / 2.2);
    const p = [x + (ax - x) / la * ra, y + (ay - y) / la * ra], q = [x + (bx - x) / lb * rb, y + (by - y) / lb * rb];
    i ? s.lineTo(...p) : s.moveTo(...p);
    s.quadraticCurveTo(x, y, ...q);
  });
  s.closePath();
  return s;
}
// Moves every side of a convex, counter-clockwise outline outward by `by` (negative: inward).
function grow(points, by) {
  const n = points.length;
  const sides = points.map(([x, y], i) => {
    const [u, v] = points[(i + 1) % n], l = Math.hypot(u - x, v - y), nx = (v - y) / l, ny = -(u - x) / l;
    return [nx, ny, nx * x + ny * y + by];
  });
  return sides.map(([a2, b2, c2], i) => {
    const [a1, b1, c1] = sides[(i + n - 1) % n], det = a1 * b2 - a2 * b1;
    return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
  });
}
const LETTERS = {
  X: [[[0, 0], [0.3, 0], [0.42, 0.28], [0.54, 0], [0.84, 0], [0.58, 0.5], [0.84, 1], [0.54, 1], [0.42, 0.72], [0.3, 1], [0, 1], [0.26, 0.5]]],
  A: [[[0, 0], [0.29, 0], [0.33, 0.19], [0.53, 0.19], [0.57, 0], [0.86, 0], [0.61, 1], [0.25, 1]], [[0.375, 0.4], [0.485, 0.4], [0.43, 0.68]]],
  V: [[[0.22, -0.24], [0.5, -0.12], [0.88, 1.32], [0.6, 1.2], [0.39, 0.42], [0.29, 1], [0, 1], [0.19, 0]]],
  I: [[[0, 0], [0.29, 0], [0.49, 1], [0.2, 1]]],
  E: [[[0, 0], [0.62, 0], [0.62, 0.24], [0.3, 0.24], [0.3, 0.39], [0.56, 0.39], [0.56, 0.61], [0.3, 0.61], [0.3, 0.76], [0.62, 0.76], [0.62, 1], [0, 1]]],
  R: [[[0, 0], [0.29, 0], [0.29, 0.31], [0.37, 0.31], [0.5, 0], [0.82, 0], [0.64, 0.38], [0.8, 0.54], [0.8, 0.82], [0.62, 1], [0, 1]], [[0.29, 0.54], [0.46, 0.54], [0.53, 0.6], [0.53, 0.7], [0.46, 0.77], [0.29, 0.77]]],
};
const face = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.18 });
const side = plain(0xa9a9b8), black = new THREE.MeshBasicMaterial({ color: INK });
const badge = new THREE.Group();
function halfBadge(outline, color, deep, letters) {
  const g = new THREE.Group();
  const solid = (shape, z, depth, mat, extra = {}) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6, ...extra }), mat);
    m.position.set(-2.27, -0.5, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  solid(rounded(grow(outline, 0.11), 0.26), -0.3, 0.42, black);
  solid(rounded(outline, 0.2), 0, 0.16, plain(deep));
  const rim = rounded(outline, 0.2);
  rim.holes.push(rounded(grow(outline, -0.11), 0.12, THREE.Path));
  solid(rim, 0, 0.3, new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.25 }));
  for (const [ch, x] of letters) {
    const [o, hole] = LETTERS[ch].map((pts) => pts.map(([a, b]) => [a + x, b]));
    const shape = rounded(o, 0.045);
    if (hole) shape.holes.push(rounded(hole, 0.03, THREE.Path));
    if (ch === "V") solid(shape, -0.28, 0.42, black, { bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.1, bevelSegments: 2 });
    solid(shape, 0.16, 0.4, [face, side]);
  }
  badge.add(g);
  return g;
}
const leftHalf = halfBadge([[-0.5, -0.3], [1.72, -0.3], [1.96, -0.05], [2.32, 1.3], [-0.22, 1.3]], YELLOW, 0xdda600, [["X", 0], ["A", 0.84], ["V", 1.62]]);
const rightHalf = halfBadge([[2.3, -0.3], [5.04, -0.3], [4.78, 1.3], [2.9, 1.3], [2.66, 1.05]], PURPLE, 0x4a1fc0, [["I", 2.5], ["E", 3.08], ["R", 3.78]]);
badge.position.set(0, 4.1, -0.5);
scene.add(badge);

/* ---------- Droplets: blaster shots, splashes and confetti ---------- */
const rnd = (from, to) => from + Math.random() * (to - from);
const dot = new THREE.SphereGeometry(1, 7, 5), tmp = new THREE.Object3D(), a = V(0, 0, 0), b = V(0, 0, 0), tint = new THREE.Color();
const MAX = 900, GRAVITY = 11, WET = [0xd6f7ff, 0xffffff, 0xa9ecff];
const spray = new THREE.InstancedMesh(dot, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX);
spray.frustumCulled = false;
scene.add(spray);
const drops = Array.from({ length: MAX }, (_, i) => { spray.setColorAt(i, tint.set(0xffffff)); return { p: V(0, 0, 0), v: V(0, 0, 0), r: 0, on: false, by: null }; });
let nextDrop = 0;
function emit(x, y, z, vx, vy, vz, r, color, by = null) {
  const i = nextDrop, d = drops[i];
  nextDrop = (nextDrop + 1) % MAX;
  d.p.set(x, y, z); d.v.set(vx, vy, vz); d.r = r; d.on = true; d.by = by;
  spray.setColorAt(i, tint.set(color));
  spray.instanceColor.needsUpdate = true;
}
function splash(x, z, power) {
  disturb(x, z, 0.5 + power * 0.45, -0.42 * power);
  for (let i = 0; i < 26 * power; i++) {
    const t = rnd(0, 6.283), out = rnd(0.5, 2.6) * power;
    emit(x + Math.cos(t) * 0.4, 0.15, z + Math.sin(t) * 0.4, Math.cos(t) * out, rnd(2, 6.2) * Math.sqrt(power), Math.sin(t) * out, rnd(0.04, 0.12), WET[i % 3]);
  }
}
function burst(colors, y) {
  for (let i = 0; i < 240; i++) emit(rnd(-3.6, 3.6), y, rnd(-0.5, 2), rnd(-6, 6), rnd(5, 14), rnd(-4, 4), rnd(0.05, 0.17), colors[i % colors.length]);
}

/* ---------- Blocky players ---------- */
const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
function part(parent, w, h, d, x, y, z, mat, outline = true) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.22), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (outline) m.add(new THREE.Mesh(new RoundedBoxGeometry(w + 0.07, h + 0.07, d + 0.07, 3, Math.min(w, h, d) * 0.24), edgeMat));
  parent.add(m);
  return m;
}
const HIP = 1.05;
function player(side, blaster) {
  const group = new THREE.Group(), tilt = new THREE.Group(), g = new THREE.Group();
  const skin = plain(RED), shorts = plain(side < 0 ? PURPLE : YELLOW);
  tilt.position.y = HIP;
  g.position.y = -HIP;
  tilt.add(g);
  group.add(tilt);
  part(g, 1, 1.05, 0.52, 0, 1.55, 0, skin);
  const head = part(g, 0.66, 0.66, 0.66, 0, 2.46, 0, skin);
  part(head, 0.72, 0.2, 0.1, 0, 0.08, 0.31, glass, false);
  part(head, 0.7, 0.07, 0.69, 0, 0.08, 0, inkMat, false);
  part(head, 0.26, 0.05, 0.04, 0, -0.17, 0.33, plain(0xffffff), false);
  const limb = (x, y, w, short) => {
    const j = new THREE.Group();
    j.position.set(x, y, 0);
    part(j, w, 1.02, w, 0, -0.45, 0, skin);
    if (short) part(j, w + 0.08, 0.52, w + 0.08, 0, -0.18, 0, short, false);
    g.add(j);
    return j;
  };
  const legL = limb(-0.26, 1.02, 0.46, shorts), legR = limb(0.26, 1.02, 0.46, shorts);
  const armL = limb(-0.72, 1.92, 0.4), armR = limb(0.72, 1.92, 0.4);
  const gun = new THREE.Group();
  gun.position.set(-0.1, -1.05, 0.12);
  gun.rotation.x = Math.PI / 2;
  part(gun, 0.26, 0.34, 1.25, 0, 0.1, 0.25, plain(blaster), false);
  part(gun, 0.2, 0.42, 0.2, 0, -0.16, -0.1, inkMat, false);
  part(gun, 0.28, 0.12, 0.5, 0, -0.1, 0.5, plain(0xff8a00), false);
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 12).rotateX(Math.PI / 2), glass);
  tank.position.set(0, 0.42, 0.1);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 12).rotateX(Math.PI / 2), plain(0xff8a00));
  nozzle.position.set(0, 0.12, 1.02);
  gun.add(tank, nozzle);
  armR.add(gun);
  scene.add(group);
  return {
    side, group, tilt, head, skin, legL, legR, armL, armR, nozzle, pos: group.position, goal: V(0, 0, 0), from: V(0, 0, 0), last: V(0, 0, 0), push: V(0, 0, 0),
    mode: "deck", field: null, timer: 0, wait: 0, foe: null, retarget: 0, trigger: 0, firing: false, flow: 0, wet: 0, flash: 0, dunk: 0, prone: 0, step: rnd(0, 6), hop: 0, hopSpeed: 0, k: 0, span: 1, lift: 0, flip: 0, wake: 0, splashed: false,
  };
}
const players = [player(-1, 0x39c84a), player(1, 0x2ab7ff), player(-1, YELLOW), player(1, 0x39c84a), player(-1, 0xff5a1f), player(1, 0xff5a1f)];

/* ---------- Where each team plays: [x from, x to, z from, z to, ground], x measured from the middle ---------- */
let tall = null;
const swimField = () => (tall ? [0.5, 2.7, -3.4, 1.9, 0] : [0.9, 6.3, -3.4, 2.3, 0]);
const deckFields = (side) => (tall
  ? [[0.9, 3.2, -5.9, -5.5, DECK], [0.9, 3.2, -7.5, -7.1, DECK]]
  : [[8.8, 9.9, -3, -0.3, DECK], [2.4, 6.2, -5.9, -5.5, DECK], side < 0 ? [11.2, 12.9, -5.6, -4, DECK + 2] : [10.2, 12.6, -6.2, -4.6, DECK + 1.6]]);
const spotIn = (f, side) => V(side * rnd(f[0], f[1]), f[4], rnd(f[2], f[3]));
const TREAD = -1.5;

function arrange(isTall) {
  if (isTall === tall) return;
  tall = isTall;
  players.forEach((p, i) => {
    const swim = i > 3, fields = deckFields(p.side);
    p.mode = swim ? "tread" : "deck";
    p.field = swim ? swimField() : fields[(i >> 1) % fields.length];
    p.pos.copy(spotIn(p.field, p.side));
    if (swim) p.pos.y = TREAD;
    p.last.copy(p.pos);
    p.goal.copy(p.pos);
    p.timer = rnd(2, 8);
    p.group.rotation.y = -p.side * 1.3;
  });
  const wide = tall ? 2.6 : 6.6;
  toys.forEach((o) => { o.x = THREE.MathUtils.clamp(o.x, -wide, wide); });
}
function leap(p, field, mode, flip) {
  p.from.copy(p.pos);
  p.field = field;
  p.goal.copy(spotIn(field, p.side));
  if (mode === "tread") p.goal.y = TREAD;
  else if (p.mode !== "deck") splash(p.pos.x, p.pos.z, 0.8);
  p.next = mode;
  p.mode = "leap";
  p.k = 0;
  p.span = 0.85 + Math.abs(p.goal.y - p.from.y) * 0.08;
  p.lift = 1.5 + Math.max(0, p.goal.y - p.from.y) * 0.35;
  p.flip = flip;
  p.hop = p.hopSpeed = 0;
  p.splashed = false;
}
const turnTo = (from, to, amount) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * amount;
const mix = THREE.MathUtils.lerp;

function think(p, dt) {
  const wetNow = players.filter((q) => q.mode === "tread" || q.mode === "swim" || q.next === "tread" && q.mode === "leap").length;
  p.timer -= dt;
  p.retarget -= dt;
  if (!p.foe || p.retarget < 0) {
    const foes = players.filter((q) => q.side !== p.side);
    p.foe = foes[Math.floor(Math.random() * foes.length)];
    p.retarget = rnd(1.8, 3.6);
  }
  const walk = (speed) => {
    a.copy(p.goal).sub(p.pos).setY(0);
    const far = a.length();
    if (far > 0.12) p.pos.addScaledVector(a, Math.min(1, speed * dt / far));
    return far < 0.25;
  };
  if (p.mode === "deck") {
    if (walk(3.4)) {
      p.wait -= dt;
      if (p.wait < 0) { p.goal.copy(spotIn(p.field, p.side)); p.wait = rnd(0, 0.5); if (Math.random() < 0.4 && !p.hop) p.hopSpeed = 5.2; }
    }
    p.hopSpeed -= GRAVITY * 1.3 * dt;
    p.hop = Math.max(0, p.hop + p.hopSpeed * dt);
    if (!p.hop) p.hopSpeed = Math.max(0, p.hopSpeed);
    p.pos.y = p.field[4] + p.hop;
    if (p.timer < 0) { p.timer = rnd(5, 9); if (wetNow < 4) leap(p, swimField(), "tread", Math.random() < 0.6 ? 1 : 0); }
  } else if (p.mode === "swim" || p.mode === "tread") {
    if (p.mode === "swim") { if (walk(2.9)) { p.mode = "tread"; p.wait = rnd(1.4, 2.8); } }
    else if ((p.wait -= dt) < 0) { p.goal.copy(spotIn(p.field, p.side)); p.mode = "swim"; }
    p.dunk = Math.max(0, p.dunk - dt);
    const under = p.dunk ? Math.sin(Math.min(1, p.dunk / 0.9) * Math.PI) * 1.5 : 0;
    p.pos.y = mix(TREAD, -1.16, p.prone) + surface(p.pos.x, p.pos.z) * 0.8 - under;
    if (p.timer < 0) {
      p.timer = rnd(4, 8);
      if (wetNow > 2) { const f = deckFields(p.side); leap(p, f[Math.floor(Math.random() * f.length)], "deck", 0); }
    }
  } else {
    p.k = Math.min(1, p.k + dt / p.span);
    p.pos.lerpVectors(p.from, p.goal, p.k);
    p.pos.y += 4 * p.lift * p.k * (1 - p.k);
    if (p.next === "tread" && !p.splashed && p.k > 0.5 && p.pos.y < -0.1) { p.splashed = true; splash(p.pos.x, p.pos.z, 1.7); }
    if (p.k === 1) { p.mode = p.next; p.next = null; p.wait = rnd(0.8, 2); p.goal.copy(p.pos); }
  }

  // Knocked back by hits; teammates and rivals do not overlap
  if (p.mode !== "leap") {
    p.pos.addScaledVector(p.push, dt);
    for (const q of players) {
      if (q === p || q.mode === "leap" || Math.abs(q.pos.y - p.pos.y) > 2) continue;
      a.copy(p.pos).sub(q.pos).setY(0);
      const gap = a.length();
      if (gap < 1.35 && gap > 0.01) p.pos.addScaledVector(a, (1.35 - gap) * 3 * dt / gap);
    }
    const f = p.field;
    p.pos.x = p.side * THREE.MathUtils.clamp(p.pos.x * p.side, f[0], f[1]);
    p.pos.z = THREE.MathUtils.clamp(p.pos.z, f[2], f[3]);
  }
  p.push.multiplyScalar(Math.exp(-dt * 5));
  p.wet = Math.max(0, p.wet - dt * 2.5);
  p.flash = Math.max(0, p.flash - dt * 5);
}

function pose(p, dt) {
  const swim = p.mode === "swim", tread = p.mode === "tread", air = p.mode === "leap";
  const moved = Math.hypot(p.pos.x - p.last.x, p.pos.z - p.last.z) / Math.max(dt, 0.001);
  const go = Math.atan2(p.pos.x - p.last.x, p.pos.z - p.last.z);
  p.last.copy(p.pos);
  const ease = 1 - Math.exp(-dt * 9);
  a.copy(p.foe.pos).sub(p.pos);
  const foeYaw = Math.atan2(a.x, a.z), foeFar = Math.hypot(a.x, a.z);
  p.group.rotation.y = turnTo(p.group.rotation.y, swim ? go : foeYaw, ease * 0.8);
  p.prone += ((swim ? 1 : 0) - p.prone) * ease * 0.7;
  p.tilt.rotation.x = p.prone * 1.38 + (air ? p.flip * 6.283 * THREE.MathUtils.smoothstep(p.k, 0.1, 0.85) : 0);
  p.tilt.rotation.z = swim ? Math.sin(p.step) * 0.22 : mix(p.tilt.rotation.z, 0, ease);
  p.head.rotation.x = -p.prone * 0.95;
  p.step += dt * (swim ? 7.5 : tread ? 4.5 : air ? 0 : 2 + moved * 3);
  const s = Math.sin(p.step), c = Math.cos(p.step);
  const aim = -Math.PI / 2 - Math.atan2(a.y, foeFar) - 0.1 - (p.firing ? Math.random() * 0.05 : 0);
  const to = swim ? [s * 0.45, -s * 0.45, -1.7 + s * 1.45, 0.25 + c * 0.35, -1.7 - s * 1.45, -0.2]
    : tread ? [s * 0.55 - 0.3, -s * 0.55 - 0.3, -0.7 + c * 0.3, -0.9 - s * 0.35, aim, -0.1]
    : air || p.hop ? [0.9, -0.95, -2.5, -0.5, aim, -0.1]
    : [s * 0.9 * Math.min(1, moved / 2), -s * 0.9 * Math.min(1, moved / 2), -1.15 + s * 0.25, 0.5, aim, -0.1];
  const fast = 1 - Math.exp(-dt * 16);
  p.legL.rotation.x = mix(p.legL.rotation.x, to[0], fast);
  p.legR.rotation.x = mix(p.legR.rotation.x, to[1], fast);
  p.armL.rotation.x = mix(p.armL.rotation.x, to[2], fast);
  p.armL.rotation.z = mix(p.armL.rotation.z, to[3], fast);
  p.armR.rotation.x = mix(p.armR.rotation.x, to[4], fast);
  p.armR.rotation.z = mix(p.armR.rotation.z, to[5], fast);
  p.skin.emissive.setScalar(p.flash * 0.04);

  // Swimmers leave a wake and kick up water
  if (swim || tread) {
    const fx = Math.sin(p.group.rotation.y), fz = Math.cos(p.group.rotation.y);
    if (swim) { disturb(p.pos.x + fx * 1.3, p.pos.z + fz * 1.3, 0.6, 2.6 * dt); disturb(p.pos.x - fx * 0.5, p.pos.z - fz * 0.5, 0.75, -2.9 * dt); }
    else disturb(p.pos.x, p.pos.z, 0.8, Math.sin(p.step) * 2.2 * dt);
    for (p.wake += dt * (swim ? 26 : 3); p.wake > 1; p.wake--) {
      const arm = swim && Math.random() < 0.4, at = arm ? 1.5 : -1.1, off = arm ? Math.sign(c) * 0.65 : rnd(-0.3, 0.3);
      emit(p.pos.x + fx * at + fz * off, 0.12, p.pos.z + fz * at - fx * off, rnd(-0.9, 0.9) - fx, rnd(1.2, 3.2), rnd(-0.9, 0.9) - fz, rnd(0.03, 0.08), WET[p.wake & 1]);
    }
  }

  // Blaster: short bursts, only when it points at the rival
  p.trigger -= dt;
  if (p.trigger < 0) { p.firing = !p.firing; p.trigger = p.firing ? rnd(0.5, 1.2) : rnd(0.3, 1); }
  const lined = Math.abs(Math.atan2(Math.sin(foeYaw - p.group.rotation.y), Math.cos(foeYaw - p.group.rotation.y))) < 0.4;
  if (p.firing && lined && !swim && !p.dunk && !(air && p.flip)) {
    p.group.updateMatrixWorld();
    p.nozzle.getWorldPosition(b);
    for (p.flow += dt * 34; p.flow > 1; p.flow--) {
      const tx = p.foe.pos.x + rnd(-0.35, 0.35), ty = p.foe.pos.y + 1.75 + rnd(-0.3, 0.3), tz = p.foe.pos.z + rnd(-0.35, 0.35);
      const t = Math.max(0.3, Math.hypot(tx - b.x, tz - b.z) / 12.5);
      emit(b.x, b.y, b.z, (tx - b.x) / t, (ty - b.y) / t + GRAVITY * t / 2, (tz - b.z) / t, rnd(0.06, 0.1), WET[p.flow & 1], p);
    }
  }
}

function soaked(p, d) {
  p.flash = 1;
  p.push.x += d.v.x * 0.05;
  p.push.z += d.v.z * 0.05;
  if (Math.random() < 0.5) for (let i = 0; i < 3; i++) emit(d.p.x, d.p.y, d.p.z, rnd(-2, 2) - d.v.x * 0.1, rnd(1, 3), rnd(-2, 2) - d.v.z * 0.1, rnd(0.03, 0.06), 0xffffff);
  if (++p.wet < 15 || p.mode === "leap") return;
  // Soaked through: knocked into the pool, or dunked if already swimming
  p.wet = 0;
  if (p.mode === "deck") leap(p, swimField(), "tread", -1);
  else if (!p.dunk) { p.dunk = 0.9; splash(p.pos.x, p.pos.z, 1.2); }
}

function moveDrops(dt) {
  drops.forEach((d, i) => {
    if (d.on) {
      d.v.y -= GRAVITY * dt;
      d.p.addScaledVector(d.v, dt);
      if (d.by) for (const q of players) {
        if (q.side === d.by.side || Math.abs(d.p.y - q.pos.y - 1.6) > 1.1 || Math.hypot(d.p.x - q.pos.x, d.p.z - q.pos.z) > 0.62) continue;
        d.on = false;
        soaked(q, d);
        break;
      }
      const pool = inPool(d.p.x, d.p.z);
      if (d.on && d.v.y < 0 && d.p.y < (pool ? surface(d.p.x, d.p.z) : DECK)) {
        d.on = false;
        if (pool) disturb(d.p.x, d.p.z, 0.34, d.by ? -0.09 : -0.045);
      }
    }
    tmp.position.copy(d.p);
    if (d.on && d.by) { tmp.lookAt(b.copy(d.p).add(d.v)); tmp.scale.set(d.r, d.r, d.r * 2.6); }
    else { tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(d.on ? d.r : 0); }
    tmp.updateMatrix();
    spray.setMatrixAt(i, tmp.matrix);
  });
  spray.instanceMatrix.needsUpdate = true;
}

function moveToys(dt) {
  const wide = tall ? 2.9 : 6.9;
  for (const o of toys) {
    const k = gridAt(o.x, o.z), gx = (waves[k + 1] - waves[k - 1]) / (2 * CELL), gz = (waves[k + ROW] - waves[k - ROW]) / (2 * CELL);
    o.vx -= gx * 5 * dt; o.vz -= gz * 5 * dt;
    const shove = (x, z, reach, force) => {
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
      if (d < reach && d > 0.01) { o.vx += dx / d * force * dt; o.vz += dz / d * force * dt; }
    };
    for (const p of players) if (p.mode === "swim" || p.mode === "tread") shove(p.pos.x, p.pos.z, 1.7, 7);
    for (const q of toys) if (q !== o) shove(q.x, q.z, 1.9, 4);
    const slow = Math.exp(-dt * 0.9);
    o.vx *= slow; o.vz *= slow;
    o.x += o.vx * dt; o.z += o.vz * dt;
    if (Math.abs(o.x) > wide) { o.x = Math.sign(o.x) * wide; o.vx *= -0.6; }
    if (Math.abs(o.z) > 3.8) { o.z = Math.sign(o.z) * 3.8; o.vz *= -0.6; }
    o.spin += (0.12 + o.vx * 0.5) * dt;
    const calmly = 1 - Math.exp(-dt * 8);
    o.mesh.position.set(o.x, mix(o.mesh.position.y, o.y + surface(o.x, o.z), calmly), o.z);
    o.tip.rotation.set(mix(o.tip.rotation.x, Math.atan(gz) * 0.8, calmly), 0, mix(o.tip.rotation.z, -Math.atan(gx) * 0.8, calmly));
    o.turn.rotation.y = o.spin;
  }
}

function play(dt) {
  for (const p of players) think(p, dt);
  for (const p of players) pose(p, dt);
  moveDrops(dt);
  moveToys(dt);
  moveWater(dt);
}

const bubbles = new THREE.InstancedMesh(dot, new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.55 }), 70);
bubbles.frustumCulled = false;
scene.add(bubbles);

/* ---------- Camera path, tied to the page sections ---------- */
const stops = [
  ["hero", 0.5, V(0, 5, 12.6), V(0, 2.3, -1)],
  ["countdown", 0.5, V(0, 10.5, 9.5), V(0, 0, -0.8)],
  ["photos", 0.5, V(7.2, 3.4, 9.5), V(-3, 2.2, -2)],
  ["venue", 0.5, V(-6.2, 3.9, 6.4), V(2, 2, -4)],
  ["attire", 0.12, V(2.5, -1.7, 3), V(-3, -1.1, -2)],
  ["attire", 0.88, V(-2.8, -1.9, 3.4), V(3.5, -0.6, -2)],
  ["rsvp", 0.0, V(0, 3, 3.6), V(0, 3, -4)],
  ["rsvp", 0.5, V(0, 5, 11.6), V(0, 2, -1)],
];
let path = [], portrait = 0;
function measure() {
  path = stops.map(([id, at, pos, look]) => {
    const el = document.getElementById(id);
    const p = pos.clone();
    const l = look.clone();
    if (at === 0.5 && (id === "hero" || id === "rsvp")) { p.lerp(V(0, 5.2, 10.4), portrait); l.lerp(V(0, 2.1, -1), portrait); }
    return { y: el.offsetTop + el.offsetHeight * at, pos: p, look: l };
  });
}
const eye = V(0, 17, 36), aim = V(0, 3, 0), eyeTo = V(0, 0, 0), aimTo = V(0, 0, 0);
// How fast the camera passes a stop, so it glides through instead of braking at every section
const drift = (i, key) => {
  const before = path[i - 1], after = path[i + 1];
  return before && after ? after[key].clone().sub(before[key]).multiplyScalar(0.6 / (after.y - before.y)) : V(0, 0, 0);
};
function followScroll() {
  const y = scrollY + innerHeight / 2;
  let i = 0;
  while (i < path.length - 2 && y > path[i + 1].y) i++;
  const from = path[i], to = path[i + 1], span = to.y - from.y;
  const t = THREE.MathUtils.clamp((y - from.y) / span, 0, 1), t2 = t * t, t3 = t2 * t;
  for (const [out, key] of [[eyeTo, "pos"], [aimTo, "look"]]) {
    out.copy(from[key]).multiplyScalar(2 * t3 - 3 * t2 + 1).addScaledVector(to[key], 3 * t2 - 2 * t3)
      .addScaledVector(drift(i, key), (t3 - 2 * t2 + t) * span).addScaledVector(drift(i + 1, key), (t3 - t2) * span);
  }
}
const mouse = { x: 0, y: 0 };
if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

let size = "";
function resize() {
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
  // Big screens are capped near 1.9 million pixels, which slower graphics chips can still fill at 60 fps
  const density = Math.min(devicePixelRatio, 1.75, Math.sqrt(1.9e6 / (w * h))) * quality;
  if (size !== `${w}x${h}x${density}`) {
    size = `${w}x${h}x${density}`;
    renderer.setPixelRatio(density);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = THREE.MathUtils.clamp((1.5 - camera.aspect) / 1, 0, 1);
    camera.fov = 45 + portrait * 17;
    badge.scale.setScalar(1.75 - portrait * 0.8);
    arrange(portrait > 0.6);
    camera.updateProjectionMatrix();
  }
  measure();
}

/* ---------- Animation ---------- */
const INTRO = 2.3;
let intro = -1, landed = false, shake = 0;
const halves = (k) => { leftHalf.position.x = -12 * k; rightHalf.position.x = 12 * k; leftHalf.rotation.y = 1.2 * k; rightHalf.rotation.y = -1.2 * k; };
function land() {
  landed = true;
  halves(0);
  dispatchEvent(new Event("badge-landed"));
}
function draw(dt) {
  if (dt) play(dt);
  const t = clock.value;
  followScroll();
  if (calm) { eye.copy(eyeTo); aim.copy(aimTo); }
  else if (!landed) {
    if (intro >= 0) intro += dt;
    // Scrolling during the intro skips it
    if (intro >= 0 && scrollY > 40) { eye.copy(eyeTo); aim.copy(aimTo); land(); }
    else {
      const k = THREE.MathUtils.clamp(intro / INTRO, 0, 1), e = k * k * k * (k * (k * 6 - 15) + 10);
      eye.lerpVectors(V(7, 19, 38), eyeTo, e);
      aim.lerpVectors(V(0, 2, -4), aimTo, e);
      const c = THREE.MathUtils.clamp((k - 0.55) / 0.45, 0, 1);
      halves(1 - c ** 4);
      if (k === 1) { land(); shake = 1; burst([0xffffff, 0xbff0ff, 0x6fd0ff], 0.2); disturb(0, 0, 3.5, -0.5); }
    }
  } else {
    const k = 1 - Math.exp(-dt * 8);
    eye.lerp(eyeTo, k);
    aim.lerp(aimTo, k);
  }
  camera.position.copy(eye);
  if (!calm) {
    camera.position.x += mouse.x * 0.9;
    camera.position.y -= mouse.y * 0.35;
    shake = Math.max(0, shake - dt * 2);
    camera.position.y += Math.sin(t * 70) * shake * shake * 0.22;
  }
  camera.lookAt(aim);

  // Going under: the air turns into water
  const deep = THREE.MathUtils.smoothstep(-camera.position.y, -0.1, 0.35);
  scene.fog.color.lerpColors(AIR, SEA, deep);
  scene.fog.near = THREE.MathUtils.lerp(30, 1, deep);
  scene.fog.far = THREE.MathUtils.lerp(95, 17, deep);
  sky.visible = deep < 1;
  bubbles.visible = deep > 0;

  // The badge flies up and out after the first screen, clear of the headings
  const lift = THREE.MathUtils.smoothstep(scrollY / innerHeight, 0.3, 1.1);
  badge.visible = lift < 1;
  badge.position.y = 4.9 + lift * 16 + portrait * 0.95 + Math.sin(t * 1.3) * 0.1;
  badge.rotation.y = Math.sin(t * 0.6) * 0.1 + mouse.x * 0.25;
  badge.rotation.x = -0.04 + mouse.y * 0.12;
  clouds.forEach((c, i) => { c.position.x += dt * 0.25 * (1 + (i % 3) * 0.3); if (c.position.x > 85) c.position.x = -85; });
  if (bubbles.visible) {
    for (let i = 0; i < 70; i++) {
      const k = (t * (0.12 + (i % 5) * 0.03) + i * 0.137) % 1;
      tmp.position.set(Math.sin(i * 12.9) * 7 + Math.sin(t + i) * 0.15, FLOOR + k * -FLOOR, Math.sin(i * 78.2) * 4.4);
      tmp.scale.setScalar(0.03 + (i % 4) * 0.025);
      tmp.updateMatrix();
      bubbles.setMatrixAt(i, tmp.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }
  renderer.shadowMap.needsUpdate = calm || frame++ % 2 === 0;
  renderer.render(scene, camera);
}

resize();
new ResizeObserver(() => { resize(); if (calm) draw(0); }).observe(document.body);
addEventListener("resize", () => { resize(); if (calm) draw(0); });
halves(1);
// The match is already under way when the gates open
for (let i = 0; i < 150; i++) { clock.value += 1 / 60; play(1 / 60); }

addEventListener("gates-open", () => {
  calm = document.documentElement.classList.contains("calm");
  if (calm) {
    halves(0);
    draw(0);
    let asked = 0;
    addEventListener("scroll", () => { asked ||= requestAnimationFrame(() => { asked = 0; draw(0); }); }, { passive: true });
    return;
  }
  intro = 0;
  let last = performance.now(), slow = 0;
  renderer.setAnimationLoop((now) => {
    const gap = (now - last) / 1000;
    last = now;
    const dt = THREE.MathUtils.clamp(gap, 0, 0.05);
    clock.value += dt;
    // Phones that cannot keep up get fewer pixels instead of a choppy page
    if (landed && gap < 0.5) {
      slow = gap > 0.023 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 25 && quality > 0.65) { quality *= 0.85; slow = 0; resize(); }
    }
    draw(dt);
  });
}, { once: true });
addEventListener("celebrate", () => { if (calm) return; burst([YELLOW, PURPLE, RED, 0xffffff, 0x39c84a], 1); disturb(0, 0, 3, -0.5); });
draw(0);
dispatchEvent(new Event("scene-ready"));
