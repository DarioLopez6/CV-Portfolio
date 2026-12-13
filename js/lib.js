// Utilidades: animaciones con promesas, materiales, geometrías con bordes suaves y texturas pintadas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ───────── animaciones ─────────
export const Ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outBack: (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2),
  // barrido de cámara: un poco de anticipación, paso rápido y un ligero rebote al llegar
  whip: (t) => {
    const c = 0.7 * 1.525;
    return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2;
  },
};
export const motion = { reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches };
// adónde apunta el ratón (lo actualiza el bucle principal; lo usan las mascotas para mirarlo)
export const gaze = { ray: new THREE.Ray(), on: false, cam: new THREE.Vector3() };
const tweens = new Set();
export function tween(seconds, onUpdate, ease = Ease.inOut) {
  return new Promise((resolve) => {
    if (seconds <= 0 || motion.reduced) {
      onUpdate(1);
      resolve();
      return;
    }
    onUpdate(0);
    tweens.add({ t: 0, d: seconds, onUpdate, ease, resolve });
  });
}
export const wait = (s) => tween(s, () => {}, Ease.linear);
// ¿hay algo animándose ahora mismo? (el bucle no se pone en modo descanso mientras tanto)
export const tweensActive = () => tweens.size > 0;
export function updateTweens(dt) {
  for (const tw of Array.from(tweens)) {
    tw.t += dt;
    const p = Math.min(1, tw.t / tw.d);
    tw.onUpdate(tw.ease(p));
    if (p >= 1) {
      tweens.delete(tw);
      tw.resolve();
    }
  }
}

// ───────── aleatorio con semilla ─────────
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────── materiales ─────────
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
export const glow = (color, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

// ───────── geometría ─────────
export function add(parent, geo, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = null) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function group(parent, pos = [0, 0, 0], rot = [0, 0, 0], scale = null) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) g.scale.set(scale[0], scale[1], scale[2]);
  parent.add(g);
  return g;
}
export const rbox = (w, h, d, r = 0.01, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const cyl = (rt, rb, h, seg = 32, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
export const sphere = (r, ws = 32, hs = 20) => new THREE.SphereGeometry(r, ws, hs);
export const plane = (w, h) => new THREE.PlaneGeometry(w, h);

// Rectángulo con esquinas redondeadas (para extruir siluetas suaves)
export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// Extruye una silueta con bisel: los cantos redondeados atrapan la luz y se ven "modelados"
export function extrude(shape, depth, bevel = 0.004, curveSegments = 12) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}
export function tube(points, radius, segments = 64, radial = 8, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed);
  return new THREE.TubeGeometry(curve, segments, radius, radial, closed);
}
export function lathe(profile, seg = 40) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

// ───────── texturas pintadas en canvas ─────────
let maxAniso = 8;
export const setAniso = (a) => (maxAniso = a);
export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = maxAniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}
export function noise(ctx, w, h, n, seed, dark = 'rgba(0,0,0,', light = 'rgba(255,255,255,', amount = 0.1, size = 1.5) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = (r() > 0.5 ? dark : light) + (r() * amount).toFixed(3) + ')';
    ctx.fillRect(r() * w, r() * h, size, size);
  }
}
// Madera con su veta: bandas de tono, vetas onduladas, algún nudo y grano fino. Cada mueble lleva su
// tono y su semilla, para que no parezcan todos la misma tabla
export function woodTex(base, seed = 1, { w = 512, h = 128, lines = 90, knots = 1, repeat = null } = {}) {
  return canvasTex(w, h, (ctx, W, H) => {
    const r = rng(seed);
    const k = W / 512;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      const y = r() * H;
      const a = (0.05 + r() * 0.07).toFixed(3);
      const gr = ctx.createLinearGradient(0, y - 18 * k, 0, y + 18 * k);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.5, r() > 0.5 ? `rgba(40,20,8,${a})` : `rgba(255,230,200,${a})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, y - 18 * k, W, 36 * k);
    }
    for (let i = 0; i < lines; i++) {
      const y = r() * H;
      const amp = (1.5 + r() * 4) * k;
      const f = (0.006 + r() * 0.012) / k;
      const ph = r() * 10;
      ctx.strokeStyle = `rgba(${r() > 0.22 ? '50,24,8' : '255,235,210'},${(0.06 + r() * 0.14).toFixed(3)})`;
      ctx.lineWidth = (0.5 + r() * 1.3) * k;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 8 * k) ctx.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph * 2) * amp * 0.25);
      ctx.stroke();
    }
    for (let n = 0; n < knots; n++) {
      const cx = W * (0.15 + r() * 0.7);
      const cy = H * (0.25 + r() * 0.5);
      for (let j = 5; j > 0; j--) {
        ctx.strokeStyle = `rgba(45,20,6,${(0.07 + j * 0.03).toFixed(3)})`;
        ctx.lineWidth = 1.1 * k;
        ctx.beginPath();
        ctx.ellipse(cx, cy, (j * 4 + 2) * k, (j * 1.6 + 1) * k, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    noise(ctx, W, H, Math.round((W * H) / 30), seed + 7, 'rgba(40,20,8,', 'rgba(255,240,220,', 0.07, 1.2 * k);
  }, { repeat });
}

// Tirador de barra: una varilla con los extremos redondeados sobre dos patas. Mira hacia +z
export function barPull(parent, pos, len, material) {
  const g = group(parent, pos);
  add(g, cyl(0.0045, 0.0045, len - 0.009, 16), material, [0, 0, 0.022], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) {
    add(g, sphere(0.0045, 12, 8), material, [s * (len / 2 - 0.0045), 0, 0.022]);
    add(g, cyl(0.0034, 0.0034, 0.022, 12), material, [s * (len / 2 - 0.014), 0, 0.011], [Math.PI / 2, 0, 0]);
  }
  return g;
}
export function font(ctx, size, weight, family) {
  ctx.font = `${weight} ${size}px ${family}`;
}
export function fitText(ctx, text, maxW, size, weight, family) {
  let s = size;
  font(ctx, s, weight, family);
  while (s > 8 && ctx.measureText(text).width > maxW) font(ctx, (s -= 1), weight, family);
  return s;
}
export const F = {
  pixel: '"Pixelify Sans", "Courier New", monospace',
  sans: '"IBM Plex Sans", "Segoe UI", Arial, sans-serif',
  mono: '"IBM Plex Mono", Consolas, monospace',
  hand: '"Patrick Hand", "Segoe Print", cursive',
};

// Carga una imagen (p. ej. el SVG de Computerror) y la pinta en una textura
export function imageTexture(url, w, h, bg = null, pad = 0) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  const img = new Image();
  img.onload = () => {
    const ctx = c.getContext('2d');
    if (bg) bg(ctx, w, h);
    const s = Math.min((w - pad * 2) / img.width, (h - pad * 2) / img.height);
    ctx.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
    t.needsUpdate = true;
  };
  img.src = url;
  return t;
}
