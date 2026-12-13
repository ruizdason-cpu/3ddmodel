// 3D body map viewer. Everything it shows is described in models/manifest.json:
//   views  -> the screens (whole body, heart, heart detail views) and their layer toggles
//   parts  -> one entry per 3D part or landmark; a part belongs to the view whose root is its parent
// Study text lives in content/ (one JSON file per part or view).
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
renderer.setAnimationLoop(() => {
  if (!needsRender) return;
  needsRender = false;
  renderer.render(scene, camera);
  placeLabels();
});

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
const views = {};   // id -> { def, root, layers: {id: Group}, items: [{entry, mesh|null, label|null}], loaded, home }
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
      const curve = new THREE.CatmullRomCurve3(path.map(toViewer), !!shape.closed);
      return new THREE.TubeGeometry(curve, Math.max(8, path.length * 6), shape.radius_mm * 0.001, 8, !!shape.closed);
    });
    return parts.length === 1 ? parts[0] : mergeGeometries(parts);
  }
  return null;   // 'label': a name pinned to a point, no geometry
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
    let mesh = null;
    if (entry.file) {
      const gltf = await loader.loadAsync('./' + entry.file);
      gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    } else {
      const g = schematicGeometry(entry.shape);
      if (g) mesh = new THREE.Mesh(g);
    }
    const group = v.layers[entry.layer] || v.root;
    if (mesh) {
      mesh.geometry.computeVertexNormals();
      mesh.material = makeMaterial(entry);
      if ((entry.opacity ?? 1) < 1) mesh.renderOrder = 10;
      mesh.userData.entry = entry;
      group.add(mesh);
    }
    const item = { entry, mesh, group, label: null };
    if (entry.label_mm && v.def.labels) item.label = makeLabel(item);
    v.items.push(item);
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
  // a view may say where to look from (e.g. down the axis of a valve); default: from the front
  const cam = v.def.camera;
  const dir = cam ? new THREE.Vector3(cam.dir_mm[0], cam.dir_mm[2], -cam.dir_mm[1]).normalize() : new THREE.Vector3(0, 0, 1);
  const target = cam ? toViewer(cam.target_mm) : sphere.center.clone();
  v.home = { target, pos: target.clone().addScaledVector(dir, dist), r: sphere.radius };
}

