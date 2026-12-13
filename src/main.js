// Simplified whole-body viewer. Loads every part listed in models/manifest.json whose parent is "body".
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
controls.minDistance = 0.15; controls.maxDistance = 6;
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

// ---- load the parts --------------------------------------------------------------------------
const LAYERS = [
  ['skin', 'Skin (see-through)', true], ['skeleton', 'Skeleton', false], ['organs', 'Organs', true],
  ['vessels', 'Major vessels', true], ['nervous', 'Brain & spinal cord', true],
];
const layerGroups = {};   // layer id -> THREE.Group
const parts = [];         // { entry, mesh }
const bodyRoot = new THREE.Group(); scene.add(bodyRoot);
for (const [id, , on] of LAYERS) { const g = new THREE.Group(); g.visible = on; layerGroups[id] = g; bodyRoot.add(g); }

async function init() {
  const manifest = await (await fetch('./models/manifest.json')).json();
  const todo = manifest.parts.filter(p => p.file && p.parent === 'body');
  const loader = new GLTFLoader();
  let done = 0;
  await Promise.all(todo.map(async entry => {
    const gltf = await loader.loadAsync('./' + entry.file);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.computeVertexNormals();
      const skin = entry.layer === 'skin';
      o.material = new THREE.MeshStandardMaterial({
        color: entry.color || '#cccccc', roughness: 0.75, metalness: 0,
        transparent: entry.opacity < 1, opacity: entry.opacity ?? 1, depthWrite: !skin,
      });
      if (skin) o.renderOrder = 10;
      o.userData.entry = entry;
      (layerGroups[entry.layer] || bodyRoot).add(o);
      parts.push({ entry, mesh: o });
    });
    $('loadCount').textContent = `${++done}/${todo.length}`;
  }));
  frameBody();
  $('loading').hidden = true;
  buildLayerPanel();
  requestRender();
}

let home = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
function frameBody() {
  const box = new THREE.Box3().setFromObject(bodyRoot);
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const dist = (size.y * 0.55) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  home.target.copy(c); home.pos.set(c.x, c.y, c.z + dist);
  resetView();
}
function resetView() { camera.position.copy(home.pos); controls.target.copy(home.target); controls.update(); requestRender(); }
$('resetView').onclick = resetView;

// ---- layer panel -----------------------------------------------------------------------------
function buildLayerPanel() {
  const box = $('layers');
  for (const [id, label] of LAYERS) {
    const l = document.createElement('label'), cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = layerGroups[id].visible;
    cb.onchange = () => { layerGroups[id].visible = cb.checked; requestRender(); };
    l.append(cb, label); box.append(l);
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

function pick(x, y) {
  ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // the see-through skin is never selectable; hidden layers/parts are skipped
  const cands = parts.filter(p => p.entry.layer !== 'skin' && p.mesh.visible && p.mesh.parent.visible).map(p => p.mesh);
  const hit = ray.intersectObjects(cands, false)[0];
  select(hit ? hit.object : null);
}

const EMISSIVE = new THREE.Color(0x2a4a7a);
function select(mesh) {
  if (selected) selected.material.emissive.setHex(0x000000);
  selected = mesh;
  const card = $('card');
  if (!mesh) { card.hidden = true; requestRender(); return; }
  mesh.material.emissive.copy(EMISSIVE);
  const e = mesh.userData.entry;
  $('cardName').textContent = e.name;
  $('cardMeta').textContent = 'Layer: ' + e.layer + ' · source: BodyParts3D v3.0 (simplified)';
  $('cardNote').textContent = e.id === 'heart'
    ? 'Detailed heart with chambers, valves and conduction system: coming next.'
    : (e.content ? 'Study notes: open.' : 'Study notes: not written yet.');
  card.hidden = false; requestRender();
}
$('hideSel').onclick = () => { if (selected) { selected.visible = false; select(null); } };
$('showAll').onclick = () => { parts.forEach(p => { p.mesh.visible = true; }); requestRender(); };

init().catch(err => { console.error(err); fail('Could not load the body models: ' + err.message); });
