// Las figuras de colección de las IA. Cuando llega una pregunta, a la que le toca cobra vida y va a
// por la respuesta, cada una a su manera, y deja el disquete en la bandeja de RESPUESTAS:
//   · Claude: se deshace en píxeles, se mete en el monitor, cruza la pantalla corriendo a por el
//     disquete y sale por el otro lado
//   · Gemini: se parte en dos gemelas que vuelan en doble hélice y traen el disquete entre las dos
//   · ChatGPT: el nudo se pone de canto y rueda; al volver frena girando como una moneda
//   · DeepSeek: la ballena se tira de cabeza a la mesa como si fuera agua, nada por debajo dejando
//     ondas y sale a respirar junto a la bandeja: el chorro lanza el disquete
//   · Perplexity: se abre como un libro, busca fuentes con su haz ([1] [2] [3]) y las junta
import * as THREE from 'three';
import { mat, add, group, rbox, cyl, sphere, extrude, tube, tween, wait, Ease, canvasTex, F, font, fitText } from './lib.js';
import { STAND, TRAY, SCREEN } from './desk.js';
import { OS_W, OS_H } from './monitor.js';

const T = 0.74; // altura de la mesa
const CHAIR = { x: 0, z: -0.31 }; // desde donde se mira
const S = 1.2; // escala de las figuras
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);
const UP = v3(0, 1, 0);
let sceneRef = null;

// Para la ballena la mesa es agua: lo que queda por debajo de este plano no se ve
// (la alfombrilla está a T + 0.004, así que el "agua" queda justo a ras)
const WATER = T + 0.0042;
const WATER_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER);
// Lo que main le presta a las figuras: la pantalla del monitor, para que Claude la cruce corriendo
export const hooks = { screenRun: null };
// cambia cada vez que se mueven (o aparecen) los píxeles en los que se convierten las figuras: dan sombra
export const pixelsState = () => (fx.pixels ? fx.pixels.instanceMatrix.version * 4096 + fx.pixels.count : 0);

// Peana de coleccionista: disco negro lacado, una tapa esmaltada del color de la figura (oscurecido),
// un aro de luz de su color abajo (siempre encendido y suave; se aviva cuando esa figura trabaja) y
// su placa metálica con el nombre, como en las figuras de verdad
function base(g, color, name) {
  add(g, cyl(0.032, 0.035, 0.0062, 48), new THREE.MeshPhysicalMaterial({ color: '#111219', roughness: 0.32, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.18 }), [0, 0.0031, 0]);
  const top = new THREE.Color(color).multiplyScalar(0.42);
  add(g, cyl(0.0288, 0.0296, 0.0018, 48), new THREE.MeshPhysicalMaterial({ color: top, roughness: 0.36, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 }), [0, 0.0071, 0]);
  const ring = mat(color, { emissive: color, emissiveIntensity: RING_IDLE, roughness: 0.5 });
  add(g, cyl(0.0354, 0.0354, 0.0018, 48, true), ring, [0, 0.0013, 0]).castShadow = false;
  const tex = canvasTex(256, 60, (ctx, W, H) => {
    ctx.fillStyle = '#0d0e15';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.fillStyle = '#eef0ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(ctx, name.toUpperCase(), W - 30, 34, 600, F.pixel);
    ctx.fillText(name.toUpperCase(), W / 2, H / 2 + 2);
  });
  const plate = group(g, [0, 0.0048, 0.0336], [-0.5, 0, 0]);
  add(plate, rbox(0.046, 0.0112, 0.0024, 0.001), mat('#c9ccd6', { metalness: 0.85, roughness: 0.3 }));
  add(plate, new THREE.PlaneGeometry(0.043, 0.0095), mat('#ffffff', { map: tex, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.3 }), [0, 0, 0.0013]).castShadow = false;
  return ring;
}
const RING_IDLE = 0.45;
const eye = (g, x, y, z, r = 0.0042, color = '#111') => add(g, sphere(r, 12, 10), mat(color, { roughness: 0.2 }), [x, y, z]);

