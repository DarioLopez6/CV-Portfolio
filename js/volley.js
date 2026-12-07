// La pista de vóley de la pared: una vitrina en la que mis otros deportes (un balón de baloncesto,
// un patín, una pelota de pádel y una de ping-pong) juegan al vóley solos. Si la abres, el balón es
// tuyo: cada clic cerca de él es un toque, y el marcador cuenta cuántos llevas sin que caiga.
//
// Se ve de lado, como un juego de plataformas, con capas a distinta profundidad (fondo del
// pabellón, vallas, pista, jugadores y marco): al mover el ratón la cámara se desplaza un poco y
// las capas se separan.
import * as THREE from 'three';
import { mat, glow, add, group, rbox, cyl, sphere, canvasTex, noise, F, font, fitText, rng, motion } from './lib.js';

const W = 0.96; // vitrina por fuera
const H = 0.5;
const D = 0.16;
const T = 0.028; // grosor del marco
const SLAB = 0.012; // la pista es una plancha sobre el marco de abajo
const YF = T + SLAB; // suelo de juego (en la vitrina)
const ZM = 0.088; // profundidad a la que se juega
const L = W / 2 - T - 0.004; // media anchura útil
const CEIL = H - T - YF - 0.006;
const G = 1.25; // gravedad de maqueta: lenta, para que se siga bien
const SLOW = 0.62; // todo el vóley a cámara lenta: más tranquilo de ver y más fácil de jugar
const BR = 0.021; // radio del balón
const NET = 0.135; // altura de la red
const RECORD_KEY = 'restory-toques';

