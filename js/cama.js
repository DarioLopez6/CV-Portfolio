// Las piezas de la zona de la cama: la tele con las consolas, los cubos, el rascador, Kira, Misi y
// Sheldon, el peluche de Goku y el portátil. Todo con formas suaves y materiales de tela o pelo
// (brillo de terciopelo), nada de dibujos planos.
import * as THREE from 'three';
import { mat, glow, add, group, rbox, cyl, sphere, canvasTex, noise, tube, F, font, fitText, rng, motion, gaze, woodTex, barPull } from './lib.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, bumps, surface, ISO } from './blob.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const _v = V();
const _q = new THREE.Quaternion();
const UPY = V(0, 1, 0);

// tela / pelo: terciopelo suave que se ilumina en el borde
export const fur = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: 0.85, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.5, 0.5, 0.5), ...o });
const capsule = (r, len, cap = 6, rad = 14) => new THREE.CapsuleGeometry(r, len, cap, rad);
const noShadow = (o) => o.traverse((m) => (m.castShadow = false));

// gira la cabeza hacia un punto del mundo, con límites y suavizado
function aimHead(head, target, yawMax, pitchMax, k) {
  const par = head.parent;
  par.updateWorldMatrix(true, false);
  _v.copy(target);
  par.worldToLocal(_v);
  _v.sub(head.position);
  const yaw = clamp(Math.atan2(_v.x, _v.z), -yawMax, yawMax);
  const pitch = clamp(-Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), -pitchMax, pitchMax);
  head.rotation.y += (yaw - head.rotation.y) * k;
  head.rotation.x += (pitch - head.rotation.x) * k;
}
// adónde mirar: el ratón (a la distancia del animal) o, si no está, la cámara
export function gazePoint(obj, out) {
  obj.getWorldPosition(out);
  if (!gaze.on) return out.copy(gaze.cam);
  const d = out.distanceTo(gaze.ray.origin) * 0.85;
  return gaze.ray.at(d, out);
}