// ─────────────────────────── la ballena (DeepSeek) ───────────────────────────
// Cuerpo de torno con el perfil de una ballena (morro redondo, lomo ancho, pedúnculo fino), vientre
// claro con surcos, aletas pectorales largas, aleta caudal horizontal y una aleta dorsal pequeña.
// Ondula de verdad: el sombreador dobla el cuerpo arriba y abajo, más cuanto más cerca de la cola.
const WL = 0.1; // largo
const WR = 0.021; // radio máximo
const WHALE_Y = 0.032; // altura del centro sobre la peana (flota sobre su charca)
function whaleBody(body) {
  const rAt = (s) => {
    const a = Math.min(Math.max(s, 0) / 0.3, 1);
    const front = Math.sqrt(Math.max(0, 1 - (1 - a) * (1 - a)));
    const back = 1 - 0.88 * Math.pow(THREE.MathUtils.smoothstep(s, 0.3, 1), 0.9);
    return WR * front * back;
  };
  // la cola se levanta un poco (como en el logo) y la cabeza es más plana por arriba
  const lift = (s) => 0.006 * Math.pow(THREE.MathUtils.smoothstep(s, 0.55, 1), 2);
  const shape = (s, y, z) => [y * (y < 0 ? 0.8 : 0.95 * (s < 0.22 ? 0.8 + 0.2 * (s / 0.22) : 1)) + lift(s), z * 1.13];
  // un punto de la piel: s a lo largo (0 morro → 1 cola), ang desde el lomo (0 arriba, π abajo)
  const skin = (s, ang, side = 1, out = 1) => {
    const r = rAt(s) * out;
    const [y, z] = shape(s, r * Math.cos(ang), r * Math.sin(ang) * side);
    return [-WL / 2 + s * WL, y, z];
  };

  const swimU = { uSwim: { value: 0 }, uAmp: { value: 0.0032 } };
  const L2 = (WL / 2).toFixed(4);
  const LL = WL.toFixed(4);
  const wet = (m) => {
    m.clippingPlanes = [WATER_PLANE];
    m.clipShadows = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSwim = swimU.uSwim;
      sh.uniforms.uAmp = swimU.uAmp;
      sh.vertexShader = 'uniform float uSwim;\nuniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float sN = max((transformed.x + ${L2}) / ${LL}, 0.0);
        float wv = smoothstep(0.25, 1.0, sN);
        transformed.y += uAmp * (wv * wv * sin(uSwim - sN * 4.0) - 0.22 * (1.0 - min(sN, 1.0)) * sin(uSwim + 0.9));`);
    };
    m.customProgramCacheKey = () => 'ballena';
    return m;
  };

  const whale = group(body, [0, WHALE_Y, 0]);
  // cuerpo
  const N = 34;
  const RAD = 40;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const s = Math.pow(i / N, 1.3);
    pts.push(new THREE.Vector2(Math.max(rAt(s), 0.00015), s * WL));
  }
  const geo = new THREE.LatheGeometry(pts, RAD);
  geo.rotateZ(-Math.PI / 2);
  geo.translate(-WL / 2, 0, 0);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color('#4a6cff');
  const cDark = new THREE.Color('#2c45c6');
  const cBelly = new THREE.Color('#e2e9ff');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const s = THREE.MathUtils.clamp((x + WL / 2) / WL, 0, 1);
    const r = Math.max(rAt(s), 1e-5);
    const ny = THREE.MathUtils.clamp(pos.getY(i) / r, -1, 1);
    const [y, z] = shape(s, pos.getY(i), pos.getZ(i));
    pos.setXYZ(i, x, y, z);
    // lomo azul (más oscuro arriba) y vientre claro, con los surcos de las ballenas azules delante
    const belly = THREE.MathUtils.smoothstep(-ny, 0.0, 0.42);
    c.copy(cTop).lerp(cDark, Math.max(0, ny) * 0.55).lerp(cBelly, belly);
    const seg = Math.floor(i / pts.length);
    if (belly > 0.6 && s > 0.06 && s < 0.5 && seg % 2) c.multiplyScalar(0.8);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // la costura del torno: las dos filas de normales se promedian para que no se vea
  const nrm = geo.attributes.normal;
  for (let j = 0; j < pts.length; j++) {
    const a = j;
    const b = RAD * pts.length + j;
    const nx = nrm.getX(a) + nrm.getX(b);
    const ny = nrm.getY(a) + nrm.getY(b);
    const nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l);
    nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  add(whale, geo, wet(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.28 })));

  const finMat = wet(new THREE.MeshPhysicalMaterial({ color: '#3d5cec', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
  // remate de la cola y aleta caudal (horizontal: las ballenas no son peces)
  add(whale, sphere(rAt(1) * 1.05, 12, 8).scale(1, 0.8, 1.13).translate(WL / 2, lift(1), 0), finMat);
  const fl = new THREE.Shape();
  fl.moveTo(0, 0.0032);
  fl.quadraticCurveTo(0.008, 0.012, 0.021, 0.027);
  fl.quadraticCurveTo(0.024, 0.011, 0.0155, 0);
  fl.quadraticCurveTo(0.024, -0.011, 0.021, -0.027);
  fl.quadraticCurveTo(0.008, -0.012, 0, -0.0032);
  fl.closePath();
  const flG = extrude(fl, 0.0016, 0.0007, 16);
  flG.rotateX(Math.PI / 2);
  flG.translate(WL / 2 - 0.004, lift(1), 0);
  add(whale, flG, finMat);
  // aletas pectorales, largas (como las de una yubarta), hacia atrás y abajo
  const fin = new THREE.Shape();
  fin.moveTo(0, -0.0036);
  fin.quadraticCurveTo(0.012, -0.0062, 0.026, -0.0006);
  fin.quadraticCurveTo(0.014, 0.0046, 0, 0.0036);
  fin.closePath();
  for (const side of [1, -1]) {
    const g = extrude(fin, 0.0014, 0.0006, 12);
    const out = v3(0.85, -0.42, side * 0.75).normalize();
    const chord = v3(-1, 0, 0).addScaledVector(out, out.x).normalize();
    const n = v3().crossVectors(out, chord);
    const [px, py, pz] = skin(0.3, Math.PI * 0.68, side, 0.9);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(out, chord, n).setPosition(px, py, pz));
    add(whale, g, finMat);
  }
  // aleta dorsal pequeña, muy atrás
  const dor = new THREE.Shape();
  dor.moveTo(0, 0);
  dor.quadraticCurveTo(0.005, 0.002, 0.0095, 0.0068);
  dor.quadraticCurveTo(0.0088, 0.0022, 0.0135, 0);
  dor.closePath();
  const dG = extrude(dor, 0.0012, 0.0005, 10);
  const [dx, dy] = skin(0.68, 0, 1, 0.97);
  dG.translate(dx - 0.006, dy - 0.0008, 0);
  add(whale, dG, finMat);
  // ojos con su brillo, la boca y el espiráculo
  const eyeMat = wet(new THREE.MeshPhysicalMaterial({ color: '#0c0f2e', roughness: 0.12, clearcoat: 1 }));
  const glint = wet(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  for (const side of [1, -1]) {
    const [ex, ey, ez] = skin(0.17, Math.PI * 0.56, side, 0.97);
    add(whale, sphere(0.0026, 14, 10).translate(ex, ey, ez), eyeMat);
    add(whale, sphere(0.00075, 8, 6).translate(ex - 0.0009, ey + 0.0011, ez + side * 0.0019), glint);
  }
  const mouthMat = wet(mat('#1b2370', { roughness: 0.5 }));
  for (const side of [1, -1]) {
    const line = [];
    for (let i = 0; i <= 8; i++) line.push(skin(0.012 + (i / 8) * 0.2, Math.PI * (0.62 + 0.05 * Math.sin((i / 8) * Math.PI)), side, 1.01));
    add(whale, tube(line, 0.0006, 24, 5), mouthMat);
  }
  const [bx, by] = skin(0.19, 0, 1, 1);
  add(whale, sphere(0.0017, 10, 6).scale(1.4, 0.35, 0.8).translate(bx, by + 0.0002, 0), mouthMat);
  return { height: 0.075, whale, swimU, blow: v3(bx, by + 0.002, 0) };
}

const BUILDERS = {
  // Bichito pixelado naranja (Claude): patas y brazos sueltos para corretear, y parpadea
  claude(body) {
    // vinilo con barniz: pilla brillos como una figura de verdad
    const o = new THREE.MeshPhysicalMaterial({ color: '#d97757', roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 });
    const px = 0.0062;
    const cube = (parent, x, y, z, w = 1, h = 1, d = 1, m = o) => add(parent, rbox(px * w, px * h, px * d, 0.0008, 1), m, [x * px, y * px, z * px]);
    cube(body, 0, 5.5, 0, 9, 5, 4);
    const arms = [-1, 1].map((s) => {
      const a = group(body, [s * 5.5 * px, 5 * px, 0]);
      cube(a, 0, 0, 0, 2, 2, 3);
      return a;
    });
    const legs = [-3.2, -1.1, 1.1, 3.2].map((x) => {
      const l = group(body, [x * px, 3 * px, 0]);
      cube(l, 0, -1, 0, 1, 2, 2);
      return l;
    });
    const black = mat('#141414', { roughness: 0.3 });
    const eyes = [-2.2, 2.2].map((x) => cube(body, x, 6.5, 2.05, 1, 2, 0.2, black));
    return { height: 0.05, arms, legs, eyes };
  },
  // Estrella de cuatro puntas con degradado tornasolado (Gemini) y su gemela escondida
  gemini(body) {
    const spinner = group(body, [0, 0.046, 0]);
    const s = new THREE.Shape();
    const R = 0.034;
    const k = 0.12;
    s.moveTo(0, R);
    s.quadraticCurveTo(R * k, R * k, R, 0);
    s.quadraticCurveTo(R * k, -R * k, 0, -R);
    s.quadraticCurveTo(-R * k, -R * k, -R, 0);
    s.quadraticCurveTo(-R * k, R * k, 0, R);
    const geo = extrude(s, 0.008, 0.003, 24);
    const pos = geo.attributes.position;
    const colors = [];
    const c1 = new THREE.Color('#4f8bf9');
    const c2 = new THREE.Color('#9b72cb');
    const c3 = new THREE.Color('#d96570');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getX(i) - pos.getY(i)) / (4 * R) + 0.5;
      if (t < 0.5) tmp.copy(c1).lerp(c2, t * 2);
      else tmp.copy(c2).lerp(c3, (t - 0.5) * 2);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    add(spinner, geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 520], clearcoat: 0.6, emissive: '#2a1f55', emissiveIntensity: 0.35 }));
    const eyes = [eye(spinner, -0.007, 0.004, 0.0075, 0.0035, '#ffffff'), eye(spinner, 0.007, 0.004, 0.0075, 0.0035, '#ffffff')];
    const twin = spinner.clone();
    twin.visible = false;
    body.add(twin);
    return { height: 0.084, spinner, twin, eyes };
  },
  // Nudo de seis anillos de cerámica blanca (ChatGPT): de canto es una rueda
  chatgpt(body) {
    const m = new THREE.MeshPhysicalMaterial({ color: '#efeff3', roughness: 0.2, metalness: 0.02, clearcoat: 1, clearcoatRoughness: 0.12 });
    const loopPts = [];
    const w = 0.009;
    const h = 0.02;
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      loopPts.push([w * Math.sign(c) * Math.pow(Math.abs(c), 0.6), h * Math.sign(sn) * Math.pow(Math.abs(sn), 0.6), 0]);
    }
    const loopGeo = tube(loopPts, 0.0028, 64, 10, true);
    const wheel = group(body, [0, 0.046, 0]);
    for (let i = 0; i < 6; i++) {
      const p = group(wheel, [0, 0, 0], [0, 0, (i / 6) * Math.PI * 2]);
      add(p, loopGeo, m, [0.012, 0.004, (i % 2 ? 1 : -1) * 0.0015], [0, 0, 0.5]);
    }
    return { height: 0.08, wheel, radius: 0.035 };
  },
  // El logo de Perplexity como un libro abierto: el lomo en medio y una mitad a cada lado, que se
  // abren y se cierran como páginas
  perplexity(body) {
    const m = mat('#22b8cd', { roughness: 0.28, metalness: 0.3, emissive: '#0b4a55', emissiveIntensity: 0.45 });
    const r = 0.0026;
    const joint = (g, x, y) => add(g, sphere(r * 1.05, 10, 8), m, [x, y, 0]);
    add(body, tube([[0, 0.008, 0], [0, 0.084, 0]], r, 24, 8), m);
    joint(body, 0, 0.05);
    const halves = [-1, 1].map((sd) => {
      const g = group(body);
      const X = 0.024 * sd;
      for (const seg of [[[X, 0.07, 0], [0, 0.05, 0]], [[X, 0.03, 0], [0, 0.05, 0]], [[X, 0.07, 0], [X, 0.03, 0]], [[X, 0.07, 0], [0, 0.084, 0]]]) add(g, tube(seg, r, 16, 8), m);
      joint(g, X, 0.07);
      joint(g, X, 0.03);
      return g;
    });
    const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7ff3ff').multiplyScalar(0.45), toneMapped: false });
    const head = add(body, sphere(0.0046, 16, 12), headMat, [0, 0.087, 0]);
    head.castShadow = false;
    return { height: 0.09, left: halves[0], right: halves[1], head, headMat };
  },
  deepseek: whaleBody,
};
// Lo que se queda en la peana cuando la figura sale (la charca de la ballena)
const DECOR = {
  deepseek(stand) {
    add(stand, cyl(0.026, 0.026, 0.0016, 40), new THREE.MeshPhysicalMaterial({ color: '#16237a', roughness: 0.05, metalness: 0.1, clearcoat: 1, emissive: '#0c1c6e', emissiveIntensity: 0.5 }), [0, 0.0088, 0]).castShadow = false;
  },
};

export const FIGURES = {
  claude: { name: 'Claude', color: '#d97757' },
  gemini: { name: 'Gemini', color: '#7b7cf2' },
  chatgpt: { name: 'ChatGPT', color: '#dcdce0' },
  deepseek: { name: 'DeepSeek', color: '#4d6bfe' },
  perplexity: { name: 'Perplexity', color: '#22b8cd' },
};
// el orden en el que salen a por las respuestas (de izquierda a derecha en el soporte)
export const FIG_ORDER = ['claude', 'gemini', 'chatgpt', 'deepseek', 'perplexity'];
export const FIGURE_COLORS = Object.fromEntries(Object.entries(FIGURES).map(([k, v]) => [k, v.color]));

export function buildFigures(scene, items) {
  sceneRef = scene;
  initFX(scene);
  const spots = {
    claude: [STAND.x - 0.1, T + 0.075, STAND.back],
    gemini: [STAND.x, T + 0.075, STAND.back],
    chatgpt: [STAND.x + 0.1, T + 0.075, STAND.back],
    // delante, la ballena (baja) a la izquierda: así no tapa a Claude, que está detrás
    deepseek: [STAND.x - 0.055, T + 0.03, STAND.front],
    perplexity: [STAND.x + 0.055, T + 0.03, STAND.front],
  };
  const figs = {};
  for (const [id, spot] of Object.entries(spots)) {
    // miran hacia la silla; la peana se queda en el soporte cuando la figura sale
    const yaw = Math.atan2(CHAIR.x - spot[0], CHAIR.z - spot[2]);
    const stand = group(scene, spot, [0, yaw, 0], [S, S, S]);
    const ring = base(stand, FIGURES[id].color, FIGURES[id].name);
    DECOR[id]?.(stand);
    const root = group(scene, spot, [0, yaw, 0], [S, S, S]);
    const body = group(root, [0, 0.008, 0]);
    const info = BUILDERS[id](body);
    figs[id] = { id, root, stand, ring, body, home: v3(...spot), homeRot: yaw, busy: false, phase: Math.random() * 10, idleYaw: id === 'deepseek' ? Math.PI - 0.55 : 0, ...info }; // (la ballena, de perfil mirando hacia el centro)
    items.push({ key: `fig:${id}`, root, label: `${FIGURES[id].name} · pregúntale algo sobre Darío` });
  }
  return figs;
}

// En reposo: respiran, parpadean, la ballena flota coleando sobre su charca, el bichito hace un
// bailecito de vez en cuando y a la estrella le sale su gemela a dar una vuelta
export function idleFigures(figs, t, dt = 0.016) {
  for (const f of Object.values(figs)) {
    if (f.swimU) {
      f.swimPhase = (f.swimPhase ?? 0) + dt * (f.busy ? (f.swimSpeed ?? 10) : 2.4);
      f.swimU.uSwim.value = f.swimPhase;
      const amp = f.busy ? (f.swimAmp ?? 0.006) : 0.0032;
      f.swimU.uAmp.value += (amp - f.swimU.uAmp.value) * Math.min(1, dt * 4);
    }
    if (f.busy) continue;
    if (f.eyes) {
      if (f.blinkAt === undefined) f.blinkAt = t + rand(1, 5);
      const b = t - f.blinkAt;
      const k = b > 0 && b < 0.13 ? 0.15 : 1;
      for (const e of f.eyes) e.scale.y = k;
      if (b > 0.13) f.blinkAt = t + rand(2.5, 6.5);
    }
    if (f.acting) {
      // mientras hace su gesto, el gesto manda (no respira encima)
    } else if (f.whale) {
      f.whale.position.y = WHALE_Y + Math.sin(t * 1.7 + f.phase) * 0.0035;
      f.whale.rotation.z = Math.sin(t * 1.7 + f.phase - 0.8) * 0.06;
    } else {
      const s = 1 + Math.sin(t * 2 + f.phase) * 0.018;
      f.body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    }
    f.body.rotation.y += (f.idleYaw + Math.sin(t * 0.5 + f.phase) * 0.15 - f.body.rotation.y) * Math.min(1, dt * 3);
    if (f.legs) {
      const w = Math.pow(Math.max(0, Math.sin(t * 0.55 + f.phase)), 10);
      f.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 16 + i * Math.PI) * 0.4 * w));
      f.arms.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * Math.abs(Math.sin(t * 8)) * 0.35 * w));
    }
    if (f.twin) {
      const cyc = (t + f.phase * 3) % 12;
      if (cyc < 1.8) {
        const e = cyc / 1.8;
        const a = e * Math.PI * 2;
        const r = 0.05 * Math.sin(e * Math.PI);
        f.twin.visible = true;
        f.twin.position.set(Math.cos(a) * r, 0.046 + Math.sin(e * Math.PI) * 0.012, Math.sin(a) * r);
        f.twin.scale.setScalar(Math.max(0.001, Math.sin(e * Math.PI) * 0.42));
        f.twin.rotation.z = -a * 2;
      } else if (f.twin.visible) f.twin.visible = false;
    }
  }
  idleActs(figs, t);
  updateFX(dt);
}

// Gestos de reposo: cada pocos segundos una figura (por turnos, nunca dos a la vez) hace el suyo,
// con anticipación y rebote, para que la mesa esté viva sin ser un circo. Si en medio le llega una
// pregunta, el gesto se aparta y deja hacer a su movimiento.
const IDLE_ACTS = {
  // un saltito doble de contento
  async claude(f) {
    await hop(f, 0.024, 0.3);
    if (!f.busy) await hop(f, 0.014, 0.22);
  },
  // una pirueta sobre sí misma que se pasa un poco y vuelve
  async gemini(f) {
    const s = f.spinner;
    await tween(0.95, (e) => {
      if (f.busy) return;
      s.rotation.y = e * Math.PI * 2;
      s.position.y = 0.046 + Math.sin(Math.min(1, e) * Math.PI) * 0.012;
    }, Ease.outBack);
    if (!f.busy) s.rotation.y = 0;
  },
  // el nudo gira un sexto de vuelta, como el dial de una caja fuerte
  async chatgpt(f) {
    const z0 = f.wheel.rotation.z;
    await tween(0.75, (e) => {
      if (!f.busy) f.wheel.rotation.z = z0 + e * (Math.PI / 3);
    }, Ease.outBack);
  },
  // abre y cierra las páginas y se le enciende la cabeza
  async perplexity(f) {
    const c0 = f.headMat.color.clone();
    await tween(0.9, (e) => {
      if (f.busy) return;
      const a = Math.sin(e * Math.PI);
      f.left.rotation.y = a * 0.55;
      f.right.rotation.y = -a * 0.55;
      f.headMat.color.copy(c0).multiplyScalar(1 + a * 1.6);
    }, Ease.inOut);
    if (!f.busy) f.headMat.color.copy(c0);
  },
  // un brinco sobre su charca y salpica al caer
  async deepseek(f) {
    const w = f.whale;
    await tween(0.62, (e) => {
      if (f.busy) return;
      w.position.y = WHALE_Y + Math.sin(e * Math.PI) * 0.022;
      w.rotation.x = Math.sin(e * Math.PI * 2) * 0.25;
    }, Ease.linear);
    if (f.busy) return;
    w.rotation.x = 0;
    const p = v3();
    f.stand.getWorldPosition(p);
    p.y += 0.012 * S;
    burst(p, ['#bfe4ff', '#ffffff', '#6f8cff'], 14, 0.07);
  },
};
let actAt = 5;
let actI = 0;
function idleActs(figs, t) {
  if (t < actAt) return;
  actAt = t + rand(3.2, 5.5);
  for (let k = 0; k < FIG_ORDER.length; k++) {
    const f = figs[FIG_ORDER[(actI + k) % FIG_ORDER.length]];
    if (!f || f.busy || f.acting || !IDLE_ACTS[f.id]) continue;
    actI = (actI + k + 1) % FIG_ORDER.length;
    f.acting = true;
    IDLE_ACTS[f.id](f).finally(() => (f.acting = false));
    return;
  }
}

// Un salto pequeño (cuando la pinchas o se despierta)
export async function hop(f, height = 0.03, dur = 0.35) {
  // si ya está en el aire (su gesto de reposo, otro clic...), espera a que caiga: con dos saltos a la vez
  // se quedaba flotando sobre el soporte
  while (f.hopping) await f.hopping;
  const y0 = f.body.position.y;
  const p = (f.hopping = tween(dur, (e) => {
    f.body.position.y = y0 + Math.sin(e * Math.PI) * height;
    const sq = 1 + Math.sin(e * Math.PI) * 0.12;
    f.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  }, Ease.linear));
  await p;
  if (f.hopping === p) f.hopping = null;
  f.body.position.y = y0;
}

// Disquete de 3,5" con la respuesta (del color del proyecto)
export function floppy(color) {
  const g = new THREE.Group();
  add(g, rbox(0.046, 0.0036, 0.046, 0.0015, 2), mat(color, { roughness: 0.4 }));
  add(g, rbox(0.019, 0.004, 0.015, 0.0008, 1), mat('#c9ccd6', { metalness: 0.9, roughness: 0.3 }), [0, 0, -0.0145]);
  add(g, rbox(0.03, 0.004, 0.017, 0.0008, 1), mat('#f3f1ea', { roughness: 0.8 }), [0, 0, 0.0125]);
  return g;
}

// ─────────────────────────── efectos: chispas, gotas, píxeles y ondas ───────────────────────────
const fx = { sparks: null, drops: null, pixels: null, water: null, time: 0, ripI: 0, ripUntil: 0.6, dummy: new THREE.Object3D() };
const PIX = 36;
const RIP = 24;
const tmpV = v3();
const tmpT = v3();
const tmpU = v3();
function pointsPool(scene, n, tex, size) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, list: Array.from({ length: n }, () => ({ life: 0, max: 1, p: v3(), v: v3(), c: new THREE.Color() })) };
}
function initFX(scene) {
  const sparkTex = canvasTex(64, 64, (ctx, W, H) => {
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(W / 2 - 1, 6, 2, H - 12);
    ctx.fillRect(6, H / 2 - 1, W - 12, 2);
  });
  const dropTex = canvasTex(32, 32, (ctx, W, H) => {
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });
  fx.sparks = pointsPool(scene, 72, sparkTex, 0.03);
  fx.drops = pointsPool(scene, 90, dropTex, 0.009);
  const pm = mat('#d97757', { emissive: '#d97757', emissiveIntensity: 0.35, roughness: 0.5 });
  fx.pixels = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0074, 0.0074, 0.0074), pm, PIX);
  fx.pixels.count = 0;
  fx.pixels.frustumCulled = false;
  fx.pixels.castShadow = true;
  scene.add(fx.pixels);
  // ondas en la "superficie" de la mesa: anillos que se abren y se apagan (para la ballena)
  const wm = new THREE.ShaderMaterial({
    defines: { RIP },
    uniforms: { uTime: { value: 0 }, uR: { value: Array.from({ length: RIP }, () => new THREE.Vector4(0, 0, -99, 0)) } },
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vXZ = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uR[RIP];
      varying vec2 vXZ;
      void main() {
        float a = 0.0;
        for (int i = 0; i < RIP; i++) {
          vec4 r = uR[i];
          float age = uTime - r.z;
          if (age < 0.0 || age > 1.5) continue;
          float d = length(vXZ - r.xy);
          float rad = 0.006 + age * (0.06 + 0.045 * r.w);
          float w = 0.0025 + age * 0.004;
          float k1 = (d - rad) / w;
          float k2 = (d - rad * 0.64) / (w * 0.8);
          float ring = exp(-k1 * k1) + 0.45 * exp(-k2 * k2);
          // el golpe de agua en el centro, sólo al principio
          ring += exp(-d * d / 0.00012) * max(0.0, 1.0 - age * 6.0) * 0.8;
          float f = 1.0 - age / 1.5;
          a += ring * r.w * f * f;
        }
        gl_FragColor = vec4(vec3(0.7, 0.9, 1.0), min(a, 1.2) * 0.42);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.7), wm);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER + 0.0006, -1.43);
  water.renderOrder = 2;
  water.raycast = () => {};
  scene.add(water);
  fx.water = { mesh: water, mat: wm };
}
function emit(pool, p, color, life, vel) {
  const it = pool.list.find((x) => x.life <= 0);
  if (!it) return;
  it.life = it.max = life * rand(0.75, 1.2);
  it.p.copy(p);
  it.v.copy(vel);
  it.c.set(color);
}
const emitSpark = (p, color) => emit(fx.sparks, v3(p.x + rand(-0.008, 0.008), p.y + rand(-0.008, 0.008), p.z + rand(-0.008, 0.008)), color, 0.6, v3(rand(-0.03, 0.03), rand(-0.02, 0.04), rand(-0.03, 0.03)));
// estallido de chispas hacia fuera (cuando las gemelas se separan o se juntan)
function burst(p, colors, n = 12, speed = 0.1) {
  for (let i = 0; i < n; i++) {
    const d = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.6, 1.2));
    emit(fx.sparks, p, colors[i % colors.length], 0.55, d);
  }
}
const onDesk = (p) => Math.abs(p.x) < 0.88 && p.z > -1.77 && p.z < -1.09;
// un anillo de agua que se abre en (x, z)
function ripple(x, z, strength = 1) {
  const r = fx.water.mat.uniforms.uR.value[fx.ripI++ % RIP];
  r.set(x, z, fx.time, strength);
  fx.ripUntil = Math.max(fx.ripUntil, fx.time + 1.6);
}
// salpicadura: gotas hacia arriba y un anillo
function splash(x, z, n = 12, power = 1) {
  ripple(x, z, 1.2 * power);
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const h = rand(0.05, 0.16) * power;
    emit(fx.drops, v3(x + Math.cos(a) * 0.012, WATER + 0.003, z + Math.sin(a) * 0.012), i % 3 ? '#bfe4ff' : '#ffffff', 0.9, v3(Math.cos(a) * h, rand(0.35, 0.7) * power, Math.sin(a) * h));
  }
}
function updatePool(pool, dt, gravity = 0) {
  const pos = pool.pts.geometry.attributes.position;
  const col = pool.pts.geometry.attributes.color;
  let alive = false;
  pool.list.forEach((it, i) => {
    if (it.life <= 0) {
      col.setXYZ(i, 0, 0, 0);
      return;
    }
    it.life -= dt;
    if (gravity) {
      it.v.y -= gravity * dt;
      // una gota que vuelve a la mesa hace su propia onda pequeñita
      if (it.v.y < 0 && it.p.y < WATER && it.p.y > WATER - 0.06) {
        it.life = 0;
        if (onDesk(it.p)) ripple(it.p.x, it.p.z, 0.18);
        col.setXYZ(i, 0, 0, 0);
        return;
      }
    }
    alive = true;
    it.p.addScaledVector(it.v, dt);
    const k = Math.max(0, it.life / it.max);
    pos.setXYZ(i, it.p.x, it.p.y, it.p.z);
    col.setXYZ(i, it.c.r * k, it.c.g * k, it.c.b * k);
  });
  pos.needsUpdate = true;
  col.needsUpdate = true;
  // los primeros fotogramas se dibujan aunque estén vacíos: así se compilan al cargar y no a mitad
  pool.pts.visible = alive || fx.time < 0.6;
}
function updateFX(dt) {
  fx.time += dt;
  updatePool(fx.sparks, dt);
  updatePool(fx.drops, dt, 2.6);
  fx.water.mesh.visible = fx.time < fx.ripUntil;
  fx.water.mat.uniforms.uTime.value = fx.time;
}

// ─────────────────────────── utilidades de movimiento ───────────────────────────
// los disquetes caen en la bandeja de respuestas y se van apilando
const dropPoint = () => {
  const n = sceneRef.children.filter((o) => o.userData.tray).length;
  return v3(TRAY.x + rand(-0.01, 0.01), TRAY.floor + Math.min(n, 6) * 0.004, TRAY.z + rand(-0.006, 0.006));
};
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p.clone() : v3(...p))), false, 'centripetal');

function lightUp(f, on) {
  const from = f.ring.emissiveIntensity;
  const to = on ? 1.4 : RING_IDLE;
  return tween(0.35, (e) => (f.ring.emissiveIntensity = from + (to - from) * e), Ease.out);
}
// Lleva un objeto en la figura sin que cambie de tamaño por la escala de la figura
function carry(f, disk, pos, rot = [0, 0, 0], k = 1) {
  disk.scale.setScalar(k / S);
  disk.position.set(...pos);
  disk.rotation.set(...rot);
  f.body.add(disk);
}
// Lo suelta: cae a la mesa con un botecito
async function release(disk, to, dur = 0.32) {
  const p = v3();
  const q0 = new THREE.Quaternion();
  disk.getWorldPosition(p);
  disk.getWorldQuaternion(q0);
  disk.parent.remove(disk);
  disk.scale.setScalar(1);
  disk.position.copy(p);
  disk.quaternion.copy(q0);
  sceneRef.add(disk);
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(-0.5, 0.5), 0));
  const y0 = p.y;
  const end = to.clone().setY(to.y + 0.0016);
  await tween(dur, (e) => {
    disk.position.lerpVectors(p, end, e);
    disk.position.y = y0 + (end.y - y0) * e * e;
    disk.quaternion.slerpQuaternions(q0, q1, Ease.out(e));
  }, Ease.linear);
  await tween(0.18, (e) => (disk.position.y = end.y + Math.sin(e * Math.PI) * 0.007), Ease.linear);
  disk.position.copy(end);
  disk.userData.tray = true;
}
// Lo lanza en parábola desde a hasta la bandeja (el chorro de la ballena)
async function launch(disk, a, b, apex, dur) {
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(-0.5, 0.5), 0));
  const q0 = new THREE.Quaternion();
  const end = b.clone().setY(b.y + 0.0016);
  const spin = rand(5, 8);
  await tween(dur, (e) => {
    disk.position.lerpVectors(a, end, e);
    disk.position.y += 4 * apex * e * (1 - e);
    disk.scale.setScalar(Math.min(1, 0.35 + e * 2.6));
    if (e < 0.8) {
      disk.rotation.set(e * spin, e * 3, 0);
      q0.copy(disk.quaternion);
    } else disk.quaternion.slerpQuaternions(q0, q1, (e - 0.8) / 0.2);
  }, Ease.linear);
  disk.quaternion.copy(q1);
  await tween(0.18, (e) => (disk.position.y = end.y + Math.sin(e * Math.PI) * 0.007), Ease.linear);
  disk.position.copy(end);
  disk.userData.tray = true;
}
// Gira la figura (sobre Y) hasta un ángulo, por el camino corto
function turnTo(f, yaw, dur = 0.3) {
  const a0 = f.root.rotation.y;
  let d = yaw - a0;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return tween(dur, (e) => (f.root.rotation.y = a0 + d * e), Ease.inOut);
}
async function settleHome(f) {
  f.body.rotation.set(0, 0, 0);
  f.body.position.set(0, 0.008, 0);
  f.body.scale.set(1, 1, 1);
  if (f.whale) {
    f.whale.rotation.set(0, 0, 0);
    f.whale.position.set(0, WHALE_Y, 0);
  }
  if (f.twin) {
    f.twin.visible = false;
    f.spinner.visible = true;
    f.spinner.position.set(0, 0.046, 0);
    f.spinner.scale.setScalar(1);
  }
  if (f.left) {
    f.left.rotation.y = 0;
    f.right.rotation.y = 0;
  }
  await turnTo(f, f.homeRot, 0.35);
  f.root.position.copy(f.home);
}

// Haz de luz (cono abierto, aditivo) de "from" a "to"
const beamGeo = new THREE.CylinderGeometry(1, 0.25, 1, 16, 1, true).translate(0, 0.5, 0);
const threadGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0);
function aimBeam(beam, from, to, r1 = 0.008) {
  const d = tmpU.copy(to).sub(from);
  const len = Math.max(d.length(), 1e-4);
  beam.position.copy(from);
  beam.quaternion.setFromUnitVectors(UP, d.normalize());
  beam.scale.set(r1, len, r1);
}
const glowMat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });

// ─────────────────────────── Claude: se mete en el monitor ───────────────────────────
function boxPoints(obj, n) {
  obj.parent.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  return Array.from({ length: n }, () => v3(rand(b.min.x, b.max.x), rand(b.min.y, b.max.y), rand(b.min.z, b.max.z)));
}
// Los píxeles salen de "from" (puntos sueltos), viajan en chorro por la curva y acaban en "to".
// shrink: se encogen al final (entran en la pantalla) · grow: crecen al principio (salen de ella)
async function pixelStream(path, dur, from, to, { shrink = false, grow = false } = {}) {
  const c = curve(path);
  const start = c.getPoint(0);
  const end = c.getPoint(1);
  const lag = 0.38;
  const jit = Array.from({ length: PIX }, () => v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.016));
  const spin = Array.from({ length: PIX }, () => v3(rand(-9, 9), rand(-9, 9), rand(-9, 9)));
  const px = fx.pixels;
  const d = fx.dummy;
  px.count = PIX;
  await tween(dur, (e) => {
    for (let i = 0; i < PIX; i++) {
      const k = THREE.MathUtils.clamp((e - (i / PIX) * lag) / (1 - lag), 0, 1);
      const u = Ease.inOut(k);
      c.getPointAt(u, d.position);
      d.position.addScaledVector(jit[i], Math.sin(u * Math.PI));
      // al principio se separan de la figura; al final se juntan en su sitio
      const a = 1 - THREE.MathUtils.smoothstep(u, 0, 0.18);
      const b = THREE.MathUtils.smoothstep(u, 0.82, 1);
      if (from) d.position.add(tmpV.copy(from[i]).sub(start).multiplyScalar(a));
      if (to) d.position.add(tmpV.copy(to[i]).sub(end).multiplyScalar(b));
      d.rotation.set(spin[i].x * u, spin[i].y * u, spin[i].z * u);
      let sc = 1;
      if (k <= 0) sc = from ? 1 : 0;
      else if (k >= 1) sc = to ? 1 : 0;
      if (shrink) sc *= 1 - THREE.MathUtils.smoothstep(u, 0.75, 1);
      if (grow) sc *= THREE.MathUtils.smoothstep(u, 0, 0.22);
      d.scale.setScalar(Math.max(sc, 0.0001));
      d.updateMatrix();
      px.setMatrixAt(i, d.matrix);
    }
    px.instanceMatrix.needsUpdate = true;
  }, Ease.linear);
}
async function appear(f, on, dur = 0.22) {
  f.root.visible = true;
  await tween(dur, (e) => f.body.scale.setScalar(on ? Math.max(0.001, Ease.outBack(e)) : Math.max(0.001, 1 - e)), Ease.linear);
  if (!on) f.root.visible = false;
}
// un punto de la pantalla del monitor a partir de los píxeles del HTML (880 × 508)
const screenPoint = (px, py) => v3(SCREEN.center.x + (px / OS_W - 0.5) * SCREEN.w, SCREEN.center.y + (0.5 - py / OS_H) * SCREEN.h, SCREEN.center.z + 0.004);
async function claudeMove(f, color, onDrop) {
  const h = f.home;
  // tiembla y se deshace en píxeles, que vuelan hasta la esquina de la pantalla y se cuelan dentro
  await tween(0.4, (e) => (f.body.position.x = Math.sin(e * 60) * 0.0025 * (1 - e)), Ease.linear);
  f.body.position.x = 0;
  const pts0 = boxPoints(f.body, PIX);
  f.root.visible = false;
  const inP = screenPoint(53, 477);
  await pixelStream([h.clone().add(v3(0, 0.03, 0)), [-0.6, T + 0.2, -1.47], [-0.47, T + 0.2, -1.38], [inP.x - 0.03, inP.y + 0.01, inP.z + 0.06], inP], 1.05, pts0, null, { shrink: true });
  fx.pixels.count = 0;
  // dentro del monitor: cruza la pantalla corriendo, coge el disquete y sale por la derecha
  if (hooks.screenRun) await hooks.screenRun({ color });
  else await wait(1.8);
  // sale de la pantalla hecho píxeles y se recompone junto a la bandeja, con el disquete en alto
  const outP = screenPoint(829, 477);
  const at = dropPoint();
  const stand = v3(at.x - 0.095, T, TRAY.z);
  f.root.position.copy(stand);
  f.root.rotation.y = Math.atan2(CHAIR.x - stand.x, CHAIR.z - stand.z);
  f.body.scale.setScalar(1);
  const pts1 = boxPoints(f.body, PIX);
  f.body.scale.setScalar(0.001);
  await pixelStream([outP, [outP.x + 0.025, outP.y - 0.02, outP.z + 0.06], [stand.x + 0.02, T + 0.1, stand.z], [stand.x, T + 0.03, stand.z]], 0.85, null, pts1, { grow: true });
  fx.pixels.count = 0;
  const disk = floppy(color);
  carry(f, disk, [0, 0.075, 0]);
  await appear(f, true, 0.25);
  // lo baja y lo deja a su derecha
  await hop(f, 0.012, 0.2);
  await release(disk, at, 0.3);
  onDrop(disk);
  await hop(f, 0.02, 0.28);
  // y vuelve a casa otra vez en píxeles
  const pts2 = boxPoints(f.body, PIX);
  await appear(f, false, 0.12);
  f.root.position.copy(f.home);
  f.root.rotation.y = f.homeRot;
  f.body.scale.setScalar(1);
  const pts3 = boxPoints(f.body, PIX);
  f.body.scale.setScalar(0.001);
  await pixelStream([stand.clone().add(v3(0, 0.03, 0)), [-0.05, T + 0.05, -1.36], [-0.4, T + 0.06, -1.37], [-0.62, T + 0.2, -1.46], f.home.clone().add(v3(0, 0.03, 0))], 1.05, pts2, pts3);
  fx.pixels.count = 0;
  await appear(f, true, 0.22);
}

// ─────────────────────────── Gemini: las gemelas ───────────────────────────
const C0 = v3(0, 0.046, 0); // centro de la estrella dentro de la figura
const TWIN_COLORS = ['#7aa7ff', '#ff9aa8'];
// coloca a las dos estrellas a ±off (en el mundo) del centro
function twinPose(f, off) {
  f.spinner.position.copy(C0).addScaledVector(off, 1 / S);
  f.twin.position.copy(C0).addScaledVector(off, -1 / S);
}
// vuelo en doble hélice: la figura sigue el camino y las gemelas giran una alrededor de la otra
// (axis 'path': alrededor del camino · 'up': en un círculo horizontal, para llevar algo en medio)
async function helix(f, path, dur, ease, radius, spin, each, axis = 'path') {
  const c = curve(path);
  const n1 = v3();
  const n2 = v3();
  const off = v3();
  let a = 0;
  let prev = 0;
  let last = 0;
  f.root.rotation.y = 0;
  await tween(dur, (e) => {
    c.getPointAt(e, f.root.position);
    if (axis === 'up') {
      n1.set(1, 0, 0);
      n2.set(0, 0, 1);
    } else {
      c.getTangentAt(Math.min(0.999, Math.max(0.001, e)), tmpT);
      n1.crossVectors(tmpT, UP);
      if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0);
      n1.normalize();
      n2.crossVectors(n1, tmpT).normalize();
    }
    a += (e - prev) * dur * spin;
    prev = e;
    const r = typeof radius === 'function' ? radius(e) : radius;
    off.copy(n1).multiplyScalar(Math.cos(a) * r).addScaledVector(n2, Math.sin(a) * r);
    twinPose(f, off);
    f.spinner.rotation.z -= 0.22;
    f.twin.rotation.z += 0.22;
    if (e - last > 0.02) {
      last = e;
      f.spinner.getWorldPosition(tmpV);
      emitSpark(tmpV, TWIN_COLORS[0]);
      f.twin.getWorldPosition(tmpV);
      emitSpark(tmpV, TWIN_COLORS[1]);
    }
    each?.(e);
  }, ease);
}
async function geminiMove(f, color, onDrop) {
  const sp = f.spinner;
  const tw = f.twin;
  const h = f.home;
  const off = v3();
  // coge carrerilla girando sobre sí misma…
  await tween(0.5, (e) => {
    sp.rotation.z -= e * 0.5;
    f.body.position.y = 0.008 + Ease.inOut(e) * 0.025;
  }, Ease.in);
  f.body.position.y = 0.008;
  f.root.position.copy(h).add(v3(0, 0.03, 0));
  f.root.rotation.y = 0;
  // …y se parte en dos: las gemelas
  tw.visible = true;
  tw.rotation.copy(sp.rotation);
  sp.getWorldPosition(tmpV);
  burst(tmpV, [...TWIN_COLORS, '#ffffff'], 14, 0.12);
  await tween(0.35, (e) => {
    const r = 0.03 * Ease.out(e);
    off.set(Math.cos(e * 5) * r, 0, Math.sin(e * 5) * r);
    twinPose(f, off);
    const k = 1 - 0.28 * e;
    sp.scale.setScalar(k);
    tw.scale.setScalar(k);
    sp.rotation.z -= 0.3;
    tw.rotation.z += 0.3;
  }, Ease.linear);
  // salen en doble hélice hacia la ventana
  await helix(f, [f.root.position.clone(), [-0.56, T + 0.22, -1.42], [-0.86, T + 0.62, -1.14], [-1.3, T + 1.15, -0.78]], 1.0, Ease.in, 0.03, 16);
  await wait(0.6);
  // vuelven por la derecha con el disquete en medio, sujeto con dos hilos de luz
  const disk = floppy(color);
  carry(f, disk, [C0.x, C0.y, C0.z], [0.35, 0, 0]);
  const at = dropPoint();
  const thread = glowMat('#c9b6ff');
  const threads = [new THREE.Mesh(threadGeo, thread), new THREE.Mesh(threadGeo, thread)];
  threads.forEach((m) => {
    m.renderOrder = 2;
    sceneRef.add(m);
  });
  f.cleanup = () => threads.forEach((m) => sceneRef.remove(m));
  const drawThreads = () => {
    disk.getWorldPosition(tmpT);
    f.spinner.getWorldPosition(tmpV);
    aimBeam(threads[0], tmpV, tmpT, 0.0016);
    f.twin.getWorldPosition(tmpV);
    aimBeam(threads[1], tmpV, tmpT, 0.0016);
  };
  await helix(f, [[1.3, T + 1.1, -0.84], [0.74, T + 0.5, -1.16], [0.46, T + 0.2, -1.32], [at.x, T + 0.06, at.z]], 1.2, Ease.out, 0.048, 9, (e) => {
    disk.rotation.y += 0.04;
    thread.opacity = 0.5 * Math.min(1, e * 4);
    drawThreads();
  }, 'up');
  // frenan, lo sueltan y el disquete cae a la bandeja
  await helix(f, [[at.x, T + 0.06, at.z], [at.x, T + 0.065, at.z]], 0.35, Ease.out, 0.048, 9, (e) => {
    thread.opacity = 0.5 * (1 - e);
    drawThreads();
  }, 'up');
  f.cleanup();
  f.cleanup = null;
  await release(disk, at, 0.3);
  onDrop(disk);
  // vuelven a casa en espiral, cada vez más juntas…
  await helix(f, [[at.x, T + 0.065, at.z], [0.05, T + 0.09, -1.34], [-0.2, T + 0.1, -1.36], [-0.42, T + 0.13, -1.39], [-0.5, T + 0.25, -1.5], h.clone().add(v3(0, 0.03, 0))], 1.25, Ease.inOut, (e) => 0.032 * (1 - Ease.in(e)), 14);
  // …y se funden en una con un destello
  tw.visible = false;
  sp.position.copy(C0);
  sp.getWorldPosition(tmpV);
  burst(tmpV, [...TWIN_COLORS, '#ffffff'], 16, 0.14);
  const y0 = f.root.position.y;
  await tween(0.4, (e) => {
    sp.scale.setScalar(0.72 + 0.28 * Ease.outBack(e));
    sp.rotation.z *= 1 - e * 0.5;
    f.root.position.y = y0 + (h.y - y0) * Ease.inOut(e);
  }, Ease.linear);
  sp.rotation.z = 0;
}

// ─────────────────────────── ChatGPT: rueda y gira como una moneda ───────────────────────────
const yawRoll = (d) => Math.atan2(-d.z, d.x); // el +X local mira hacia donde rueda
async function roll(f, path, dur, ease, groundY, each) {
  const c = curve(path);
  const len = c.getLength();
  const R = f.radius * S;
  const sink = 0.054 * S - R; // el centro de la rueda queda a R del suelo
  let prevU = 0;
  await tween(dur, (e) => {
    c.getPointAt(e, tmpV);
    f.root.position.set(tmpV.x, (groundY ?? tmpV.y) - sink, tmpV.z);
    c.getTangentAt(Math.min(0.999, Math.max(0.001, e)), tmpT);
    f.root.rotation.y = yawRoll(tmpT);
    f.wheel.rotation.z -= ((e - prevU) * len) / R;
    prevU = e;
    each?.(e);
  }, ease);
}
async function chatgptMove(f, color, onDrop) {
  const h = f.home;
  const riser = h.y; // la balda de atrás del soporte
  // se pone de canto y baja del soporte rodando por la derecha
  await turnTo(f, yawRoll(v3(1, 0, 0)), 0.3);
  const R = f.radius * S;
  const sink = 0.054 * S - R;
  await tween(0.3, (e) => {
    f.root.position.set(h.x + 0.045 * e, riser - sink * e + Math.sin(e * Math.PI) * 0.025, h.z);
    f.wheel.rotation.z -= 0.08;
  }, Ease.inOut);
  await roll(f, [[h.x + 0.045, riser, h.z], [STAND.x + 0.12, riser, h.z], [STAND.x + 0.165, riser, h.z]], 0.3, Ease.in, riser);
  // cae a la mesa con un bote
  const x0 = f.root.position.x;
  await tween(0.32, (e) => {
    f.root.position.x = x0 + e * 0.05;
    f.root.position.y = riser - sink + (T - riser) * e * e + Math.sin(e * Math.PI) * 0.012;
    f.wheel.rotation.z -= (0.05 * 0.06) / R;
  }, Ease.linear);
  await tween(0.16, (e) => (f.root.position.y = T - sink + Math.sin(e * Math.PI) * 0.01), Ease.linear);
  // rueda por debajo del monitor y sale por la derecha de la mesa
  const p0 = f.root.position.clone().setY(T);
  await roll(f, [p0, [-0.3, T, -1.5], [-0.12, T, -1.37], [0.2, T, -1.35], [0.55, T, -1.24], [1.05, T, -1.12]], 2.3, Ease.inOut, T);
  await wait(0.6);
  // vuelve rodando con el disquete de tapacubos
  const disk = floppy(color);
  carry(f, disk, [0, 0.046, -0.012], [-Math.PI / 2, 0, 0], 0.75); // en la cara que mira a la silla al volver
  const at = dropPoint();
  await roll(f, [[1.05, T, -1.12], [0.6, T, -1.26], [at.x + 0.09, T, at.z + 0.012]], 1.4, Ease.out, T);
  // frena girando como una moneda (un disco de Euler): se va tumbando y gira cada vez más deprisa;
  // a media vuelta el disquete sale disparado a la bandeja
  const yaw0 = f.root.rotation.y;
  let prev = 0;
  let ang = 0;
  let dropped = null;
  await tween(1.5, (e) => {
    const dt = (e - prev) * 1.5;
    prev = e;
    ang += (4 + 30 * e * e) * dt;
    const lean = 1.2 * Ease.in(e);
    f.root.rotation.y = yaw0 + ang;
    f.body.rotation.x = lean;
    f.body.position.y = 0.008 + 0.046 * (1 - Math.cos(lean)) * 0.9; // que no se hunda en la mesa al tumbarse
    f.wheel.rotation.z -= dt * 7 * (1 - e);
    if (!dropped && e > 0.3) {
      disk.scale.setScalar(1 / S);
      dropped = release(disk, at, 0.34).then(() => onDrop(disk));
    }
  }, Ease.linear);
  await dropped;
  // y cuando parece que se va a quedar tumbado… se levanta de un salto
  await tween(0.34, (e) => {
    f.body.rotation.x = 1.2 * (1 - Ease.out(e));
    f.body.position.y = 0.008 + 0.046 * (1 - Math.cos(f.body.rotation.x)) * 0.9 + Math.sin(e * Math.PI) * 0.03;
  }, Ease.linear);
  f.body.rotation.x = 0;
  f.body.position.y = 0.008;
  // vuelve rodando al soporte y sube de un salto
  const back = f.root.position.clone().setY(T);
  await roll(f, [back, [0.25, T, -1.335], [-0.12, T, -1.36], [-0.3, T, -1.5], [STAND.x + 0.2, T, -1.6]], 1.7, Ease.inOut, T);
  const from = f.root.position.clone();
  await tween(0.45, (e) => {
    f.root.position.lerpVectors(from, v3(h.x, riser - sink, h.z), e);
    f.root.position.y += Math.sin(e * Math.PI) * 0.06;
    f.wheel.rotation.z += 0.22;
  }, Ease.inOut);
  // vuelve a mirar a la silla (el nudo es simétrico cada sexto de vuelta)
  const z0 = f.wheel.rotation.z;
  const z1 = Math.round(z0 / (Math.PI / 3)) * (Math.PI / 3);
  await Promise.all([
    tween(0.3, (e) => (f.wheel.rotation.z = z0 + (z1 - z0) * e), Ease.out),
    tween(0.3, (e) => (f.root.position.y = riser - sink + sink * e), Ease.out),
  ]);
  f.wheel.rotation.z = 0;
}

// ─────────────────────────── DeepSeek: la mesa es agua ───────────────────────────
const yawSwim = (d) => Math.atan2(d.z, -d.x); // la ballena mira hacia -X local
const whaleLift = (0.008 + WHALE_Y) * S; // de la raíz de la figura al centro de la ballena
// coloca el centro de la ballena en c, mirando hacia d, con el morro levantado "pitch"
function placeWhale(f, c, d, pitch = 0, rollA = 0) {
  f.root.position.set(c.x, c.y - whaleLift, c.z);
  if (d && d.x * d.x + d.z * d.z > 1e-10) f.root.rotation.y = yawSwim(d);
  f.whale.rotation.set(rollA, 0, -pitch);
}
// salto en parábola de a hasta b: el morro sigue a la velocidad y salpica al cruzar el agua
async function whaleLeap(f, a, b, apex, dur) {
  const p = v3();
  const prev = a.clone();
  const d = v3();
  let above = a.y > WATER;
  await tween(dur, (e) => {
    p.lerpVectors(a, b, e);
    p.y += 4 * apex * e * (1 - e);
    d.subVectors(p, prev);
    if (d.lengthSq() > 1e-12) placeWhale(f, p, d, Math.atan2(d.y, Math.hypot(d.x, d.z)));
    prev.copy(p);
    const now = p.y > WATER;
    if (now !== above) {
      above = now;
      if (onDesk(p)) splash(p.x, p.z, 12, 0.9);
    }
  }, Ease.linear);
}
// nada bajo la superficie: depth(e) es la profundidad del centro. Si el lomo va cerca de la
// superficie deja una estela de ondas (y si va muy cerca, asoma)
async function whaleSwim(f, path, dur, depth, ease = Ease.inOut) {
  const c = curve(path);
  const p = v3();
  const prev = v3();
  const d = v3();
  let lastRip = -1;
  let first = true;
  let pitch = -f.whale.rotation.z;
  await tween(dur, (e) => {
    c.getPointAt(e, p);
    p.y = WATER + depth(e);
    if (!first) {
      d.subVectors(p, prev);
      const want = THREE.MathUtils.clamp(Math.atan2(d.y, Math.max(Math.hypot(d.x, d.z), 0.004)) * 0.7, -0.4, 0.4);
      pitch += (want - pitch) * 0.15;
      if (d.lengthSq() > 1e-12) placeWhale(f, p, d, pitch);
    }
    first = false;
    prev.copy(p);
    if (fx.time - lastRip > 0.075) {
      lastRip = fx.time;
      const top = p.y + 0.024;
      const k = THREE.MathUtils.clamp(1 - (WATER - top) / 0.035, 0, 1);
      if (k > 0) {
        const yaw = f.root.rotation.y;
        ripple(p.x - Math.cos(yaw) * 0.035, p.z + Math.sin(yaw) * 0.035, 0.25 + 0.75 * k);
      }
    }
  }, ease);
}
// el chorro del espiráculo
const spout = (p, dur) => tween(dur, (e) => {
  for (let i = 0; i < 2; i++) emit(fx.drops, v3(p.x + rand(-0.003, 0.003), p.y, p.z + rand(-0.003, 0.003)), i ? '#ffffff' : '#bfe4ff', rand(0.55, 0.85), v3(rand(-0.07, 0.07), rand(0.55, 0.9) * (1 - e * 0.45), rand(-0.07, 0.07)));
}, Ease.linear);
async function deepseekMove(f, color, onDrop) {
  const h = f.home;
  const homeC = v3(h.x, h.y + whaleLift, h.z);
  f.swimSpeed = 11;
  f.swimAmp = 0.0065;
  // coge impulso coleando y se tira de cabeza a la mesa, al lado del soporte
  const D = v3(-0.33, WATER - 0.032, -1.42);
  const a0 = f.root.rotation.y;
  const yaw1 = yawSwim(tmpT.subVectors(D, homeC));
  const dy = Math.atan2(Math.sin(yaw1 - a0), Math.cos(yaw1 - a0));
  await tween(0.45, (e) => {
    placeWhale(f, homeC.clone().setY(homeC.y + Ease.inOut(e) * 0.02), null, -0.15 * e);
    f.root.rotation.y = a0 + dy * Ease.inOut(e);
  }, Ease.linear);
  await whaleLeap(f, homeC.clone().setY(homeC.y + 0.02), D, 0.07, 0.62);
  // nada por debajo de la mesa hacia la derecha: asoma el lomo dos veces y luego se hunde a por el archivo
  const hump = (e) => (e < 0.72 ? -0.019 - 0.013 * Math.cos((e / 0.72) * Math.PI * 4) : -0.032 - 0.04 * Ease.in((e - 0.72) / 0.28));
  await whaleSwim(f, [D, [-0.2, 0, -1.36], [-0.02, 0, -1.335], [0.16, 0, -1.335], [0.33, 0, -1.3], [0.46, 0, -1.25]], 1.8, hump);
  await wait(0.3);
  // vuelve sin asomar (sólo se ven sus ondas) hasta la bandeja, y se para debajo
  const at = dropPoint();
  const B = v3(at.x - 0.1, 0, at.z + 0.03);
  await whaleSwim(f, [[0.46, 0, -1.25], [0.42, 0, -1.31], [0.3, 0, -1.37], B], 0.85, (e) => -0.03 - 0.03 * THREE.MathUtils.smoothstep(e, 0.6, 1), Ease.out);
  for (let i = 0; i < 3; i++) {
    ripple(B.x, B.z, 0.55);
    await wait(0.12);
  }
  // ¡sale a respirar! medio cuerpo fuera, de cabeza, mirando a la bandeja
  const dir = v3(1, 0, -0.25);
  const up0 = v3(B.x, WATER - 0.06, B.z);
  const up1 = v3(B.x, WATER + 0.014, B.z);
  let out = false;
  await tween(0.42, (e) => {
    tmpV.lerpVectors(up0, up1, Ease.out(e));
    placeWhale(f, tmpV, dir, 1.15 * Ease.out(Math.min(1, e * 1.5)));
    if (!out && e > 0.25) {
      out = true;
      splash(B.x, B.z, 16, 1.1);
    }
  }, Ease.linear);
  // el chorro sale por el espiráculo y lanza el disquete a la bandeja
  f.whale.updateMatrixWorld(true);
  const bh = f.whale.localToWorld(f.blow.clone());
  const disk = floppy(color);
  disk.position.copy(bh);
  disk.scale.setScalar(0.35);
  sceneRef.add(disk);
  spout(bh, 0.6);
  await launch(disk, bh, at, 0.15, 0.78);
  onDrop(disk);
  // se deja caer de espaldas (¡plof!) y se hunde
  let fell = false;
  await tween(0.5, (e) => {
    tmpV.set(B.x + e * 0.025, WATER + 0.014 - 0.08 * Ease.in(e), B.z);
    placeWhale(f, tmpV, dir, 1.15 - 2.1 * e, e * 1.3);
    if (!fell && e > 0.45) {
      fell = true;
      splash(B.x + 0.015, B.z, 14, 1);
    }
  }, Ease.linear);
  // vuelve nadando por debajo (sólo la estela) y salta a su charca
  const back0 = v3(B.x + 0.025, 0, B.z);
  await whaleSwim(f, [back0, [0.02, 0, -1.335], [-0.18, 0, -1.36], [-0.32, 0, -1.43]], 1.45, (e) => -0.05 + 0.02 * THREE.MathUtils.smoothstep(e, 0, 0.3), Ease.inOut);
  const from = f.whale.getWorldPosition(v3());
  await whaleLeap(f, from, homeC, 0.09, 0.62);
  const r0 = f.whale.rotation.z;
  await tween(0.3, (e) => (f.whale.rotation.z = r0 * (1 - Ease.out(e))), Ease.linear);
  f.swimSpeed = 10;
  f.swimAmp = 0.006;
}

// ─────────────────────────── Perplexity: busca fuentes y las junta ───────────────────────────
const citeTex = [];
function citation(n) {
  if (!citeTex[n]) {
    citeTex[n] = canvasTex(128, 64, (ctx, W, H) => {
      ctx.fillStyle = 'rgba(6, 26, 34, 0.92)';
      ctx.strokeStyle = '#22b8cd';
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(4, 4, W - 8, H - 8, 14);
      else ctx.rect(4, 4, W - 8, H - 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9af5ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      font(ctx, 34, 700, F.mono);
      ctx.fillText(`[${n}]`, W / 2, H / 2 + 2);
    });
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: citeTex[n], transparent: true, depthWrite: false }));
  s.scale.set(0.0001, 0.0001, 1);
  s.renderOrder = 3;
  return s;
}
async function perplexityMove(f, color, onDrop) {
  const head = v3();
  const flap = (k, t) => {
    const a = 0.55 + Math.sin(t * 18) * 0.18 * k;
    f.left.rotation.y = -a;
    f.right.rotation.y = a;
  };
  // se abre como un libro y se le enciende la cabeza
  await tween(0.4, (e) => {
    f.left.rotation.y = -0.55 * Ease.outBack(e);
    f.right.rotation.y = 0.55 * Ease.outBack(e);
    f.headMat.color.set('#7ff3ff').multiplyScalar(0.45 + 1.6 * e);
  }, Ease.linear);
  f.head.getWorldPosition(head);
  const beamMat = glowMat('#22b8cd');
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.renderOrder = 2;
  sceneRef.add(beam);
  const tags = [];
  f.cleanup = () => {
    sceneRef.remove(beam);
    tags.forEach((t) => sceneRef.remove(t.s));
    f.headMat.color.set('#7ff3ff').multiplyScalar(0.45);
  };
  // las citas que ya tiene le dan vueltas alrededor de la cabeza
  let spinA = 0;
  const orbit = (dt) => {
    spinA += dt * 2.2;
    tags.forEach((t, i) => {
      if (!t.orbit) return;
      const a = spinA + (i * Math.PI * 2) / 3;
      t.s.position.set(head.x + Math.cos(a) * 0.065, head.y + 0.035 + Math.sin(a * 2) * 0.008, head.z + Math.sin(a) * 0.065);
    });
  };
  const sources = [v3(-0.32, 1.3, -1.66), v3(0.43, 1.36, -1.62), v3(0.62, 1.12, -1.26)]; // junto a la ventana, sobre el monitor, por el PC
  const aim = head.clone().add(v3(0, 0.12, 0));
  let clock = 0;
  for (let i = 0; i < 3; i++) {
    const target = sources[i];
    const from = aim.clone();
    let prev = 0;
    // el haz barre hasta la fuente
    await tween(0.38, (e) => {
      const dt = (e - prev) * 0.38;
      prev = e;
      clock += dt;
      aim.lerpVectors(from, target, Ease.inOut(e));
      aimBeam(beam, head, aim, 0.012);
      beamMat.opacity = 0.3 * Math.min(1, (i ? 1 : e * 3));
      flap(1, clock);
      orbit(dt);
    }, Ease.linear);
    // aparece la cita [n]…
    const t = { s: citation(i + 1), orbit: false };
    t.s.position.copy(target);
    sceneRef.add(t.s);
    tags.push(t);
    burst(target, ['#7ff3ff', '#ffffff'], 8, 0.09);
    prev = 0;
    await tween(0.24, (e) => {
      const dt = (e - prev) * 0.24;
      prev = e;
      clock += dt;
      const k = Ease.outBack(e);
      t.s.scale.set(0.05 * k, 0.025 * k, 1);
      flap(1, clock);
      orbit(dt);
    }, Ease.linear);
    // …y baja por el haz hasta la figura
    prev = 0;
    const p0 = target.clone();
    await tween(0.45, (e) => {
      const dt = (e - prev) * 0.45;
      prev = e;
      clock += dt;
      const a = spinA + (i * Math.PI * 2) / 3;
      tmpV.set(head.x + Math.cos(a) * 0.065, head.y + 0.035, head.z + Math.sin(a) * 0.065);
      t.s.position.lerpVectors(p0, tmpV, Ease.inOut(e));
      aim.lerpVectors(target, head.clone().add(v3(0, 0.1, 0)), e);
      aimBeam(beam, head, aim, 0.012);
      flap(0.5, clock);
      orbit(dt);
    }, Ease.linear);
    t.orbit = true;
  }
  // junta las tres fuentes en una respuesta: se apiñan encima, destello… y es un disquete
  const M = head.clone().add(v3(0, 0.075, 0));
  const starts = tags.map((t) => t.s.position.clone());
  let prev = 0;
  await tween(0.45, (e) => {
    const dt = (e - prev) * 0.45;
    prev = e;
    clock += dt;
    tags.forEach((t, i) => {
      t.s.position.lerpVectors(starts[i], M, Ease.in(e));
      t.s.scale.set(0.05 * (1 - e * 0.7), 0.025 * (1 - e * 0.7), 1);
    });
    aimBeam(beam, head, M, 0.008);
    beamMat.opacity = 0.3 * (1 - e);
    flap(0.3, clock);
  }, Ease.linear);
  tags.forEach((t) => sceneRef.remove(t.s));
  tags.length = 0;
  burst(M, ['#7ff3ff', '#ffffff', color], 16, 0.12);
  const disk = floppy(color);
  disk.position.copy(M);
  disk.scale.setScalar(0.001);
  sceneRef.add(disk);
  await tween(0.25, (e) => {
    disk.scale.setScalar(Math.max(0.001, Ease.outBack(e)));
    disk.rotation.set(0.4, e * 3, 0);
  }, Ease.linear);
  // y lo lleva con el haz hasta encima de la bandeja
  const at = dropPoint();
  const stop = v3(at.x, T + 0.05, at.z);
  const p0 = M.clone();
  await tween(1.1, (e) => {
    disk.position.lerpVectors(p0, stop, Ease.inOut(e));
    disk.position.y += Math.sin(e * Math.PI) * 0.06;
    disk.rotation.set(0.4, 3 + e * 8, 0);
    aimBeam(beam, head, disk.position, 0.01);
    beamMat.opacity = 0.32;
  }, Ease.linear);
  // el haz se apaga, el disquete cae y el libro se cierra
  const fade = tween(0.3, (e) => (beamMat.opacity = 0.32 * (1 - e)), Ease.out);
  await release(disk, at, 0.26);
  onDrop(disk);
  await fade;
  sceneRef.remove(beam);
  const l0 = f.left.rotation.y;
  await tween(0.35, (e) => {
    f.left.rotation.y = l0 * (1 - Ease.inOut(e));
    f.right.rotation.y = -l0 * (1 - Ease.inOut(e));
    f.headMat.color.set('#7ff3ff').multiplyScalar(2.05 - 1.6 * e);
  }, Ease.linear);
  f.cleanup = null;
}

const MOVES = { claude: claudeMove, gemini: geminiMove, chatgpt: chatgptMove, deepseek: deepseekMove, perplexity: perplexityMove };

export async function fetchAnswer(f, color, onDrop) {
  f.busy = true;
  f.root.visible = true;
  f.root.rotation.y += f.body.rotation.y;
  f.body.rotation.set(0, 0, 0);
  f.body.scale.set(1, 1, 1);
  lightUp(f, true);
  let dropped = false;
  try {
    await MOVES[f.id](f, color, (disk) => {
      dropped = true;
      onDrop(disk);
    });
  } finally {
    f.cleanup?.();
    f.cleanup = null;
    await settleHome(f);
    f.root.visible = true;
    fx.pixels.count = 0;
    lightUp(f, false);
    f.busy = false;
  }
  return dropped;
}
