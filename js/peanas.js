// Encima de la vitrina: un objeto por cada trabajo de data.js → works, cada uno en su peana. La placa pone
// primero el tema (ciberseguridad, Python, Java…), que es lo que se busca, y debajo el nombre.
//
// Para que no se note en los equipos justos, los cuatro comparten dos materiales: uno liso, con el color en
// los vértices, y una sola lámina con todos los dibujos. Así merge.js los junta y se pintan casi de una vez.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, glow, add, group, rbox, cyl, sphere, canvasTex, extrude, tube, F, font, fitText, noise, motion } from './lib.js';
import { BOARDS, PAINT, readBoard, solved } from './trabajos.js';

const PW = 0.268; // ancho, alto y fondo de la peana
const PH = 0.07;
const PD = 0.19;
const PITCH = 0.29; // de una a la siguiente

// ───────── lo liso: un color por pieza, el mismo material para todas ─────────
let plain = null;
const tint = new THREE.Color();
function painted(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  tint.set(color);
  for (let i = 0; i < n; i++) tint.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const put = (parent, geo, color, pos, rot) => add(parent, painted(geo, color), plain, pos, rot);

// ───────── los dibujos: todos en una lámina, cada uno en su recorte [x, y, ancho, alto] ─────────
const AW = 2048;
const AH = 1024;
const CUT = {
  plate: (i) => [0, i * 240, 1024, 232],
  front: [1040, 0, 640, 432],
  grid: [1688, 0, 352, 352],
  tag: [1688, 360, 160, 160],
  yes: [1040, 440, 480, 382],
  no: [1528, 528, 480, 382],
};
let sheet = null;
// lleva las coordenadas de una pieza plana (que ocupa de x0,y0 a x1,y1) a su recorte
function cutTo(geo, [x, y, w, h], [x0, y0, x1, y1]) {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (x + ((p.getX(i) - x0) / (x1 - x0)) * w) / AW, 1 - (y + (1 - (p.getY(i) - y0) / (y1 - y0)) * h) / AH);
  return geo;
}
function pic(parent, cut, w, h, pos, rot) {
  const m = add(parent, cutTo(new THREE.PlaneGeometry(w, h), cut, [-w / 2, -h / 2, w / 2, h / 2]), sheet, pos, rot);
  m.castShadow = false;
  return m;
}

