// Signature hero: a copper pipe run with brass fittings, drawn in code with three.js.
// It assembles on load, can be taken apart (each fitting labeled), and the valve lever
// opens to send blue flow rings through the line and drip from the spigot.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const rig = document.getElementById('rig');
const canvas = document.getElementById('pipeCanvas');
const tag = document.getElementById('rigTag');
const explodeBtn = document.getElementById('explodeBtn');
const valveBtn = document.getElementById('valveBtn');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 600px), (pointer: coarse)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  rig.classList.add('no-webgl');
  throw e;
}
window.__pipesReady = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(3.2, 2.4, 9.4);

const key = new THREE.DirectionalLight(0xfff1d6, 1.7);
key.position.set(3, 8, 4);
key.castShadow = true;
key.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
key.shadow.radius = 12; key.shadow.bias = -0.0005;
scene.add(key);
const rim = new THREE.DirectionalLight(0xffd21f, 0.7);
rim.position.set(-6, 2, -4);
scene.add(rim);
scene.add(new THREE.HemisphereLight(0xbfd2ff, 0x1d3e9a, 0.6));

// Materials
const copper = new THREE.MeshPhysicalMaterial({ color: 0xd4825a, metalness: 1, roughness: 0.2, clearcoat: 0.45, clearcoatRoughness: 0.18, envMapIntensity: 1.25 });
const copperDark = new THREE.MeshPhysicalMaterial({ color: 0xb8683e, metalness: 1, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 1.15 });
const brass = new THREE.MeshPhysicalMaterial({ color: 0xdcb04a, metalness: 1, roughness: 0.18, clearcoat: 0.5, clearcoatRoughness: 0.15, envMapIntensity: 1.3 });
const redGrip = new THREE.MeshPhysicalMaterial({ color: 0xc81e26, metalness: 0, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
const flowMat = new THREE.MeshBasicMaterial({ color: 0x6cc4ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const dropMat = new THREE.MeshStandardMaterial({ color: 0x8fd3ff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.85 });

const R = 0.19;              // pipe radius
const SEG = small ? 20 : 32; // radial segments
const group = new THREE.Group();
scene.add(group);
const parts = [];            // { obj, home: Vector3, homeQ, dir: Vector3, spin: Euler, name }
const UP = new THREE.Vector3(0, 1, 0);

function orientY(obj, dir) { obj.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); }

function addPart(obj, name, labelOffset) {
  group.add(obj);
  parts.push({ obj, name, home: obj.position.clone(), homeQ: obj.quaternion.clone(), labelOffset: labelOffset || new THREE.Vector3(0, 0.45, 0) });
  obj.traverse(m => { if (m.isMesh) m.userData.partName = name; });
  return obj;
}

function pipe(a, b, trimA = 0, trimB = 0) {
  const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
  const start = a.clone().addScaledVector(dir, trimA);
  const end = b.clone().addScaledVector(dir, -trimB);
  const l = start.distanceTo(end);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, l, SEG, 1, true), copper);
  m.position.copy(start).add(end).multiplyScalar(0.5);
  orientY(m, dir);
  return addPart(m, 'Copper pipe');
}

function collar(at, dir, len = R * 2.4, rad = R * 1.28, mat = copperDark) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, SEG), mat);
  m.position.copy(at); orientY(m, dir);
  return m;
}

const RB = R * 1.7; // bend radius of an elbow fitting
function elbow(at, d1, d2) {
  // d1, d2 point from the corner along the two arms
  const g = new THREE.Group(); g.position.copy(at);
  const xAx = d2.clone().negate(), yAx = d1.clone().negate(), zAx = new THREE.Vector3().crossVectors(xAx, yAx);
  const bend = new THREE.Mesh(new THREE.TorusGeometry(RB, R * 1.2, SEG / 2, 24, Math.PI / 2), copperDark);
  bend.matrixAutoUpdate = true;
  const m = new THREE.Matrix4().makeBasis(xAx, yAx, zAx);
  bend.quaternion.setFromRotationMatrix(m);
  bend.position.copy(d1.clone().add(d2).multiplyScalar(RB));
  g.add(bend);
  g.add(collar(d1.clone().multiplyScalar(RB + R * 0.55), d1, R * 1.1, R * 1.3));
  g.add(collar(d2.clone().multiplyScalar(RB + R * 0.55), d2, R * 1.1, R * 1.3));
  return addPart(g, 'Elbow, 90°');
}

function tee(at, dA, dB, dC) {
  const g = new THREE.Group(); g.position.copy(at);
  g.add(collar(new THREE.Vector3(), dA, R * 5.2));
  g.add(collar(dC.clone().multiplyScalar(R * 1.5), dC, R * 2.6));
  return addPart(g, 'Tee');
}

