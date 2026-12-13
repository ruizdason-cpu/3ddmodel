// Hello cube: proves Three.js loads from local files and works on laptop + phone.
import * as THREE from '../vendor/three/three.module.js';

const canvas = document.getElementById('view');
const status = document.getElementById('status');

let renderer;
try {
  // Light on graphics: no antialiasing, pixel ratio capped at 1.5.
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
} catch (e) {
  document.getElementById('err').style.display = 'block';
  document.getElementById('info').style.display = 'none';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10151c);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(2.6, 2, 3.4);

scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(3, 5, 4);
scene.add(sun);

const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.4, 1.4, 1.4),
  new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6 })
);
scene.add(cube);

// Tiny drag-to-rotate / wheel-and-pinch-to-zoom (mouse, trackpad, touch).
let dragging = false, lastX = 0, lastY = 0, dist = camera.position.length();
const pointers = new Map(); let pinch0 = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, e);
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
});
canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, e);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    dist = clampDist(dist * pinch0 / d); pinch0 = d; return;
  }
  if (!dragging) return;
  cube.rotation.y += (e.clientX - lastX) * 0.01;
  cube.rotation.x += (e.clientY - lastY) * 0.01;
  lastX = e.clientX; lastY = e.clientY;
});
const end = e => { pointers.delete(e.pointerId); dragging = pointers.size === 1; };
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = clampDist(dist * (1 + e.deltaY * 0.001)); }, { passive: false });
const clampDist = d => Math.min(12, Math.max(2, d));

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 1 ? 75 : 45; // wider view on portrait phones
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

// Render only when needed would be better later; for now a gentle idle spin.
let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = (now - last) / 1000; last = now;
  if (!dragging) cube.rotation.y += dt * 0.5;
  camera.position.setLength(dist); camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
});

status.textContent = 'Three.js r' + THREE.REVISION + ' running ✔';