async function showView(id) {
  select(null);
  for (const v of Object.values(views)) {
    v.root.visible = false;
    v.items.forEach(i => { if (i.label) { i.label.text.hidden = i.label.dot.hidden = true; i.label.line.style.display = 'none'; } });
  }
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

// ---- name labels -----------------------------------------------------------------------------
// Each label is a dot pinned to its point plus a name box placed in a free spot nearby (with a thin
// leader line when moved). If there is no free spot, only the dot stays; tap it to see the name.
let labelsOn = true;
const svgNS = 'http://www.w3.org/2000/svg';
function makeLabel(item) {
  const e = item.entry;
  const text = document.createElement('div');
  text.className = 'label' + (e.hint ? ' hint' : '') + (e.schematic ? ' approx' : '');
  text.textContent = e.name; text.hidden = true;
  const dot = document.createElement('div');
  dot.className = 'ldot' + (e.schematic ? ' approx' : ''); dot.hidden = true;
  const line = document.createElementNS(svgNS, 'line'); line.setAttribute('class', 'lline');
  if (!e.hint) { text.onclick = dot.onclick = () => select(item); }
  $('labels').append(text); if (!e.hint) $('labels').append(dot);
  $('leaders').append(line);
  return { text, dot, line, pos: toViewer(e.label_mm), w: 0 };
}
const tmp = new THREE.Vector3();
const OFFSETS = [[0, 0], [0, -20], [0, 20], [0, -40], [0, 40], [-1, 0], [-1, -20], [-1, 20], [0, -60], [0, 60], [-1, -40], [-1, 40]];
function placeLabels() {
  if (!current) return;
  const W = window.innerWidth, H = window.innerHeight;
  const todo = [];
  for (const it of current.items) {
    if (!it.label) continue;
    const L = it.label;
    const visible = labelsOn && it.group.visible && (!it.mesh || it.mesh.visible);
    tmp.copy(L.pos).project(camera);
    const on = visible && tmp.z < 1 && Math.abs(tmp.x) < 1.02 && Math.abs(tmp.y) < 1.02;
    L.text.hidden = L.dot.hidden = true; L.line.style.display = 'none';
    if (!on) continue;
    const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H;
    const prio = it === selected ? 0 : it.entry.hint ? 3 : it.entry.schematic ? 2 : 1;
    todo.push({ it, x, y, prio });
  }
  todo.sort((a, b) => a.prio - b.prio);
  const boxes = [];
  // keep clear of the panel and the card
  for (const id of ['panel', 'card']) {
    const el = $(id); if (el.hidden) continue;
    const r = el.getBoundingClientRect(); boxes.push([r.left, r.top, r.right, r.bottom]);
  }
  const free = b => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H &&
    !boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  for (const { it, x, y } of todo) {
    const L = it.label;
    if (!it.entry.hint) { L.dot.hidden = false; L.dot.style.transform = `translate(${x}px, ${y}px)`; boxes.push([x - 4, y - 4, x + 4, y + 4]); }
    L.text.hidden = false;
    if (!L.w) L.w = L.text.offsetWidth + 2;
    const w = L.w, h = 20;
    let placed = null;
    for (const [side, dy] of OFFSETS) {
      const bx = side ? x - 10 - w : x + 10, by = y - h / 2 + dy;
      const b = [bx, by, bx + w, by + h];
      if (free(b)) { placed = b; break; }
    }
    if (!placed) { L.text.hidden = true; continue; }
    boxes.push(placed);
    L.text.style.transform = `translate(${placed[0]}px, ${placed[1]}px)`;
    if (Math.abs(placed[1] + h / 2 - y) > 1 || placed[0] < x) {
      const ex = placed[0] < x ? placed[2] : placed[0];
      L.line.setAttribute('x1', x); L.line.setAttribute('y1', y);
      L.line.setAttribute('x2', ex); L.line.setAttribute('y2', placed[1] + h / 2);
      L.line.style.display = '';
    }
  }
}

// ---- layer panel -----------------------------------------------------------------------------
function checkbox(label, checked, onchange) {
  const l = document.createElement('label'), cb = document.createElement('input');
  cb.type = 'checkbox'; cb.checked = checked; cb.onchange = () => { onchange(cb.checked); requestRender(); };
  l.append(cb, label); return l;
}
function buildPanel() {
  const def = current.def;
  $('viewName').textContent = def.name;
  $('viewCaption').textContent = def.caption || ''; $('viewCaption').hidden = !def.caption;
  $('back').hidden = !def.back;
  $('back').textContent = def.back ? '◂ ' + views[def.back].def.name : '';
  const box = $('layers'); box.textContent = '';
  for (const L of def.layers) box.append(checkbox(L.label, current.layers[L.id].visible, on => { current.layers[L.id].visible = on; }));
  if (def.labels) box.append(checkbox('Names (labels)', labelsOn, on => { labelsOn = on; }));
  const s = def.opacitySlider, wrap = $('sliderWrap');
  wrap.hidden = !s;
  if (s) {
    $('sliderLabel').textContent = s.label;
    const input = $('slider');
    input.value = current.sliderValue ?? s.value;
    input.oninput = () => {
      const op = Number(input.value); current.sliderValue = op;
      for (const it of current.items) if (it.mesh && it.entry.layer === s.layer) {
        const m = it.mesh.material; m.opacity = op; m.transparent = op < 1; m.depthWrite = op >= 1; m.needsUpdate = true;
      }
      requestRender();
    };
  }
  $('about').hidden = !def.content;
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
  const cands = current.items.filter(i => i.mesh && i.mesh.visible && i.group.visible).map(i => i.mesh);
  const hits = ray.intersectObjects(cands, false);
  // tap through see-through parts (skin, transparent walls) to what is inside; the skin is never selected
  const hit = hits.find(h => !seeThrough(h.object)) || hits.find(h => h.object.userData.entry.layer !== 'skin');
  select(hit ? current.items.find(i => i.mesh === hit.object) : null);
}

const EMISSIVE = new THREE.Color(0x2a4a7a);
const SOURCES = { 'bodyparts3d-3.0': 'BodyParts3D v3.0 (simplified)', 'bodyparts3d-4.0': 'BodyParts3D v4.0',
                  'own-schematic': 'Approximate: drawn or placed by this project, not in the dataset' };
const contentCache = {};
function loadJSON(path) {
  if (!path) return Promise.resolve(null);
  if (!(path in contentCache)) contentCache[path] = fetch('./' + path).then(r => (r.ok ? r.json() : null)).catch(() => null);
  return contentCache[path];
}
const loadTopic = id => loadJSON(`content/topics/${id}.json`);

function select(item) {
  if (selected?.mesh) selected.mesh.material.emissive.setHex(0x000000);
  if (selected?.label) selected.label.text.classList.remove('sel');
  selected = item;
  if (!item) { $('card').hidden = true; requestRender(); return; }
  if (item.mesh) item.mesh.material.emissive.copy(EMISSIVE);
  if (item.label) item.label.text.classList.add('sel');
  showCard({ name: item.entry.name, meta: [SOURCES[item.entry.source] || item.entry.source || '', item.entry.aka].filter(Boolean).join(' · '),
             content: item.entry.content, opens: item.entry.opens, canHide: !!item.mesh, isPart: true });
}

// ---- study card: summary + five tabs + tags ---------------------------------------------------
// A part's own file (content/...) has a short summary and may name a shared study "topic"
// (content/topics/<id>.json); the tabs show the part's own notes first, then the topic's.
const TABS = [['anatomy', 'Anatomy'], ['histology', 'Histology'], ['biochemistry', 'Biochem'],
              ['physiology', 'Physiology'], ['pharmacology', 'Pharm']];
let currentTab = 'anatomy';     // stays the same when you tap another part (study one subject across parts)
let cardToken = 0;              // ignore slow loads for a card that is no longer shown
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// Inline text: **bold** and [[topic-id|link text]] (opens that topic). Built as DOM nodes, never as HTML.
function inline(text) {
  const frag = document.createDocumentFragment();
  const re = /\*\*(.+?)\*\*|\[\[([a-z0-9-]+)\|(.+?)\]\]/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    frag.append(text.slice(last, m.index));
    if (m[1] != null) frag.append(el('b', null, m[1]));
    else { const a = el('a', 'tlink', m[3]); a.href = '#'; a.onclick = ev => { ev.preventDefault(); openTopic(m[2]); }; frag.append(a); }
    last = re.lastIndex;
  }
  frag.append(text.slice(last));
  return frag;
}
// Blocks: {h: heading} {p: text} {list: [..]} {note: clinical / high-yield box} {table: [[header..], [row..]..]}
function renderBlocks(blocks, into) {
  for (const b of blocks || []) {
    if (b.h) { const h = el('h4'); h.append(inline(b.h)); into.append(h); }
    if (b.p) { const p = el('p'); p.append(inline(b.p)); into.append(p); }
    if (b.note) { const d = el('div', 'clin'); d.append(inline(b.note)); into.append(d); }
    if (b.list) { const ul = el('ul'); for (const t of b.list) { const li = el('li'); li.append(inline(t)); ul.append(li); } into.append(ul); }
    if (b.table) {
      const wrap = el('div', 'twrap'), t = el('table');
      b.table.forEach((row, i) => { const tr = el('tr'); for (const c of row) { const td = el(i ? 'td' : 'th'); td.append(inline(String(c))); tr.append(td); } t.append(tr); });
      wrap.append(t); into.append(wrap);
    }
  }
}
const blocksOf = (doc, tab) => doc?.tabs?.[tab]?.blocks || [];