function coupling(at, dir) {
  const g = new THREE.Group(); g.position.copy(at);
  g.add(collar(new THREE.Vector3(), dir, R * 3.2, R * 1.26));
  return addPart(g, 'Coupling');
}

function cap(at, dir) {
  const g = new THREE.Group(); g.position.copy(at);
  g.add(collar(new THREE.Vector3(), dir, R * 2.2, R * 1.28));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 1.28, SEG, SEG / 2, 0, Math.PI * 2, 0, Math.PI / 2), copperDark);
  dome.position.copy(dir.clone().multiplyScalar(R * 1.1)); orientY(dome, dir);
  g.add(dome);
  return addPart(g, 'End cap');
}

let leverPivot;
function ballValve(at, dir) {
  const g = new THREE.Group(); g.position.copy(at);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.75, R * 1.75, R * 5.6, 6), brass);
  orientY(body, dir); g.add(body);
  for (const k of [-1, 1]) { const nut = new THREE.Mesh(new THREE.CylinderGeometry(R * 2.0, R * 2.0, R * 1.1, 6), brass); nut.position.copy(dir.clone().multiplyScalar(k * R * 2.5)); orientY(nut, dir); g.add(nut); }
  const belly = new THREE.Mesh(new THREE.SphereGeometry(R * 2.05, SEG, SEG / 2), brass);
  belly.scale.set(1, 0.9, 1); g.add(belly);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.45, R * 0.45, R * 2.6, 12), brass);
  stem.position.y = R * 2.6; g.add(stem);
  leverPivot = new THREE.Group(); leverPivot.position.y = R * 3.8; g.add(leverPivot);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(R * 7.5, R * 0.5, R * 1.1), redGrip);
  lever.position.x = R * 3.1; leverPivot.add(lever);
  lever.userData.isLever = true;
  // closed: lever across the pipe (rotated 90°), open: lever along the pipe
  leverPivot.rotation.y = Math.PI / 2;
  return addPart(g, 'Ball valve', new THREE.Vector3(0, 1.0, 0));
}

let spigotTip;
function spigot(at) {
  const g = new THREE.Group(); g.position.copy(at);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.5, R * 1.2, R * 3, SEG), brass);
  g.add(body);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.8, R * 1.0, R * 1.4, SEG), brass);
  nose.position.y = -R * 2.1; g.add(nose);
  const knob = new THREE.Mesh(new THREE.TorusGeometry(R * 1.2, R * 0.28, 10, 24), redGrip);
  knob.position.set(0, 0, R * 1.9); g.add(knob);
  spigotTip = new THREE.Object3D(); spigotTip.position.y = -R * 2.9; g.add(spigotTip);
  return addPart(g, 'Hose bibb', new THREE.Vector3(0.45, 0, 0));
}

// ---- Layout of the run ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = [V(-3.3, -0.55, 0), V(-1.0, -0.55, 0), V(-1.0, 1.25, 0), V(1.7, 1.25, 0), V(1.7, -0.75, 0), V(2.9, -0.75, 0), V(2.9, -1.45, 0)];
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const nX = X.clone().negate(), nY = Y.clone().negate();

cap(P[0].clone().addScaledVector(nX, 0.02), nX);
pipe(P[0], V(-2.55, -0.55, 0), 0, 0);
ballValve(V(-2.1, -0.55, 0), X);
pipe(V(-1.65, -0.55, 0), P[1], 0, RB);
elbow(P[1], nX, Y);
pipe(P[1], P[2], RB, RB);
coupling(V(-1.0, 0.35, 0), Y);
elbow(P[2], nY, X);
pipe(P[2], V(0.35, 1.25, 0), RB, R * 2.6);
tee(V(0.35, 1.25, 0), X, nX, Z);
pipe(V(0.35, 1.25, 0), P[3], R * 2.6, RB);
pipe(V(0.35, 1.25, 0), V(0.35, 1.25, 1.35), R * 2.4, 0);
cap(V(0.35, 1.25, 1.37), Z);
elbow(P[3], nX, nY);
pipe(P[3], P[4], RB, RB);
elbow(P[4], Y, X);
pipe(P[4], P[5], RB, RB);
elbow(P[5], nX, nY);
pipe(P[5], P[6], RB, R * 0.6);
spigot(P[6].clone().add(V(0, -R * 1.0, 0)));

// center the run (FIT_R is filled below)
const box = new THREE.Box3().setFromObject(group);
const center = box.getCenter(new THREE.Vector3());
group.children.forEach(c => c.position.sub(center));
parts.forEach(p => p.home.sub(center));
group.traverse(o => { if (o.isMesh) o.castShadow = true; });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.14 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = box.min.y - center.y - 0.55;
ground.receiveShadow = true;
scene.add(ground);
const FIT_R = box.getBoundingSphere(new THREE.Sphere()).radius * 0.86;
const camDir = camera.position.clone().normalize();

