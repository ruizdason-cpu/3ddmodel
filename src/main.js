// 3D body map viewer. Everything it shows is described in models/manifest.json:
//   views  -> the screens (whole body, heart) and their layer toggles
//   parts  -> one entry per 3D part; a part belongs to the view whose root is its parent
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const canvas = $('view');

function fail(msg) { const e = $('err'); e.hidden = false; e.textContent = msg; $('loading').hidden = true; }

let renderer;
try {
  // Light on graphics: no antialiasing, pixel ratio capped, low-power GPU preferred.
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
} catch (e) { fail('This browser could not start 3D graphics (WebGL).'); throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10151c);
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 30);
scene.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.5));
const headlight = new THREE.DirectionalLight(0xffffff, 1.6);   // follows the camera
headlight.position.set(0.4, 0.6, 1);
camera.add(headlight);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = false;            // render only when something changes (saves battery)
controls.screenSpacePanning = true;
controls.addEventListener('change', requestRender);

let needsRender = true;
function requestRender() { needsRender = true; }
renderer.setAnimationLoop(() => { if (needsRender) { needsRender = false; renderer.render(scene, camera); } });

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.8 ? 55 : 40;   // wider view on portrait phones
  camera.updateProjectionMatrix(); requestRender();
}
window.addEventListener('resize', resize); resize();

// BodyParts3D millimetres (x = patient's left, y = posterior, z = up) -> viewer metres (y up, front toward +z).
const toViewer = ([x, y, z]) => new THREE.Vector3(x, z, -y).multiplyScalar(0.001);

// ---- views -----------------------------------------------------------------------------------
let manifest;
const views = {};          // id -> { def, root, layers: {id: Group}, parts: [{entry, mesh}], loaded, home }
let current = null;
const loader = new GLTFLoader();

function makeMaterial(entry) {
  const op = entry.opacity ?? 1;
  return new THREE.MeshStandardMaterial({
    color: entry.color || '#cccccc', roughness: 0.75, metalness: 0,
    transparent: op < 1, opacity: op, depthWrite: op >= 1,
  });
}

// Schematic parts (no .glb): built here from numbers in the manifest.
function schematicGeometry(shape) {
  if (shape.type === 'ellipsoid') {
    const g = new THREE.SphereGeometry(1, 20, 14);
    const [rx, ry, rz] = shape.radii_mm.map(r => r * 0.001);
    g.scale(rx, rz, ry);   // long radius along local y, then rotate y onto the axis
    const axis = toViewer(shape.axis_mm).normalize();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis));
    const c = toViewer(shape.center_mm); g.translate(c.x, c.y, c.z);
    return g;
  }
  if (shape.type === 'tubes') {
    const parts = shape.paths_mm.map(path => {
      const curve = new THREE.CatmullRomCurve3(path.map(toViewer));
      return new THREE.TubeGeometry(curve, Math.max(8, path.length * 6), shape.radius_mm * 0.001, 8, false);
    });
    return parts.length === 1 ? parts[0] : mergeGeometries(parts);
  }
  throw new Error('unknown shape ' + shape.type);
}
function mergeGeometries(list) {   // small local merge (non-indexed) to avoid another addon
  const geos = list.map(g => g.toNonIndexed());
  const n = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return out;
}

async function loadView(id) {
  const v = views[id];
  if (v.loaded) return;
  const todo = manifest.parts.filter(p => p.parent === v.def.root && (p.file || p.shape));
  $('loading').hidden = false; $('loadWhat').textContent = v.def.name;
  let done = 0;
  await Promise.all(todo.map(async entry => {
    let meshes = [];
    if (entry.file) {
      const gltf = await loader.loadAsync('./' + entry.file);
      gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
    } else {
      meshes.push(new THREE.Mesh(schematicGeometry(entry.shape)));
    }
    for (const o of meshes) {
      o.geometry.computeVertexNormals();
      o.material = makeMaterial(entry);
      if ((entry.opacity ?? 1) < 1) o.renderOrder = 10;
      o.userData.entry = entry;
      (v.layers[entry.layer] || v.root).add(o);
      v.parts.push({ entry, mesh: o });
    }
    $('loadCount').textContent = `${++done}/${todo.length}`;
  }));
  v.loaded = true;
  frame(v);
  $('loading').hidden = true;
}

function frame(v) {
  // fit the whole view in the screen, whatever the screen shape
  const sphere = new THREE.Box3().setFromObject(v.root).getBoundingSphere(new THREE.Sphere());
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const dist = sphere.radius * 0.8 / Math.sin(Math.min(vfov, hfov) / 2);
  v.home = { target: sphere.center.clone(), pos: sphere.center.clone().add(new THREE.Vector3(0, 0, dist)), r: sphere.radius };
}