// ───────── ojos de gato: iris con su pupila rasgada y un brillo ─────────
function irisTex(col) {
  return canvasTex(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.25;
    const cy = h * 0.5;
    const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, h * 0.5);
    gr.addColorStop(0, new THREE.Color(col).offsetHSL(0, 0, 0.12).getStyle());
    gr.addColorStop(0.75, col);
    gr.addColorStop(1, '#2a2116');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.2, h * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b0806';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.02, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(cx + w * 0.045, cy - h * 0.14, w * 0.022, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

// oreja de gato: un cono aplastado y ahuecado por delante, rosado por dentro
function earGeo(w, h, outer, inner) {
  let g = new THREE.ConeGeometry(1, 1, 20, 8, false, Math.PI);
  const p = g.attributes.position;
  const co = new THREE.Color(outer);
  const ci = new THREE.Color(inner);
  const cc = new THREE.Color();
  const col = new Float32Array(p.count * 3);
  const ss = THREE.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const yn = p.getY(i) + 0.5; // 0 en la base, 1 en la punta
    const z = p.getZ(i);
    const rho = Math.max(1e-4, 1 - yn);
    const xi = clamp(x / rho, -1, 1);
    const front = z > 1e-4;
    p.setXYZ(i, (x * w) / 2, yn * h, (front ? z - 1.35 * rho * (1 - xi * xi) : z) * w * 0.42);
    const a = front ? (1 - ss(Math.abs(xi), 0.42, 0.78)) * ss(yn, 0.05, 0.18) * (1 - ss(yn, 0.7, 0.9)) : 0;
    cc.copy(co).lerp(ci, a).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  g.computeVertexNormals();
  return g;
}

// cola: un tubo que sigue unos puntos de control y se rehace cuando se mueven
function makeTail(parent, ctrl, r0, colorAt, material) {
  const N = 28;
  const R = 10;
  const pts = ctrl.map((p) => V(...p));
  const rest = pts.map((p) => p.clone());
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const rad = (t) => r0 * (1 - 0.42 * t) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1);
  const geo = new THREE.TubeGeometry(curve, N, 1, R, false);
  geo.deleteAttribute('uv');
  const col = new Float32Array(geo.attributes.position.count * 3);
  const cc = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    cc.set(colorAt(i / N));
    for (let j = 0; j <= R; j++) cc.toArray(col, (i * (R + 1) + j) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = add(parent, geo, material);
  // la cola solo se recalcula si se ha pintado hace nada (si no se ve, es trabajo tirado)
  let seen = 0;
  mesh.onBeforeRender = () => (seen = performance.now());
  const c = V();
  const nrm = V();
  // (las mismas cuentas que TubeGeometry, pero escritas sobre la geometría que ya hay: antes se creaba
  // un tubo nuevo entero en cada fotograma solo para leerle las normales)
  function rebuild() {
    curve.needsUpdate = true;
    const frames = curve.computeFrenetFrames(N, false);
    const pos = geo.attributes.position.array;
    const nor = geo.attributes.normal.array;
    for (let i = 0; i <= N; i++) {
      curve.getPointAt(i / N, c);
      const r = rad(i / N);
      const fn = frames.normals[i];
      const fb = frames.binormals[i];
      for (let j = 0; j <= R; j++) {
        const v = (j / R) * Math.PI * 2;
        const sin = Math.sin(v);
        const cos = -Math.cos(v);
        nrm.set(cos * fn.x + sin * fb.x, cos * fn.y + sin * fb.y, cos * fn.z + sin * fb.z).normalize();
        const k = (i * (R + 1) + j) * 3;
        nor[k] = nrm.x;
        nor[k + 1] = nrm.y;
        nor[k + 2] = nrm.z;
        pos[k] = c.x + nrm.x * r;
        pos[k + 1] = c.y + nrm.y * r;
        pos[k + 2] = c.z + nrm.z * r;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  }
  rebuild();
  geo.computeBoundingSphere();
  geo.boundingSphere.radius *= 1.5;
  return { pts, rest, rebuild, get visible() { return performance.now() - seen < 400; } };
}

// ───────── pelajes ─────────
const D_ = '#1d1b1f'; // negro
const W_ = '#f1efea'; // blanco roto
const B_ = '#8a5530'; // marrón (Sheldon)
const COATS = {
  // Misi: blanca y negra (capa negra por arriba; pecho, hocico, barbilla y patas blancas)
  misi: {
    eye: '#a9c23e',
    nose: '#d98c90',
    sheen: [0.4, 0.4, 0.42],
    ears: [D_, D_],
    head: { top: D_, cheek: [D_, D_], muzzle: W_ },
    headPaint: [
      [0, -0.027, 0.034, 0.03, W_, 0.45],
      [0, -0.008, 0.047, 0.012, W_, 0.55],
      [0, 0.005, 0.046, 0.0085, W_, 0.6],
      [0, 0.014, 0.043, 0.0055, W_, 0.7],
    ],
    body: { back: D_, haunch: D_, front: W_, legs: W_, neck: D_ },
    bodyPaint: [
      [0, 0.176, 0.06, 0.036, W_, 0.55],
      [0, 0.13, 0.07, 0.04, W_, 0.4],
    ],
    tail: () => D_,
  },
  // Sheldon: tricolor (blanco con manchas marrones y negras)
  sheldon: {
    male: true,
    eye: '#d89a2c',
    nose: '#c98579',
    sheen: [0.45, 0.43, 0.4],
    ears: [B_, D_],
    head: { top: W_, cheek: [W_, W_], muzzle: W_ },
    headPaint: [
      [-0.036, 0.024, 0.004, 0.04, B_, 0.35],
      [-0.012, 0.044, -0.004, 0.024, B_, 0.45],
      [0.036, 0.032, -0.012, 0.036, D_, 0.35],
      [0.0, 0.012, -0.044, 0.046, B_, 0.35],
    ],
    body: { back: W_, haunch: W_, front: W_, legs: W_, neck: W_ },
    bodyPaint: [
      [0.01, 0.14, -0.035, 0.085, D_, 0.3],
      [-0.025, 0.1, -0.125, 0.068, B_, 0.38],
      [0.06, 0.115, 0.03, 0.052, B_, 0.4],
      [-0.08, 0.08, -0.005, 0.034, D_, 0.45],
      [-0.07, 0.05, -0.09, 0.03, B_, 0.5],
      [0.05, 0.13, -0.11, 0.032, B_, 0.5],
    ],
    tail: (t) => (t < 0.25 ? B_ : Math.sin(t * Math.PI * 8) > 0 ? D_ : B_),
  },
};

// cabeza de gato: cráneo, mofletes, almohadillas de los bigotes y barbilla (los machos, más mofletudos)
function catHeadPrims(c) {
  const h = c.head;
  const ck = c.male ? 0.032 : 0.0295;
  return [
    [0, 0.006, -0.004, 0.045, h.top],
    [0, 0.021, 0.006, 0.032, h.top],
    [0, 0.0, -0.026, 0.04, h.top],
    [-0.025, -0.015, 0.013, ck, h.cheek[0]],
    [0.025, -0.015, 0.013, ck, h.cheek[1]],
    [0, -0.005, 0.034, 0.0125, h.top],
    [-0.0105, -0.021, 0.039, 0.0142, h.muzzle],
    [0.0105, -0.021, 0.039, 0.0142, h.muzzle],
    [0, -0.032, 0.031, 0.0115, h.muzzle],
  ];
}

// ───────── gato: sentado o tumbado (como una barra de pan) ─────────
export function buildCat(parent, pos, rotY, coatName, pose = 'sit') {
  const c = COATS[coatName];
  const sit = pose === 'sit';
  const root = group(parent, pos, [0, rotY, 0]);
  const body = group(root);
  const coat = fur({ vertexColors: true, roughness: 0.9, sheenColor: new THREE.Color(...c.sheen) });
  const b = c.body;
  if (sit) {
    const prims = [
      // ancas (las patas de atrás dobladas) y muslos
      [-0.036, 0.05, -0.04, 0.047, b.haunch],
      [0.036, 0.05, -0.04, 0.047, b.haunch],
      [0, 0.062, -0.05, 0.05, b.back],
      [-0.05, 0.042, -0.012, 0.035, b.haunch],
      [0.05, 0.042, -0.012, 0.035, b.haunch],
      // pies de atrás asomando a los lados
      { a: [-0.056, 0.014, -0.004], b: [-0.06, 0.013, 0.048], r: [0.0165, 0.0145], c: b.legs },
      { a: [0.056, 0.014, -0.004], b: [0.06, 0.013, 0.048], r: [0.0165, 0.0145], c: b.legs },
      // vientre y pecho
      [0, 0.08, 0.008, 0.046, b.front],
      [0, 0.118, 0.03, 0.041, b.front],
      [0, 0.152, 0.042, 0.035, b.front],
      // espalda subiendo hasta el cuello
      [0, 0.108, -0.032, 0.042, b.back],
      [0, 0.148, -0.004, 0.037, b.back],
      [0, 0.178, 0.02, 0.031, b.back],
      [0, 0.198, 0.036, 0.029, b.neck],
      // patas delanteras rectas y manos
      { a: [-0.021, 0.118, 0.054], b: [-0.022, 0.028, 0.07], r: [0.0172, 0.0142], c: b.legs },
      { a: [0.021, 0.118, 0.054], b: [0.022, 0.028, 0.07], r: [0.0172, 0.0142], c: b.legs },
      [-0.022, 0.013, 0.079, 0.016, b.legs],
      [0.022, 0.013, 0.079, 0.016, b.legs],
    ];
    add(body, blob(prims, { size: 0.28, center: [0, 0.11, -0.008], res: 64, paint: c.bodyPaint }), coat);
  } else {
    const prims = [
      { a: [-0.022, 0.07, -0.1], b: [-0.022, 0.072, 0.045], r: 0.056, c: b.back },
      { a: [0.022, 0.07, -0.1], b: [0.022, 0.072, 0.045], r: 0.056, c: b.back },
      [0, 0.072, 0.07, 0.048, b.front],
      [0, 0.104, 0.07, 0.038, b.neck],
      [-0.048, 0.052, -0.09, 0.04, b.haunch],
      [0.048, 0.052, -0.09, 0.04, b.haunch],
      [-0.024, 0.017, 0.112, 0.0155, b.legs],
      [0.024, 0.017, 0.112, 0.0155, b.legs],
    ];
    add(body, blob(prims, { size: 0.32, center: [0, 0.07, -0.015], res: 64, paint: c.bodyPaint }), coat);
  }
  // cabeza
  const head = group(body, sit ? [0, 0.224, 0.05] : [0, 0.146, 0.097]);
  head.rotation.order = 'YXZ';
  const hp = catHeadPrims(c);
  const eyeAt = [-1, 1].map((s) => {
    const d = [s * 0.3, 0.06, 1];
    return surface(hp, [s * 0.02, 0.005, 0], d).addScaledVector(V(...d).normalize(), -0.0045);
  });
  const sockets = eyeAt.map((e) => ({ a: e.toArray(), r: 0.0078, neg: true }));
  add(head, blob([...hp, ...sockets], { size: 0.17, center: [0, 0, 0.004], res: 60, paint: c.headPaint }), coat);
  const eyeMat = new THREE.MeshPhysicalMaterial({ map: irisTex(c.eye), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  const eyes = eyeAt.map((e, i) => {
    const m = add(head, sphere(0.0112, 24, 16), eyeMat, e.toArray(), [0, (i ? 1 : -1) * 0.24, 0], [1, 0.9, 0.68]);
    m.castShadow = false;
    return m;
  });
  // nariz rosada encima de las almohadillas
  const nose = surface(hp, [0, -0.01, 0.02], [0, 0.18, 1]);
  add(head, sphere(0.0062, 16, 12), mat(c.nose, { roughness: 0.45 }), [nose.x, nose.y - 0.001, nose.z - 0.0022], [-0.35, 0, 0], [1.3, 0.75, 0.85]).castShadow = false;
  // orejas
  const ears = [-1, 1].map((s, i) => {
    const d = [s * 0.62, 0.78, -0.06];
    const at = surface(hp, [s * 0.018, 0.02, -0.004], d).addScaledVector(V(...d).normalize(), -0.007);
    const e = group(head, at.toArray(), [-0.12, s * 0.22, -s * 0.42]);
    add(e, earGeo(c.male ? 0.048 : 0.045, c.male ? 0.041 : 0.044, c.ears[i], '#e3a6a8'), coat);
    return e;
  });
  // bigotes: finos y casi transparentes
  const whisk = new THREE.LineBasicMaterial({ color: '#f6f2ea', transparent: true, opacity: 0.2, depthWrite: false });
  for (const s of [-1, 1]) {
    const p0 = surface(hp, [s * 0.0105, -0.021, 0.03], [s * 0.65, -0.05, 1]);
    const pts = [];
    for (let i = 0; i < 3; i++) {
      const a = V(p0.x, p0.y + (i - 1) * 0.003, p0.z - 0.001);
      const m = V(p0.x + s * 0.024, p0.y + (i - 1) * 0.0055 + 0.001, p0.z + 0.001 - i * 0.002);
      const e = V(p0.x + s * 0.041, p0.y + (i - 1) * 0.0095 - 0.006, p0.z - 0.006 - i * 0.004);
      pts.push(a, m, m, e);
    }
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), whisk);
    l.userData.noHalo = true;
    l.raycast = () => {};
    head.add(l);
  }
  // cola rodeando las patas (sentada) o el cuerpo (tumbado)
  const tail = makeTail(
    body,
    sit
      ? [[0, 0.036, -0.085], [0.012, 0.016, -0.128], [0.062, 0.012, -0.122], [0.1, 0.012, -0.062], [0.108, 0.012, 0.008], [0.088, 0.013, 0.07], [0.048, 0.016, 0.106], [0.008, 0.024, 0.118]]
      : [[0.02, 0.05, -0.12], [0.064, 0.03, -0.152], [0.104, 0.022, -0.11], [0.118, 0.022, -0.03], [0.108, 0.024, 0.05], [0.078, 0.028, 0.1]],
    0.0118,
    c.tail,
    coat,
  );
  const blink = { t: 2 + Math.random() * 3, d: 0 };
  const sleepy = !sit;
  const phase = Math.random() * 10;
  return {
    root,
    head,
    update(t, dt, look) {
      // respira
      const br = Math.sin(t * (sleepy ? 1.6 : 2.2) + phase);
      body.scale.set(1 + br * 0.01, 1 + br * 0.007, 1);
      // la punta de la cola va a su aire (si se ve)
      const n = tail.visible ? tail.pts.length : 0;
      for (let i = 2; i < n; i++) {
        const w = ((i - 1) / (n - 1)) ** 2;
        const r = tail.rest[i];
        if (sit) tail.pts[i].set(r.x + Math.sin(t * 1.4 + phase - i * 0.35) * 0.012 * w, r.y + (0.5 + 0.5 * Math.sin(t * 0.9 + phase)) * 0.022 * w * w, r.z);
        else tail.pts[i].set(r.x + Math.sin(t * 0.8 + phase - i * 0.3) * 0.012 * w, r.y + (0.5 + 0.5 * Math.sin(t * 0.5 + phase)) * 0.014 * w, r.z);
      }
      if (n) tail.rebuild();
      // orejas: un respingo de vez en cuando
      const tw = Math.max(0, Math.sin(t * 0.7 + phase * 3) - 0.97) * 12;
      ears[0].rotation.x = -0.12 - tw * 0.4;
      // parpadeo (el tumbado los tiene casi cerrados: está a gusto)
      blink.t -= dt;
      if (blink.t <= 0) {
        blink.d = 0.16;
        blink.t = 2.5 + Math.random() * 4;
      }
      blink.d = Math.max(0, blink.d - dt);
      const open = blink.d > 0 ? 0.12 : sleepy ? (look ? 0.55 : 0.25) : 0.9;
      eyes.forEach((e) => (e.scale.y += (open - e.scale.y) * Math.min(1, dt * 14)));
      if (look) aimHead(head, look, 0.75, 0.45, 1 - Math.exp(-dt * 3));
      else {
        head.rotation.y *= 1 - Math.min(1, dt * 0.8);
        head.rotation.x *= 1 - Math.min(1, dt * 0.8);
      }
    },
  };
}

// ───────── Kira: caniche toy marrón, rizada, tumbada como una esfinge ─────────
// pelo rizado: el color sale de lo "hundido" que esté cada punto (fondo de los rizos más oscuro)
function curlTint(dark, light) {
  const cd = new THREE.Color(dark);
  const cl = new THREE.Color(light);
  return (x, y, z, col, f) => {
    const deep = THREE.MathUtils.smoothstep(f, 58, 84); // 1 en el fondo, entre rizo y rizo
    const n = Math.sin(x * 900 + y * 310) * Math.sin(y * 770 + z * 420) * Math.sin(z * 640 + x * 280); // grano fino
    col.lerp(cd, deep * 0.85).lerp(cl, clamp(n * 0.16 + (1 - deep) * 0.18, 0, 1));
  };
}
export function buildPoodle(parent, pos, rotY) {
  const root = group(parent, pos, [0, rotY, 0]);
  const body = group(root);
  const coat = fur({ vertexColors: true, roughness: 0.95, sheenColor: new THREE.Color(0.5, 0.34, 0.22), sheenRoughness: 0.6 });
  const tint = curlTint('#4a2a17', '#d9a46b');
  const KIRA = '#a26a3c';
  // cuerpo tumbado: pecho, tripa, cadera, muslos, patas de delante estiradas
  const bodyP = [
    [0, 0.056, 0.03, 0.048],
    [0, 0.054, -0.022, 0.05],
    [0, 0.05, -0.075, 0.048],
    [0, 0.056, -0.105, 0.036],
    [-0.04, 0.036, -0.085, 0.034],
    [0.04, 0.036, -0.085, 0.034],
    { a: [-0.05, 0.016, -0.075], b: [-0.054, 0.014, -0.026], r: [0.016, 0.0145] },
    { a: [0.05, 0.016, -0.075], b: [0.054, 0.014, -0.026], r: [0.016, 0.0145] },
    { a: [0, 0.075, 0.045], b: [0, 0.112, 0.07], r: 0.038 },
    // patas de delante finas (es una caniche toy) y las manos pequeñas
    { a: [-0.026, 0.04, 0.05], b: [-0.029, 0.013, 0.116], r: [0.0145, 0.0112] },
    { a: [0.026, 0.04, 0.05], b: [0.029, 0.013, 0.116], r: [0.0145, 0.0112] },
    [-0.029, 0.0122, 0.124, 0.0128],
    [0.029, 0.0122, 0.124, 0.0128],
  ];
  const bodyCurls = bumps(bodyP, { r: [0.0068, 0.0098], spacing: 0.0118, seed: 7, skip: (x, y) => y < 0.006 });
  add(body, blob(bodyP, { size: 0.36, center: [0, 0.075, 0.01], res: 80, base: KIRA, extra: bodyCurls, tint }), coat);
  // cabeza redonda con el copete, el hocico corto y las orejas largas colgando
  const head = group(body, [0, 0.128, 0.088]);
  head.rotation.order = 'YXZ';
  const headP = [
    [0, 0.004, -0.004, 0.044],
    [0, 0.034, -0.01, 0.034],
    [-0.02, -0.013, 0.016, 0.027],
    [0.02, -0.013, 0.016, 0.027],
    { a: [0, -0.012, 0.026], b: [0, -0.016, 0.054], r: [0.022, 0.018] },
    [0, -0.032, 0.04, 0.015],
    // orejas largas colgando a los lados (más oscuras, como en los caniches de verdad)
    { a: [-0.047, 0.02, -0.014], b: [-0.06, -0.05, 0.0], r: [0.015, 0.02], c: '#5e361f' },
    { a: [0.047, 0.02, -0.014], b: [0.06, -0.05, 0.0], r: [0.015, 0.02], c: '#5e361f' },
    [-0.058, -0.066, 0.004, 0.019, '#5e361f'],
    [0.058, -0.066, 0.004, 0.019, '#5e361f'],
  ];
  const eyeAt = [-1, 1].map((s) => {
    const d = [s * 0.25, 0.05, 1];
    return surface(headP, [s * 0.019, 0.007, 0], d).addScaledVector(V(...d).normalize(), -0.0035);
  });
  const noseAt = surface(headP, [0, -0.012, 0.04], [0, 0.15, 1]);
  const keep = [...eyeAt, noseAt];
  const headCurls = bumps(headP, { r: [0.006, 0.0085], spacing: 0.0105, seed: 11, skip: (x, y, z) => keep.some((k) => Math.hypot(x - k.x, y - k.y, z - k.z) < 0.016) });
  const sockets = eyeAt.map((e) => ({ a: e.toArray(), r: 0.0072, neg: true }));
  add(head, blob([...headP, ...sockets], { size: 0.21, center: [0, -0.012, 0.01], res: 76, base: KIRA, extra: headCurls, tint }), coat);
  const black = new THREE.MeshPhysicalMaterial({ color: '#120b07', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 });
  for (const e of eyeAt) add(head, sphere(0.0079, 20, 14), black, e.toArray()).castShadow = false;
  add(head, sphere(0.0094, 16, 12), black, [noseAt.x, noseAt.y, noseAt.z - 0.003], [0, 0, 0], [1.25, 0.9, 0.9]).castShadow = false;
  // cola con su pompón
  const tail = group(body, [0, 0.074, -0.118], [-0.55, 0, 0]);
  const tailP = [{ a: [0, 0, 0], b: [0, 0.018, -0.012], r: 0.012 }, [0, 0.03, -0.02, 0.021]];
  add(tail, blob(tailP, { size: 0.11, center: [0, 0.018, -0.012], res: 40, base: KIRA, extra: bumps(tailP, { r: [0.0055, 0.0075], spacing: 0.0095, seed: 5 }), tint }), coat);
  const tilt = { t: 4, d: 0, s: 1 };
  const wag = { t: 3, d: 0 };
  return {
    root,
    head,
    update(t, dt, look) {
      const br = Math.sin(t * 3.1);
      body.scale.set(1 + br * 0.012, 1 + br * 0.01, 1);
      if (look) aimHead(head, look, 0.7, 0.4, 1 - Math.exp(-dt * 4));
      // ladea la cabeza de vez en cuando (como cuando oye su nombre)
      tilt.t -= dt;
      if (tilt.t <= 0) {
        tilt.d = 1.5;
        tilt.s = Math.random() < 0.5 ? -1 : 1;
        tilt.t = 6 + Math.random() * 5;
      }
      tilt.d = Math.max(0, tilt.d - dt);
      const goal = tilt.d > 0 ? tilt.s * 0.32 : 0;
      head.rotation.z += (goal - head.rotation.z) * Math.min(1, dt * 7);
      // y mueve el pompón de la cola a ratos
      wag.t -= dt;
      if (wag.t <= 0) {
        wag.d = 1.4;
        wag.t = 4 + Math.random() * 4;
      }
      wag.d = Math.max(0, wag.d - dt);
      tail.rotation.y = wag.d > 0 ? Math.sin(t * 22) * 0.5 * Math.min(1, wag.d) : 0;
      tail.rotation.x = -0.55 + (wag.d > 0 ? -0.2 : 0);
    },
  };
}

// ───────── Goku Super Saiyan, de peluche ─────────
// Goku Super Saiyan de peluche, como los típicos de tienda: cabeza enorme con un pelo dorado de felpa
// de una sola pieza (nace a ras de la costura de la frente y acaba en llamas blandas que se curvan hacia
// arriba), cara bordada con los ojos verdes, las cejas en cuña de raso dorado y media sonrisa, orejas
// grandes, gi naranja cruzado con el 悟 bordado, fajín y muñequeras de raso azul y botas azules con la
// puntera negra. Sentado en la cama con las piernas estiradas.
export function buildGoku(parent, pos, rotY) {
  const root = group(parent, pos, [0, rotY, 0]);
  const SKIN = '#f4cdb0';
  const skin = fur({ color: SKIN, sheenColor: new THREE.Color(0.5, 0.4, 0.34) });
  const orange = fur({ color: '#f28a34', sheenColor: new THREE.Color(0.65, 0.42, 0.22) });
  const collar = fur({ color: '#e4762a', sheenColor: new THREE.Color(0.6, 0.38, 0.2) });
  // el fajín y las muñequeras son de raso: azul fuerte y con brillo
  const satin = new THREE.MeshPhysicalMaterial({ color: '#2352c6', roughness: 0.34, sheen: 0.7, sheenRoughness: 0.35, sheenColor: new THREE.Color(0.45, 0.6, 1), clearcoat: 0.3, clearcoatRoughness: 0.35 });
  const bootMat = fur({ color: '#5876c6', sheenColor: new THREE.Color(0.45, 0.52, 0.8) });
  const toeMat = fur({ color: '#23232b', sheenColor: new THREE.Color(0.4, 0.4, 0.46) });

  // ── piernas estiradas, un poco abiertas, y las botas con la puntera negra ──
  for (const s of [-1, 1]) {
    const leg = group(root, [s * 0.026, 0.03, 0.012], [0, s * 0.13, 0]);
    add(leg, capsule(0.027, 0.04), orange, [0, 0, 0.034], [Math.PI / 2, 0, 0]);
    add(leg, capsule(0.0295, 0.016), bootMat, [0, 0.001, 0.078], [Math.PI / 2, 0, 0]);
    const foot = group(leg, [0, 0.008, 0.097], [0, 0, s * -0.28]);
    add(foot, sphere(0.031, 36, 24), bootMat, [0, 0.004, 0], [0, 0, 0], [0.95, 1.16, 0.82]);
    add(foot, sphere(0.028, 36, 24), toeMat, [0, 0.005, 0.0145], [0, 0, 0], [0.8, 1, 0.42]);
  }

  // ── cuerpo: el gi cruzado, el 悟 bordado y el fajín de raso con su lazo ──
  add(root, capsule(0.046, 0.03, 8, 24), orange, [0, 0.08, 0], [0, 0, 0], [1.12, 1, 0.86]);
  add(root, cyl(0.05, 0.057, 0.02, 28), orange, [0, 0.037, 0.002], [0, 0, 0], [1.1, 1, 0.92]);
  // punto de la tela del tronco (x, y), levantado "lift" hacia fuera
  const onTorso = (x, y, lift = 0) => {
    const dy = Math.max(0, Math.abs(y - 0.08) - 0.015);
    const rr = Math.sqrt(Math.max(1e-6, 0.046 * 0.046 - dy * dy));
    const k = Math.min(Math.abs(x) / (rr * 1.12), 0.98);
    return [x, y, rr * 0.86 * Math.sqrt(1 - k * k) + lift];
  };
  // las solapas: la de debajo asoma en el cuello y la de encima baja cruzada hasta el fajín
  add(root, tube([onTorso(0.03, 0.124, 0), onTorso(0.016, 0.116, 0.0006), onTorso(0.006, 0.106, 0.0006), onTorso(0, 0.099, -0.001)], 0.0029, 24, 8), collar).castShadow = false;
  add(root, tube([onTorso(-0.03, 0.124, 0), onTorso(-0.015, 0.116, 0.001), onTorso(0.002, 0.099, 0.001), onTorso(0.018, 0.08, 0.001), onTorso(0.031, 0.062, 0.0005)], 0.0032, 32, 8), collar).castShadow = false;
  const kanji = canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#161414';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#161414';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 150px "Yu Gothic", YuGothic, "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", "Microsoft YaHei", Meiryo, sans-serif';
    ctx.fillText('悟', w / 2, h / 2 + 4);
  });
  const badgeGeo = new THREE.CircleGeometry(0.0108, 32);
  const bp = badgeGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) bp.setZ(i, -(bp.getX(i) ** 2) / 0.08 - (bp.getY(i) ** 2) / 0.3);
  badgeGeo.computeVertexNormals();
  const badge = add(root, badgeGeo, new THREE.MeshStandardMaterial({ map: kanji, alphaTest: 0.5, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), onTorso(0.027, 0.101, 0.0008));
  badge.quaternion.setFromUnitVectors(V(0, 0, 1), V(0.027 / 1.25, 0.004, badge.position.z / 0.74).normalize());
  badge.castShadow = false;
  add(root, cyl(0.051, 0.051, 0.016, 32), satin, [0, 0.053, 0], [0, 0, 0], [1.1, 1, 0.88]);
  add(root, sphere(0.0115, 16, 12), satin, [0.018, 0.052, 0.045], [0, 0, 0], [1.25, 0.95, 0.7]);
  for (const [x, rz, len] of [[0.013, 0.2, 0.026], [0.026, -0.14, 0.034]]) add(root, capsule(0.0068, len, 4, 12), satin, [x, 0.058, 0.066 + len / 3], [Math.PI / 2 + 0.16, 0, rz], [1.7, 1, 0.42]);

  // ── brazos: manga corta y ancha, brazo al aire, muñequera de raso y manopla ──
  for (const s of [-1, 1]) {
    const arm = group(root, [s * 0.058, 0.114, 0.005], [-0.36, 0, s * 0.34]);
    add(arm, sphere(0.024, 20, 16), orange, [0, -0.009, 0], [0, 0, 0], [1, 1.12, 0.95]);
    add(arm, capsule(0.0152, 0.028), skin, [0, -0.032, 0]);
    add(arm, cyl(0.0176, 0.0176, 0.011, 22), satin, [0, -0.053, 0]);
    add(arm, sphere(0.0185, 16, 12), skin, [0, -0.069, 0.001], [0, 0, 0], [1, 1.06, 0.88]);
  }

  // ── cabeza: enorme, con la cara bordada (la textura lleva también el borde del pelo) ──
  const R = 0.072;
  const SX = 1.04;
  const SY = 0.96;
  const SZ = 0.94;
  const head = group(root, [0, 0.205, 0.008]);
  head.rotation.order = 'YXZ';
  const CX = 256; // la cara mira a +z: en la textura de la esfera es x = 256
  const EY = 262;
  // por dónde acaba el pelo en la frente, las patillas en punta y la nuca (y del lienzo a dx de la mitad)
  const hairLine = (dx) => {
    const a = Math.abs(dx);
    let y;
    if (a <= 150) y = EY - 128 + 78 * (a / 150) ** 2.2;
    else if (a <= 172) y = EY - 50 + 78 * ((a - 150) / 22);
    else if (a <= 200) y = EY + 28 - 62 * ((a - 172) / 28);
    else if (a <= 300) y = EY - 34 - 6 * ((a - 200) / 100);
    else y = EY - 40 + 112 * ((a - 300) / 212) ** 0.8;
    // el pico del flequillo, un poco a un lado
    return y + Math.max(0, 22 * (1 - Math.abs(dx + 14) / 20));
  };
  const HAIR = '#ecc54b';
  const SEAM = '#a8791d';
  const face = canvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = SKIN;
    ctx.fillRect(0, 0, w, h);
    const line = () => {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) ctx[x ? 'lineTo' : 'moveTo'](x, hairLine(((x - CX + 1536) % 1024) - 512));
    };
    // la tela del pelo deja una sombra suave en la frente
    line();
    ctx.strokeStyle = 'rgba(150,90,60,0.2)';
    ctx.lineWidth = 16;
    ctx.stroke();
    line();
    ctx.lineTo(w, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = HAIR;
    ctx.fill();
    line();
    ctx.strokeStyle = SEAM;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      const P = (dx, dy) => [CX + s * dx, EY + dy];
      // ojo: el borde de arriba recto y caído hacia dentro, como el Super Saiyan serio de siempre
      const eye = () => {
        ctx.beginPath();
        ctx.moveTo(...P(138, -34));
        ctx.lineTo(...P(44, 4));
        ctx.lineTo(...P(46, 26));
        ctx.lineTo(...P(128, 25));
        ctx.quadraticCurveTo(...P(141, 2), ...P(138, -34));
        ctx.closePath();
      };
      eye();
      ctx.fillStyle = '#fbfaf5';
      ctx.fill();
      ctx.save();
      eye();
      ctx.clip();
      const [ix, iy] = P(80, -8);
      const gI = ctx.createRadialGradient(ix - s * 3, iy + 4, 2, ix, iy, 22);
      gI.addColorStop(0, '#a6e27e');
      gI.addColorStop(0.6, '#55b445');
      gI.addColorStop(1, '#2b7a2c');
      ctx.fillStyle = gI;
      ctx.beginPath();
      ctx.ellipse(ix, iy, 21, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f5520';
      ctx.beginPath();
      ctx.ellipse(ix, iy + 1, 8.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(ix + s * 8, iy + 5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#151313';
      ctx.lineJoin = 'miter';
      ctx.lineWidth = 7;
      eye();
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(...P(141, -36));
      ctx.lineTo(...P(42, 3));
      ctx.stroke();
      // ceja: cuña de raso dorado, fina por fuera y gorda por dentro, pegada al ojo
      const brow = () => {
        ctx.beginPath();
        ctx.moveTo(...P(152, -54));
        ctx.lineTo(...P(22, -20));
        ctx.lineTo(...P(32, 4));
        ctx.lineTo(...P(138, -41));
        ctx.closePath();
      };
      brow();
      ctx.fillStyle = '#f1cb45';
      ctx.fill();
      ctx.save();
      brow();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,246,196,0.8)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(...P(146, -50));
      ctx.lineTo(...P(26, -12));
      ctx.stroke();
      ctx.restore();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = SEAM;
      ctx.lineWidth = 3.5;
      brow();
      ctx.stroke();
    }
    // la nariz, un rizo de hilo, y la media sonrisa
    ctx.strokeStyle = '#3b2620';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CX - 2, EY + 44, 4.5, Math.PI * 0.15, Math.PI * 1.75);
    ctx.stroke();
    ctx.strokeStyle = '#2b1b17';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(CX - 18, EY + 62);
    ctx.quadraticCurveTo(CX - 2, EY + 74, CX + 16, EY + 63);
    ctx.lineTo(CX + 21, EY + 57);
    ctx.stroke();
    noise(ctx, w, h, 14000, 3, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.045, 1.4);
  });
  add(head, sphere(R, 64, 40), fur({ map: face, sheenColor: new THREE.Color(0.5, 0.4, 0.34) }), [0, 0, 0], [0, 0, 0], [SX, SY, SZ]);
  // orejas grandes, con el hueco un poco más oscuro
  for (const s of [-1, 1]) {
    const ear = group(head, [s * R * SX * 0.985, -0.012, -0.004], [0, 0, s * -0.12]);
    add(ear, sphere(0.021, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.5, 1, 0.8]);
    add(ear, sphere(0.012, 12, 10), fur({ color: '#e8b393' }), [s * 0.006, -0.001, 0.003], [0, 0, 0], [0.35, 0.8, 0.7]);
  }

  // ── el pelo: una sola pieza de felpa. Un casquete hecho a medida, que sale a ras de la costura
  // de la frente y va cogiendo volumen, fundido con las llamas, que se curvan hacia arriba ──
  const deg = Math.PI / 180;
  const sstep = THREE.MathUtils.smoothstep;
  const dirOf = (az, el) => V(Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), Math.cos(az * deg) * Math.cos(el * deg));
  // del punto (en la cabeza sin achatar) a la x, y de la textura, y de ahí a dx desde la mitad de la cara
  const texOf = (qx, qy, qz, r) => {
    let phi = Math.atan2(qz, -qx);
    if (phi < 0) phi += Math.PI * 2;
    const tx = (phi / (Math.PI * 2)) * 1024;
    return [((tx - CX + 1536) % 1024) - 512, (Math.acos(clamp(qy / r, -1, 1)) / Math.PI) * 512];
  };
  // grosor del pelo: nada en la cara, poco junto a la costura y lleno arriba, a los lados y detrás
  const thick = (dx, y) => {
    const depth = hairLine(dx) - y;
    if (depth <= 0) return -0.006;
    const a = Math.abs(dx);
    const ramp = 36 + 26 * (1 - sstep(a, 120, 190));
    return (0.022 + 0.003 * sstep(a, 150, 260)) * sstep(depth, 0, ramp) - 0.0015;
  };
  const shell = (x, y, z) => {
    const qx = x / SX;
    const qy = y / SY;
    const qz = z / SZ;
    const r = Math.hypot(qx, qy, qz);
    if (r > R + 0.04) return 0;
    if (r < R - 0.012) return ISO + 100;
    const [dx, ty] = texOf(qx, qy, qz, r);
    return Math.max(0, ISO + 6000 * (R + thick(dx, ty) - r));
  };
  const H = [];
  const sc = (v) => [v.x * SX, v.y * SY, v.z * SZ];
  // az: 0 delante, 90 a su izquierda (+x) · el: altura · curl: cuánto se dobla la punta hacia arriba
  const flame = (az, el, len, r, curl) => {
    const d = dirOf(az, el);
    const [dx, ty] = texOf(d.x, d.y, d.z, 1);
    const out = d.clone().multiplyScalar(R + Math.max(0, thick(dx, ty)) + 0.003);
    const tip = out.clone().addScaledVector(d.clone().lerp(UPY, curl).normalize(), len);
    H.push({ a: sc(d.clone().multiplyScalar(R * 0.75)), b: sc(out), r: [r, r] }, { a: sc(out), b: sc(tip), r: [r, r * 0.3] });
  };
  [
    // la cresta
    [-15, 80, 0.05, 0.027, 0.15],
    [20, 72, 0.046, 0.026, 0.2],
    [-45, 60, 0.044, 0.025, 0.3],
    [50, 58, 0.044, 0.025, 0.3],
    // a los lados: hacia fuera y arriba, y la de abajo, por encima de la oreja, hacia abajo
    [80, 40, 0.042, 0.024, 0.4],
    [-80, 40, 0.042, 0.024, 0.4],
    [97, 20, 0.036, 0.023, 0.25],
    [-97, 20, 0.036, 0.023, 0.25],
    [112, 14, 0.03, 0.021, -0.25],
    [-112, 14, 0.03, 0.021, -0.25],
    // detrás: anchas y barriendo hacia arriba
    [180, 62, 0.046, 0.028, 0.35],
    [140, 42, 0.044, 0.027, 0.5],
    [-140, 42, 0.044, 0.027, 0.5],
    [165, 22, 0.04, 0.026, 0.55],
    [-165, 22, 0.04, 0.026, 0.55],
  ].forEach((f) => flame(...f));
  const ROOT = new THREE.Color('#e9bf47');
  const TIP = new THREE.Color('#fbe48a');
  const hairGeo = blob(H, {
    size: 0.34,
    center: [0, 0.04, -0.025],
    res: 80,
    base: HAIR,
    shell,
    tint: (x, y, z, c) => c.copy(ROOT).lerp(TIP, sstep(Math.hypot(x / SX, y / SY, z / SZ) / R, 1.04, 1.75)),
  });
  const hair = fur({ vertexColors: true, roughness: 0.92, sheenColor: new THREE.Color(0.9, 0.78, 0.42), emissive: '#ffcf4a', emissiveIntensity: 0.04 });
  add(head, hairGeo, hair);

  return {
    root,
    head,
    update(t) {
      // casi quieto: un balanceo mínimo, como cuando alguien se sienta en la cama
      root.rotation.z = Math.sin(t * 0.8) * 0.006;
      head.rotation.y = Math.sin(t * 0.37) * 0.05;
      head.rotation.z = Math.sin(t * 0.29) * 0.02;
      hair.emissiveIntensity = 0.035 + Math.sin(t * 2.1) * 0.015;
    },
  };
}