function cardHead({ name, meta, opens, canHide, isPart }) {
  $('cardName').textContent = name;
  $('cardMeta').textContent = meta || '';
  $('openView').hidden = !opens;
  if (opens) $('openView').textContent = 'Open detailed view: ' + views[opens].def.name + ' ▸';
  $('hideSel').hidden = !canHide; $('cardRow').hidden = !isPart;
  $('cardNote').textContent = '';
  $('card').hidden = false; $('card').scrollTop = 0; requestRender();
  return ++cardToken;
}

async function showCard(opts) {
  const token = cardHead(opts);
  const part = await loadJSON(opts.content);
  const topicId = opts.topic || part?.topic;
  const topic = topicId ? await loadTopic(topicId) : null;
  if (token !== cardToken) return;
  requestRender();
  const note = $('cardNote');
  if (part?.summary) note.append(el('p', 'summary', part.summary));
  else if (!part && topic?.summary) note.append(el('p', 'summary', topic.summary));
  if (topic && topic.title !== opts.name) {
    const t = el('div', 'topicline', 'Study notes from: ');
    const a = el('a', 'tlink', topic.title); a.href = '#'; a.onclick = ev => { ev.preventDefault(); openTopic(topicId); };
    t.append(a); note.append(t);
  }
  if (!part && !topic) { note.append(el('p', null, 'No notes written yet.')); return; }

  // the tab bar; a tab with nothing written is dimmed but still opens (to say so)
  const bar = el('div', 'tabs'), body = el('div', 'tabbody');
  const content = tab => {
    const own = [...blocksOf(part, tab)];
    if (tab === 'anatomy' && part?.facts?.length) own.unshift({ list: part.facts });
    return { own, shared: blocksOf(topic, tab) };
  };
  const draw = () => {
    for (const b of bar.children) b.classList.toggle('on', b.dataset.tab === currentTab);
    body.textContent = '';
    const { own, shared } = content(currentTab);
    renderBlocks(own, body);
    if (own.length && shared.length) body.append(el('hr'));
    renderBlocks(shared, body);
    if (!own.length && !shared.length) {
      body.append(el('p', 'empty', 'Nothing written yet for this tab.'));
      if (topicId) body.append(el('p', 'where', `Add notes in content/topics/${topicId}.json`));
    }
    requestRender();
  };
  for (const [id, label] of TABS) {
    const b = el('button', 'tab', label); b.dataset.tab = id;
    const { own, shared } = content(id);
    if (!own.length && !shared.length) b.classList.add('none');
    b.onclick = () => { currentTab = id; draw(); };
    bar.append(b);
  }
  note.append(bar, body);
  draw();

  const tags = [...new Set([...(topic?.tags || []), ...(part?.tags || [])])];
  if (tags.length) note.append(tagChips(tags));
  if (part?.status === 'draft' || topic?.status === 'draft') note.append(el('div', 'draft', 'Draft notes: check against your textbook.'));
}