const DRAW = {
  plate(ctx, W, H, w) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1d1f2e');
    gr.addColorStop(1, '#12131c');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = w.color;
    ctx.fillRect(0, 0, 22, H);
    // (letra normal: en la de píxel, la C de «Ciberseguridad» parece una O)
    const topic = w.plate ?? w.topic;
    ctx.fillStyle = '#f6f4ff';
    fitText(ctx, topic, W - 84, 120, 600, F.sans);
    ctx.fillText(topic, 54, 118);
    ctx.fillStyle = '#b9bddb';
    fitText(ctx, w.name, W - 84, 74, 400, F.sans);
    ctx.fillText(w.name, 56, 202);
  },
  // el frontal del servidor del laboratorio: su nombre, los discos y los dos puertos del panel
  front(ctx, W, H) {
    ctx.fillStyle = '#12141d';
    ctx.fillRect(0, 0, W, H);
    const uh = H / 4;
    for (let u = 0; u < 4; u++) {
      const y = u * uh;
      const gr = ctx.createLinearGradient(0, y, 0, y + uh);
      gr.addColorStop(0, '#30354a');
      gr.addColorStop(1, '#1e2230');
      ctx.fillStyle = gr;
      ctx.fillRect(6, y + 6, W - 12, uh - 10);
      if (u === 0) {
        ctx.fillStyle = '#c9c6b8';
        ctx.fillRect(96, y + 24, 330, 62);
        ctx.fillStyle = '#1b1822';
        font(ctx, 44, 600, F.mono);
        ctx.fillText('cwp-victim', 118, y + 70);
      } else if (u === 3) {
        [['2030', 104], ['2031', 324]].forEach(([p, x]) => {
          ctx.fillStyle = '#06070b';
          ctx.fillRect(x, y + 22, 66, 62);
          ctx.strokeStyle = '#ff6b5e';
          ctx.lineWidth = 6;
          ctx.strokeRect(x, y + 22, 66, 62);
          ctx.fillStyle = '#c9cde2';
          font(ctx, 40, 600, F.mono);
          ctx.fillText(p, x + 82, y + 67);
        });
      } else {
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = '#0f121a';
          ctx.fillRect(96 + k * 88, y + 20, 78, uh - 40);
          ctx.fillStyle = '#3b4056';
          for (let l = 0; l < 4; l++) ctx.fillRect(106 + k * 88, y + 30 + l * 14, 58, 5);
        }
      }
    }
    noise(ctx, W, H, 3000, 17, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05, 1.4);
  },
  grid(ctx, W) {
    ctx.fillStyle = '#1a1f38';
    ctx.fillRect(0, 0, W, W);
    ctx.strokeStyle = '#323a66';
    ctx.lineWidth = 4;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo((i * W) / 6, 0);
      ctx.lineTo((i * W) / 6, W);
      ctx.moveTo(0, (i * W) / 6);
      ctx.lineTo(W, (i * W) / 6);
      ctx.stroke();
    }
    // la casilla de salida, a la derecha de la tercera fila
    ctx.fillStyle = 'rgba(255,75,75,0.32)';
    ctx.fillRect((5 * W) / 6, (2 * W) / 6, W / 6, W / 6);
  },
  tag(ctx, W) {
    ctx.fillStyle = '#d8d0c0';
    ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = '#b52c64';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 132, 600, F.sans);
    ctx.fillText('?', W / 2, W / 2 + 7);
  },
  word(ctx, W, H, [text, paper, ink]) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 205, 600, F.sans);
    ctx.fillText(text, W / 2, H * 0.41);
  },
};
function drawSheet(works) {
  return canvasTex(AW, AH, (ctx) => {
    const into = ([x, y, w, h], draw, arg) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.translate(x, y);
      draw(ctx, w, h, arg);
      ctx.restore();
    };
    works.forEach((w, i) => into(CUT.plate(i), DRAW.plate, w));
    into(CUT.front, DRAW.front);
    into(CUT.grid, DRAW.grid);
    into(CUT.tag, DRAW.tag);
    into(CUT.yes, DRAW.word, ['sí', '#d99d33', '#221604']);
    into(CUT.no, DRAW.word, ['no', '#bcb9da', '#17152e']);
  });
}