// ───────── texturas ─────────
function basketTex() {
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c4602a';
    ctx.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '60,20,5' : '255,170,110'},${(0.08 + r() * 0.12).toFixed(2)})`;
      ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    ctx.strokeStyle = '#1c120c';
    ctx.lineWidth = 3;
    const line = (pts) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    line([[0, h / 2], [w, h / 2]]);
    for (const x of [w / 4, (3 * w) / 4]) line([[x, 0], [x, h]]);
    for (const c of [0, w / 2, w]) {
      for (const s of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const y = (i / 24) * h;
          pts.push([c + s * w * 0.16 * Math.sin((Math.PI * y) / h), y]);
        }
        line(pts);
      }
    }
  });
}
function padelTex() {
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#cfe83d';
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 5000, 9, 'rgba(90,110,0,', 'rgba(255,255,210,', 0.25, 1.2);
    ctx.strokeStyle = '#f4f6ea';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const x = (i / 64) * w;
      const y = h / 2 + h * 0.27 * Math.sin((x / w) * Math.PI * 4);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  });
}
function volleyTex() {
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#ffd23f', '#f4f1e8', '#2a62c9', '#f4f1e8'];
    for (let k = -3; k <= 3; k++) {
      ctx.fillStyle = cols[(k + 8) % 4];
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const x = (i / 48) * w;
        ctx.lineTo(x, h / 2 + k * h * 0.15 + Math.sin((x / w) * Math.PI * 2) * h * 0.1);
      }
      for (let i = 48; i >= 0; i--) {
        const x = (i / 48) * w;
        ctx.lineTo(x, h / 2 + (k + 0.5) * h * 0.15 + Math.sin((x / w) * Math.PI * 2) * h * 0.1);
      }
      ctx.fill();
    }
    noise(ctx, w, h, 1200, 3, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.06, 1);
  });
}
// el fondo: un pabellón desenfocado (como una foto con poca profundidad de campo)
function hallTex() {
  return canvasTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0e1222');
    g.addColorStop(0.55, '#1b2136');
    g.addColorStop(1, '#262b3c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = rng(12);
    // paneles de la pared del fondo
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let x = 0; x < w; x += 64) ctx.fillRect(x, 60, 2, 210);
    // focos del techo, muy desenfocados
    ctx.save();
    ctx.filter = 'blur(10px)';
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 170;
      const gr = ctx.createRadialGradient(x, 26, 0, x, 26, 90);
      gr.addColorStop(0, 'rgba(255,236,200,0.55)');
      gr.addColorStop(1, 'rgba(255,236,200,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - 90, 0, 180, 120);
      ctx.fillStyle = 'rgba(255,246,228,0.9)';
      ctx.fillRect(x - 34, 16, 68, 12);
    }
    ctx.restore();
    // pancarta de la universidad
    ctx.save();
    ctx.filter = 'blur(1.2px)';
    ctx.fillStyle = '#8f1d2c';
    ctx.fillRect(330, 118, 364, 58);
    ctx.fillStyle = '#f3e7d3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 38, 700, F.sans);
    ctx.fillText('VOLEIBOL · UCLM', w / 2, 148);
    ctx.restore();
    // grada con público, desenfocada
    ctx.save();
    ctx.filter = 'blur(3.4px)';
    ctx.globalAlpha = 0.55;
    for (let row = 0; row < 5; row++) {
      const y = 262 + row * 36;
      ctx.fillStyle = row % 2 ? '#2b3147' : '#303751';
      ctx.fillRect(0, y + 14, w, 22);
      for (let x = 8 + (row % 2) * 14; x < w; x += 26 + r() * 10) {
        if (r() < 0.18) continue;
        const c = ['#6a4c45', '#3d4f74', '#8b7a5c', '#4d5d4a', '#7d3b3b', '#c9b48a', '#2c3550'][Math.floor(r() * 7)];
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x, y + 18, 10, 13, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = ['#d9b38c', '#a9785a', '#7a5238', '#e3c29f'][Math.floor(r() * 4)];
        ctx.beginPath();
        ctx.arc(x, y + 3, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // viñeta y grano
    const v = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h * 0.45, w * 0.62);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 9000, 5, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.06, 1.4);
  });
}
// las vallas de publicidad que rodean la pista
function boardsTex() {
  return canvasTex(1024, 40, (ctx, w, h) => {
    const segs = [['UCLM', '#173a7a'], ['ESI · CIUDAD REAL', '#f4f1e8'], ['VOLEIBOL', '#c2452d'], ['CEU', '#173a7a'], ['DEPORTE UCLM', '#f4f1e8'], ['¡VAMOS!', '#c2452d']];
    const sw = w / segs.length;
    segs.forEach(([txt, bg], i) => {
      ctx.fillStyle = bg;
      ctx.fillRect(i * sw, 0, sw - 2, h);
      ctx.fillStyle = bg === '#f4f1e8' ? '#173a7a' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText(ctx, txt, sw - 20, 24, 700, F.sans);
      ctx.fillText(txt, i * sw + sw / 2, h / 2 + 1);
    });
  });
}
function woodTex() {
  return canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#3b2a1f';
    ctx.fillRect(0, 0, w, h);
    const r = rng(4);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(${r() > 0.5 ? '20,12,6' : '110,78,52'},${(0.15 + r() * 0.2).toFixed(2)})`;
      ctx.lineWidth = 0.6 + r() * 1.4;
      ctx.beginPath();
      const y = r() * h;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y + (r() - 0.5) * 6);
      ctx.stroke();
    }
  });
}
const shadowTex = () =>
  canvasTex(64, 64, (ctx, w, h) => {
    const gr = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.3)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  });

