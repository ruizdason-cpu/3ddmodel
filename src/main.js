// 3D body map viewer. Everything it shows is described in models/manifest.json:
//   views  -> the screens (whole body, heart, heart detail views) and their layer toggles
//   parts  -> one entry per 3D part or landmark; a part belongs to the view whose root is its parent
// Study text lives in content/ (one JSON file per part or view).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const canvas = $('view');

// ---- language (English / Spanish) --------------------------------------------------------------
// Chosen with the EN | ES button (remembered on this device) or ?lang=es in the address.
// Spanish text lives next to the English: content/i18n/names.es.json (names of parts and views),
// "es" blocks in part files, content/topics/<id>.es.json, name_es/about_es in tags.json.
const UI = {
  en: { layers: 'Layers', about: 'ⓘ About this view', reset: 'Reset view', hide: 'Hide this part', showAll: 'Show all',
        hint: 'Drag: rotate · Scroll / pinch: zoom · Tap a part', loading: 'Loading', names: 'Names (labels)',
        aboutMeta: 'About this view', openView: 'Open detailed view: ', notesFrom: 'Study notes from: ',
        noNotes: 'No notes written yet.', emptyTab: 'Nothing written yet for this tab.', addIn: 'Add notes in ',
        draft: 'Draft notes: check against your textbook.', tagMeta: 'Tag: topics that share it',
        noTopics: 'No topics use this tag yet.', related: 'Related tags:', topicMeta: 'Study topic', source: 'Source: ',
        enOnly: '', noWebGL: 'This browser could not start 3D graphics (WebGL).', noModels: 'Could not load the models: ',
        page: '⤢ Page', back3d: '◂ 3D model',
        tabs: { anatomy: 'Anatomy', histology: 'Histology', biochemistry: 'Biochem', physiology: 'Physiology', pharmacology: 'Pharm' },
        sources: { 'bodyparts3d-3.0': 'BodyParts3D v3.0 (simplified)', 'bodyparts3d-4.0': 'BodyParts3D v4.0',
                   'own-schematic': 'Approximate: drawn or placed by this project, not in the dataset' } },
  es: { layers: 'Capas', about: 'ⓘ Sobre esta vista', reset: 'Restablecer vista', hide: 'Ocultar esta parte', showAll: 'Mostrar todo',
        hint: 'Arrastra: girar · Rueda / pellizco: zoom · Toca una parte', loading: 'Cargando', names: 'Nombres (etiquetas)',
        aboutMeta: 'Sobre esta vista', openView: 'Abrir vista detallada: ', notesFrom: 'Notas de estudio de: ',
        noNotes: 'Aún no hay notas.', emptyTab: 'Aún no hay nada escrito en esta pestaña.', addIn: 'Añade notas en ',
        draft: 'Notas en borrador: compruébalas con tu libro.', tagMeta: 'Etiqueta: temas que la comparten',
        noTopics: 'Ningún tema usa esta etiqueta todavía.', related: 'Etiquetas relacionadas:', topicMeta: 'Tema de estudio', source: 'Fuente: ',
        enOnly: 'Esta pestaña aún solo está en inglés.', noWebGL: 'Este navegador no pudo iniciar los gráficos 3D (WebGL).',
        noModels: 'No se pudieron cargar los modelos: ',
        page: '⤢ Página', back3d: '◂ Modelo 3D',
        tabs: { anatomy: 'Anatomía', histology: 'Histología', biochemistry: 'Bioquímica', physiology: 'Fisiología', pharmacology: 'Farmaco' },
        sources: { 'bodyparts3d-3.0': 'BodyParts3D v3.0 (simplificado)', 'bodyparts3d-4.0': 'BodyParts3D v4.0',
                   'own-schematic': 'Aproximado: dibujado o colocado por este proyecto, no está en el conjunto de datos' } },
};
const urlLang = new URLSearchParams(location.search).get('lang');
let saved = null; try { saved = localStorage.getItem('lang'); } catch (e) { /* storage blocked */ }
let lang = UI[urlLang] ? urlLang : UI[saved] ? saved : 'en';
const t = key => UI[lang][key] ?? UI.en[key];
let namesEs = { parts: {}, aka: {}, views: {} };   // filled from content/i18n/names.es.json at start
const es = () => lang === 'es';
const partName = e => (es() && namesEs.parts[e.id]) || e.name;
const partAka = e => (es() && namesEs.aka[e.id]) || e.aka;
const viewText = (id, key) => (es() && namesEs.views[id]?.[key]) || null;
const viewName = id => viewText(id, 'name') || views[id].def.name;