// CVE-2022-44877: el servidor del laboratorio, con el candado abierto. Se cierra (y las luces pasan a verde)
// al aplicar las cuatro medidas en su ficha
function server(g, ticks) {
  const RED = new THREE.Color('#ff5a4a');
  const GREEN = new THREE.Color('#5df2a0');
  const S = group(g, [-0.034, 0, -0.012], [0, 0.1, 0]);
  put(S, rbox(0.176, 0.124, 0.125, 0.004, 1), '#30354a', [0, 0.062, 0]);
  pic(S, CUT.front, 0.168, 0.1135, [0, 0.062, 0.0632]);
  const led = glow('#ff5a4a', 1);
  for (let u = 0; u < 4; u++) add(S, sphere(0.0036, 8, 6), led, [-0.0715, 0.062 + (1.5 - u) * 0.0284, 0.0636]).castShadow = false;

  // el candado, delante y a la derecha (gira sobre su pata izquierda)
  const L = group(g, [0.084, 0, 0.055], [0, -0.16, 0]);
  const body = mat('#ff6b5e', { emissive: '#ff6b5e', emissiveIntensity: 0.18, roughness: 0.38, metalness: 0.25 });
  add(L, rbox(0.066, 0.054, 0.024, 0.008, 2), body, [0, 0.027, 0]);
  put(L, cyl(0.0062, 0.0062, 0.002, 14), '#1a1016', [0, 0.032, 0.0122], [Math.PI / 2, 0, 0]).castShadow = false;
  put(L, rbox(0.005, 0.014, 0.002, 0.0008, 1), '#1a1016', [0, 0.024, 0.0122]).castShadow = false;
  const R = 0.0195;
  const leg = (x) => cyl(0.0052, 0.0052, 0.024, 10).translate(x, 0.006, 0);
  const arc = put(L, mergeGeometries([new THREE.TorusGeometry(R, 0.0052, 8, 16, Math.PI).translate(R, 0.017, 0), leg(0), leg(R * 2)]), '#c3c7d6', [-R, 0.05, 0]);
  let closed = false;
  let k = 0;
  const pose = () => {
    const e = k * k * (3 - 2 * k);
    arc.rotation.z = 0.62 * (1 - e);
    arc.position.y = 0.05 + 0.013 * (1 - e);
    body.color.lerpColors(RED, GREEN, e);
    body.emissive.copy(body.color);
  };
  pose();
  window.addEventListener('cuarto:cve', () => (closed = true));
  ticks.push((t, dt) => {
    // las luces parpadean en rojo mientras hay agujero; cerrado, se quedan fijas en verde
    led.color.copy(closed ? GREEN : RED);
    if (!closed && !motion.reduced && Math.sin(t * 5.2) < -0.2) led.color.multiplyScalar(0.35);
    if (closed && k < 1) {
      k = motion.reduced ? 1 : Math.min(1, k + dt / 0.6);
      pose();
    }
  });
}