async function showView(id) {
  select(null);
  for (const v of Object.values(views)) v.root.visible = false;
  current = views[id];
  await loadView(id);
  current.root.visible = true;
  const r = current.home.r;
  camera.near = r * 0.01; camera.far = r * 40; camera.updateProjectionMatrix();
  controls.minDistance = r * 0.12; controls.maxDistance = r * 6;
  buildPanel();
  resetView();
}

function resetView() {
  if (!current) return;
  camera.position.copy(current.home.pos); controls.target.copy(current.home.target); controls.update(); requestRender();
}
$('resetView').onclick = resetView;
$('back').onclick = () => current?.def.back && showView(current.def.back);

// ---- layer panel -----------------------------------------------------------------------------
function buildPanel() {
  const def = current.def;
  $('viewName').textContent = def.name;
  $('back').hidden = !def.back;
  $('back').textContent = def.back ? '◂ ' + views[def.back].def.name : '';
  const box = $('layers'); box.textContent = '';
  for (const L of def.layers) {
    const l = document.createElement('label'), cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = current.layers[L.id].visible;
    cb.onchange = () => { current.layers[L.id].visible = cb.checked; requestRender(); };
    l.append(cb, L.label); box.append(l);
  }
  const s = def.opacitySlider, wrap = $('sliderWrap');
  wrap.hidden = !s;
  if (s) {
    $('sliderLabel').textContent = s.label;
    const input = $('slider');
    input.value = current.sliderValue ?? s.value;
    input.oninput = () => {
      const op = Number(input.value); current.sliderValue = op;
      for (const p of current.parts) if (p.entry.layer === s.layer) {
        const m = p.mesh.material; m.opacity = op; m.transparent = op < 1; m.depthWrite = op >= 1; m.needsUpdate = true;
      }
      requestRender();
    };
  }
}
$('panelToggle').onclick = () => {
  const p = $('panel'); p.classList.toggle('collapsed');
  $('panelToggle').textContent = p.classList.contains('collapsed') ? 'Layers ▸' : 'Layers ▾';
};
if (window.innerWidth < 700) $('panelToggle').click();   // start collapsed on phones

// ---- tap to select ---------------------------------------------------------------------------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null, selected = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
  down = null;
  if (moved < 6 && dt < 600) pick(e.clientX, e.clientY);
});

const seeThrough = m => m.material.transparent && m.material.opacity < 0.6;
function pick(x, y) {
  if (!current) return;
  ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const cands = current.parts.map(p => p.mesh).filter(m => m.visible && m.parent.visible);
  const hits = ray.intersectObjects(cands, false);
  // tap through see-through parts (skin, transparent walls) to what is inside; the skin is never selected
  const hit = hits.find(h => !seeThrough(h.object)) || hits.find(h => h.object.userData.entry.layer !== 'skin');
  select(hit ? hit.object : null);
}

const EMISSIVE = new THREE.Color(0x2a4a7a);
const SOURCES = { 'bodyparts3d-3.0': 'BodyParts3D v3.0 (simplified)', 'bodyparts3d-4.0': 'BodyParts3D v4.0 (simplified)',
                  'own-schematic': 'Schematic: drawn by this project, position approximate' };
function select(mesh) {
  if (selected) selected.material.emissive.setHex(0x000000);
  selected = mesh;
  if (!mesh) { $('card').hidden = true; requestRender(); return; }
  mesh.material.emissive.copy(EMISSIVE);
  const e = mesh.userData.entry;
  $('cardName').textContent = e.name;
  $('cardMeta').textContent = SOURCES[e.source] || e.source || '';
  $('cardNote').textContent = 'Study tabs (histology, physiology, pharmacology, biochemistry): coming soon.';
  $('openView').hidden = !e.opens;
  if (e.opens) $('openView').textContent = 'Open detailed ' + views[e.opens].def.name.toLowerCase() + ' ▸';
  $('card').hidden = false; requestRender();
}
$('openView').onclick = () => selected && showView(selected.userData.entry.opens);
$('hideSel').onclick = () => { if (selected) { const m = selected; select(null); m.visible = false; requestRender(); } };
$('showAll').onclick = () => { current?.parts.forEach(p => { p.mesh.visible = true; }); requestRender(); };

// ---- start -----------------------------------------------------------------------------------
async function init() {
  manifest = await (await fetch('./models/manifest.json')).json();
  for (const [id, def] of Object.entries(manifest.views)) {
    const root = new THREE.Group(); root.visible = false; scene.add(root);
    const layers = {};
    for (const L of def.layers) { const g = new THREE.Group(); g.visible = L.on; layers[L.id] = g; root.add(g); }
    views[id] = { def, root, layers, parts: [], loaded: false };
  }
  const start = new URLSearchParams(location.search).get('view');
  await showView(views[start] ? start : 'body');
}
init().catch(err => { console.error(err); fail('Could not load the models: ' + err.message); });