// exploded targets
const rand = (a, b) => a + Math.random() * (b - a);
parts.forEach((p, i) => {
  const out = p.home.clone(); out.z += (i % 2 ? 1 : -1) * 0.6; out.normalize();
  p.dir = out.multiplyScalar(rand(0.45, 0.8)).add(V(0, rand(-0.15, 0.15), rand(-0.9, 0.9)));
  p.spin = new THREE.Euler(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5));
});

// flow path (for rings and drops)
const pathPts = [P[0], P[1], P[2], V(0.35, 1.25, 0), P[3], P[4], P[5], P[6]].map(v => v.clone().sub(center));
const segLens = []; let total = 0;
for (let i = 0; i < pathPts.length - 1; i++) { const l = pathPts[i].distanceTo(pathPts[i + 1]); segLens.push(l); total += l; }
function pointAt(t) {
  let d = t * total;
  for (let i = 0; i < segLens.length; i++) {
    if (d <= segLens[i]) { const a = pathPts[i], b = pathPts[i + 1]; return { p: a.clone().lerp(b, d / segLens[i]), dir: b.clone().sub(a).normalize() }; }
    d -= segLens[i];
  }
  const n = pathPts.length; return { p: pathPts[n - 1].clone(), dir: pathPts[n - 1].clone().sub(pathPts[n - 2]).normalize() };
}
const RINGS = small ? 7 : 11;
const rings = [];
const ringGeo = new THREE.TorusGeometry(R * 1.18, R * 0.16, 8, 32);
for (let i = 0; i < RINGS; i++) { const m = new THREE.Mesh(ringGeo, flowMat); m.visible = false; group.add(m); rings.push(m); }
const drops = [];
const dropGeo = new THREE.SphereGeometry(R * 0.38, 12, 8);
for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(dropGeo, dropMat); d.scale.set(1, 1.5, 1); d.visible = false; group.add(d); drops.push({ m: d, t: i / 6 }); }

// labels for exploded view
const labelLayer = document.createElement('div');
labelLayer.className = 'rig-labels';
rig.appendChild(labelLayer);
const NAMES = {
  en: { 'Copper pipe': 'Copper pipe', 'Elbow, 90°': 'Elbow, 90°', 'Tee': 'Tee', 'Coupling': 'Coupling', 'End cap': 'End cap', 'Ball valve': 'Ball valve', 'Hose bibb': 'Hose bibb' },
  ru: { 'Copper pipe': 'Медная труба', 'Elbow, 90°': 'Уголок 90°', 'Tee': 'Тройник', 'Coupling': 'Муфта', 'End cap': 'Заглушка', 'Ball valve': 'Шаровой кран', 'Hose bibb': 'Поливочный кран' }
};
const lang = () => (window.terraLang ? window.terraLang() : 'en');
const labelled = parts.filter(p => p.name !== 'Copper pipe' || p === parts.find(q => q.name === 'Copper pipe'));
const seen = new Set();
const labelParts = labelled.filter(p => { if (p.name === 'Elbow, 90°' || p.name === 'End cap') { if (seen.has(p.name)) return false; seen.add(p.name); } return true; });
labelParts.forEach(p => { const s = document.createElement('span'); p.label = s; labelLayer.appendChild(s); });
function setLabelText() { labelParts.forEach(p => { p.label.textContent = NAMES[lang()][p.name] || p.name; }); }
setLabelText();
document.addEventListener('langchange', () => { setLabelText(); syncButtons(); });

// controls
const controls = new OrbitControls(camera, canvas);
controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
controls.minPolarAngle = Math.PI * 0.22; controls.maxPolarAngle = Math.PI * 0.62;
controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.55;
if (small) { controls.enabled = false; canvas.style.touchAction = 'pan-y'; }

// state
let explode = reduce ? 0 : 1;     // current
let explodeTarget = 0;            // assemble on load
let valveOpen = false, valveAngle = Math.PI / 2, flow = 0;
const clock = new THREE.Clock();
let visible = true;

function syncButtons() {
  const ru = lang() === 'ru';
  explodeBtn.setAttribute('aria-pressed', explodeTarget > 0.5 ? 'true' : 'false');
  explodeBtn.firstElementChild.textContent = explodeTarget > 0.5 ? (ru ? 'Собрать обратно' : 'Put it together') : (ru ? 'Разобрать на детали' : 'Take it apart');
  valveBtn.setAttribute('aria-pressed', valveOpen ? 'true' : 'false');
  valveBtn.firstElementChild.textContent = valveOpen ? (ru ? 'Закрыть кран' : 'Close the valve') : (ru ? 'Открыть кран' : 'Open the valve');
  valveBtn.disabled = explodeTarget > 0.5;
}
// keep main.js translations from overwriting the live button state
explodeBtn.firstElementChild.removeAttribute('data-ru');
valveBtn.firstElementChild.removeAttribute('data-ru');
explodeBtn.addEventListener('click', () => { explodeTarget = explodeTarget > 0.5 ? 0 : 1; if (explodeTarget) valveOpen = false; syncButtons(); kick(); });
valveBtn.addEventListener('click', () => { valveOpen = !valveOpen; syncButtons(); kick(); });
syncButtons();