// 0-AiDea: dos bocadillos que se contradicen
function bubbles(g) {
  const W = 0.128;
  const H = 0.082;
  const TAIL = 0.02;
  const r = 0.017;
  const shape = (side) => {
    const s = new THREE.Shape();
    const x = W / 2;
    const y = H / 2;
    s.moveTo(-x + r, -y);
    // la colita, a un lado u otro
    const c = side * (x - 0.034);
    s.lineTo(c - 0.012, -y);
    s.lineTo(c + side * 0.012, -y - TAIL);
    s.lineTo(c + 0.012, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  };
  const one = (cut, color, side, pos, ry) => {
    const b = group(g, pos, [0, ry, 0]);
    put(b, extrude(shape(side), 0.012, 0.0025, 5), color);
    const face = add(b, cutTo(new THREE.ShapeGeometry(shape(side), 5), cut, [-W / 2, -H / 2 - TAIL, W / 2, H / 2]), sheet, [0, 0, 0.0089]);
    face.castShadow = false;
    put(g, cyl(0.0022, 0.0022, pos[1] - H / 2, 6), '#8e92a8', [pos[0], (pos[1] - H / 2) / 2, pos[2]]);
  };
  one(CUT.yes, '#ffc14d', -1, [-0.056, 0.097, -0.02], 0.14);
  one(CUT.no, '#d9d6f5', 1, [0.056, 0.066, 0.04], -0.14);
}

// Rush Hour: el tablero de pie, resolviéndose solo con la solución que da el programa
function jam(g, ticks) {
  const SIZE = 0.138;
  const C = SIZE / 6;
  const cy = SIZE / 2 + 0.006;
  const B = group(g, [-0.012, 0.006, -0.006], [-0.13, 0, 0]);
  put(B, rbox(SIZE + 0.004, SIZE + 0.004, 0.01, 0.002, 1), '#262c4c', [0, cy, 0]);
  pic(B, CUT.grid, SIZE, SIZE, [0, cy, 0.0056]);
  // el marco, con su hueco de salida, y la pata de atrás
  const e = SIZE / 2 + 0.003;
  const bar = (w, h, x, y) => put(B, rbox(w, h, 0.02, 0.002, 1), '#5a63a0', [x, y, 0.004]);
  for (const s of [-1, 1]) bar(SIZE + 0.012, 0.006, 0, cy + s * e);
  bar(0.006, SIZE, -e, cy);
  bar(0.006, 2 * C, e, cy + 2 * C);
  bar(0.006, 3 * C, e, cy - 1.5 * C);
  put(g, rbox(0.09, 0.008, 0.075, 0.003, 1), '#262c4c', [-0.012, 0.004, -0.012]);

  // los coches: una sola malla; al moverse uno, solo se tocan sus vértices
  const board = BOARDS[0];
  const cars = readBoard(board.cells);
  const geos = cars.map((c) => {
    const w = (c.dir ? 1 : c.len) * C - 0.0033;
    const h = (c.dir ? c.len : 1) * C - 0.0033;
    c.cx = -SIZE / 2 + (c.c + (c.dir ? 0.5 : c.len / 2)) * C;
    c.cy = cy + SIZE / 2 - (c.r + (c.dir ? c.len / 2 : 0.5)) * C;
    // (un poco más oscuros que en la ficha: con la luz del cuarto se aclaran)
    return painted(rbox(w, h, 0.013, 0.0042, 2), new THREE.Color(PAINT[c.id]).multiplyScalar(0.62)).translate(c.cx, c.cy, 0.0125);
  });
  const geo = mergeGeometries(geos);
  const pos = geo.attributes.position;
  const home = pos.array.slice();
  let at = 0;
  cars.forEach((c, i) => {
    const n = geos[i].attributes.position.array.length;
    // c0, r0: dónde empieza · x, y: dónde se pinta (en casillas) · s: tamaño
    Object.assign(c, { from: at, to: at + n, c0: c.c, r0: c.r, x: c.c, y: c.r, s: 1 });
    at += n;
  });
  const mesh = add(B, geo, plain);
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.userData.noMerge = true;
  if (motion.reduced) return;
  const place = (c) => {
    const dx = c.cx + (c.x - c.c0) * C;
    const dy = c.cy - (c.y - c.r0) * C;
    const a = pos.array;
    for (let i = c.from; i < c.to; i += 3) {
      a[i] = dx + (home[i] - c.cx) * c.s;
      a[i + 1] = dy + (home[i + 1] - c.cy) * c.s;
      a[i + 2] = home[i + 2] * c.s;
    }
    pos.addUpdateRange(c.from, c.to - c.from);
    pos.needsUpdate = true;
  };
  // cada movimiento de la solución, con una pausa; al final el rojo se va y el tablero se coloca de nuevo
  // (cada coche se encoge donde está y vuelve a salir en su sitio: así no se atraviesan)
  const path = board.bfs.path.split(' ');
  const A = cars.find((c) => c.id === 'A');
  const REST = 2.6; // segundos quieto al empezar
  const MOVE = 0.5;
  const GAP = 0.55;
  let step = -1;
  let t0 = 0;
  let from = null;
  ticks.push((t) => {
    if (!t0) t0 = t + REST;
    const q = (t - t0) / MOVE;
    if (q < 0) return;
    if (!from) {
      // empieza un movimiento: se apunta de dónde sale cada coche y adónde va
      step++;
      from = cars.map((c) => ({ x: c.x, y: c.y }));
      if (step < path.length) {
        const c = cars.find((x) => x.id === path[step][0]);
        const n = +path[step].slice(1);
        if (c.dir) c.r -= n;
        else c.c += n;
      } else if (step === path.length && solved(cars)) A.c += 2;
      else for (const c of cars) Object.assign(c, { c: c.c0, r: c.r0 });
    }
    const p = Math.min(1, q);
    const k = p * p * (3 - 2 * p);
    const leaving = step === path.length;
    const back = step > path.length;
    pos.clearUpdateRanges();
    cars.forEach((c, i) => {
      if (from[i].x === c.c && from[i].y === c.r) return;
      const h = back ? (p < 0.5 ? 0 : 1) : k;
      c.x = from[i].x + (c.c - from[i].x) * h;
      c.y = from[i].y + (c.r - from[i].y) * h;
      if (back) c.s = Math.max(0.001, p < 0.5 ? (c === A ? 0 : 1 - 2 * p) : 2 * p - 1);
      else if (leaving && c === A) c.s = Math.max(0.001, 1 - k);
      place(c);
    });
    if (p < 1) return;
    from = null;
    t0 = t + (back ? REST : leaving ? 1.6 : GAP);
    if (back) step = -1;
  });
}

// Amigo invisible: un regalo sin remitente
function gift(g) {
  const cream = '#fff1dc';
  const G = group(g, [0, 0, 0], [0, 0.42, 0]);
  put(G, rbox(0.104, 0.084, 0.104, 0.004, 1), '#ff7fb0', [0, 0.042, 0]);
  put(G, rbox(0.115, 0.025, 0.115, 0.004, 1), '#ff94bf', [0, 0.0955, 0]);
  for (const r of [0, Math.PI / 2]) {
    put(G, rbox(0.02, 0.084, 0.1055, 0.001, 1), cream, [0, 0.042, 0], [0, r, 0]);
    put(G, rbox(0.021, 0.0258, 0.1165, 0.001, 1), cream, [0, 0.0957, 0], [0, r, 0]);
  }
  // el lazo
  for (const s of [-1, 1]) {
    put(G, tube([[0, 0.112, 0], [s * 0.018, 0.131, 0.006], [s * 0.037, 0.13, 0.002], [s * 0.035, 0.115, -0.004], [s * 0.014, 0.111, 0]], 0.0042, 18, 6, true), cream);
    put(G, tube([[0, 0.112, 0.002], [s * 0.014, 0.112, 0.022], [s * 0.026, 0.109, 0.036]], 0.0038, 8, 6), cream);
  }
  put(G, sphere(0.0085, 12, 8), cream, [0, 0.114, 0]);
  // la etiqueta: de quién viene, no se sabe
  const T = group(g, [-0.012, 0.043, 0.0765], [-0.06, 0.02, 0.12]);
  put(T, rbox(0.05, 0.05, 0.002, 0.0008, 1), '#e8dcc6');
  pic(T, CUT.tag, 0.047, 0.047, [0, 0, 0.0014]);
  put(g, tube([[-0.014, 0.068, 0.0745], [-0.012, 0.092, 0.0765], [-0.004, 0.112, 0.045], [0, 0.114, 0.004]], 0.0011, 14, 4), cream);
}

const THINGS = { server, bubbles, jam, gift };

// wall: la pared de la vitrina · x0: el centro de la primera peana · y, z: dónde se apoyan
export function buildWorks(wall, cv, items, ticks, { x0, y, z }) {
  const works = (cv.works ?? []).slice(0, 4);
  if (!works.length) return;
  plain = mat('#ffffff', { vertexColors: true, roughness: 0.46, metalness: 0.08 });
  const tex = drawSheet(works);
  sheet = mat('#ffffff', { map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.42, roughness: 0.55 });
  works.forEach((w, i) => {
    const root = group(wall, [x0 + i * PITCH, y, z]);
    put(root, rbox(PW, PH, PD, 0.005, 1), '#1b1c26', [0, PH / 2, 0]);
    pic(root, CUT.plate(i), PW - 0.01, PH - 0.0115, [0, PH / 2, PD / 2 + 0.0006]);
    // el filo de arriba, del color del trabajo
    put(root, rbox(PW - 0.004, 0.0032, PD - 0.004, 0.001, 1), w.color, [0, PH, 0]).castShadow = false;
    THINGS[w.thing]?.(group(root, [0, PH + 0.0016, 0]), ticks);
    // (sin halo: ya tienen su placa encendida y su destello)
    items.push({ key: `work:${w.id}`, root, label: `${w.name} · ${w.short} · pruébalo`, halo: false });
  });
}