// ---- tags: shared labels that link topics -----------------------------------------------------
let tagDefs = null;
async function tagList() {
  if (!tagDefs) { const t = await loadJSON('content/tags.json'); tagDefs = Object.fromEntries((t?.tags || []).map(x => [x.id, x])); }
  return tagDefs;
}
function tagChips(ids) {
  const box = el('div', 'chips');
  tagList().then(defs => {
    for (const id of ids) {
      const c = el('button', 'chip', '# ' + (defs[id]?.name || id));
      c.onclick = () => showTag(id); box.append(c);
    }
    requestRender();
  });
  return box;
}
async function allTopics() {
  const list = (await loadJSON('content/topics/topics.json'))?.topics || [];
  return (await Promise.all(list.map(async id => ({ id, doc: await loadTopic(id) })))).filter(t => t.doc);
}
async function showTag(id) {
  select(null);
  const defs = await tagList(), d = defs[id] || { name: id };
  const token = cardHead({ name: '# ' + d.name, meta: 'Tag: topics that share it' });
  const topics = (await allTopics()).filter(t => t.doc.tags?.includes(id));
  if (token !== cardToken) return;
  const note = $('cardNote');
  if (d.about) note.append(el('p', 'summary', d.about));
  const ul = el('ul', 'topiclist');
  for (const t of topics) {
    const li = el('li'), a = el('a', 'tlink', t.doc.title); a.href = '#';
    a.onclick = ev => { ev.preventDefault(); openTopic(t.id); };
    li.append(a); if (t.doc.summary) li.append(el('span', 'sub', ' – ' + t.doc.summary)); ul.append(li);
  }
  if (!topics.length) note.append(el('p', 'empty', 'No topics use this tag yet.'));
  note.append(ul);
  if (d.related?.length) { note.append(el('div', 'topicline', 'Related tags:')); note.append(tagChips(d.related)); }
  requestRender();
}

// Open a topic where it lives in 3D: its "home" view (and part, if given); otherwise just show its notes here.
async function openTopic(id) {
  const t = await loadTopic(id);
  if (!t) return;
  const home = t.home || {};
  if (home.view && views[home.view] && current !== views[home.view]) await showView(home.view);
  const item = home.part && current.items.find(i => i.entry.id === home.part);
  if (item) select(item);
  else { select(null); showCard({ name: t.title, meta: 'Study topic', topic: id }); }
}

$('openView').onclick = () => { const id = selected?.entry.opens; if (id) showView(id); };
$('hideSel').onclick = () => { if (selected?.mesh) { const m = selected.mesh; select(null); m.visible = false; requestRender(); } };
$('showAll').onclick = () => { current?.items.forEach(i => { if (i.mesh) i.mesh.visible = true; }); requestRender(); };
$('about').onclick = () => { select(null); showCard({ name: current.def.name, meta: 'About this view', content: current.def.content }); };
$('closeCard').onclick = () => { select(null); $('card').hidden = true; requestRender(); };

// ---- start -----------------------------------------------------------------------------------
async function init() {
  manifest = await (await fetch('./models/manifest.json')).json();
  for (const [id, def] of Object.entries(manifest.views)) {
    const root = new THREE.Group(); root.visible = false; scene.add(root);
    const layers = {};
    for (const L of def.layers) { const g = new THREE.Group(); g.visible = L.on; layers[L.id] = g; root.add(g); }
    views[id] = { def, root, layers, items: [], loaded: false };
  }
  const start = new URLSearchParams(location.search).get('view');
  await showView(views[start] ? start : 'body');
}
init().catch(err => { console.error(err); fail('Could not load the models: ' + err.message); });
