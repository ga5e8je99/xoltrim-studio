import * as THREE from 'three';

const INK = 0x0E1424, INK2 = 0x1a2340, VOLT = 0xC6F432, CLOUD = 0xF4F6FA, VIOLET = 0x8B7CFF;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 0, 12);

/* lights */
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
const rim = new THREE.PointLight(VIOLET, 60, 40); rim.position.set(-7, -3, -4); scene.add(rim);
const voltGlow = new THREE.PointLight(VOLT, 40, 30); voltGlow.position.set(4, 2, 3); scene.add(voltGlow);

/* ---- the mark: volt hex slab + ink bolt inlay (brand geometry) ---- */
function hexShape(R) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i - 90);
    const x = R * Math.cos(a), y = R * Math.sin(a);
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  s.closePath();
  return s;
}
/* bolt polygon from the brand SVG (512 viewBox, center 256) */
const BOLT = [[284.8,104.8],[176.8,277.6],[248.8,277.6],[220,407.2],[342.4,227.2],[263.2,227.2],[299.2,104.8]];
function boltShape(scale = 100) {
  const s = new THREE.Shape();
  BOLT.forEach(([x, y], i) => {
    const px = (x - 256) / scale, py = -(y - 256) / scale;
    i ? s.lineTo(px, py) : s.moveTo(px, py);
  });
  s.closePath();
  return s;
}

const mark = new THREE.Group();
const hexGeo = new THREE.ExtrudeGeometry(hexShape(2.25), {
  depth: 0.5, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09, bevelSegments: 3, curveSegments: 6
});
hexGeo.center();
const hexMesh = new THREE.Mesh(hexGeo, new THREE.MeshStandardMaterial({
  color: VOLT, metalness: 0.35, roughness: 0.32,
  emissive: VOLT, emissiveIntensity: 0.12
}));
mark.add(hexMesh);

const boltGeo = new THREE.ExtrudeGeometry(boltShape(100), {
  depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2
});
boltGeo.center();
const bolt = new THREE.Mesh(boltGeo, new THREE.MeshStandardMaterial({
  color: INK, metalness: 0.7, roughness: 0.25
}));
bolt.position.z = 0.33;
mark.add(bolt);
mark.rotation.set(-0.12, -0.35, 0.06);

const markGroup = new THREE.Group();
markGroup.add(mark);
scene.add(markGroup);

/* ---- orbit rings with nodes ---- */
const rings = new THREE.Group();
function ring(radius, tiltX, tiltZ, color, nodeCount) {
  const g = new THREE.Group();
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.018, 8, 128),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5 })
  );
  g.add(torus);
  for (let i = 0; i < nodeCount; i++) {
    const a = (i / nodeCount) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      new THREE.MeshBasicMaterial({ color })
    );
    node.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    g.add(node);
  }
  g.rotation.set(tiltX, 0, tiltZ);
  return g;
}
rings.add(ring(3.6, 1.15, 0.25, VOLT, 5));
rings.add(ring(4.5, 1.35, -0.5, VIOLET, 4));
rings.add(ring(5.4, 1.0, 0.8, CLOUD, 6));
scene.add(rings);

/* ---- floating hex field ---- */
const hexLineGeo = new THREE.BufferGeometry().setFromPoints(
  (() => { const p = []; for (let i = 0; i <= 6; i++) {
    const a = Math.PI / 180 * (60 * i - 90);
    p.push(new THREE.Vector3(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0));
  } return p; })()
);
const floaters = [];
for (let i = 0; i < 26; i++) {
  const c = [VOLT, VIOLET, CLOUD][i % 3];
  const m = new THREE.Line(hexLineGeo, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.55 }));
  m.position.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 13, (Math.random() - 0.5) * 8 - 2);
  m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  m.userData = { s: 0.3 + Math.random() * 0.9, r: (Math.random() - 0.5) * 0.008, y0: m.position.y, ph: Math.random() * 6.28 };
  m.scale.setScalar(m.userData.s);
  floaters.push(m); scene.add(m);
}

/* ---- sparkles ---- */
const N = 260;
const pos = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  pos[i * 3] = (Math.random() - 0.5) * 26;
  pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
  pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;
}
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
  color: VOLT, size: 0.05, transparent: true, opacity: 0.7, sizeAttenuation: true
}));
scene.add(sparks);

/* ---- layout: mark on the right on desktop, above text on mobile ---- */
function layout() {
  const w = innerWidth, h = document.querySelector('.hero').clientHeight || innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (w > 900) {
    markGroup.position.set(5.9, -0.35, -3.4); markGroup.scale.setScalar(0.78);
    rings.position.copy(markGroup.position); rings.scale.setScalar(0.78);
  } else {
    markGroup.position.set(0, 3.9, -3.0); markGroup.scale.setScalar(0.44);
    rings.position.copy(markGroup.position); rings.scale.setScalar(0.44);
  }
}
layout();
addEventListener('resize', layout);

/* ---- pointer parallax ---- */
let tx = 0, ty = 0, cx = 0, cy = 0;
addEventListener('pointermove', e => {
  tx = (e.clientX / innerWidth - 0.5) * 2;
  ty = (e.clientY / innerHeight - 0.5) * 2;
});

/* ---- loop ---- */
const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  cx += (tx - cx) * 0.045; cy += (ty - cy) * 0.045;

  mark.rotation.y = -0.35 + Math.sin(t * 0.45) * 0.5 + cx * 0.35;
  mark.rotation.x = -0.12 + Math.sin(t * 0.6) * 0.08 + cy * 0.2;
  markGroup.position.y += Math.sin(t * 0.9) * 0.0022;

  rings.rotation.z = t * 0.1;
  rings.rotation.x = cx * 0.12;
  rings.rotation.y = cy * 0.12;

  floaters.forEach(m => {
    m.rotation.x += m.userData.r; m.rotation.y += m.userData.r * 1.3;
    m.position.y = m.userData.y0 + Math.sin(t * 0.7 + m.userData.ph) * 0.5;
  });
  sparks.rotation.y = t * 0.02;

  camera.position.x = cx * 0.5;
  camera.position.y = -cy * 0.35;
  camera.lookAt(cx * 0.4, -cy * 0.25, 0);

  renderer.render(scene, camera);
  if (!reduced) requestAnimationFrame(tick);
}
if (reduced) { renderer.render(scene, camera); } else { tick(); }

/* ---- nav burger + year ---- */
const nav = document.querySelector('.nav');
document.querySelector('.nav-burger').addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  nav.querySelector('.nav-burger').setAttribute('aria-expanded', open);
});
document.querySelectorAll('.nav-links a').forEach(a =>
  a.addEventListener('click', () => nav.classList.remove('open')));
document.getElementById('year').textContent = new Date().getFullYear();

/* ---- subtle card tilt ---- */
if (!reduced && matchMedia('(pointer:fine)').matches) {
  document.querySelectorAll('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(700px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-3px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}