function fail(msg) { const e = $('err'); e.hidden = false; e.textContent = msg; $('loading').hidden = true; }

let renderer;
try {
  // Light on graphics: no antialiasing, pixel ratio capped, low-power GPU preferred.
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
} catch (e) { fail(t('noWebGL')); throw e; }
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
  $('loading').hidden = false; $('loadWhat').textContent = viewName(id);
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
  text.textContent = partName(e); text.hidden = true;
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
  const def = current.def, vid = current.id;
  $('viewName').textContent = viewName(vid);
  const caption = viewText(vid, 'caption') || def.caption;
  $('viewCaption').textContent = caption || ''; $('viewCaption').hidden = !caption;
  $('back').hidden = !def.back;
  $('back').textContent = def.back ? '◂ ' + viewName(def.back) : '';
  const box = $('layers'); box.textContent = '';
  const layerName = L => (es() && namesEs.views[vid]?.layers?.[L.id]) || L.label;
  for (const L of def.layers) box.append(checkbox(layerName(L), current.layers[L.id].visible, on => { current.layers[L.id].visible = on; }));
  if (def.labels) box.append(checkbox(t('names'), labelsOn, on => { labelsOn = on; }));
  const s = def.opacitySlider, wrap = $('sliderWrap');
  wrap.hidden = !s;
  if (s) {
    $('sliderLabel').textContent = viewText(vid, 'slider') || s.label;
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
const panelToggleText = () => { $('panelToggle').textContent = t('layers') + ($('panel').classList.contains('collapsed') ? ' ▸' : ' ▾'); };
$('panelToggle').onclick = () => { $('panel').classList.toggle('collapsed'); panelToggleText(); };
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
const contentCache = {};
function loadJSON(path) {
  if (!path) return Promise.resolve(null);
  if (!(path in contentCache)) contentCache[path] = fetch('./' + path).then(r => (r.ok ? r.json() : null)).catch(() => null);
  return contentCache[path];
}
// A topic in the current language. In Spanish, each tab comes from <id>.es.json when it has been
// translated; otherwise the English tab is shown with a small note (enOnly).
async function loadTopic(id) {
  const en = await loadJSON(`content/topics/${id}.json`);
  if (!en || !es()) return en;
  const sp = await loadJSON(`content/topics/${id}.es.json`);
  if (!sp) return { ...en, enOnly: Object.keys(en.tabs || {}) };
  const tabs = {}, enOnly = [];
  for (const [k, v] of Object.entries(en.tabs || {})) {
    if (sp.tabs?.[k]?.blocks?.length) tabs[k] = sp.tabs[k];
    else { tabs[k] = v; if (v.blocks?.length) enOnly.push(k); }
  }
  return { ...en, title: sp.title || en.title, summary: sp.summary || en.summary, tabs, enOnly };
}
// A part or view file in the current language: its "es" block replaces summary and facts.
const localPart = p => (p && es() && p.es ? { ...p, ...p.es } : p);

let redraw = null;   // shows the current card again (used when the language changes)
function select(item) {
  if (selected?.mesh) selected.mesh.material.emissive.setHex(0x000000);
  if (selected?.label) selected.label.text.classList.remove('sel');
  selected = item;
  redraw = null;
  if (!item) { if (!inPage()) $('card').hidden = true; requestRender(); return; }   // a full page stays up while the 3D view behind it changes
  if (item.mesh) item.mesh.material.emissive.copy(EMISSIVE);
  if (item.label) item.label.text.classList.add('sel');
  const e = item.entry;
  showCard({ name: partName(e), meta: [t('sources')[e.source] || e.source || '', partAka(e)].filter(Boolean).join(' · '),
             content: e.content, opens: e.opens, canHide: !!item.mesh, isPart: true });
  redraw = () => select(item);
}

// ---- study card: summary + five tabs + tags ---------------------------------------------------
// A part's own file (content/...) has a short summary and may name a shared study "topic"
// (content/topics/<id>.json); the tabs show the part's own notes first, then the topic's.
const TABS = ['anatomy', 'histology', 'biochemistry', 'physiology', 'pharmacology'];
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
//         {src: where in which book these notes come from}
function renderBlocks(blocks, into) {
  for (const b of blocks || []) {
    if (b.h) { const h = el('h4'); h.append(inline(b.h)); into.append(h); }
    if (b.p) { const p = el('p'); p.append(inline(b.p)); into.append(p); }
    if (b.src) { const p = el('p', 'src', t('source')); p.append(inline(b.src)); into.append(p); }
    if (b.note) { const d = el('div', 'clin'); d.append(inline(b.note)); into.append(d); }
    if (b.list) { const ul = el('ul'); for (const t of b.list) { const li = el('li'); li.append(inline(t)); ul.append(li); } into.append(ul); }
    if (b.table) {
      const wrap = el('div', 'twrap'), tbl = el('table');
      b.table.forEach((row, i) => { const tr = el('tr'); for (const c of row) { const td = el(i ? 'td' : 'th'); td.append(inline(String(c))); tr.append(td); } tbl.append(tr); });
      wrap.append(tbl); into.append(wrap);
    }
  }
}
const blocksOf = (doc, tab) => doc?.tabs?.[tab]?.blocks || [];

function cardHead({ name, meta, opens, canHide, isPart }) {
  $('cardName').textContent = name;
  $('cardMeta').textContent = meta || '';
  $('openView').hidden = !opens;
  if (opens) $('openView').textContent = t('openView') + viewName(opens) + ' ▸';
  $('hideSel').hidden = !canHide; $('cardRow').hidden = !isPart;
  $('cardNote').textContent = '';
  $('card').hidden = false; $('card').scrollTop = 0; requestRender();
  return ++cardToken;
}

async function showCard(opts) {
  const token = cardHead(opts);
  const part = localPart(await loadJSON(opts.content));
  const topicId = opts.topic || part?.topic;
  const topic = topicId ? await loadTopic(topicId) : null;
  if (token !== cardToken) return;
  requestRender();
  const note = $('cardNote');
  if (part?.summary) note.append(el('p', 'summary', part.summary));
  else if (!part && topic?.summary) note.append(el('p', 'summary', topic.summary));
  if (topic && topic.title !== opts.name) {
    const line = el('div', 'topicline', t('notesFrom'));
    const a = el('a', 'tlink', topic.title); a.href = '#'; a.onclick = ev => { ev.preventDefault(); openTopic(topicId); };
    line.append(a); note.append(line);
  }
  if (!part && !topic) { note.append(el('p', null, t('noNotes'))); return; }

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
    if (shared.length && topic?.enOnly?.includes(currentTab)) body.append(el('p', 'enonly', t('enOnly')));
    renderBlocks(shared, body);
    if (!own.length && !shared.length) {
      body.append(el('p', 'empty', t('emptyTab')));
      if (topicId) body.append(el('p', 'where', `${t('addIn')}content/topics/${topicId}${es() ? '.es' : ''}.json`));
    }
    requestRender();
  };
  for (const id of TABS) {
    const b = el('button', 'tab', t('tabs')[id]); b.dataset.tab = id;
    const { own, shared } = content(id);
    if (!own.length && !shared.length) b.classList.add('none');
    b.onclick = () => { currentTab = id; draw(); };
    bar.append(b);
  }
  note.append(bar, body);
  draw();

  const tags = [...new Set([...(topic?.tags || []), ...(part?.tags || [])])];
  if (tags.length) note.append(tagChips(tags));
  if (part?.status === 'draft' || topic?.status === 'draft') note.append(el('div', 'draft', t('draft')));
}