// ───────── el rascador ─────────
export function buildCatTree(parent, pos) {
  const g = group(parent, pos);
  const carpet = mat('#ffffff', { map: canvasTex(128, 128, (ctx, w, h) => { ctx.fillStyle = '#b9ab98'; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6000, 21, 'rgba(60,45,30,', 'rgba(255,250,240,', 0.25, 1.5); }), roughness: 1 });
  const sisal = mat('#ffffff', { map: canvasTex(64, 128, (ctx, w, h) => { ctx.fillStyle = '#c7a978'; ctx.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { ctx.fillStyle = 'rgba(90,62,30,0.45)'; ctx.fillRect(0, y, w, 1.5); } noise(ctx, w, h, 900, 2, 'rgba(70,45,20,', 'rgba(255,235,200,', 0.3, 1.2); }, { repeat: [1, 6] }), roughness: 0.95 });
  // base, caseta con agujero redondo, postes y plataformas
  add(g, rbox(0.38, 0.04, 0.4, 0.012), carpet, [0, 0.02, 0]);
  const hole = new THREE.Shape();
  hole.moveTo(-0.15, 0);
  hole.lineTo(0.15, 0);
  hole.lineTo(0.15, 0.29);
  hole.lineTo(-0.15, 0.29);
  hole.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0.14, 0.07, 0, Math.PI * 2, true);
  hole.holes.push(h);
  const front = new THREE.ExtrudeGeometry(hole, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 32 });
  add(g, front, carpet, [0, 0.04, 0.135]);
  add(g, new THREE.BoxGeometry(0.3, 0.29, 0.28), carpet, [0, 0.185, -0.01]);
  add(g, new THREE.CircleGeometry(0.069, 32), mat('#2a2119', { roughness: 1 }), [0, 0.18, 0.134]).castShadow = false;
  add(g, rbox(0.32, 0.03, 0.32, 0.01), carpet, [0, 0.345, -0.0]);
  add(g, cyl(0.042, 0.042, 0.44, 24), sisal, [0.09, 0.58, -0.07]);
  add(g, rbox(0.3, 0.03, 0.3, 0.012), carpet, [0, 0.815, 0.0]);
  add(g, cyl(0.038, 0.038, 0.34, 24), sisal, [-0.1, 0.99, -0.07]);
  // cuna redonda arriba (con su borde)
  add(g, cyl(0.16, 0.155, 0.03, 40), carpet, [0, 1.17, 0.0]);
  add(g, new THREE.TorusGeometry(0.142, 0.028, 12, 40), carpet, [0, 1.19, 0.0], [Math.PI / 2, 0, 0]);
  // pompón colgando
  const toy = group(g, [0.12, 0.8, 0.12]);
  add(toy, new THREE.CylinderGeometry(0.0012, 0.0012, 0.16, 4), mat('#e8e2d6'), [0, -0.08, 0]).castShadow = false;
  add(toy, sphere(0.022, 14, 10), fur({ color: '#d2555b' }), [0, -0.165, 0]);
  return { root: g, toy };
}

