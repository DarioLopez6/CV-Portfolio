// Lo que se puede pinchar brilla un poco a su alrededor, como la tira LED que se pega detrás de
// los cuadros: un halo en la pared que sigue la silueta de lo que cuelga, y un charquito de luz
// alrededor de la base de lo que está apoyado. Siempre encendido y sutil; respira muy despacio.
//
// La silueta se "hornea" una vez al cargar: los triángulos del objeto se proyectan sobre la pared
// desde donde mira la cámara de esa vista (así el halo rodea al objeto tal y como se ve, aunque
// sobresalga de la pared), se pintan en un canvas pequeño y se difuminan. Luego es un plano con
// una textura de un canal: no cuesta nada por fotograma.
import * as THREE from 'three';
import { ROOM } from './room.js';

const PPM = 220; // píxeles de máscara por metro

const VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FS = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uColor;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(uColor, texture2D(uMap, vUv).r * uAlpha);
}`;

const WALLS = [
  { axis: 'x', sign: -1, rotY: Math.PI / 2, key: 'x-' }, // formación
  { axis: 'x', sign: 1, rotY: -Math.PI / 2, key: 'x+' }, // vitrina
  { axis: 'z', sign: 1, rotY: Math.PI, key: 'z+' }, // cama
  { axis: 'z', sign: -1, rotY: 0, key: 'z-' }, // escritorio
];

// ¿esta pieza cuenta para la silueta? (fuera cristales, brillos aditivos y lo que no se ve)
function solid(o) {
  if (!o.isMesh || o.userData.noHalo) return false;
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  if (!m || m.visible === false) return false;
  if (m.blending === THREE.AdditiveBlending) return false;
  if (m.transparent && m.opacity < 0.35) return false;
  return true;
}

// Recorre los triángulos (en el mundo) de las piezas sólidas: fn(ax,ay,az, bx,by,bz, cx,cy,cz)
const _m = new THREE.Matrix4();
const _i = new THREE.Matrix4();
const _b = new THREE.Box3();
function eachTriangle(root, fn, below = Infinity) {
  root.traverseVisible((o) => {
    if (!solid(o)) return;
    const pos = o.geometry.getAttribute('position');
    if (!pos) return;
    if (below < Infinity) {
      // piezas que no bajan hasta el apoyo: ni se miran
      if (o.isInstancedMesh) {
        if (!o.boundingBox) o.computeBoundingBox();
        _b.copy(o.boundingBox);
      } else {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        _b.copy(o.geometry.boundingBox);
      }
      if (_b.applyMatrix4(o.matrixWorld).min.y > below) return;
    }
    const idx = o.geometry.getIndex();
    const n = idx ? idx.count : pos.count;
    const count = o.isInstancedMesh ? o.count : 1;
    const w = new Float32Array(pos.count * 3);
    for (let k = 0; k < count; k++) {
      _m.copy(o.matrixWorld);
      if (o.isInstancedMesh) {
        o.getMatrixAt(k, _i);
        _m.multiply(_i);
      }
      const e = _m.elements;
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j);
        const y = pos.getY(j);
        const z = pos.getZ(j);
        w[j * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
        w[j * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        w[j * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      for (let t = 0; t + 2 < n; t += 3) {
        const a = (idx ? idx.getX(t) : t) * 3;
        const b = (idx ? idx.getX(t + 1) : t + 1) * 3;
        const c = (idx ? idx.getX(t + 2) : t + 2) * 3;
        fn(w[a], w[a + 1], w[a + 2], w[b], w[b + 1], w[b + 2], w[c], w[c + 1], w[c + 2]);
      }
    }
  });
}

// Desenfoque de caja (3 pasadas ≈ gaussiano) en un Float32Array de w×h
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(src.length);
  const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc * k;
        acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        src[y * w + x] = acc * k;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
  }
}

// Hornea la textura del halo. project(x,y,z,out) deja en out las coordenadas (u,v) del plano.
function bake(root, project, below, soft) {
  const tris = [];
  let u0 = Infinity;
  let u1 = -Infinity;
  let v0 = Infinity;
  let v1 = -Infinity;
  const p = [0, 0];
  eachTriangle(root, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    if (ay > below && by > below && cy > below) return;
    if (!project(ax, ay, az, p)) return;
    const pu = p[0];
    const pv = p[1];
    if (!project(bx, by, bz, p)) return;
    const qu = p[0];
    const qv = p[1];
    if (!project(cx, cy, cz, p)) return;
    const ru = p[0];
    const rv = p[1];
    const area = (qu - pu) * (rv - pv) - (qv - pv) * (ru - pu);
    if (Math.abs(area) < 1e-9) return;
    // todos con el mismo sentido: así la unión no deja agujeros
    if (area > 0) tris.push(pu, pv, qu, qv, ru, rv);
    else tris.push(pu, pv, ru, rv, qu, qv);
    u0 = Math.min(u0, pu, qu, ru);
    u1 = Math.max(u1, pu, qu, ru);
    v0 = Math.min(v0, pv, qv, rv);
    v1 = Math.max(v1, pv, qv, rv);
  }, below);
  if (!tris.length) return null;
  let ppm = PPM;
  const big = Math.max(u1 - u0, v1 - v0) + soft * 2.6;
  if (big * ppm > 380) ppm = 380 / big;
  const r = Math.max(2, Math.round((soft * ppm) / 2));
  const pad = Math.ceil(r * 2.6);
  const w = Math.ceil((u1 - u0) * ppm) + pad * 2;
  const h = Math.ceil((v1 - v0) * ppm) + pad * 2;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  const X = (u) => (u - u0) * ppm + pad;
  const Y = (v) => (v1 - v) * ppm + pad;
  // en tandas: un trazado con miles de triángulos le cuesta mucho más al canvas que varios cortos
  for (let i = 0; i < tris.length; i += 6) {
    if (i % 1200 === 0) ctx.beginPath();
    ctx.moveTo(X(tris[i]), Y(tris[i + 1]));
    ctx.lineTo(X(tris[i + 2]), Y(tris[i + 3]));
    ctx.lineTo(X(tris[i + 4]), Y(tris[i + 5]));
    ctx.closePath();
    if (i % 1200 === 1194 || i + 6 >= tris.length) ctx.fill();
  }
  const img = ctx.getImageData(0, 0, w, h).data;
  const mask = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = img[i * 4 + 3] / 255;
  const glow = mask.slice();
  boxBlur(glow, w, h, r);
  // perfil: pegado al borde brilla, hacia fuera se apaga; dentro (tapado por el objeto) poco.
  // Lo fino (un cable, el arco de unos cascos) brillaría menos: se compensa hasta cierto punto.
  let peak = 0;
  for (let i = 0; i < w * h; i++) if (mask[i] < 0.5) peak = Math.max(peak, glow[i]);
  const gain = 2.2 * THREE.MathUtils.clamp(0.5 / Math.max(peak, 1e-3), 1, 2.2);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const g = Math.pow(Math.min(1, glow[i] * gain), 1.6);
      const a = mask[i] * 0.3 + (1 - mask[i]) * g;
      out[(h - 1 - y) * w + x] = Math.round(Math.min(1, a) * 255); // fila 0 = abajo
    }
  }
  const tex = new THREE.DataTexture(out, w, h, THREE.RedFormat, THREE.UnsignedByteType);
  tex.unpackAlignment = 1;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const uMin = u0 - pad / ppm;
  const vMax = v1 + pad / ppm;
  return { tex, uMin, uMax: uMin + w / ppm, vMin: vMax - h / ppm, vMax, tris: tris.length / 6 };
}

// eyes: desde dónde mira la cámara a cada pared ({ 'x-': Vector3, 'x+': …, 'z+': …, 'z-': … })
// Se hornea poco a poco en los ratos libres del navegador (no retrasa la carga) y cada halo
// aparece con un fundido.
export function createHalos(scene, items, { color = '#b7a6ff', eyes = {} } = {}) {
  const list = [];
  const queue = items.filter((it) => it.halo !== false);
  const tint = new THREE.Color(color);
  let bakeMs = 0;
  const step = () => {
    const until = performance.now() + 8;
    while (queue.length && performance.now() < until) {
      const t0 = performance.now();
      const h = makeHalo(scene, queue.shift(), eyes, tint);
      bakeMs += performance.now() - t0;
      if (h) {
        h.phase = list.length * 1.7;
        list.push(h);
      }
    }
    if (queue.length) later();
  };
  const later = () => (window.requestIdleCallback ? requestIdleCallback(step, { timeout: 400 }) : setTimeout(step, 40));
  scene.updateMatrixWorld(true);
  later();
  return {
    // siempre igual de sutil (no se aviva al pasar el ratón) · dim: con la luz del cuarto encendida brillan menos
    // focus: lo que ya tienes delante no necesita brillar (se apaga mientras lo miras de cerca)
    update(t, dt, dim = 1, focus = null) {
      for (const h of list) {
        const goal = focus && h.it.root === focus.root ? 0 : 1;
        h.fade += THREE.MathUtils.clamp(goal - h.fade, -dt * 1.5, dt * 1.2);
        const breathe = 0.86 + 0.14 * Math.sin(t * 1.2 + h.phase);
        h.mat.uniforms.uAlpha.value = h.base * dim * h.fade * breathe;
      }
    },
    list,
    get bakeMs() {
      return bakeMs;
    },
    get ready() {
      return !queue.length;
    },
  };
}

const _size = new THREE.Vector3();
const _center = new THREE.Vector3();
const _ex = new THREE.Vector3();
const _ey = new THREE.Vector3();
const _en = new THREE.Vector3();
function makeHalo(scene, it, eyes, tint) {
  const size = _size;
  const center = _center;
  const ex = _ex;
  const ey = _ey;
  const en = _en;
  const box = new THREE.Box3().setFromObject(it.root);
  if (box.isEmpty()) return null;
  box.getSize(size);
  box.getCenter(center);
  // ¿cuelga de una pared? (cerca de ella, poco fondo y más alto que hondo)
  let wall = null;
  let gap = Infinity;
  for (const w of WALLS) {
    const half = (w.axis === 'x' ? ROOM.w : ROOM.d) / 2;
    const back = w.sign > 0 ? half - box.max[w.axis] : box.min[w.axis] + half;
    const thick = size[w.axis];
    const flat = thick < 0.24 && size.y > thick * 1.2 && back < 0.4;
    if (flat && back < gap) {
      gap = back;
      wall = w;
    }
  }
  if (it.halo === 'pool') wall = null;

  // el plano del halo: en la pared detrás del objeto, o tumbado bajo él
  const anchor = new THREE.Object3D();
  if (wall) {
    const half = (wall.axis === 'x' ? ROOM.w : ROOM.d) / 2;
    anchor.position.copy(center);
    anchor.position[wall.axis] = wall.sign * (half - Math.max(0.003, gap - 0.004)); // nunca pegado: no parpadea
    anchor.rotation.y = wall.rotY;
  } else {
    anchor.position.set(center.x, box.min.y + 0.0025, center.z);
    anchor.rotation.x = -Math.PI / 2;
  }
  anchor.updateMatrixWorld(true);
  ex.setFromMatrixColumn(anchor.matrixWorld, 0);
  ey.setFromMatrixColumn(anchor.matrixWorld, 1);
  en.setFromMatrixColumn(anchor.matrixWorld, 2);
  const P = anchor.position;
  let baked;
  if (wall) {
    // proyección cónica desde el ojo de la vista hasta el plano de la pared
    const E = eyes[wall.key] ?? center.clone().addScaledVector(en, 1.6).setY(1.15);
    const k0 = (P.x - E.x) * en.x + (P.y - E.y) * en.y + (P.z - E.z) * en.z;
    baked = bake(
      it.root,
      (x, y, z, out) => {
        const dx = x - E.x;
        const dy = y - E.y;
        const dz = z - E.z;
        const den = dx * en.x + dy * en.y + dz * en.z;
        if (Math.abs(den) < 1e-6) return false;
        const t = k0 / den;
        if (t <= 0) return false;
        const qx = E.x + dx * t - P.x;
        const qy = E.y + dy * t - P.y;
        const qz = E.z + dz * t - P.z;
        out[0] = qx * ex.x + qy * ex.y + qz * ex.z;
        out[1] = qx * ey.x + qy * ey.y + qz * ey.z;
        return true;
      },
      Infinity,
      0.05,
    );
  } else {
    // en un mueble: la huella de lo que toca el apoyo, vista desde arriba
    const floor = box.min.y + Math.max(0.02, size.y * 0.15);
    baked = bake(
      it.root,
      (x, y, z, out) => {
        out[0] = (x - P.x) * ex.x + (z - P.z) * ex.z;
        out[1] = (x - P.x) * ey.x + (z - P.z) * ey.z;
        return true;
      },
      floor,
      0.07,
    );
  }
  if (!baked) return null;
  const geo = new THREE.PlaneGeometry(baked.uMax - baked.uMin, baked.vMax - baked.vMin);
  geo.translate((baked.uMin + baked.uMax) / 2, (baked.vMin + baked.vMax) / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: baked.tex }, uColor: { value: tint }, uAlpha: { value: 0 } },
    vertexShader: VS,
    fragmentShader: FS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(anchor.position);
  mesh.quaternion.copy(anchor.quaternion);
  mesh.renderOrder = 1;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.raycast = () => {}; // que no tape los clics
  scene.add(mesh);
  return { it, mesh, mat, base: wall ? 0.13 : 0.45, phase: 0, fade: 0, wall: wall?.key ?? 'pool', tris: baked.tris };
}