// ---- tags: shared labels that link topics -----------------------------------------------------
let tagDefs = null;
async function tagList() {
  if (!tagDefs) { const file = await loadJSON('content/tags.json'); tagDefs = Object.fromEntries((file?.tags || []).map(x => [x.id, x])); }
  return tagDefs;
}
function tagChips(ids) {
  const box = el('div', 'chips');
  tagList().then(defs => {
    for (const id of ids) {
      const c = el('button', 'chip', '# ' + (tagName(defs[id]) || id));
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
const tagName = d => d && ((es() && d.name_es) || d.name);
async function showTag(id) {
  select(null);
  redraw = () => showTag(id);
  const defs = await tagList(), d = defs[id] || { name: id };
  const token = cardHead({ name: '# ' + tagName(d), meta: t('tagMeta') });
  const topics = (await allTopics()).filter(x => x.doc.tags?.includes(id));
  if (token !== cardToken) return;
  const note = $('cardNote');
  const about = (es() && d.about_es) || d.about;
  if (about) note.append(el('p', 'summary', about));
  const ul = el('ul', 'topiclist');
  for (const x of topics) {
    const li = el('li'), a = el('a', 'tlink', x.doc.title); a.href = '#';
    a.onclick = ev => { ev.preventDefault(); openTopic(x.id); };
    li.append(a); if (x.doc.summary) li.append(el('span', 'sub', ' – ' + x.doc.summary)); ul.append(li);
  }
  if (!topics.length) note.append(el('p', 'empty', t('noTopics')));
  note.append(ul);
  if (d.related?.length) { note.append(el('div', 'topicline', t('related'))); note.append(tagChips(d.related)); }
  requestRender();
}

// Open a topic where it lives in 3D: its "home" view (and part, if given); otherwise just show its notes here.
async function openTopic(id) {
  const doc = await loadTopic(id);
  if (!doc) return;
  const home = doc.home || {};
  if (home.view && views[home.view] && current !== views[home.view]) await showView(home.view);
  const item = home.part && current.items.find(i => i.entry.id === home.part);
  if (item) select(item);
  else { select(null); showCard({ name: doc.title, meta: t('topicMeta'), topic: id }); redraw = () => openTopic(id); }
}

$('openView').onclick = () => { const id = selected?.entry.opens; if (id) { closePage(); showView(id); } };
$('hideSel').onclick = () => { if (selected?.mesh) { const m = selected.mesh; select(null); m.visible = false; requestRender(); } };
$('showAll').onclick = () => { current?.items.forEach(i => { if (i.mesh) i.mesh.visible = true; }); requestRender(); };
function aboutView() { select(null); showCard({ name: viewName(current.id), meta: t('aboutMeta'), content: current.def.content }); redraw = aboutView; }
$('about').onclick = aboutView;
$('closeCard').onclick = () => { closePage(); select(null); $('card').hidden = true; requestRender(); };

// ---- full-page mode: the same notes, filling the screen ------------------------------------------
// The phone's back gesture / browser Back button also returns to the 3D model.
const inPage = () => $('card').classList.contains('page');
function openPage() {
  if (inPage()) return;
  $('card').classList.add('page'); $('card').scrollTop = 0;
  history.pushState({ studyPage: true }, '');
}
function closePage() {
  if (!inPage()) return;
  $('card').classList.remove('page'); $('card').scrollTop = 0;
  if (history.state?.studyPage) history.back();
  requestRender();
}
$('pageOpen').onclick = openPage;
$('pageBack').onclick = closePage;
addEventListener('popstate', () => { if (inPage()) { $('card').classList.remove('page'); requestRender(); } });
addEventListener('keydown', ev => { if (ev.key === 'Escape' && inPage()) closePage(); });

// ---- language switch -------------------------------------------------------------------------
function applyLanguage() {
  document.documentElement.lang = lang;
  for (const s of document.querySelectorAll('#lang span, #pageLang span')) s.classList.toggle('on', s.dataset.l === lang);
  $('pageOpen').textContent = t('page'); $('pageBack').textContent = t('back3d');
  panelToggleText();
  $('about').textContent = t('about'); $('resetView').textContent = t('reset');
  $('hideSel').textContent = t('hide'); $('showAll').textContent = t('showAll');
  $('hint').textContent = t('hint'); $('loadingWord').textContent = t('loading');
  if (!current) return;
  for (const v of Object.values(views)) for (const it of v.items) if (it.label) { it.label.text.textContent = partName(it.entry); it.label.w = 0; }
  buildPanel();
  if (!$('card').hidden && redraw) redraw();
  requestRender();
}
$('lang').onclick = $('pageLang').onclick = () => {
  lang = es() ? 'en' : 'es';
  try { localStorage.setItem('lang', lang); } catch (e) { /* private mode: just don't remember */ }
  const u = new URL(location.href);
  if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang); history.replaceState(history.state, '', u); }
  applyLanguage();
};
applyLanguage();

// ---- start -----------------------------------------------------------------------------------
async function init() {
  const [m, n] = await Promise.all([fetch('./models/manifest.json').then(r => r.json()), loadJSON('content/i18n/names.es.json')]);
  manifest = m; if (n) namesEs = n;
  for (const [id, def] of Object.entries(manifest.views)) {
    const root = new THREE.Group(); root.visible = false; scene.add(root);
    const layers = {};
    for (const L of def.layers) { const g = new THREE.Group(); g.visible = L.on; layers[L.id] = g; root.add(g); }
    views[id] = { id, def, root, layers, items: [], loaded: false };
  }
  const start = new URLSearchParams(location.search).get('view');
  await showView(views[start] ? start : 'body');
}
init().catch(err => { console.error(err); fail(t('noModels') + err.message); });