// ───────── tele plana con un juego de ritmo, consolas, gafas de RV, mando y cubos ─────────
// La pantalla de la tele: osu!mania. Sola es una partida de demostración (lenta, para acompañar, no
// para distraer); con su ficha abierta es tuya: D F J K (o tocar los carriles), notas sin fin y siempre
// a la misma velocidad.
const OSU_KEYS = ['d', 'f', 'j', 'k'];
// en una pantalla táctil no hay teclas: se toca el carril
const TOUCH = window.matchMedia('(pointer: coarse)');
const OSU_BEST = 'restory-osu-combo';
function rhythmScreen(canvas, tex) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const r = rng(5);
  const notes = [];
  let tt = 0;
  for (let i = 0; i < 600; i++) {
    tt += [0.2, 0.2, 0.4, 0.1, 0.2][Math.floor(r() * 5)];
    const lane = Math.floor(r() * 4);
    notes.push({ t: tt, lane, len: r() < 0.12 ? 0.4 + r() * 0.5 : 0 });
    if (r() < 0.15) notes.push({ t: tt, lane: (lane + 2) % 4, len: 0 });
  }
  const songLen = tt + 1;
  const LX = w * 0.36;
  const LW = (w * 0.28) / 4;
  const HIT = h * 0.83;
  const SPEED = h * 0.95;
  const flash = [0, 0, 0, 0];
  let last = -1;
  let combo = 0;
  let next = 0;
  const bg = document.createElement('canvas');
  bg.width = w;
  bg.height = h;
  const b = bg.getContext('2d');
  const gr = b.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#22163f');
  gr.addColorStop(1, '#0d1f3a');
  b.fillStyle = gr;
  b.fillRect(0, 0, w, h);
  b.filter = 'blur(18px)';
  for (const [x, y, rr, c] of [[0.15, 0.3, 90, '#ff5fa2'], [0.85, 0.65, 110, '#46c3ff'], [0.7, 0.15, 70, '#a77bff']]) {
    b.fillStyle = c;
    b.globalAlpha = 0.45;
    b.beginPath();
    b.arc(x * w, y * h, rr, 0, Math.PI * 2);
    b.fill();
  }
  b.globalAlpha = 1;
  b.filter = 'none';
  const drawDemo = (t) => {
    const s = (t * 0.4) % songLen; // a menos de la mitad de velocidad: que acompañe, no que distraiga
    if (s < last) {
      combo = 0;
      next = 0;
    }
    last = s;
    ctx.drawImage(bg, 0, 0);
    ctx.fillStyle = 'rgba(5,6,14,0.82)';
    ctx.fillRect(LX, 0, LW * 4, h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 1; i < 4; i++) ctx.fillRect(LX + i * LW, 0, 1, h);
    // notas que llegan a la línea: aciertos
    while (next < notes.length && notes[next].t <= s) {
      flash[notes[next].lane] = 1;
      combo++;
      next++;
    }
    for (const n of notes) {
      const dy = (n.t - s) * SPEED;
      if (dy < -n.len * SPEED - 10 || dy > h) continue;
      const x = LX + n.lane * LW + 3;
      const inner = n.lane === 1 || n.lane === 2;
      ctx.fillStyle = inner ? '#7fe3ff' : '#f4f1ff';
      if (n.len) {
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x + LW * 0.2, HIT - dy - n.len * SPEED, LW * 0.6 - 6, Math.max(0, n.len * SPEED + Math.min(0, dy)));
        ctx.globalAlpha = 1;
      }
      if (dy >= -4) ctx.fillRect(x, HIT - dy - 6, LW - 6, 11);
    }
    // receptores
    for (let i = 0; i < 4; i++) {
      flash[i] = Math.max(0, flash[i] - 0.12);
      ctx.fillStyle = `rgba(255,255,255,${0.18 + flash[i] * 0.7})`;
      ctx.fillRect(LX + i * LW + 2, HIT - 7, LW - 4, 14);
    }
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    font(ctx, 30, 700, F.sans);
    ctx.globalAlpha = 0.92;
    ctx.fillText(`${combo}x`, LX + LW * 2, h * 0.36);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'right';
    font(ctx, 15, 600, F.mono);
    ctx.fillText(`${(98 + Math.sin(s * 0.3) * 0.6).toFixed(2)}%`, w - 10, 22);
    font(ctx, 11, 400, F.mono);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(String(Math.floor(combo * 3412)).padStart(8, '0'), w - 10, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, 0, w, 3);
    ctx.fillStyle = '#ff7ab8';
    ctx.fillRect(0, 0, (s / songLen) * w, 3);
  };

  // ── la partida de verdad ──
  const PLX = w * 0.3; // en juego, los carriles algo más anchos
  const PLW = (w * 0.4) / 4;
  const PSPEED = h * 0.6; // px por segundo: siempre igual de lento
  const START = 2.4; // lo que tarda en llegar la primera nota
  // ventanas de acierto (s): nombre, puntos, precisión y color
  const WIN = [[0.055, 'PERFECTO', 300, 1, '#7fe3ff'], [0.1, 'BIEN', 100, 0.67, '#9dff9a'], [0.15, 'VALE', 50, 0.33, '#ffd65e']];
  const LATE = 0.15;
  const pr = rng(11);
  const game = { on: false, t: 0, next: START, notes: [], combo: 0, best: 0, saved: 0, score: 0, judged: 0, acc: 0, judge: null, held: [0, 0, 0, 0], flash: [0, 0, 0, 0] };
  try {
    game.best = game.saved = +localStorage.getItem(OSU_BEST) || 0;
  } catch {
    /* sin almacenamiento: el récord dura lo que la visita */
  }
  const saveBest = () => {
    if (game.best <= game.saved) return;
    game.saved = game.best;
    try {
      localStorage.setItem(OSU_BEST, String(game.best));
    } catch {
      /* sin almacenamiento */
    }
  };
  let wall = performance.now(); // cuándo se pintó el último fotograma (la pulsación cae entre dos)
  const spawn = () => {
    while (game.next < game.t + 3) {
      const lane = Math.floor(pr() * 4);
      game.notes.push({ t: game.next, lane, done: false });
      if (game.next > 12 && pr() < 0.12) game.notes.push({ t: game.next, lane: (lane + 1 + Math.floor(pr() * 3)) % 4, done: false });
      game.next += [0.5, 0.75, 0.75, 1, 1.25][Math.floor(pr() * 5)];
    }
    if (game.notes.length > 40) game.notes = game.notes.filter((n) => n.t > game.t - 1);
  };
  const miss = () => {
    saveBest();
    game.combo = 0;
    game.judged++;
    game.judge = { name: 'FALLO', col: '#ff6b8a', k: 1 };
  };
  const press = (lane) => {
    if (!game.on) return false;
    const now = game.t + (performance.now() - wall) / 1000;
    game.held[lane] = 1;
    let best = null;
    for (const n of game.notes) {
      if (n.done || n.lane !== lane || Math.abs(n.t - now) > LATE) continue;
      if (!best || Math.abs(n.t - now) < Math.abs(best.t - now)) best = n;
    }
    if (!best) return true; // a destiempo no pasa nada, como en el juego
    best.done = true;
    const d = Math.abs(best.t - now);
    const [, name, pts, acc, col] = WIN.find(([lim]) => d <= lim);
    game.combo++;
    game.best = Math.max(game.best, game.combo);
    game.score += Math.round(pts * (1 + Math.min(game.combo, 100) / 100));
    game.judged++;
    game.acc += acc;
    game.judge = { name, col, k: 1 };
    game.flash[lane] = 1;
    if (game.combo === 30) window.dispatchEvent(new CustomEvent('restory:logro', { detail: 'osu' }));
    return true;
  };
  const drawPlay = (dt) => {
    game.t += dt;
    wall = performance.now();
    spawn();
    // las que pasan de largo sin tocarlas: fallo
    for (const n of game.notes) {
      if (!n.done && n.t < game.t - LATE) {
        n.done = true;
        miss();
      }
    }
    ctx.drawImage(bg, 0, 0);
    ctx.fillStyle = 'rgba(5,6,14,0.86)';
    ctx.fillRect(PLX, 0, PLW * 4, h);
    for (let i = 0; i < 4; i++) {
      game.held[i] = Math.max(0, game.held[i] - dt * 5);
      game.flash[i] = Math.max(0, game.flash[i] - dt * 4);
      // el carril se ilumina al pulsarlo
      if (game.held[i] > 0) {
        const lg = ctx.createLinearGradient(0, HIT, 0, HIT - h * 0.55);
        lg.addColorStop(0, `rgba(127,227,255,${0.26 * game.held[i]})`);
        lg.addColorStop(1, 'rgba(127,227,255,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(PLX + i * PLW, HIT - h * 0.55, PLW, h * 0.55);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 1; i < 4; i++) ctx.fillRect(PLX + i * PLW, 0, 1, h);
    for (const n of game.notes) {
      if (n.done) continue;
      const y = HIT - (n.t - game.t) * PSPEED;
      if (y < -12 || y > h + 12) continue;
      ctx.fillStyle = n.lane === 1 || n.lane === 2 ? '#7fe3ff' : '#f4f1ff';
      ctx.fillRect(PLX + n.lane * PLW + 3, y - 6, PLW - 6, 12);
    }
    // receptores, y debajo la tecla de cada carril
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 14, 700, F.mono);
    for (let i = 0; i < 4; i++) {
      const k = Math.max(game.held[i], game.flash[i]);
      ctx.fillStyle = `rgba(255,255,255,${0.22 + k * 0.7})`;
      ctx.fillRect(PLX + i * PLW + 2, HIT - 7, PLW - 4, 14);
      ctx.fillStyle = `rgba(255,255,255,${0.55 + k * 0.45})`;
      ctx.fillText(OSU_KEYS[i].toUpperCase(), PLX + i * PLW + PLW / 2, HIT + 22);
    }
    const mid = PLX + PLW * 2;
    if (game.t < START - 0.3 && !game.judged) {
      font(ctx, 17, 700, F.sans);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('¡A JUGAR!', mid, h * 0.3);
      font(ctx, 10, 500, F.mono);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(TOUCH.matches ? 'toca el carril cuando' : 'pulsa la tecla cuando', mid, h * 0.42);
      ctx.fillText('la nota llegue a la línea', mid, h * 0.42 + 13);
    } else if (game.combo > 0) {
      font(ctx, 30, 700, F.sans);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(`${game.combo}x`, mid, h * 0.33);
    }
    if (game.judge) {
      game.judge.k = Math.max(0, game.judge.k - dt * 1.6);
      ctx.globalAlpha = Math.min(1, game.judge.k * 1.5);
      font(ctx, 15, 700, F.sans);
      ctx.fillStyle = game.judge.col;
      ctx.fillText(game.judge.name, mid, h * 0.52);
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'right';
    font(ctx, 15, 600, F.mono);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${(game.judged ? (100 * game.acc) / game.judged : 100).toFixed(2)}%`, w - 10, 22);
    font(ctx, 11, 400, F.mono);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(String(game.score).padStart(8, '0'), w - 10, 38);
    ctx.textAlign = 'left';
    ctx.fillText(`MEJOR COMBO ${game.best}`, 10, 22);
  };
  return {
    get playing() {
      return game.on;
    },
    setPlay(on) {
      if (!on) saveBest();
      Object.assign(game, { on, t: 0, next: START, notes: [], combo: 0, score: 0, judged: 0, acc: 0, judge: null });
      wall = performance.now();
    },
    press,
    draw(t, dt) {
      if (game.on) drawPlay(dt);
      else drawDemo(t);
      tex.needsUpdate = true;
    },
  };
}

export function buildTvCorner(parent, pos, ticks) {
  const g = group(parent, pos);
  const wood = mat('#ffffff', { map: woodTex('#5a4031', 41), roughness: 0.5 });
  const dark = mat('#17161b', { roughness: 0.5 });
  // mueble bajo con hueco abierto y un cajón
  for (const [x, z] of [[-0.34, -0.15], [0.34, -0.15], [-0.34, 0.15], [0.34, 0.15]]) add(g, cyl(0.012, 0.009, 0.05, 12), dark, [x, 0.025, z]);
  add(g, rbox(0.76, 0.36, 0.36, 0.012), wood, [0, 0.23, 0]);
  add(g, new THREE.BoxGeometry(0.36, 0.15, 0.3), mat('#0f0e12', { roughness: 0.8 }), [-0.17, 0.2, 0.035]);
  add(g, rbox(0.34, 0.15, 0.012, 0.004), mat('#ffffff', { map: woodTex('#634636', 42), roughness: 0.45 }), [0.19, 0.2, 0.185]);
  barPull(g, [0.19, 0.245, 0.191], 0.1, mat('#c9ccd6', { metalness: 0.8, roughness: 0.3 }));
  // el canto del hueco: un marco fino de la misma madera, para que no parezca un agujero recortado
  for (const y of [0.125, 0.275]) add(g, rbox(0.36, 0.008, 0.012, 0.003), wood, [-0.17, y, 0.182]);
  // la PS4, dentro del hueco
  const ps4 = group(g, [-0.17, 0.127, 0.04]);
  add(ps4, rbox(0.28, 0.039, 0.2, 0.012), mat('#111114', { roughness: 0.32 }), [0, 0.0195, 0]);
  add(ps4, new THREE.BoxGeometry(0.285, 0.004, 0.205), mat('#1b1b20', { roughness: 0.6 }), [0, 0.013, 0]);
  add(ps4, new THREE.BoxGeometry(0.03, 0.003, 0.002), glow('#6aa8ff', 1.6), [-0.11, 0.021, 0.101]).castShadow = false;
  // tele de pie, con su peana
  const TVW = 0.62;
  const TVH = 0.355;
  const tv = group(g, [0, 0.41, -0.07]);
  add(tv, rbox(0.2, 0.012, 0.13, 0.005), dark, [0, 0.006, 0.01]);
  add(tv, rbox(0.04, 0.09, 0.02, 0.006), dark, [0, 0.05, -0.012]);
  add(tv, rbox(TVW + 0.016, TVH + 0.016, 0.028, 0.006), mat('#0d0d10', { roughness: 0.35 }), [0, 0.07 + TVH / 2, 0]);
  const sc = document.createElement('canvas');
  sc.width = 384;
  sc.height = 216;
  const sTex = new THREE.CanvasTexture(sc);
  sTex.colorSpace = THREE.SRGBColorSpace;
  const screen = add(tv, new THREE.PlaneGeometry(TVW, TVH), new THREE.MeshBasicMaterial({ map: sTex, color: new THREE.Color(0.8, 0.8, 0.82) }), [0, 0.07 + TVH / 2, 0.0145]);
  screen.castShadow = false;
  // la luz de detrás de la tele (tira LED en la pared): tiñe la pared con el color del juego
  const halo = canvasTex(128, 64, (ctx, w, h) => {
    const gr = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  });
  const backGlow = add(g, new THREE.PlaneGeometry(1.25, 0.8), new THREE.MeshBasicMaterial({ map: halo, color: '#7a5cff', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0.64, -0.195]);
  backGlow.castShadow = false;
  backGlow.userData.noHalo = true;
  backGlow.raycast = () => {};
  // y la luz de la pantalla sobre el mueble (las consolas, los cubos), del color del juego
  const tvLight = new THREE.PointLight('#8a7dff', 0.32, 1.3, 2);
  tvLight.position.set(0, 0.62, 0.06);
  g.add(tvLight);
  const osu = rhythmScreen(sc, sTex);
  let acc = 0;
  ticks.push((t, dt) => {
    // jugando se pinta cada fotograma (si no, las notas irían a saltos); sola, a 24 por segundo
    acc += dt;
    if (!osu.playing && acc < 1 / 24) return;
    osu.draw(t, osu.playing ? dt : acc);
    acc = 0;
    backGlow.material.color.setHSL(0.66 + Math.sin(t * 0.35) * 0.06, 0.7, 0.55);
    tvLight.color.setHSL(0.7 + Math.sin(t * 0.35) * 0.08, 0.55, 0.62);
    tvLight.intensity = 0.3 + Math.sin(t * 2.3) * 0.012 + Math.sin(t * 0.9) * 0.025;
  });
  // caja invisible para encuadrar la tele al abrirla: la pantalla y lo de encima del mueble, sin el
  // resplandor de la pared (de cerca, para que el osu!mania se vea grande)
  const frame = add(g, new THREE.BoxGeometry(0.78, 0.48, 0.1), new THREE.MeshBasicMaterial(), [0, 0.62, -0.07]);
  frame.visible = false;
  frame.castShadow = false;
  frame.userData.noHalo = true;
  frame.raycast = () => {};
  // Switch en su base, a la derecha
  const sw = group(g, [0.29, 0.41, 0.07], [0, -0.25, 0]);
  add(sw, rbox(0.17, 0.105, 0.05, 0.01), mat('#1a1a1f', { roughness: 0.45 }), [0, 0.0525, 0]);
  add(sw, rbox(0.17, 0.095, 0.014, 0.004), mat('#0c0c10', { roughness: 0.2 }), [0, 0.07, 0.03]);
  add(sw, rbox(0.03, 0.095, 0.014, 0.008), mat('#ff4a3d', { roughness: 0.4 }), [-0.1, 0.07, 0.03]);
  add(sw, rbox(0.03, 0.095, 0.014, 0.008), mat('#19b9e8', { roughness: 0.4 }), [0.1, 0.07, 0.03]);
  // gafas de realidad virtual
  const vr = group(g, [-0.27, 0.41, 0.09], [0, 0.35, 0]);
  add(vr, rbox(0.17, 0.085, 0.085, 0.03), mat('#ecebea', { roughness: 0.35 }), [0, 0.043, 0]);
  add(vr, rbox(0.15, 0.06, 0.02, 0.018), mat('#1d1d22', { roughness: 0.9 }), [0, 0.043, -0.05]);
  add(vr, new THREE.TorusGeometry(0.085, 0.009, 8, 32, Math.PI), mat('#2a2a30', { roughness: 0.8 }), [0, 0.02, -0.07], [Math.PI / 2, 0, 0], [1, 1.2, 1]);
  for (const x of [-0.05, 0.05]) add(vr, cyl(0.006, 0.006, 0.003, 12), mat('#1d1d22'), [x, 0.072, 0.04], [Math.PI / 2, 0, 0]);
  // mando de la PS4
  const pad = group(g, [-0.1, 0.41, 0.135], [0, 0.3, 0]);
  const padShape = new THREE.Shape();
  padShape.moveTo(-0.07, 0.02);
  padShape.quadraticCurveTo(-0.075, 0.045, -0.04, 0.045);
  padShape.lineTo(0.04, 0.045);
  padShape.quadraticCurveTo(0.075, 0.045, 0.07, 0.02);
  padShape.quadraticCurveTo(0.09, -0.05, 0.06, -0.055);
  padShape.quadraticCurveTo(0.04, -0.055, 0.03, -0.02);
  padShape.lineTo(-0.03, -0.02);
  padShape.quadraticCurveTo(-0.04, -0.055, -0.06, -0.055);
  padShape.quadraticCurveTo(-0.09, -0.05, -0.07, 0.02);
  const pg = new THREE.ExtrudeGeometry(padShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16 });
  add(pad, pg, mat('#1c1d24', { roughness: 0.4 }), [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
  for (const x of [-0.022, 0.022]) add(pad, cyl(0.0085, 0.0075, 0.008, 16), mat('#2c2d36', { roughness: 0.7 }), [x, 0.034, 0.012]);
  add(pad, new THREE.BoxGeometry(0.05, 0.002, 0.006), glow('#4f8dff', 1.4), [0, 0.035, -0.04]).castShadow = false;
  // cubos de Rubik: uno de 3×3 que se gira solo de vez en cuando y un pyraminx
  const cubes = group(g, [0.105, 0.41, 0.14], [0, -0.2, 0]);
  const rub = buildRubik(cubes, [0, 0, 0], ticks);
  const pyr = buildPyraminx(cubes, [0.075, 0, 0.01]);
  // (para los toques: el plano de la pantalla)
  const tapPlane = new THREE.Plane();
  const tapN = new THREE.Vector3();
  const tapP = new THREE.Vector3();
  return {
    root: g,
    frame,
    tv,
    consoles: [ps4, sw, vr, pad],
    cubes,
    rub,
    pyr,
    // con la ficha abierta, el osu!mania es tuyo
    setOpen(on) {
      osu.setPlay(on);
    },
    // teclado: D F J K
    press(key) {
      const lane = OSU_KEYS.indexOf(key);
      return lane >= 0 && osu.press(lane);
    },
    // con el dedo o el ratón: tocar en la pantalla, en el carril. Con margen: un toque que cae un
    // poco fuera (en el marco o en el pie) también cuenta, y no te saca de la partida
    tap(ray) {
      if (!osu.playing) return false;
      screen.updateWorldMatrix(true, false);
      tapN.set(0, 0, 1).transformDirection(screen.matrixWorld);
      tapPlane.setFromNormalAndCoplanarPoint(tapN, screen.getWorldPosition(tapP));
      if (!ray.intersectPlane(tapPlane, tapP)) return false;
      screen.worldToLocal(tapP);
      const u = tapP.x / TVW + 0.5;
      const v = tapP.y / TVH + 0.5;
      if (u < -0.05 || u > 1.05 || v < -0.4 || v > 1.08) return false;
      osu.press(clamp(Math.floor((u - 0.3) / 0.1), 0, 3));
      return true;
    },
  };
}

function buildRubik(parent, pos, ticks) {
  const S = 0.019;
  const cube = group(parent, [pos[0], pos[1] + S * 1.5, pos[2]], [0, 0.5, 0]);
  const COL = ['#c41e3a', '#ff7f1f', '#ffffff', '#ffd500', '#009b48', '#0046ad'];
  const r = rng(11);
  const body = mat('#121214', { roughness: 0.4 });
  const stickerMats = COL.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6 }));
  const cubies = [];
  const sGeo = rbox(S * 0.84, S * 0.84, 0.0016, 0.002, 2);
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const c = group(cube, [x * S, y * S, z * S]);
    add(c, rbox(S * 0.98, S * 0.98, S * 0.98, 0.003, 2), body);
    const faces = [[x === 1, [S / 2, 0, 0], [0, Math.PI / 2, 0]], [x === -1, [-S / 2, 0, 0], [0, -Math.PI / 2, 0]], [y === 1, [0, S / 2, 0], [-Math.PI / 2, 0, 0]], [y === -1, [0, -S / 2, 0], [Math.PI / 2, 0, 0]], [z === 1, [0, 0, S / 2], [0, 0, 0]], [z === -1, [0, 0, -S / 2], [0, Math.PI, 0]]];
    for (const [on, p, rot] of faces) if (on) add(c, sGeo, stickerMats[Math.floor(r() * 6)], p, rot).castShadow = false;
    cubies.push(c);
  }
  // un giro de una capa cada pocos segundos (ida y vuelta: nunca se queda raro)
  const pivot = group(cube);
  let next = 4;
  let turning = null;
  ticks.push((t, dt) => {
    if (motion.reduced) return;
    if (!turning) {
      next -= dt;
      if (next > 0) return;
      const axis = ['x', 'y'][Math.floor(Math.random() * 2)];
      const layer = Math.random() < 0.5 ? 1 : -1;
      const sel = cubies.filter((c) => Math.abs(c.position[axis] - layer * S) < 1e-4);
      pivot.rotation.set(0, 0, 0);
      sel.forEach((c) => pivot.attach(c));
      turning = { axis, sel, k: 0, dir: Math.random() < 0.5 ? 1 : -1 };
      return;
    }
    turning.k = Math.min(1, turning.k + dt * 2.6);
    const e = turning.k < 0.5 ? 2 * turning.k * turning.k : 1 - Math.pow(-2 * turning.k + 2, 2) / 2;
    pivot.rotation[turning.axis] = turning.dir * e * (Math.PI / 2);
    if (turning.k >= 1) {
      turning.sel.forEach((c) => {
        cube.attach(c);
        c.position.set(Math.round(c.position.x / S) * S, Math.round(c.position.y / S) * S, Math.round(c.position.z / S) * S);
      });
      turning = null;
      next = 3 + Math.random() * 4;
    }
  });
  return cube;
}
function buildPyraminx(parent, pos) {
  const g = group(parent, pos, [0, -0.4, 0]);
  const geo = new THREE.TetrahedronGeometry(0.036, 0);
  // apoyado sobre una cara
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(-1, -1, -1).normalize(), V(0, -1, 0)));
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  const ng = geo.toNonIndexed();
  const cols = ['#ffd500', '#009b48', '#c41e3a', '#0046ad'].map((c) => new THREE.Color(c));
  const colors = [];
  for (let f = 0; f < ng.attributes.position.count / 3; f++) for (let i = 0; i < 3; i++) colors.push(cols[f % 4].r, cols[f % 4].g, cols[f % 4].b);
  ng.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ng.computeVertexNormals();
  add(g, ng, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.5, flatShading: true }));
  // las ranuras negras entre piezas
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(ng), new THREE.LineBasicMaterial({ color: '#111' }));
  edges.userData.noHalo = true;
  g.add(edges);
  return g;
}

// ───────── portátil con pegatinas (abierto hacia la pared: se ve la tapa) ─────────
export function buildLaptop(parent, pos, rotY) {
  const g = group(parent, pos, [0, rotY, 0]);
  const alu = mat('#9da3ad', { metalness: 0.55, roughness: 0.38 });
  add(g, rbox(0.31, 0.012, 0.215, 0.005), alu, [0, 0.006, 0]);
  add(g, new THREE.PlaneGeometry(0.27, 0.11), mat('#2a2c32', { roughness: 0.7 }), [0, 0.0122, -0.02], [-Math.PI / 2, 0, 0]).castShadow = false;
  const lid = group(g, [0, 0.012, 0.105], [0.28, 0, 0]);
  add(lid, rbox(0.31, 0.21, 0.007, 0.005), alu, [0, 0.105, 0]);
  add(lid, new THREE.PlaneGeometry(0.29, 0.185), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.2, 0.32) }), [0, 0.107, -0.0038], [0, Math.PI, 0]).castShadow = false;
  const stickers = canvasTex(512, 352, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const tag = (x, y, rot, fn) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.shadowColor = 'rgba(0,0,0,0.25)';
      ctx.shadowBlur = 4;
      fn();
      ctx.restore();
    };
    // escudo con candado: ciberseguridad
    tag(120, 110, -0.12, () => {
      ctx.fillStyle = '#1f9d74';
      ctx.beginPath();
      ctx.moveTo(0, -62);
      ctx.lineTo(52, -42);
      ctx.quadraticCurveTo(50, 30, 0, 64);
      ctx.quadraticCurveTo(-50, 30, -52, -42);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#eafff6';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, -8, 15, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#eafff6';
      ctx.fillRect(-22, -8, 44, 34);
    });
    // red neuronal: IA
    tag(370, 95, 0.1, () => {
      ctx.fillStyle = '#2b2d6e';
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      const L = [[-34, [-26, 0, 26]], [0, [-34, -11, 11, 34]], [34, [-14, 14]]];
      ctx.strokeStyle = 'rgba(196,190,255,0.7)';
      ctx.lineWidth = 2;
      for (let a = 0; a < 2; a++) for (const y1 of L[a][1]) for (const y2 of L[a + 1][1]) {
        ctx.beginPath();
        ctx.moveTo(L[a][0], y1);
        ctx.lineTo(L[a + 1][0], y2);
        ctx.stroke();
      }
      ctx.fillStyle = '#c9c2ff';
      for (const [x, ys] of L) for (const y of ys) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // </> : web
    tag(255, 250, -0.05, () => {
      ctx.fillStyle = '#f08a2c';
      ctx.beginPath();
      ctx.roundRect(-78, -34, 156, 68, 16);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1c1206';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      font(ctx, 46, 700, F.mono);
      ctx.fillText('</>', 0, 3);
    });
    // la de la escuela
    tag(95, 270, 0.15, () => {
      ctx.fillStyle = '#f1efe9';
      ctx.beginPath();
      ctx.roundRect(-62, -24, 124, 48, 24);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#8f1d2c';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      font(ctx, 26, 700, F.sans);
      ctx.fillText('ESI · UCLM', 0, 2);
    });
    // banderita de CTF
    tag(430, 255, -0.2, () => {
      ctx.fillStyle = '#d23b3b';
      ctx.beginPath();
      ctx.roundRect(-40, -40, 80, 80, 10);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-18, -24, 5, 50);
      ctx.beginPath();
      ctx.moveTo(-13, -24);
      ctx.lineTo(22, -14);
      ctx.lineTo(-13, -2);
      ctx.fill();
      font(ctx, 15, 700, F.mono);
      ctx.textAlign = 'center';
      ctx.fillText('CTF', 4, 32);
    });
  });
  add(lid, new THREE.PlaneGeometry(0.3, 0.205), new THREE.MeshStandardMaterial({ map: stickers, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }), [0, 0.105, 0.0037]).castShadow = false;
  return { root: g, lid };
}

// ───────── ropa de cama sobria: edredón de punto y una manta doblada a los pies ─────────
export function knitTex(base, line, seed) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    // punto: columnas de "uves" muy suaves
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 16) {
      for (let y = 0; y < h; y += 12) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 8, y + 9);
        ctx.lineTo(x + 16, y);
        ctx.stroke();
      }
    }
    noise(ctx, w, h, 14000, seed, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.08, 1.5);
  }, { repeat: [3, 2] });
}