// hover / tap a part to see its name, tap the lever to open the valve
const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(group.children, true).find(h => h.object.userData.partName);
  return { hit, x: e.clientX - r.left, y: e.clientY - r.top };
}
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const { hit, x, y } = pick(e);
  if (hit) { tag.hidden = false; tag.textContent = NAMES[lang()][hit.object.userData.partName]; tag.style.left = x + 'px'; tag.style.top = y + 'px'; }
  else tag.hidden = true;
});
canvas.addEventListener('pointerleave', () => { tag.hidden = true; });
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const { hit } = pick(e);
  if (hit && hit.object.userData.isLever && explodeTarget < 0.5) { valveOpen = !valveOpen; syncButtons(); kick(); }
});

// sizing
function resize() {
  const w = rig.clientWidth, h = rig.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = 34;
  camera.updateProjectionMatrix();
  // fit the whole run: distance from the bounding radius and the narrower field of view
  const vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const dist = (FIT_R / Math.sin(Math.min(vf, hf) / 2)) * 1.02;
  camera.position.copy(camDir).multiplyScalar(dist);
  controls.update();
  kick();
}
new ResizeObserver(resize).observe(rig);

new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { threshold: 0.02 }).observe(rig);

const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const tmpQ = new THREE.Quaternion(); const tmpV = new THREE.Vector3();
let running = false;
function kick() { if (!running) { running = true; clock.getDelta(); requestAnimationFrame(frame); } }

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const step = reduce ? 1 : dt * 1.25;
  explode += Math.sign(explodeTarget - explode) * Math.min(Math.abs(explodeTarget - explode), step);
  const e = ease(explode);
  parts.forEach(p => {
    p.obj.position.copy(p.home).addScaledVector(p.dir, e);
    tmpQ.setFromEuler(new THREE.Euler(p.spin.x * e, p.spin.y * e, p.spin.z * e));
    p.obj.quaternion.copy(p.homeQ).premultiply(tmpQ);
  });

  // valve lever
  const wantAngle = valveOpen ? 0 : Math.PI / 2;
  valveAngle += (wantAngle - valveAngle) * (reduce ? 1 : Math.min(1, dt * 8));
  if (leverPivot) leverPivot.rotation.y = valveAngle;
  const wantFlow = valveOpen && explode < 0.01 ? 1 : 0;
  flow += (wantFlow - flow) * (reduce ? 1 : Math.min(1, dt * 3));

  const time = clock.elapsedTime;
  rings.forEach((m, i) => {
    m.visible = flow > 0.02;
    if (!m.visible) return;
    const t = reduce ? (i + 0.5) / RINGS : ((i / RINGS) + time * 0.12) % 1;
    const { p, dir } = pointAt(t);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  });
  flowMat.opacity = 0.85 * flow;
  if (spigotTip) {
    spigotTip.getWorldPosition(tmpV); group.worldToLocal(tmpV);
    drops.forEach((d, i) => {
      d.m.visible = flow > 0.5 && !reduce;
      if (!d.m.visible) return;
      const t = (d.t + time * 0.9) % 1;
      d.m.position.set(tmpV.x, tmpV.y - t * 1.4, tmpV.z);
      d.m.scale.setScalar(1 - t * 0.4); d.m.scale.y *= 1.5;
    });
  }

  controls.update();
  renderer.render(scene, camera);

  // labels
  const showLabels = explode > 0.6;
  labelLayer.classList.toggle('show', showLabels);
  if (showLabels) {
    const w = rig.clientWidth, h = rig.clientHeight;
    labelParts.forEach(p => {
      p.obj.getWorldPosition(tmpV); tmpV.add(p.labelOffset).project(camera);
      p.label.style.left = Math.min(w - 60, Math.max(60, (tmpV.x + 1) / 2 * w)) + 'px';
      p.label.style.top = Math.min(h - 120, Math.max(40, (1 - tmpV.y) / 2 * h)) + 'px';
    });
  }

  const settled = Math.abs(explodeTarget - explode) < 1e-3 && Math.abs(wantAngle - valveAngle) < 1e-3 && Math.abs(wantFlow - flow) < 1e-3;
  const animating = visible && (!reduce && (controls.autoRotate || flow > 0.02) || !settled || controls.enabled);
  if (animating && visible) requestAnimationFrame(frame); else running = false;
}

resize();
// assemble on load (skip for reduced motion)
kick();