// ───────── jugadores ─────────
const KINDS = {
  basket: { r: 0.03, top: 0.06, speed: 0.42, bob: [0.011, 2.1] },
  skate: { r: 0.036, top: 0.064, speed: 0.6, bob: [0, 0] },
  padel: { r: 0.022, top: 0.044, speed: 0.52, bob: [0.009, 2.9] },
  pingpong: { r: 0.0175, top: 0.035, speed: 0.62, bob: [0.007, 4] },
};
function buildPlayer(parent, kind) {
  const k = KINDS[kind];
  const root = group(parent);
  const body = group(root);
  let wheels = [];
  if (kind === 'skate') {
    // patín de cuatro ruedas: bota, plancha, ruedas y freno
    const boot = mat('#efe9df', { roughness: 0.55 });
    add(body, rbox(0.066, 0.026, 0.03, 0.011), boot, [0.004, 0.027, 0]);
    add(body, rbox(0.032, 0.05, 0.03, 0.012), boot, [-0.017, 0.045, 0]);
    add(body, rbox(0.036, 0.007, 0.032, 0.003), mat('#c8494f', { roughness: 0.5 }), [-0.017, 0.07, 0]);
    for (let i = 0; i < 4; i++) add(body, rbox(0.002, 0.012, 0.024, 0.001), mat('#c8494f'), [0.016 - i * 0.008, 0.039, 0], [0, 0, -0.5]);
    add(body, rbox(0.074, 0.005, 0.022, 0.002), mat('#9aa0a8', { metalness: 0.7, roughness: 0.35 }), [0.002, 0.012, 0]);
    add(body, cyl(0.006, 0.007, 0.01, 12), mat('#e06aa0', { roughness: 0.6 }), [0.041, 0.008, 0], [0, 0, -0.5]);
    const wm = mat('#56d6b8', { roughness: 0.35 });
    wheels = [-0.022, 0.024].flatMap((x) => [-0.012, 0.012].map((z) => add(body, cyl(0.0085, 0.0085, 0.008, 16), wm, [x, 0.0085, z], [Math.PI / 2, 0, 0])));
  } else {
    const m =
      kind === 'basket' ? mat('#ffffff', { map: basketTex(), roughness: 0.7 })
      : kind === 'padel' ? new THREE.MeshPhysicalMaterial({ map: padelTex(), roughness: 0.95, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#f4ffb0') })
      : new THREE.MeshPhysicalMaterial({ color: '#f6f4ee', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 });
    add(body, sphere(k.r, 28, 18), m, [0, k.r, 0]);
  }
  body.traverse((o) => (o.castShadow = false));
  return { kind, k, root, body, wheels, x: 0, hop: 0, hopT: -1, cheer: 0, roll: 0, side: 0, homeX: 0, phase: Math.random() * 6 };
}

// ───────── la vitrina ─────────
export function buildVolley(parent, pos, ticks) {
  const box = group(parent, pos);
  const wood = mat('#ffffff', { map: woodTex(), roughness: 0.55 });
  // marco
  add(box, rbox(W, H, 0.008, 0.003), wood, [0, H / 2, 0.004]);
  add(box, rbox(W, T, D, 0.006), wood, [0, T / 2, D / 2]);
  add(box, rbox(W, T, D, 0.006), wood, [0, H - T / 2, D / 2]);
  for (const s of [-1, 1]) add(box, rbox(T, H, D, 0.006), wood, [s * (W / 2 - T / 2), H / 2, D / 2]);
  // fondo del pabellón y vallas (capas)
  const iw = W - 2 * T;
  const ih = H - 2 * T;
  add(box, new THREE.PlaneGeometry(iw, ih), new THREE.MeshBasicMaterial({ map: hallTex(), color: new THREE.Color(0.78, 0.78, 0.8) }), [0, H / 2, 0.0086]).castShadow = false;
  const boards = add(box, new THREE.BoxGeometry(iw, 0.03, 0.004), [mat('#151821'), mat('#151821'), mat('#151821'), mat('#151821'), new THREE.MeshStandardMaterial({ map: boardsTex(), roughness: 0.5 }), mat('#151821')], [0, YF + 0.015, 0.028]);
  boards.castShadow = false;
  // la pista: zona libre azul y campo naranja, con sus líneas
  const blue = mat('#2c4f8f', { roughness: 0.4 });
  const orange = mat('#c8652f', { roughness: 0.38 });
  const CW = 0.36; // medio campo
  add(box, new THREE.BoxGeometry(iw, SLAB, D - 0.012), blue, [0, T + SLAB / 2, D / 2 + 0.002]).castShadow = false;
  add(box, new THREE.BoxGeometry(CW * 2, SLAB + 0.0006, D - 0.03), orange, [0, T + SLAB / 2, D / 2 + 0.004]).castShadow = false;
  const line = mat('#ece6d8', { roughness: 0.5 });
  for (const x of [-CW, -0.12, 0, 0.12, CW]) add(box, new THREE.BoxGeometry(0.004, 0.0008, D - 0.03), line, [x, YF + 0.0004, D / 2 + 0.004]).castShadow = false;
  for (const z of [0.025, D - 0.017]) add(box, new THREE.BoxGeometry(CW * 2, 0.0008, 0.004), line, [0, YF + 0.0004, z]).castShadow = false;
  // red vista de lado: postes, cinta, antenas y la malla (casi de canto)
  const metal = mat('#aeb4bf', { metalness: 0.75, roughness: 0.3 });
  for (const z of [0.024, D - 0.02]) {
    add(box, cyl(0.0042, 0.0042, NET + 0.03, 12), metal, [0, YF + (NET + 0.03) / 2, z]).castShadow = false;
    const ant = add(box, cyl(0.0016, 0.0016, 0.07, 8), new THREE.MeshStandardMaterial({ map: canvasTex(8, 64, (ctx, w, h) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#f4f1e8' : '#d0342c'; ctx.fillRect(0, (i * h) / 8, w, h / 8); } }), roughness: 0.5 }), [0.004, YF + NET + 0.033, z]);
    ant.castShadow = false;
  }
  const netTex = canvasTex(128, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(20,20,24,0.95)';
    ctx.lineWidth = 1.4;
    for (let x = 0; x <= w; x += 8) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(0, 0, w, 9);
  });
  const netMesh = add(box, new THREE.PlaneGeometry(D - 0.044, 0.075), new THREE.MeshStandardMaterial({ map: netTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8 }), [0, YF + NET - 0.0375, D / 2 + 0.002], [0, Math.PI / 2, 0]);
  netMesh.castShadow = false;
  // marcador colgado del techo
  const sbc = document.createElement('canvas');
  sbc.width = 320;
  sbc.height = 80;
  const sbTex = new THREE.CanvasTexture(sbc);
  sbTex.colorSpace = THREE.SRGBColorSpace;
  const sb = group(box, [0, H - T - 0.062, 0.03]);
  add(sb, rbox(0.21, 0.058, 0.018, 0.004), mat('#121318', { roughness: 0.4 }));
  add(sb, new THREE.PlaneGeometry(0.194, 0.0485), new THREE.MeshBasicMaterial({ map: sbTex, toneMapped: false, color: new THREE.Color(0.9, 0.9, 0.9) }), [0, 0, 0.0092]).castShadow = false;
  for (const x of [-0.08, 0.08]) add(sb, cyl(0.0008, 0.0008, 0.034, 4), metal, [x, 0.046, 0]).castShadow = false;
  sb.traverse((o) => (o.castShadow = false));
  // tira de luz dentro del marco, arriba y delante (la vitrina está "encendida")
  add(box, new THREE.BoxGeometry(iw - 0.01, 0.005, 0.006), glow('#fff0d6', 1.5), [0, H - T - 0.003, D - 0.014]).castShadow = false;

  // ── jugadores y balón ──
  const court = group(box, [0, YF, ZM]);
  const sMat = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.5 });
  const shadowOn = (size) => {
    const m = add(box, new THREE.PlaneGeometry(1, 1), sMat, [0, 0, 0.0095]);
    m.castShadow = false;
    m.userData.noHalo = true;
    m.scale.set(size * 2.6, size * 1.4, 1);
    return m;
  };
  const players = [
    ['basket', -1, -0.13], ['skate', -1, -0.31],
    ['padel', 1, 0.13], ['pingpong', 1, 0.31],
  ].map(([kind, side, homeX]) => {
    const p = buildPlayer(court, kind);
    p.side = side;
    p.homeX = homeX;
    p.x = homeX;
    p.goal = homeX;
    p.shadow = shadowOn(p.k.r);
    return p;
  });
  const ball = { x: -0.2, y: 0.3, vx: 0, vy: 0, spin: 0 };
  const ballMesh = add(court, sphere(BR, 28, 18), mat('#ffffff', { map: volleyTex(), roughness: 0.45 }), [0, 0, 0]);
  ballMesh.castShadow = false;
  const ballShadow = shadowOn(BR);
  // la "mano" con la que das toques (solo cuando la vitrina está abierta)
  const hand = add(court, new THREE.RingGeometry(0.022, 0.028, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), [0, 0, 0.03]);
  hand.castShadow = false;
  hand.userData.noHalo = true;
  const handState = { x: 0, y: 0, on: false, pulse: 0, hit: false };
  // chispas al dar un toque
  const sparks = [];
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 10; i++) {
    const s = add(court, new THREE.PlaneGeometry(0.004, 0.004), sparkMat.clone(), [0, -1, 0.02]);
    s.castShadow = false;
    s.userData.noHalo = true;
    sparks.push({ m: s, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const burst = (x, y) => {
    sparks.forEach((s, i) => {
      const a = (i / sparks.length) * Math.PI * 2 + Math.random() * 0.4;
      const v = 0.12 + Math.random() * 0.1;
      Object.assign(s, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.05, life: 0.35 + Math.random() * 0.15 });
    });
  };

  // ── marcador ──
  const sim = { mode: 'rally', phase: 'serve', timer: 0, side: -1, last: 0, touches: 0, score: [0, 0], count: 0, best: 0, flash: 0, msg: '' };
  try {
    sim.best = +localStorage.getItem(RECORD_KEY) || 0;
  } catch {
    sim.best = 0;
  }
  let drawn = '';
  function drawBoard() {
    const hint = sim.mode === 'play' && !sim.count && sim.phase !== 'down';
    const key = sim.mode === 'rally' ? `r${sim.score}` : `p${sim.count}|${sim.best}|${sim.msg}|${hint}`;
    if (key === drawn) return;
    drawn = key;
    const ctx = sbc.getContext('2d');
    const w = sbc.width;
    const h = sbc.height;
    ctx.fillStyle = '#07080b';
    ctx.fillRect(0, 0, w, h);
    // LEDs: un punteado muy fino por encima, como un marcador de verdad
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    if (sim.mode === 'rally') {
      font(ctx, 46, 700, F.mono);
      ctx.fillStyle = '#ffb347';
      ctx.fillText(String(sim.score[0]).padStart(2, '0'), w * 0.25, h * 0.56);
      ctx.fillStyle = '#7fd3ff';
      ctx.fillText(String(sim.score[1]).padStart(2, '0'), w * 0.75, h * 0.56);
      ctx.fillStyle = '#585d6e';
      font(ctx, 30, 700, F.mono);
      ctx.fillText(':', w / 2, h * 0.52);
    } else if (sim.msg) {
      font(ctx, 34, 700, F.mono);
      ctx.fillStyle = '#ff6b5e';
      ctx.fillText(sim.msg, w / 2, h * 0.54);
    } else {
      font(ctx, 15, 600, F.mono);
      ctx.fillStyle = '#8a90a3';
      if (hint) {
        // al empezar: qué hay que hacer, bien grande (y el récord, si ya hay uno)
        font(ctx, 27, 700, F.mono);
        ctx.fillStyle = '#ffe08a';
        ctx.fillText('¡TOCA EL BALÓN!', w / 2, h * (sim.best ? 0.38 : 0.54));
        if (sim.best) {
          font(ctx, 17, 600, F.mono);
          ctx.fillStyle = '#9ff0c4';
          ctx.fillText(`RÉCORD ${String(sim.best).padStart(2, '0')}`, w / 2, h * 0.76);
        }
      } else {
        ctx.fillText('TOQUES', w * 0.27, h * 0.24);
        ctx.fillText('RÉCORD', w * 0.75, h * 0.24);
        font(ctx, 40, 700, F.mono);
        ctx.fillStyle = '#ffe08a';
        ctx.fillText(String(sim.count).padStart(2, '0'), w * 0.27, h * 0.64);
        ctx.fillStyle = '#9ff0c4';
        ctx.fillText(String(sim.best).padStart(2, '0'), w * 0.75, h * 0.64);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    sbTex.needsUpdate = true;
  }
  drawBoard();

  // ── física y jugadas ──
  // velocidad para ir de (x0,y0) a (x1,y1) pasando por una altura máxima ya (y sin tocar la red)
  function plan(x0, y0, x1, y1, ya) {
    for (let k = 0; k < 8; k++) {
      const top = Math.min(CEIL - BR - 0.01, Math.max(ya, y0 + 0.03, y1 + 0.03));
      const vy = Math.sqrt(2 * G * (top - y0));
      const T2 = vy / G + Math.sqrt((2 * (top - y1)) / G);
      const vx = (x1 - x0) / T2;
      const crosses = Math.sign(x0) !== Math.sign(x1) && vx !== 0;
      if (!crosses) return { vx, vy };
      const tc = -x0 / vx;
      const yc = y0 + vy * tc - 0.5 * G * tc * tc;
      if (yc > NET + BR + 0.015 || top >= CEIL - BR - 0.011) return { vx, vy };
      ya = top + 0.03;
    }
    return { vx: (x1 - x0) * 0.8, vy: 1 };
  }
  // dónde estará el balón cuando baje hasta la altura y (sin contar rebotes)
  function landX(y) {
    const disc = ball.vy * ball.vy + 2 * G * (ball.y - y);
    if (disc < 0) return null;
    const t = (ball.vy + Math.sqrt(disc)) / G;
    return { x: ball.x + ball.vx * t, t };
  }
  const contactY = (p) => p.k.top + BR + 0.022;
  const sideRange = (p) => (p.side < 0 ? [-L + p.k.r, -p.k.r - 0.012] : [p.k.r + 0.012, L - p.k.r]);
  const clampSide = (p, x) => THREE.MathUtils.clamp(x, ...sideRange(p));
  function startHop(p, h = 0.032, d = 0.3) {
    p.hopT = 0;
    p.hopH = h;
    p.hopD = d;
  }
  function hit(p) {
    if (sim.last !== p.side) sim.touches = 0;
    sim.last = p.side;
    sim.touches++;
    const mate = players.find((q) => q !== p && q.side === p.side);
    const y0 = ball.y;
    let v;
    if (sim.touches === 1 && mate) {
      // recepción: se la deja al compañero
      v = plan(ball.x, y0, mate.x, contactY(mate), y0 + 0.17 + Math.random() * 0.07);
    } else {
      // ataque al otro campo, a veces donde no llegan
      const far = Math.random() < 0.22;
      const tx = -p.side * (far ? 0.39 + Math.random() * 0.04 : 0.06 + Math.random() * 0.3);
      v = plan(ball.x, y0, tx, 0.05, 0.26 + Math.random() * 0.1);
    }
    ball.vx = v.vx;
    ball.vy = v.vy;
    ball.spin = -v.vx * 40;
    p.goal = p.homeX;
  }
  function moveBall(dt) {
    ball.vy -= G * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < -L + BR) {
      ball.x = -L + BR;
      ball.vx = Math.abs(ball.vx) * 0.7;
    }
    if (ball.x > L - BR) {
      ball.x = L - BR;
      ball.vx = -Math.abs(ball.vx) * 0.7;
    }
    if (ball.y > CEIL - BR) {
      ball.y = CEIL - BR;
      ball.vy = -Math.abs(ball.vy) * 0.5;
    }
    // la red: rebota hacia el lado del que venía
    if (Math.abs(ball.x) < BR + 0.004 && ball.y < NET + BR * 0.6) {
      const s = ball.vx > 0 ? -1 : 1;
      ball.x = s * (BR + 0.0045);
      ball.vx = s * Math.max(0.05, Math.abs(ball.vx) * 0.35);
    }
    ball.spin *= 1 - Math.min(1, dt * 0.5);
  }
  function point(winner) {
    sim.score[winner < 0 ? 0 : 1]++;
    if (sim.score[0] >= 25 || sim.score[1] >= 25) sim.score = [0, 0];
    sim.side = winner;
    sim.phase = 'dead';
    sim.timer = 0;
    sim.touches = 0;
    sim.last = 0;
  }
  function serve() {
    const s = players.filter((q) => q.side === sim.side).sort((a, b) => Math.abs(b.homeX) - Math.abs(a.homeX))[0];
    return s;
  }

  function rally(dt) {
    sim.timer += dt;
    if (sim.phase === 'serve') {
      const s = serve();
      s.goal = s.homeX;
      ball.x = s.x;
      ball.y = s.k.top + 0.1 + Math.sin(sim.timer * 6) * 0.004;
      ball.vx = ball.vy = 0;
      if (sim.timer > 1.1) {
        startHop(s);
        const tx = -s.side * (0.12 + Math.random() * 0.24);
        const v = plan(ball.x, ball.y, tx, 0.06, 0.3 + Math.random() * 0.06);
        ball.vx = v.vx;
        ball.vy = v.vy;
        ball.spin = -v.vx * 40;
        sim.last = s.side;
        sim.touches = 2;
        sim.phase = 'fly';
        sim.timer = 0;
      }
      return;
    }
    if (sim.phase === 'dead') {
      moveBall(dt);
      if (ball.y < BR) {
        ball.y = BR;
        ball.vy = Math.abs(ball.vy) * 0.45;
        ball.vx *= 0.7;
      }
      players.forEach((p) => (p.goal = p.homeX));
      if (sim.timer > 1.5) {
        sim.phase = 'serve';
        sim.timer = 0;
      }
      return;
    }
    moveBall(dt);
    // quién va a por ella: el más cercano del campo donde va a caer
    let recv = null;
    if (ball.vy < 0.25) {
      const guess = landX(0.08);
      if (guess) {
        const side = Math.sign(guess.x) || 1;
        const team = players.filter((q) => q.side === side);
        recv = team.sort((a, b) => Math.abs(a.x - guess.x) - Math.abs(b.x - guess.x))[0];
        // el que la tocó último no repite (salvo que esté solo)
        if (sim.last === side && sim.touches >= 2) recv = null;
        if (recv) {
          const at = landX(contactY(recv));
          if (at) {
            recv.goal = clampSide(recv, at.x);
            if (at.t < 0.15 && recv.hopT < 0 && Math.abs(at.x - recv.x) < recv.k.r + BR) startHop(recv);
          }
        }
      }
    }
    for (const p of players) if (p !== recv) p.goal += (p.homeX - p.goal) * Math.min(1, dt * 1.5);
    if (recv && ball.vy < 0 && ball.y - BR <= recv.k.top + recv.hop + 0.006 && Math.abs(ball.x - recv.x) < recv.k.r + BR * 0.9) hit(recv);
    if (ball.y <= BR) {
      ball.y = BR;
      ball.vy = Math.abs(ball.vy) * 0.45;
      point(ball.x < 0 ? 1 : -1);
    }
  }

  function play(dt) {
    sim.timer += dt;
    for (const p of players) p.goal = p.homeX + Math.sign(p.homeX) * 0.1;
    if (sim.phase === 'wait') {
      ball.vx = ball.vy = 0;
      if (sim.timer > 0.9) {
        Object.assign(ball, { x: -0.13 + Math.random() * 0.05, y: 0.06, vx: 0.02, vy: 0.82, spin: -6 });
        sim.phase = 'fly';
        sim.msg = '';
        sim.timer = 0;
      }
      return;
    }
    moveBall(dt);
    if (ball.y <= BR) {
      ball.y = BR;
      ball.vy = Math.abs(ball.vy) * 0.4;
      ball.vx *= 0.6;
      if (sim.phase === 'fly') {
        sim.phase = 'down';
        sim.timer = 0;
        sim.msg = sim.count ? '¡AL SUELO!' : '';
        sim.count = 0;
      }
    }
    if (sim.phase === 'down' && sim.timer > 1.2) {
      sim.phase = 'wait';
      sim.timer = 0;
      ball.y = -1;
    }
  }

  function tapAt(x, y) {
    handState.pulse = 1;
    const d = Math.hypot(ball.x - x, ball.y - y);
    if (sim.phase !== 'fly' || d > 0.085) {
      handState.hit = false;
      return;
    }
    handState.hit = true;
    ball.vy = 0.92 + Math.random() * 0.05;
    let vx = THREE.MathUtils.clamp((ball.x - x) * 4.5, -0.32, 0.32);
    if (ball.x < -L + 0.07) vx = Math.abs(vx) + 0.08;
    if (ball.x > L - 0.07) vx = -Math.abs(vx) - 0.08;
    ball.vx = vx;
    ball.spin = -vx * 50 - 4;
    burst(ball.x, ball.y - BR * 0.6);
    sim.count++;
    if (sim.count === 10) window.dispatchEvent(new CustomEvent('restory:logro', { detail: 'voley' }));
    if (sim.count > sim.best) {
      sim.best = sim.count;
      try {
        localStorage.setItem(RECORD_KEY, String(sim.best));
      } catch {
        /* sin almacenamiento: el récord dura lo que la visita */
      }
    }
    if (sim.count % 5 === 0) players.forEach((p, i) => (p.cheer = 0.6 + i * 0.08));
  }

  // ── por fotograma ──
  const _p = new THREE.Vector3();
  const _inv = new THREE.Matrix4();
  const _ray = new THREE.Ray();
  // del rayo del ratón a la pista (en el plano donde se juega)
  function toCourt(ray) {
    court.updateWorldMatrix(true, false);
    _inv.copy(court.matrixWorld).invert();
    _ray.copy(ray).applyMatrix4(_inv);
    if (Math.abs(_ray.direction.z) < 1e-5) return null;
    const t = -_ray.origin.z / _ray.direction.z;
    if (t < 0) return null;
    _ray.at(t, _p);
    return { x: _p.x, y: _p.y };
  }
  let vt = 0; // el reloj del vóley (va más lento que el del cuarto)
  ticks.push((t, dt) => {
    dt = Math.min(dt, 1 / 30) * SLOW;
    vt += dt;
    if (sim.mode === 'rally') rally(motion.reduced ? dt * 0.6 : dt);
    else play(dt);
    for (const p of players) {
      // andar o rodar hacia donde toca, sin pasarse de su campo
      const goal = clampSide(p, p.goal);
      const step = THREE.MathUtils.clamp(goal - p.x, -p.k.speed * dt, p.k.speed * dt);
      p.x += step;
      p.roll += step;
      if (p.hopT >= 0) {
        p.hopT += dt;
        const q = p.hopT / p.hopD;
        p.hop = q >= 1 ? 0 : p.hopH * 4 * q * (1 - q);
        if (q >= 1) p.hopT = -1;
      } else if (p.cheer > 0) {
        p.cheer -= dt;
        if (p.cheer <= 0.35 && p.cheer + dt > 0.35) startHop(p, 0.026, 0.34);
      }
      let bob = 0;
      let squash = 1;
      if (p.hopT < 0 && p.k.bob[0]) {
        const s = Math.abs(Math.sin(vt * p.k.bob[1] * Math.PI + p.phase));
        bob = s * p.k.bob[0];
        squash = 1 - 0.1 * (1 - Math.min(1, s / 0.22));
      }
      p.root.position.set(p.x, p.hop + bob, 0);
      p.body.scale.set(1 + (1 - squash) * 0.6, squash, 1 + (1 - squash) * 0.6);
      if (p.kind === 'skate') {
        p.body.rotation.z = p.hopT >= 0 ? -0.25 * Math.sin(Math.PI * Math.min(1, p.hopT / p.hopD)) : Math.sin(vt * 2 + p.phase) * 0.03;
        p.wheels.forEach((w) => (w.rotation.y = -p.roll / 0.0085));
      } else {
        p.body.children[0].rotation.z = -p.roll / p.k.r;
      }
      const hgt = p.hop + bob;
      p.shadow.position.set(p.x, YF + p.k.top * 0.5 + hgt - 0.01, 0.0095);
    }
    const visible = ball.y > 0;
    ballMesh.visible = ballShadow.visible = visible;
    ballMesh.position.set(ball.x, ball.y, 0);
    ballMesh.rotation.z += ball.spin * dt;
    ballShadow.position.set(ball.x, YF + ball.y - 0.01, 0.0095);
    // chispas
    for (const s of sparks) {
      if (s.life <= 0) {
        s.m.visible = false;
        continue;
      }
      s.life -= dt;
      s.vy -= 0.6 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.m.visible = true;
      s.m.position.set(s.x, s.y, 0.02);
      s.m.material.opacity = Math.min(1, s.life * 3);
    }
    // mano
    handState.pulse = Math.max(0, handState.pulse - dt * 3.5);
    const show = sim.mode === 'play' && handState.on;
    hand.visible = show || handState.pulse > 0;
    hand.position.set(handState.x, handState.y, 0.03);
    hand.scale.setScalar(1 + handState.pulse * 0.6);
    hand.material.opacity = show ? 0.55 + handState.pulse * 0.4 : handState.pulse * 0.6;
    hand.material.color.set(handState.pulse > 0 && !handState.hit ? '#ff8a7a' : '#ffffff');
    drawBoard();
  });

  // caja invisible para encuadrar la vitrina al acercarse (las chispas escondidas no cuentan)
  const frame = add(box, new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial(), [0, H / 2, D / 2]);
  frame.visible = false;
  frame.castShadow = false;
  frame.userData.noHalo = true;
  frame.raycast = () => {};
  return {
    root: box,
    frame,
    ball: ballMesh,
    // al abrir su ficha, el balón es tuyo
    setOpen(on) {
      sim.mode = on ? 'play' : 'rally';
      if (on) ball.y = -1;
      sim.phase = on ? 'wait' : 'serve';
      sim.timer = on ? 0.6 : 0;
      sim.count = 0;
      sim.msg = '';
      sim.touches = 0;
      sim.last = 0;
      handState.on = false;
      drawBoard();
    },
    // el ratón sobre la pista: mueve la mano; devuelve si está dentro
    aim(ray, inside) {
      const c = inside ? toCourt(ray) : null;
      const over = !!c && Math.abs(c.x) < L && c.y > -0.02 && c.y < CEIL + 0.02;
      handState.on = over;
      if (over) {
        handState.x = c.x;
        handState.y = Math.max(0, c.y);
      }
      return over;
    },
    tap(ray) {
      const c = toCourt(ray);
      if (!c || Math.abs(c.x) > L + 0.03 || c.y < -0.04 || c.y > CEIL + 0.04) return false;
      handState.x = c.x;
      handState.y = Math.max(0, c.y);
      if (sim.mode === 'play') tapAt(c.x, c.y);
      return true;
    },
  };
}
