// Formas orgánicas "de plastilina": bolas y tubos que se funden entre sí (metabolas) y se
// convierten una sola vez, al cargar, en una malla fija. Los colores salen de las propias piezas
// (cada zona del pelaje es una pieza de su color) y de manchas pintadas en 3D, así que las
// transiciones son suaves, como el pelo de verdad.
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const SUB = 40; // cuánto se funden las piezas (más = formas más definidas)
export const ISO = 80; // el umbral de MarchingCubes
const K = ISO + SUB; // fuerza = radio² · K → una bola sola mide justo su radio
const MAX = 300000; // vértices como mucho por malla
const pool = new Map(); // un MarchingCubes por resolución, solo mientras se construye

function cubes(res) {
  if (!pool.has(res)) {
    if (!pool.size) setTimeout(() => pool.clear(), 0); // al acabar la carga se sueltan
    pool.set(res, new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, MAX));
  }
  return pool.get(res);
}

// una pieza: bola [x, y, z, r, color?] o tubo { a:[x,y,z], b:[x,y,z], r: r | [r1, r2], c?, neg? }
// (neg: resta en vez de sumar; sirve para hundir las cuencas de los ojos)
export function piece(p) {
  if (!Array.isArray(p)) {
    const b = p.b ?? p.a;
    const r = Array.isArray(p.r) ? p.r : [p.r, p.r];
    return { ax: p.a[0], ay: p.a[1], az: p.a[2], bx: b[0], by: b[1], bz: b[2], r1: r[0], r2: r[1], c: p.c, s: p.neg ? -1 : 1 };
  }
  return { ax: p[0], ay: p[1], az: p[2], bx: p[0], by: p[1], bz: p[2], r1: p[3], r2: p[3], c: p[4], s: 1 };
}
// distancia² al eje de la pieza y radio en ese punto
const hit = { d2: 0, r: 0 };
function near(q, x, y, z) {
  const dx = q.bx - q.ax;
  const dy = q.by - q.ay;
  const dz = q.bz - q.az;
  const l2 = dx * dx + dy * dy + dz * dz;
  let t = l2 > 1e-12 ? ((x - q.ax) * dx + (y - q.ay) * dy + (z - q.az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = q.ax + dx * t - x;
  const py = q.ay + dy * t - y;
  const pz = q.az + dz * t - z;
  hit.d2 = px * px + py * py + pz * pz;
  hit.r = q.r1 + (q.r2 - q.r1) * t;
  return hit;
}
function value(q, x, y, z) {
  const h = near(q, x, y, z);
  const v = (K * h.r * h.r) / (h.d2 + 1e-10) - SUB;
  return v > 0 ? v * q.s : 0;
}
export function fieldAt(P, x, y, z) {
  let f = 0;
  for (const q of P) f += value(q, x, y, z);
  return f;
}
// punto de la superficie siguiendo una dirección desde dentro (para colocar ojos, nariz, orejas…)
export function surface(list, from, dir, max = 0.2) {
  const P = list.map((p) => (p.ax === undefined ? piece(p) : p));
  const d = new THREE.Vector3(...dir).normalize();
  const o = new THREE.Vector3(...from);
  const at = (s) => fieldAt(P, o.x + d.x * s, o.y + d.y * s, o.z + d.z * s);
  let a = 0;
  let b = 0;
  for (let s = 0; s < max; s += 0.001) {
    if (at(s) < ISO) {
      b = s;
      break;
    }
    a = s;
  }
  for (let i = 0; i < 16; i++) {
    const m = (a + b) / 2;
    if (at(m) >= ISO) a = m;
    else b = m;
  }
  return o.addScaledVector(d, (a + b) / 2);
}

// list: las piezas (forma y color) · extra: piezas solo de forma (rizos) · paint: [x, y, z, r, color, borde 0..1]
// tint(x, y, z, color, campoSinExtras): retoque final del color de cada vértice
// shell(x, y, z): campo extra hecho a medida (una superficie cualquiera que se funde con las piezas)
export function blob(list, { size, center = [0, 0, 0], res = 56, base = '#ffffff', paint = [], extra = [], sharp = 3, tint = null, shell = null }) {
  const mc = cubes(res);
  mc.reset();
  const N = res;
  const field = mc.field;
  const [cx, cy, cz] = center;
  const P = list.map(piece);
  const E = extra.map(piece);
  const toI = (v, c) => ((v - c) / size + 0.5) * N;
  for (const q of [...P, ...E]) {
    const rm = Math.max(q.r1, q.r2) * Math.sqrt(K / SUB);
    const x0 = Math.max(1, Math.floor(toI(Math.min(q.ax, q.bx) - rm, cx)));
    const x1 = Math.min(N - 2, Math.ceil(toI(Math.max(q.ax, q.bx) + rm, cx)));
    const y0 = Math.max(1, Math.floor(toI(Math.min(q.ay, q.by) - rm, cy)));
    const y1 = Math.min(N - 2, Math.ceil(toI(Math.max(q.ay, q.by) + rm, cy)));
    const z0 = Math.max(1, Math.floor(toI(Math.min(q.az, q.bz) - rm, cz)));
    const z1 = Math.min(N - 2, Math.ceil(toI(Math.max(q.az, q.bz) + rm, cz)));
    for (let k = z0; k <= z1; k++) {
      const Z = (k / N - 0.5) * size + cz;
      for (let j = y0; j <= y1; j++) {
        const Y = (j / N - 0.5) * size + cy;
        const row = j * N + k * N * N;
        for (let i = x0; i <= x1; i++) {
          const v = value(q, (i / N - 0.5) * size + cx, Y, Z);
          if (v) field[row + i] += v;
        }
      }
    }
  }
  if (shell) {
    for (let k = 1; k < N - 1; k++) {
      const Z = (k / N - 0.5) * size + cz;
      for (let j = 1; j < N - 1; j++) {
        const Y = (j / N - 0.5) * size + cy;
        const row = j * N + k * N * N;
        for (let i = 1; i < N - 1; i++) {
          const v = shell((i / N - 0.5) * size + cx, Y, Z);
          if (v) field[row + i] += v;
        }
      }
    }
  }
  mc.update();
  if (mc.count >= MAX) console.warn('blob: malla recortada', mc.count);
  const n = Math.min(mc.count, MAX);
  const src = mc.positionArray;
  const srcN = mc.normalArray;
  // soldar los vértices repetidos (cada uno lo comparten ~6 triángulos): menos memoria, menos
  // trabajo para la gráfica y el color se calcula una vez por vértice
  const weld = new Map();
  const index = new Uint32Array(n);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  let u = 0;
  for (let i = 0; i < n; i++) {
    const k = i * 3;
    const px = src[k] * (size / 2) + cx;
    const py = src[k + 1] * (size / 2) + cy;
    const pz = src[k + 2] * (size / 2) + cz;
    const key = ((Math.round(px * 2e4) + 32768) * 65536 + (Math.round(py * 2e4) + 32768)) * 65536 + (Math.round(pz * 2e4) + 32768);
    let j = weld.get(key);
    if (j === undefined) {
      j = u++;
      weld.set(key, j);
      const o = j * 3;
      pos[o] = px;
      pos[o + 1] = py;
      pos[o + 2] = pz;
      const l = Math.hypot(srcN[k], srcN[k + 1], srcN[k + 2]) || 1;
      nor[o] = srcN[k] / l;
      nor[o + 1] = srcN[k + 1] / l;
      nor[o + 2] = srcN[k + 2] / l;
    }
    index[i] = j;
  }
  const col = new Float32Array(u * 3);
  const baseCol = new THREE.Color(base);
  const cols = P.map((q) => (q.c ? new THREE.Color(q.c) : baseCol));
  const paints = paint.map(([x, y, z, r, c, soft = 0.5]) => ({ x, y, z, r, c: new THREE.Color(c), soft }));
  const tmp = new THREE.Color();
  for (let i = 0; i < u; i++) {
    const k = i * 3;
    const px = pos[k];
    const py = pos[k + 1];
    const pz = pos[k + 2];
    // color: mezcla de las piezas cercanas (pesando mucho la más cercana)
    let wr = 0;
    let wg = 0;
    let wb = 0;
    let ws = 0;
    let f = 0;
    for (let j = 0; j < P.length; j++) {
      const q = P[j];
      const h = near(q, px, py, pz);
      const v = (K * h.r * h.r) / (h.d2 + 1e-10) - SUB;
      if (v > 0) f += v * q.s;
      if (q.s < 0) continue;
      const w = Math.pow((h.r * h.r) / (h.d2 + 1e-10), sharp);
      wr += cols[j].r * w;
      wg += cols[j].g * w;
      wb += cols[j].b * w;
      ws += w;
    }
    tmp.setRGB(wr / ws, wg / ws, wb / ws);
    for (const p of paints) {
      const d = Math.sqrt((px - p.x) ** 2 + (py - p.y) ** 2 + (pz - p.z) ** 2);
      const a = 1 - THREE.MathUtils.smoothstep(d, p.r * (1 - p.soft), p.r);
      if (a > 0) tmp.lerp(p.c, a);
    }
    if (tint) tint(px, py, pz, tmp, f);
    col[k] = tmp.r;
    col[k + 1] = tmp.g;
    col[k + 2] = tmp.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, u * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, u * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// bolitas repartidas por la superficie de otras piezas (rizos, mechones): devuelve bolas nuevas
export function bumps(list, { r = [0.01, 0.014], spacing = 0.016, seed = 1, skip = null, depth = 0.92 }) {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const P = list.map(piece).filter((q) => q.s > 0);
  const out = [];
  P.forEach((q, j) => {
    const len = Math.hypot(q.bx - q.ax, q.by - q.ay, q.bz - q.az);
    const rr = (q.r1 + q.r2) / 2;
    const area = 4 * Math.PI * rr * rr + 2 * Math.PI * rr * len;
    const n = Math.round(area / (spacing * spacing));
    for (let i = 0; i < n; i++) {
      const t = rnd();
      const u = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const w = Math.sqrt(1 - u * u);
      const rad = (q.r1 + (q.r2 - q.r1) * t) * depth;
      const x = q.ax + (q.bx - q.ax) * t + w * Math.cos(a) * rad;
      const y = q.ay + (q.by - q.ay) * t + u * rad;
      const z = q.az + (q.bz - q.az) * t + w * Math.sin(a) * rad;
      // fuera los que quedarían enterrados dentro de otra pieza
      if (P.some((o, k) => k !== j && near(o, x, y, z).d2 < (hit.r * 0.85) ** 2)) continue;
      if (skip && skip(x, y, z)) continue;
      out.push([x, y, z, r[0] + rnd() * (r[1] - r[0])]);
    }
  });
  return out;
}
