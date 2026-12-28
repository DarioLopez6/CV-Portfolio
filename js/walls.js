// Las otras tres paredes: vitrina de proyectos (derecha), cama y pósters (detrás)
// y la pared de formación con la hoja de personaje (izquierda).
import * as THREE from 'three';
import { mat, glow, add, group, rbox, cyl, sphere, canvasTex, noise, roundedRect, extrude, tube, lathe, F, font, fitText, rng, motion, gaze, woodTex, barPull } from './lib.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM } from './room.js';
import { catSVG, dogSVG, CAT_COATS, DOG_COATS } from './pets.js';
import { buildVolley } from './volley.js';
import { fur, knitTex, gazePoint, buildCat, buildPoodle, buildGoku, buildCatTree, buildTvCorner, buildLaptop } from './cama.js';
import { GITHUB_ACTIVITY } from './github-activity.js';
import { buildWorks } from './peanas.js';
import { usedIn } from './data.js';

// Textura que se repinta cuando carga una imagen (p. ej. el SVG de Computerror)
function asyncTex(w, h, url, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const ctx = c.getContext('2d');
  draw(ctx, w, h, null);
  if (url) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h, img);
      t.needsUpdate = true;
    };
    img.src = url;
  }
  return t;
}
const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// Placa de cada hueco: el nombre en grande, qué es, y una pastilla que dice que se puede probar
function plaqueTex(p) {
  return canvasTex(1024, 256, (ctx, W, H) => {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1d1f2e');
    gr.addColorStop(1, '#12131c');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    noise(ctx, W, H, 2600, 11, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05, 1.5);
    ctx.fillStyle = p.color;
    ctx.fillRect(0, 0, 14, H);
    ctx.fillStyle = '#f6f4ff';
    fitText(ctx, p.name, W - 330, 98, 600, F.pixel);
    ctx.fillText(p.name, 48, 118);
    ctx.fillStyle = '#aeb2cf';
    const sub = `${p.short} · ${p.year}`;
    fitText(ctx, sub, W - 330, 50, 400, F.sans);
    ctx.fillText(sub, 50, 198);
    // pastilla "probar"
    const bw = 232;
    const bh = 88;
    const bx = W - bw - 34;
    const by = (H - bh) / 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fillStyle = hexA(p.color, 0.18);
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx + 34, by + bh / 2 - 15);
    ctx.lineTo(bx + 58, by + bh / 2);
    ctx.lineTo(bx + 34, by + bh / 2 + 15);
    ctx.fill();
    ctx.textBaseline = 'middle';
    font(ctx, 40, 600, F.pixel);
    ctx.fillText('probar', bx + 70, by + bh / 2 + 2);
  });
}

// Fondo de cada hueco: una lámina retroiluminada con el color y un dibujo de su proyecto
const BACKS = {
  computerror(ctx, W, H, c) {
    // fantasmitas de píxeles, como los de la ilustración
    const ghost = ['.####.', '######', '#.##.#', '######', '######', '#.##.#'];
    const r = rng(21);
    for (let i = 0; i < 9; i++) {
      const gx = r() * (W - 40);
      const gy = r() * (H - 40);
      const s = 3 + Math.floor(r() * 3);
      ctx.fillStyle = hexA(c, 0.1 + r() * 0.1);
      ghost.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && ctx.fillRect(gx + x * s, gy + y * s, s, s)));
    }
  },
  register(ctx, W, H, c) {
    // la rejilla de platos de la carta
    ctx.strokeStyle = hexA(c, 0.13);
    ctx.lineWidth = 2;
    for (let y = 18; y < H; y += 54) for (let x = 14; x < W - 30; x += 62) {
      ctx.beginPath();
      ctx.roundRect(x, y, 50, 42, 8);
      ctx.stroke();
    }
  },
  petraker(ctx, W, H, c) {
    // dos rastros de huellas que cruzan la lámina
    const paw = (x, y, a) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 3, 6, 5, 0, 0, Math.PI * 2);
      for (const [px, py] of [[-6.5, -4], [-2.3, -8], [2.3, -8], [6.5, -4]]) {
        ctx.moveTo(px + 2.3, py);
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    };
    ctx.fillStyle = hexA(c, 0.17);
    for (const [x0, y0, ang, n] of [[-6, 236, -0.62, 10], [96, 268, -0.3, 6]]) {
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const d = i * 30;
        paw(x0 + Math.cos(ang) * d - Math.sin(ang) * side * 8, y0 + Math.sin(ang) * d + Math.cos(ang) * side * 8, ang + Math.PI / 2);
      }
    }
  },
};
function bayBackTex(p) {
  return canvasTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#101119';
    ctx.fillRect(0, 0, W, H);
    BACKS[p.thing]?.(ctx, W, H, p.color);
    const gr = ctx.createRadialGradient(W / 2, H * 0.62, 6, W / 2, H * 0.62, H * 0.78);
    gr.addColorStop(0, hexA(p.color, 0.42));
    gr.addColorStop(1, hexA(p.color, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    // la luz que cae de la tira escondida tras la placa
    const top = ctx.createLinearGradient(0, 0, 0, H * 0.35);
    top.addColorStop(0, 'rgba(255,244,230,0.22)');
    top.addColorStop(1, 'rgba(255,244,230,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, H);
    noise(ctx, W, H, 1800, 4, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05, 1.2);
  });
}

// ═════════════ DERECHA: VITRINA DE PROYECTOS ═════════════
export function buildShowcase(scene, cv, items, ticks) {
  const wall = group(scene, [ROOM.w / 2, 0, 0.25], [0, -Math.PI / 2, 0]);
  wall.updateMatrixWorld(true);
  const projects = cv.projects.slice(0, 5);
  const n = Math.max(3, projects.length); // huecos
  const bw = Math.min(0.48, 1.44 / n); // ancho de cada hueco
  const k = bw / 0.48; // escala de los objetos
  const W = n * bw + 0.04;
  const D = 0.36;
  const y0 = 0.52;
  const OH = 0.46; // alto del hueco
  const FH = (bw - 0.03) / 4 + 0.012; // alto de la placa
  const yB = y0 + 0.03;
  const yF = yB + OH;
  const yT = yF + FH;
  const body = mat('#1b1c26', { roughness: 0.42, metalness: 0.2 });
  const metal = mat('#7d8096', { metalness: 0.75, roughness: 0.32 });

  // aparador bajo, con una puerta por hueco: lacado pizarra (con su grano fino), cada puerta con su panel
  // en relieve y un tirador de barra
  const lacquer = (c, seed) => mat('#ffffff', {
    map: canvasTex(256, 256, (ctx, Wd, Hd) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, Wd, Hd);
      noise(ctx, Wd, Hd, 9000, seed, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05, 1.4);
    }),
    roughness: 0.42,
    metalness: 0.1,
  });
  add(wall, rbox(W + 0.02, 0.05, 0.38, 0.006), mat('#0d0e14', { roughness: 0.8 }), [0, 0.025, 0.2]);
  add(wall, rbox(W + 0.06, 0.47, 0.42, 0.012), lacquer('#42465f', 31), [0, 0.285, 0.21]);
  const door = lacquer('#4b4f6c', 32);
  const panel = lacquer('#3f435e', 33);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * bw;
    add(wall, rbox(bw - 0.012, 0.41, 0.014, 0.005), door, [x, 0.29, 0.425]);
    add(wall, rbox(bw - 0.07, 0.33, 0.006, 0.003), panel, [x, 0.27, 0.4335]);
    barPull(wall, [x, 0.462, 0.432], 0.12, metal);
  }

  // la vitrina: n huecos en fila, cada uno con su lámina, su peana y su placa arriba
  add(wall, rbox(W, 0.03, D, 0.006), body, [0, y0 + 0.015, D / 2]);
  add(wall, rbox(W + 0.02, 0.022, D + 0.02, 0.006), body, [0, yT + 0.011, D / 2]);
  for (const s of [-1, 1]) add(wall, rbox(0.03, yT - y0, D, 0.006), body, [s * (W / 2 - 0.015), (y0 + yT) / 2, D / 2]);
  for (let i = 1; i < n; i++) add(wall, rbox(0.02, OH + FH, D - 0.01, 0.004), body, [(i - n / 2) * bw, (yB + yT) / 2, D / 2]);

  const slots = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * bw;
    const p = projects[i];
    slots.push(x);
    if (!p) continue;
    // lámina del fondo (retroiluminada, muy suave)
    const bt = bayBackTex(p);
    add(wall, new THREE.PlaneGeometry(bw - 0.02, OH + FH), mat('#ffffff', { map: bt, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.3, roughness: 0.9 }), [x, (yB + yT) / 2, 0.006]).castShadow = false;
    // placa con el nombre (el frontal de la vitrina, a la altura de los ojos)
    const pt = plaqueTex(p);
    const plate = group(wall, [x, yF + FH / 2, D - 0.004]);
    add(plate, rbox(bw - 0.012, FH, 0.022, 0.004), body);
    add(plate, new THREE.PlaneGeometry(bw - 0.03, FH - 0.012), mat('#ffffff', { map: pt, emissive: '#ffffff', emissiveMap: pt, emissiveIntensity: 0.42, roughness: 0.5 }), [0, 0, 0.0115]).castShadow = false;
    // peana
    const ped = group(wall, [x, yB, D / 2 + 0.01]);
    add(ped, cyl(0.165 * k, 0.172 * k, 0.022, 48), mat('#15161e', { roughness: 0.3, metalness: 0.5 }), [0, 0.011, 0]);
    add(ped, cyl(0.1735 * k, 0.1735 * k, 0.005, 48, true), mat(p.color, { emissive: p.color, emissiveIntensity: 0.35, roughness: 0.5, side: THREE.DoubleSide }), [0, 0.0155, 0]).castShadow = false;
    // el objeto del proyecto
    const g = group(wall, [x, yB + 0.022, D / 2 + 0.01], [0, 0, 0], [k, k, k]);
    (BUILDERS[p.thing] ?? BUILDERS.computerror)(g, p, ticks);
    // (la vitrina ya tiene su propia luz: sin halo)
    items.push({ key: `project:${p.id}`, root: g, label: `${p.name} · ${p.short} · pruébalo`, halo: 'pool' });
    // (el destello, sobre el objeto: encima de la placa están las peanas de los otros trabajos)
    items.push({ key: `project:${p.id}`, root: plate, label: `${p.name} · ${p.short} · pruébalo`, halo: false, spark: false });
  }

  // un foco del techo ilumina toda la vitrina (más barato que una luz por hueco)
  const showSpot = new THREE.SpotLight('#e6edff', 3.0, 0, 0.5, 0.7, 2);
  showSpot.position.set(0, 2.35, 1.15);
  showSpot.name = 'showSpot';
  wall.add(showSpot);
  showSpot.target.position.set(0, 0.8, 0.2);
  wall.add(showSpot.target);

  // encima: los otros trabajos, cada uno en su peana, y la caja del próximo proyecto
  buildWorks(wall, cv, items, ticks, { x0: -W / 2 + 0.147, y: yT + 0.022, z: 0.2 });
  const box = group(wall, [W / 2 - 0.17, yT + 0.022, 0.2], [0, -0.12, 0]);
  const card = canvasTex(256, 256, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#b48656';
    ctx.fillRect(0, 0, Wd, Hd);
    noise(ctx, Wd, Hd, 3000, 9, 'rgba(60,30,10,', 'rgba(255,230,190,', 0.12, 2);
    ctx.strokeStyle = 'rgba(80,50,20,0.25)';
    for (let x = 6; x < Wd; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, Hd);
      ctx.stroke();
    }
  });
  const cardMat = mat('#ffffff', { map: card, roughness: 0.92 });
  add(box, rbox(0.24, 0.15, 0.18, 0.006), cardMat, [0, 0.075, 0]);
  add(box, new THREE.PlaneGeometry(0.06, 0.181), mat('#c9b48a', { roughness: 0.35, metalness: 0.05 }), [0, 0.1505, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  add(box, new THREE.PlaneGeometry(0.19, 0.07), mat('#ffffff', { map: canvasTex(512, 190, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#efe6cf';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#2a2018';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 62, 400, F.hand);
    ctx.fillText('próximo proyecto…', Wd / 2, Hd / 2 - 18);
    font(ctx, 36, 400, F.hand);
    ctx.fillStyle = '#9a3b2b';
    ctx.fillText('NO ABRIR (aún)', Wd / 2, Hd / 2 + 44);
  }), roughness: 0.9 }), [0, 0.08, 0.0905]).castShadow = false;
  items.push({ key: 'next', root: box, label: 'Próximo proyecto · aún en su caja' });

  // letrero de neón: tubo rosa con su núcleo más claro, sin quemar la imagen
  const neonTex = canvasTex(1024, 256, (ctx, Wd, Hd) => {
    ctx.clearRect(0, 0, Wd, Hd);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    font(ctx, 156, 400, F.hand);
    const txt = 'mis proyectos';
    ctx.shadowColor = 'rgba(255,70,210,0.6)';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth = 13;
    ctx.strokeText(txt, Wd / 2, Hd / 2 + 4);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff9cef';
    ctx.lineWidth = 7;
    ctx.strokeText(txt, Wd / 2, Hd / 2 + 4);
    ctx.strokeStyle = '#ffe1f8';
    ctx.lineWidth = 2.5;
    ctx.strokeText(txt, Wd / 2, Hd / 2 + 4);
  });
  const ny = yT + 0.41; // (deja sitio a los trabajos de encima de la vitrina)
  add(wall, rbox(1.0, 0.27, 0.01, 0.012), new THREE.MeshStandardMaterial({ color: '#c9c3e6', transparent: true, opacity: 0.06, roughness: 0.85 }), [0, ny, 0.02]).castShadow = false;
  for (const x of [-0.46, 0.46]) for (const y of [ny - 0.1, ny + 0.1]) add(wall, cyl(0.007, 0.007, 0.03, 12), mat('#c9ccd6', { metalness: 0.9, roughness: 0.3 }), [x, y, 0.02], [Math.PI / 2, 0, 0]);
  add(wall, new THREE.PlaneGeometry(0.96, 0.24), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, color: new THREE.Color(0.92, 0.78, 0.92), toneMapped: false, depthWrite: false }), [0, ny, 0.03]).castShadow = false;
  const neonLight = new THREE.PointLight('#ff4fd8', 0.24, 1.4, 2);
  neonLight.position.set(0, ny, 0.25);
  neonLight.name = 'neonLight';
  wall.add(neonLight);

  // izquierda: cuadro con la actividad REAL de GitHub (copiada del perfil público; abre el perfil)
  const ghTex = canvasTex(640, 400, (ctx, Wd, Hd) => {
    const A = GITHUB_ACTIVITY;
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const start = new Date(`${A.from}T12:00:00`);
    const dayAt = (i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#e6edf3';
    font(ctx, 40, 600, F.pixel);
    ctx.fillText(`${A.total} contribuciones`, 26, 60);
    ctx.fillStyle = '#7d8590';
    font(ctx, 19, 400, F.mono);
    ctx.fillText('en el último año · git log --graph', 28, 90);
    // el calendario: una columna por semana (de domingo a sábado), como en GitHub
    // (el gris de los días vacíos, un poco más claro que el de GitHub para que se vea la rejilla en el cuarto)
    const greens = ['#252c36', '#0e4429', '#006d32', '#26a641', '#39d353'];
    const x0 = 26;
    const y0 = 132;
    const step = 11.2;
    const cell = 9.4;
    font(ctx, 14, 400, F.mono);
    let lastLabel = -9;
    for (let c = 0; c * 7 < A.levels.length; c++) {
      const m = dayAt(c * 7).getMonth();
      if (c > 0 && m !== dayAt(c * 7 - 7).getMonth() && c - lastLabel > 2) {
        ctx.fillStyle = '#7d8590';
        ctx.fillText(MESES[m].slice(0, 3), x0 + c * step, y0 - 9);
        lastLabel = c;
      }
    }
    for (let i = 0; i < A.levels.length; i++) {
      ctx.fillStyle = greens[+A.levels[i]];
      ctx.beginPath();
      ctx.roundRect(x0 + Math.floor(i / 7) * step, y0 + (i % 7) * step, cell, cell, 2);
      ctx.fill();
    }
    // leyenda y un par de datos sacados de los mismos números
    const yl = y0 + 7 * step + 30;
    ctx.fillStyle = '#7d8590';
    font(ctx, 15, 400, F.mono);
    ctx.fillText('menos', x0, yl);
    greens.forEach((g, i) => {
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x0 + 58 + i * 15, yl - 11, 11, 11, 2);
      ctx.fill();
    });
    ctx.fillStyle = '#7d8590';
    ctx.fillText('más', x0 + 58 + 5 * 15 + 6, yl);
    const months = {};
    let active = 0;
    [...A.counts].forEach((n, i) => {
      if (+n) active++;
      const d = dayAt(i);
      const k = `${d.getFullYear()}-${d.getMonth()}`;
      months[k] = (months[k] ?? 0) + +n;
    });
    const [bestK, bestN] = Object.entries(months).sort((a, b) => b[1] - a[1])[0];
    ctx.fillStyle = '#c9d1d9';
    font(ctx, 19, 400, F.mono);
    ctx.fillText(`${active} días con commits · mejor mes: ${MESES[+bestK.split('-')[1]]} (${bestN})`, x0, yl + 44);
    ctx.fillStyle = '#7d8590';
    font(ctx, 20, 400, F.mono);
    ctx.fillText(`github.com/${A.user}`, x0, yl + 86);
    ctx.fillStyle = '#39d353';
    ctx.fillText('● pincha para abrir mi GitHub', x0, yl + 120);
    ctx.fillStyle = '#6e7681';
    font(ctx, 14, 400, F.mono);
    ctx.textAlign = 'right';
    const up = new Date(`${A.updated}T12:00:00`);
    ctx.fillText(`datos reales · ${up.getDate()} ${MESES[up.getMonth()].slice(0, 3)} ${up.getFullYear()}`, Wd - 22, Hd - 18);
    ctx.textAlign = 'left';
  });
  const ghFrame = group(wall, [-(W / 2 + 0.36), 1.16, 0.012]);
  add(ghFrame, rbox(0.5, 0.33, 0.016, 0.005), mat('#111218', { roughness: 0.4 }));
  add(ghFrame, new THREE.PlaneGeometry(0.47, 0.294), mat('#ffffff', { map: ghTex, emissive: '#ffffff', emissiveMap: ghTex, emissiveIntensity: 0.22, roughness: 0.5 }), [0, 0, 0.0085]);
  items.push({ key: 'github', root: ghFrame, label: `Mi actividad real en GitHub (${GITHUB_ACTIVITY.total} contribuciones en un año) · abrir perfil` });

  // izquierda, bajo el cuadro de GitHub: sansevieria en su maceta de cerámica
  // (en la esquina de la tele tapaba la pantalla al jugar al osu!mania)
  buildSnakePlant(group(wall, [-(W / 2 + 0.38), 0, 0.24], [0, 0.4, 0]));
  return wall;
}

// ───────── los objetos de la vitrina (medidas para un hueco de 48 cm) ─────────

// Fantasmita de vóxeles (los "espíritus digitales" de Computerror)
const GHOST_PX = ['..####..', '.######.', '########', '#ee##ee#', '#ee##ee#', '########', '###mm###', '########', '#.##.##.'];
function voxelGhost(parent, size, color) {
  const g = group(parent);
  const box = new THREE.BoxGeometry(size, size, size);
  const cells = { body: [], dark: [] };
  GHOST_PX.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    cells[ch === '#' ? 'body' : 'dark'].push([(x - 3.5) * size, (GHOST_PX.length - 1 - y) * size, 0]);
  }));
  const mk = (list, m) => {
    const im = new THREE.InstancedMesh(box, m, list.length);
    const o = new THREE.Object3D();
    list.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2]);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.castShadow = true;
    g.add(im);
  };
  mk(cells.body, mat(color, { emissive: color, emissiveIntensity: 0.45, roughness: 0.55 }));
  mk(cells.dark, mat('#1a0f2e', { roughness: 0.6 }));
  return g;
}

// IPOkemon: figura coleccionable de Computerror (mi Pokémon): un CRT poseído, con válvulas,
// teclado, ratones con garras, cables como tentáculos, chispas y sus fantasmitas
function computerror(g, p, ticks) {
  const beige = mat('#d9d3c2', { roughness: 0.62 });
  const beigeDark = mat('#b9b2a0', { roughness: 0.7 });
  const cable = mat('#25232c', { roughness: 0.55 });
  const steel = mat('#b9bcc6', { metalness: 0.8, roughness: 0.3 });
  // la cara: la pantalla de la ilustración original, recortada y enderezada
  const face = asyncTex(512, 384, 'assets/computerror.svg', (ctx, Wd, Hd, img) => {
    ctx.fillStyle = '#3c4744';
    ctx.fillRect(0, 0, Wd, Hd);
    if (!img) return;
    const off = document.createElement('canvas');
    off.width = off.height = 900;
    off.getContext('2d').drawImage(img, 0, 0, 900, 900);
    // esquinas de la pantalla en la ilustración (900 px): arriba-izq, arriba-dcha, abajo-izq
    const TL = [330, 256];
    const TR = [528, 242];
    const BL = [350, 444];
    const ux = TR[0] - TL[0];
    const uy = TR[1] - TL[1];
    const vx = BL[0] - TL[0];
    const vy = BL[1] - TL[1];
    const det = ux * vy - uy * vx;
    const a = (Wd * vy) / det;
    const b = (-Hd * uy) / det;
    const c = (-Wd * vx) / det;
    const d = (Hd * ux) / det;
    ctx.save();
    ctx.setTransform(a, b, c, d, -(a * TL[0] + c * TL[1]), -(b * TL[0] + d * TL[1]));
    ctx.drawImage(off, 0, 0);
    ctx.restore();
    // líneas de barrido del CRT
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < Hd; y += 4) ctx.fillRect(0, y, Wd, 1);
  });
  // caja del ordenador y monitor
  add(g, rbox(0.21, 0.045, 0.16, 0.008), beige, [0, 0.0225, -0.01]);
  add(g, rbox(0.17, 0.004, 0.005, 0.001), beigeDark, [-0.01, 0.03, 0.071]);
  add(g, cyl(0.045, 0.055, 0.014, 32), beigeDark, [0, 0.052, -0.01]);
  const mon = group(g, [0, 0.15, 0], [0.04, -0.12, 0.03]);
  add(mon, rbox(0.23, 0.185, 0.06, 0.014), beige, [0, 0, 0.02]);
  add(mon, rbox(0.18, 0.15, 0.11, 0.035), beige, [0, 0.004, -0.055]);
  add(mon, rbox(0.12, 0.1, 0.05, 0.02), beigeDark, [0, 0.006, -0.11]);
  add(mon, rbox(0.188, 0.144, 0.01, 0.01), mat('#2b2f2e', { roughness: 0.4 }), [0, 0.006, 0.049]);
  add(mon, new THREE.PlaneGeometry(0.176, 0.132), new THREE.MeshStandardMaterial({ map: face, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: 0.55, roughness: 0.25 }), [0, 0.006, 0.0545]).castShadow = false;
  add(mon, sphere(0.005, 12, 8), glow('#e0473a', 0.8), [-0.09, -0.08, 0.052]).castShadow = false;
  add(mon, rbox(0.012, 0.006, 0.004, 0.001), glow('#5fd16a', 0.8), [0.085, -0.08, 0.052]).castShadow = false;
  // manchas de "posesión" en la carcasa
  const stain = mat('#8d8a83', { roughness: 0.85 });
  [[-0.1, 0.07, 0.03, 0.02], [0.095, 0.05, 0.035, 0.015], [-0.06, -0.085, 0.022, 0.012]].forEach(([x, y, w, h]) => add(mon, rbox(w, h, 0.004, 0.002), stain, [x, y, 0.051]));
  // válvulas de vacío encima
  const glass = new THREE.MeshPhysicalMaterial({ color: '#3a3f47', transparent: true, opacity: 0.62, roughness: 0.06, metalness: 0.2, clearcoat: 1, depthWrite: false });
  [[-0.06, -0.04, 0.055, 0.1], [-0.025, -0.06, 0.042, -0.05], [0.03, -0.035, 0.066, 0.06], [0.065, -0.065, 0.05, -0.12]].forEach(([x, z, h, tilt]) => {
    const v = group(mon, [x, 0.08, z], [tilt * 0.6, 0, tilt]);
    add(v, cyl(0.013, 0.015, 0.012, 16), cable, [0, 0.006, 0]);
    add(v, cyl(0.011, 0.011, h, 16, true), glass, [0, 0.012 + h / 2, 0]).castShadow = false;
    add(v, sphere(0.011, 16, 8), glass, [0, 0.012 + h, 0]).castShadow = false;
    add(v, rbox(0.014, h * 0.55, 0.004, 0.001), mat('#7a4424', { metalness: 0.6, roughness: 0.45 }), [0, 0.012 + h * 0.42, 0]);
    add(v, cyl(0.002, 0.002, h * 0.4, 6), glow('#ff8a2a', 0.85), [0, 0.012 + h * 0.42, 0.004]).castShadow = false;
    add(v, rbox(0.003, h * 0.5, 0.001, 0.0005), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.2 }), [-0.006, 0.012 + h * 0.55, 0.0105]).castShadow = false;
  });
  // teclado
  const keys = canvasTex(512, 160, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#bdb6a4';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#e4dfd2';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 18; c++) {
      if (r === 4 && c > 3 && c < 12) continue;
      ctx.fillRect(10 + c * 27.5, 10 + r * 29, 23, 24);
    }
    ctx.fillRect(10 + 4 * 27.5, 10 + 4 * 29, 27.5 * 8 - 4, 24);
  });
  const kb = group(g, [0, 0.012, 0.12], [0.08, 0.05, 0]);
  add(kb, rbox(0.22, 0.016, 0.075, 0.004), beige);
  add(kb, new THREE.PlaneGeometry(0.21, 0.066), mat('#ffffff', { map: keys, roughness: 0.6 }), [0, 0.0085, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  // ratones con garras, colgando de los cables
  for (const s of [-1, 1]) {
    const hand = group(g, [s * 0.175, 0.12 - (s > 0 ? 0.03 : 0), 0.05], [0.5, s * -0.5, s * 0.35]);
    add(hand, sphere(1, 24, 16), beige, [0, 0, 0], [0, 0, 0], [0.026, 0.017, 0.038]);
    add(hand, rbox(0.003, 0.004, 0.012, 0.001), cable, [0, 0.016, 0.018]);
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.012;
      add(hand, tube([[fx, -0.008, 0.028], [fx * 1.3, -0.03, 0.045], [fx * 1.5, -0.058, 0.04], [fx * 1.6, -0.072, 0.026]], 0.0024, 12, 6), steel);
    }
    // cable hasta la espalda del monitor
    add(g, tube([[s * 0.17, 0.12 - (s > 0 ? 0.03 : 0), 0.02], [s * 0.2, 0.17, -0.06], [s * 0.12, 0.2, -0.13], [s * 0.04, 0.16, -0.13]], 0.0035, 30, 6), cable);
  }
  // más cables: tentáculos enredados por detrás
  [[[0.03, 0.12, -0.12], [0.14, 0.06, -0.14], [0.2, 0.12, -0.08], [0.17, 0.26, -0.1], [0.11, 0.3, -0.06]],
    [[-0.03, 0.12, -0.12], [-0.15, 0.08, -0.15], [-0.21, 0.2, -0.1], [-0.15, 0.3, -0.12]],
    [[0, 0.1, -0.12], [0.06, 0.03, -0.16], [-0.08, 0.02, -0.15], [-0.18, 0.04, -0.06]]].forEach((pts) => add(g, tube(pts, 0.003, 40, 6), cable));
  // chispas eléctricas que saltan de vez en cuando
  const sparkMat = new THREE.LineBasicMaterial({ color: '#d9cf3c', transparent: true, opacity: 0.95 });
  const arcs = [[[-0.11, 0.25, -0.02], [-0.16, 0.33, -0.05]], [[0.1, 0.24, -0.03], [0.17, 0.31, -0.02]], [[0.02, 0.3, -0.05], [0.07, 0.37, -0.06]]].map(([a, b]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(8 * 3), 3));
    const line = new THREE.Line(geo, sparkMat);
    line.visible = false;
    g.add(line);
    return { line, a: new THREE.Vector3(...a), b: new THREE.Vector3(...b) };
  });
  // los fantasmitas de píxeles
  const ghosts = [voxelGhost(g, 0.0075, '#6a2fd6'), voxelGhost(g, 0.006, '#5a27b8')];
  let next = 0;
  ticks.push((t) => {
    ghosts[0].position.set(-0.17 + Math.sin(t * 0.7) * 0.01, 0.25 + Math.sin(t * 1.6) * 0.012, 0.02);
    ghosts[1].position.set(0.175 + Math.sin(t * 0.9 + 2) * 0.008, 0.19 + Math.sin(t * 1.9 + 1) * 0.01, 0.08);
    ghosts[0].rotation.y = Math.sin(t * 0.8) * 0.35;
    ghosts[1].rotation.y = Math.sin(t * 0.7 + 1) * 0.35 - 0.2;
    if (t < next) return;
    next = t + 0.08;
    for (const s of arcs) {
      s.line.visible = Math.random() < 0.22;
      if (!s.line.visible) continue;
      const pos = s.line.geometry.attributes.position;
      for (let i = 0; i < 8; i++) {
        const q = i / 7;
        const j = i === 0 || i === 7 ? 0 : 0.012;
        pos.setXYZ(i, s.a.x + (s.b.x - s.a.x) * q + (Math.random() - 0.5) * j * 2, s.a.y + (s.b.y - s.a.y) * q + (Math.random() - 0.5) * j, s.a.z + (s.b.z - s.a.z) * q + (Math.random() - 0.5) * j);
      }
      pos.needsUpdate = true;
    }
  });
}

// TPV Orders: el terminal con la pantalla del pedido, la impresora sacando el tique y el timbre de cocina
function register(g) {
  const ui = canvasTex(512, 340, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#f6f6f8';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 60, Hd);
    ctx.fillStyle = '#ff7a2f';
    ctx.fillRect(14, 30, 32, 32);
    ctx.fillStyle = '#1f1f26';
    font(ctx, 24, 600, F.sans);
    ctx.fillText('TPV Orders', 76, 34);
    ['Entrantes', 'Primeros', 'Segundos'].forEach((t, i) => {
      ctx.fillStyle = i === 1 ? '#ff7a2f' : '#e9e9ee';
      ctx.beginPath();
      ctx.roundRect(76 + i * 104, 58, 96, 28, 14);
      ctx.fill();
      ctx.fillStyle = i === 1 ? '#fff' : '#333';
      font(ctx, 15, 400, F.sans);
      ctx.fillText(t, 88 + i * 104, 77);
    });
    for (let i = 0; i < 4; i++) {
      const x = 76 + (i % 2) * 140;
      const y = 104 + Math.floor(i / 2) * 104;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x, y, 128, 92, 10);
      ctx.fill();
      ctx.fillStyle = ['#e2b04a', '#d9773a', '#8fbf5a', '#c95a4a'][i];
      ctx.beginPath();
      ctx.arc(x + 30, y + 46, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ccc';
      ctx.fillRect(x + 62, y + 34, 52, 8);
      ctx.fillRect(x + 62, y + 50, 34, 8);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(366, 0, 146, Hd);
    ctx.fillStyle = '#1f1f26';
    font(ctx, 18, 600, F.sans);
    ctx.fillText('Pedido Actual', 378, 34);
    ctx.fillStyle = '#ddd';
    for (let i = 0; i < 4; i++) ctx.fillRect(378, 60 + i * 30, 100 - (i % 2) * 30, 9);
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath();
    ctx.roundRect(378, Hd - 56, 122, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    font(ctx, 18, 600, F.sans);
    ctx.fillText('Cobrar', 412, Hd - 30);
  });
  const dark = mat('#22232b', { roughness: 0.4, metalness: 0.4 });
  const T = group(g, [-0.045, 0, -0.01]);
  add(T, cyl(0.06, 0.066, 0.012, 32), dark, [0, 0.006, 0]);
  add(T, rbox(0.04, 0.13, 0.024, 0.008), dark, [0, 0.07, -0.014], [-0.22, 0, 0]);
  const screen = group(T, [0, 0.175, 0.0], [-0.28, 0, 0]);
  add(screen, rbox(0.29, 0.198, 0.014, 0.012), dark);
  add(screen, new THREE.PlaneGeometry(0.268, 0.178), new THREE.MeshBasicMaterial({ map: ui, color: new THREE.Color(0.78, 0.78, 0.78) }), [0, 0, 0.0075]).castShadow = false;
  // impresora de tiques con el tique saliendo y cayendo por delante
  const pr = group(g, [0.16, 0, 0.06], [0, -0.35, 0]);
  add(pr, rbox(0.085, 0.062, 0.105, 0.014), mat('#2c2d36', { roughness: 0.5 }), [0, 0.031, 0]);
  add(pr, rbox(0.07, 0.004, 0.006, 0.001), mat('#0d0d12'), [0, 0.0625, 0.015]);
  add(pr, sphere(0.003, 8, 6), glow('#5df2a0', 0.8), [0.03, 0.05, 0.053]).castShadow = false;
  const receipt = canvasTex(128, 400, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#3a3a40';
    ctx.textAlign = 'center';
    font(ctx, 14, 600, F.mono);
    ctx.fillText('TPV ORDERS', Wd / 2, 26);
    font(ctx, 11, 400, F.mono);
    ctx.fillText('mesa 4 · 21:37', Wd / 2, 44);
    ctx.textAlign = 'left';
    [['2 croquetas', '7,00'], ['1 ensalada', '6,50'], ['1 bravas', '5,50'], ['2 agua', '3,00']].forEach(([a, b], i) => {
      ctx.fillText(a, 8, 76 + i * 20);
      ctx.textAlign = 'right';
      ctx.fillText(b, Wd - 8, 76 + i * 20);
      ctx.textAlign = 'left';
    });
    ctx.fillRect(8, 160, Wd - 16, 1);
    font(ctx, 13, 600, F.mono);
    ctx.fillText('TOTAL', 8, 182);
    ctx.textAlign = 'right';
    ctx.fillText('22,00', Wd - 8, 182);
    for (let x = 12; x < Wd - 12; x += 3) ctx.fillRect(x, 210, (x * 7) % 3 === 0 ? 2 : 1, 34);
  });
  const rg = new THREE.PlaneGeometry(0.05, 0.16, 1, 20);
  const rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const q = 1 - (rp.getY(i) + 0.08) / 0.16; // 0 en la ranura, 1 al final
    const ang = q * 2.6;
    const R = 0.035;
    rp.setY(i, Math.sin(ang) * R - Math.max(0, q - 0.62) * 0.11);
    rp.setZ(i, (1 - Math.cos(ang)) * R * 0.9 + q * 0.01);
  }
  rg.computeVertexNormals();
  add(pr, rg, mat('#ffffff', { map: receipt, roughness: 0.85, side: THREE.DoubleSide }), [0, 0.064, 0.012]).castShadow = true;
  // timbre de cocina
  const bell = group(g, [-0.17, 0, 0.12]);
  const chrome = mat('#e6e8ee', { metalness: 1, roughness: 0.16 });
  add(bell, cyl(0.034, 0.036, 0.01, 32), dark, [0, 0.005, 0]);
  add(bell, lathe([[0.001, 0.034], [0.012, 0.032], [0.022, 0.024], [0.029, 0.012], [0.031, 0.0]], 32), chrome, [0, 0.01, 0]);
  add(bell, cyl(0.003, 0.003, 0.012, 8), chrome, [0, 0.048, 0]);
  add(bell, sphere(0.006, 12, 8), chrome, [0, 0.055, 0]);
}

// isi-petraker: maqueta del mapa con los pines de la app (verdes, naranjas y el azul de la protectora),
// el logo girando encima como un objeto coleccionable y el gato y el perro de la demo en metacrilato
function petraker(g, p, ticks) {
  // el plano de la ciudad, impreso en el tablero
  const mapTex = canvasTex(512, 384, (ctx, W, H) => {
    ctx.fillStyle = '#efe9df';
    ctx.fillRect(0, 0, W, H);
    const r = rng(41);
    // manzanas
    for (let y = -10; y < H; y += 38) for (let x = -14; x < W; x += 46) {
      ctx.fillStyle = r() < 0.12 ? '#cdeccb' : r() < 0.5 ? '#e4dcd0' : '#ddd3c5';
      ctx.fillRect(x + 6 + ((y / 38) % 2) * 9, y + 6, 32 + r() * 6, 26);
    }
    // río
    ctx.strokeStyle = '#a7d0dd';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 70);
    ctx.bezierCurveTo(120, 20, 220, 120, 330, 60);
    ctx.bezierCurveTo(400, 22, 470, 40, 530, 20);
    ctx.stroke();
    // calles y avenidas
    const road = (pts, w, fill = '#ffffff', edge = '#cfc3b3') => {
      for (const [c, lw] of [[edge, w + 4], [fill, w]]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = lw;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    };
    for (let x = 30; x < W; x += 92) road([[x, -10], [x + 30, H + 10]], 5);
    for (let y = 40; y < H; y += 76) road([[-10, y], [W + 10, y - 20]], 5);
    road([[-10, H - 30], [200, 190], [W + 10, 120]], 9, '#fcd6a4', '#d9a77c');
    // la ronda alrededor del centro
    ctx.save();
    ctx.translate(W / 2, H / 2 + 10);
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 96, Math.sin(a) * 74);
    }
    ctx.strokeStyle = '#d9a77c';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = '#fcd6a4';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
    // parque con árboles
    ctx.fillStyle = '#c3ebc1';
    ctx.beginPath();
    ctx.roundRect(300, 230, 110, 70, 14);
    ctx.fill();
    ctx.fillStyle = '#9ed39b';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(312 + r() * 86, 242 + r() * 48, 4 + r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // rosa de los vientos, escala y nombre
    ctx.save();
    ctx.translate(46, H - 48);
    ctx.fillStyle = '#5b6470';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-7, 0);
    ctx.fill();
    ctx.fillStyle = '#e2533f';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, 0);
    ctx.lineTo(-7, 0);
    ctx.fill();
    ctx.fillStyle = '#3f4650';
    ctx.textAlign = 'center';
    font(ctx, 15, 600, F.sans);
    ctx.fillText('N', 0, -30);
    ctx.restore();
    ctx.fillStyle = '#3f4650';
    ctx.fillRect(W - 120, H - 26, 80, 4);
    font(ctx, 13, 600, F.sans);
    ctx.textAlign = 'center';
    ctx.fillText('1 km', W - 80, H - 34);
    ctx.textAlign = 'left';
    font(ctx, 17, 700, F.sans);
    ctx.fillStyle = 'rgba(63,70,80,0.75)';
    ctx.fillText('CIUDAD REAL', 150, 214);
    noise(ctx, W, H, 2500, 5, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05, 1.2);
    // marco del mapa
    ctx.strokeStyle = 'rgba(40,50,60,0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
  });
  const TW = 0.27;
  const TD = 0.19;
  const TOP = 0.03;
  add(g, rbox(TW + 0.012, 0.024, TD + 0.012, 0.008), mat('#1d2130', { roughness: 0.45, metalness: 0.3 }), [0, 0.012, 0]);
  add(g, rbox(TW + 0.016, 0.004, TD + 0.016, 0.002), mat(p.color, { emissive: p.color, emissiveIntensity: 0.25, roughness: 0.5 }), [0, 0.0255, 0]).castShadow = false;
  add(g, new THREE.PlaneGeometry(TW, TD), mat('#ffffff', { map: mapTex, roughness: 0.7 }), [0, TOP - 0.0015, 0], [-Math.PI / 2, 0, 0]).castShadow = false;

  // pines en forma de gota (como los del mapa de la app)
  const pinGeo = lathe([[0.0004, 0], [0.003, 0.007], [0.0062, 0.0145], [0.0092, 0.0225], [0.0112, 0.0295], [0.0118, 0.0345], [0.0112, 0.0395], [0.0092, 0.0435], [0.0058, 0.0465], [0.0004, 0.0478]], 28);
  const dot = new THREE.SphereGeometry(0.0052, 16, 10);
  const shadowTex = canvasTex(64, 64, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const white = mat('#ffffff', { roughness: 0.3 });
  const pins = [
    ['#3b82f6', 0.012, 0.018, 1.3], ['#22c55e', -0.085, 0.045, 1], ['#22c55e', 0.092, -0.045, 1],
    ['#f59e0b', 0.07, 0.06, 1], ['#f59e0b', -0.098, -0.05, 1], ['#22c55e', -0.03, -0.062, 0.9], ['#f59e0b', 0.112, 0.012, 0.9],
  ].map(([c, x, z, s], i) => {
    add(g, new THREE.PlaneGeometry(0.03 * s, 0.03 * s), shadowMat, [x, TOP + 0.0004, z], [-Math.PI / 2, 0, 0]).castShadow = false;
    const pin = group(g, [x, TOP, z], [0, 0, 0], [s, s, s]);
    add(pin, pinGeo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 })).castShadow = false;
    add(pin, dot, white, [0, 0.0345, 0], [0, 0, 0], [1, 1, 2.3]).castShadow = false;
    return { pin, x, z, i };
  });
  // la onda de radar que sale de la protectora (los filtros de distancia de la app)
  const ringGeo = new THREE.RingGeometry(0.92, 1, 64);
  const waves = [0, 0.5].map((off) => {
    const m = new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const w = add(g, ringGeo, m, [pins[0].x, TOP + 0.0008, pins[0].z], [-Math.PI / 2, 0, 0]);
    w.castShadow = false;
    return { w, m, off };
  });

  // el logo: un pin grande y plano con la huella, girando
  const logo = group(g, [0, 0.2, -0.015]);
  const logoPin = group(logo, [0, 0, 0], [0, 0, 0], [2.7, 2.7, 1.25]);
  add(logoPin, pinGeo, new THREE.MeshPhysicalMaterial({ color: '#14b8a6', roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1, emissive: '#0d9488', emissiveIntensity: 0.25 })).castShadow = false;
  const pawTex = canvasTex(128, 128, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(64, 78, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y] of [[33, 50], [52, 34], [76, 34], [95, 50]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const pawMat = new THREE.MeshBasicMaterial({ map: pawTex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(0.95, 0.95, 0.95) });
  for (const s of [1, -1]) add(logo, new THREE.PlaneGeometry(0.046, 0.046), pawMat, [0, 0.0935, s * 0.0152], [0, s > 0 ? 0 : Math.PI, 0]).castShadow = false;
  const glowTex = canvasTex(64, 64, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  const halo = add(g, new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: glowTex, color: p.color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), [0, TOP + 0.001, -0.015], [-Math.PI / 2, 0, 0]);
  halo.castShadow = false;

  // el gato y el perro de la demo, como figuras de metacrilato recortadas (con su borde blanco)
  const acrylic = new THREE.MeshPhysicalMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false });
  const standee = (svg, x, z, ry) => {
    const tex = asyncTex(256, 256, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, (ctx, W, H, img) => {
      ctx.clearRect(0, 0, W, H);
      if (!img) return;
      const sil = document.createElement('canvas');
      sil.width = W;
      sil.height = H;
      const s = sil.getContext('2d');
      for (let i = 0; i < 16; i++) s.drawImage(img, Math.cos((i / 16) * Math.PI * 2) * 6, Math.sin((i / 16) * Math.PI * 2) * 6, W, H);
      s.globalCompositeOperation = 'source-in';
      s.fillStyle = '#ffffff';
      s.fillRect(0, 0, W, H);
      ctx.drawImage(sil, 0, 0);
      ctx.drawImage(img, 0, 0, W, H);
    });
    const st = group(g, [x, TOP, z], [0, ry, 0]);
    add(st, rbox(0.05, 0.006, 0.026, 0.002), acrylic, [0, 0.003, 0]).castShadow = false;
    add(st, new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.4 }), [0, 0.053, 0]);
    return st;
  };
  standee(catSVG(CAT_COATS.gris), -0.082, -0.03, 0.35);
  standee(dogSVG(DOG_COATS.beagle), 0.085, -0.03, -0.35);

  ticks.push((t) => {
    logo.rotation.y = t * 0.9;
    logo.position.y = 0.2 + Math.sin(t * 1.5) * 0.007;
    halo.material.opacity = 0.34 + Math.sin(t * 1.5) * 0.08;
    for (const { pin, i } of pins) pin.position.y = TOP + Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * 0.004;
    for (const { w, m, off } of waves) {
      const q = ((t * 0.45 + off) % 1 + 1) % 1;
      w.scale.setScalar(0.01 + q * 0.085);
      m.opacity = (1 - q) * 0.75;
    }
  });
}

const BUILDERS = { computerror, standee: computerror, register, petraker };

// El edredón: una malla que se dobla sobre los cantos del colchón, cuelga con pliegues que crecen hacia
// abajo y acaba en un dobladillo enrollado (así se ve gordito). Por la cabeza solo se curva hasta el
// colchón, y por detrás apenas baja, que está la pared.
function duvetGeometry({ x0, x1, hw, top, hem, mattress, r = 0.05, rBack = 0.015, rHead = 0.03, roll = 0.012 }) {
  const arcOf = (rr) => (Math.PI / 2) * rr;
  // e = cuánto has pasado del canto → [hacia fuera, hacia abajo]
  const edge = (e, rr, D) => {
    if (e <= 0) return [0, 0];
    const arc = arcOf(rr);
    if (e < arc) return [rr * Math.sin(e / rr), rr * (1 - Math.cos(e / rr))];
    if (e < arc + D) return [rr, rr + (e - arc)];
    const a = Math.min(Math.PI, (e - arc - D) / roll);
    return [rr - roll * (1 - Math.cos(a)), rr + D + roll * Math.sin(a)];
  };
  const drop = top - hem - r;
  const dHead = Math.max(0.005, top - mattress - rHead - roll);
  const dBack = 0.03;
  const len = (rr, D) => arcOf(rr) + D + Math.PI * roll;
  const W = x1 - x0;
  const u0 = -len(r, drop);
  const u1 = W + len(rHead, dHead);
  const v0 = -len(rBack, dBack);
  const v1 = 2 * hw + len(r, drop);
  const SU = 170;
  const SV = 100;
  const geo = new THREE.PlaneGeometry(1, 1, SU, SV);
  const pos = geo.attributes.position;
  const full = r + drop;
  for (let iy = 0; iy <= SV; iy++) {
    for (let ix = 0; ix <= SU; ix++) {
      const u = u0 + ((u1 - u0) * ix) / SU;
      const v = v0 + ((v1 - v0) * iy) / SV;
      let x;
      let z;
      let dx = 0;
      let dz = 0;
      if (u < 0) {
        const [o, d] = edge(-u, r, drop);
        x = x0 - o;
        dx = d;
      } else if (u > W) {
        const [o, d] = edge(u - W, rHead, dHead);
        x = x1 + o;
        dx = d;
      } else x = x0 + u;
      if (v < 0) {
        const [o, d] = edge(-v, rBack, dBack);
        z = -hw - o;
        dz = d;
      } else if (v > 2 * hw) {
        const [o, d] = edge(v - 2 * hw, r, drop);
        z = hw + o;
        dz = d;
      } else z = -hw + v;
      const down = Math.max(dx, dz);
      let y = top - down;
      // arrugas suaves arriba (se apagan al llegar al canto)
      const flat = 1 - Math.min(1, down / 0.03);
      y += (Math.sin(x * 9 + z * 3) * 0.009 + Math.sin(x * 23 - z * 11) * 0.004) * flat;
      // pliegues de lo que cuelga: más marcados cuanto más abajo
      const hang = Math.min(1, down / full);
      const amp = 0.003 + 0.015 * hang;
      if (u < 0 && dx >= dz) {
        x -= amp * (0.7 * Math.sin(z * 12 + 1.7) + 0.3 * Math.sin(z * 27 + 0.4));
        y += 0.006 * hang * Math.sin(z * 12 + 1.7);
      } else if (v > 2 * hw && dz > dx) {
        z += amp * (0.7 * Math.sin(x * 12 + 0.6) + 0.3 * Math.sin(x * 29 + 2.3));
        y += 0.006 * hang * Math.sin(x * 12 + 0.6);
      }
      pos.setXYZ(iy * (SU + 1) + ix, x, y, z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// Almohada mullida: dos telas cosidas por el borde (ahí no tiene grosor), gorda en el centro, con las
// esquinas en pico, los lados un pelín metidos hacia dentro y la panza de abajo aplastada por su peso.
// Devuelve también el recorrido de la costura para ponerle el vivo.
function pillowGeometry(w, h, d, seed = 1) {
  const N = 40;
  const a = w / 2;
  const b = d / 2;
  const PIN = 0.07;
  const rnd = rng(seed);
  const ph = [rnd() * 6.28, rnd() * 6.28];
  const at = (u, v) => [u * a * (1 - PIN * (1 - v * v)), v * b * (1 - PIN * (1 - u * u))];
  const pos = [];
  const idx = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const u = (i / N) * 2 - 1;
        const v = (j / N) * 2 - 1;
        const t = Math.sqrt((1 - Math.abs(u) ** 2.2) * (1 - Math.abs(v) ** 2.2));
        let y;
        if (side > 0) {
          // arruguitas en abanico que salen de las esquinas y algún bulto del relleno
          let k = 0;
          for (const cu of [-1, 1]) {
            for (const cv of [-1, 1]) {
              const dc = Math.hypot(u - cu, v - cv);
              if (dc < 1) k += (1 - dc) ** 2 * Math.sin(Math.atan2(v - cv, u - cu) * 14 + cu * 2 + cv);
            }
          }
          const lump = Math.sin(u * 2.6 + ph[0]) * Math.sin(v * 2.2 + ph[1]);
          y = h * 0.64 * t + t * (0.004 * k + 0.005 * lump);
        } else {
          y = -h * 0.36 * (1 - (1 - t) ** 2.5);
        }
        const [x, z] = at(u, v);
        pos.push(x, y, z);
      }
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const p0 = base + j * (N + 1) + i;
        const p1 = p0 + 1;
        const p2 = p0 + N + 1;
        const p3 = p2 + 1;
        if (side > 0) idx.push(p0, p2, p1, p1, p2, p3);
        else idx.push(p0, p1, p2, p1, p3, p2);
      }
    }
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo = mergeVertices(geo);
  geo.computeVertexNormals();
  const seam = [];
  const M = 20;
  for (let e = 0; e < 4; e++) {
    for (let k = 0; k < M; k++) {
      const f = (k / M) * 2 - 1;
      const [u, v] = [[f, -1], [1, f], [-f, 1], [-1, -f]][e];
      const [x, z] = at(u, v);
      seam.push([x, 0, z]);
    }
  }
  return { geo, seam };
}

// ═════════════ DETRÁS: LA CAMA, LA PISTA Y LA GUIRNALDA ═════════════
export function buildBedWall(scene, cv, items, ticks) {
  const wall = group(scene, [0, 0, ROOM.d / 2], [0, Math.PI, 0]);
  // cama: +X local = derecha en pantalla mirando hacia atrás
  const bed = group(wall, [0.05, 0, 0.48]);
  // canapé de nogal: con su veta, un zócalo hundido (la cama no flota) y el cabecero enmarcado con su remate
  const frame = mat('#ffffff', { map: woodTex('#6b4a33', 21, { w: 1024, h: 256, lines: 150, knots: 2 }), roughness: 0.48 });
  add(bed, rbox(1.98, 0.2, 0.96, 0.02), frame, [0, 0.14, 0]);
  add(bed, rbox(1.9, 0.04, 0.88, 0.006), mat('#141014', { roughness: 0.9 }), [0, 0.02, 0]);
  add(bed, rbox(0.06, 0.82, 0.96, 0.02), frame, [1.0, 0.41, 0]);
  add(bed, rbox(0.085, 0.035, 0.99, 0.014), frame, [1.0, 0.835, 0]);
  for (const z of [-0.43, 0.43]) add(bed, rbox(0.012, 0.37, 0.024, 0.004), frame, [0.966, 0.6, z]);
  for (const y of [0.425, 0.775]) add(bed, rbox(0.012, 0.024, 0.884, 0.004), frame, [0.966, y, 0]);
  // colchón con su sábana bajera
  add(bed, rbox(1.92, 0.17, 0.92, 0.035), mat('#e8e6ee', { roughness: 0.9 }), [0, 0.31, 0]);
  // edredón de punto: cae por delante y por los pies, con sus pliegues
  const duvet = duvetGeometry({ x0: -0.96, x1: 0.56, hw: 0.46, top: 0.462, hem: 0.2, mattress: 0.395 });
  add(bed, duvet, fur({ map: knitTex('#4b5770', 'rgba(255,255,255,0.05)', 5), roughness: 0.95, sheenColor: new THREE.Color(0.32, 0.36, 0.44), side: THREE.DoubleSide }));
  // almohadas mullidas con su costura, una un poco torcida
  const pillow = fur({ color: '#d6d2da', sheenColor: new THREE.Color(0.4, 0.4, 0.44) });
  const seam = fur({ color: '#c4bfca', sheenColor: new THREE.Color(0.35, 0.35, 0.4) });
  for (const [z, yaw, seed] of [[-0.22, 0.05, 7], [0.22, -0.07, 8]]) {
    const { geo, seam: path } = pillowGeometry(0.36, 0.15, 0.44, seed);
    const pg = group(bed, [0.76, 0.462, z], [0, yaw, 0.18]);
    add(pg, geo, pillow);
    add(pg, tube(path, 0.0032, 160, 6, true), seam).castShadow = false;
  }

  // ───────── en la cama: Kira, el portátil y Goku ─────────
  const kira = buildPoodle(bed, [-0.4, 0.468, 0.16], 0.28);
  const laptop = buildLaptop(bed, [-0.02, 0.468, -0.12], 0.1);
  items.push({ key: 'likes:tech', root: laptop.root, label: 'Portátil · ciberseguridad, IA y web' });
  const goku = buildGoku(bed, [0.47, 0.47, 0.2], -0.3);
  items.push({ key: 'likes:dragonball', root: goku.root, label: 'Goku Super Saiyan · de peluche' });

  // ───────── la pista de vóley: mis otros deportes jugando (y, si la abres, das toques tú) ─────────
  const volley = buildVolley(wall, [-0.08, 1.0, 0], ticks);
  items.push({ key: 'likes:sports', root: volley.root, frame: volley.frame, ball: volley.ball, label: 'Pista de vóley · da toques tú', setOpen: volley.setOpen, aim: volley.aim, tap: volley.tap });

  // ───────── rincón de la tele: consolas, gafas de RV y cubos de Rubik ─────────
  const tvc = buildTvCorner(wall, [-1.33, 0, 0.2], ticks);
  items.push({ key: 'likes:games', root: tvc.root, frame: tvc.frame, label: 'Tele · juega al osu!mania', setOpen: tvc.setOpen, press: tvc.press, tap: tvc.tap, phoneYaw: 0.45, phonePitch: 0.35 });
  items.push({ key: 'likes:cubes', root: tvc.cubes, label: 'Cubos de Rubik' });

  // ───────── el rascador con Misi y Sheldon (y Kira en la cama) ─────────
  const tree = buildCatTree(wall, [1.33, 0, 0.24]);
  const misi = buildCat(tree.root, [0.045, 0.83, 0.03], -0.55, 'misi', 'sit');
  const sheldon = buildCat(tree.root, [0, 1.185, 0.0], -0.35, 'sheldon', 'loaf');
  items.push({ key: 'likes:pets', root: tree.root, label: 'Rascador · el sitio de Misi y Sheldon' });
  items.push({ key: 'likes:pets', root: misi.root, label: 'Misi · la gata' });
  items.push({ key: 'likes:pets', root: sheldon.root, label: 'Sheldon · el gato' });
  items.push({ key: 'likes:pets', root: kira.root, label: 'Kira · la perrita' });
  const look = new THREE.Vector3();
  ticks.push((t, dt) => {
    kira.update(t, dt, gazePoint(kira.head, look));
    // Misi sigue el balón de la pista con la mirada… salvo que te acerques a ella: entonces te mira a ti
    misi.head.getWorldPosition(look);
    const misiClose = look.distanceTo(gaze.cam) < 1.4;
    if (volley.ball.visible && !misiClose) volley.ball.getWorldPosition(look);
    else gazePoint(misi.head, look);
    misi.update(t, dt, look);
    // Sheldon dormita: solo entreabre los ojos y mira si el ratón pasa cerca (o si te acercas)
    sheldon.head.getWorldPosition(look);
    const near = (gaze.on && gaze.ray.distanceToPoint(look) < 0.3) || look.distanceTo(gaze.cam) < 1.2;
    sheldon.update(t, dt, near ? gazePoint(sheldon.head, look) : null);
    goku.update(t, dt);
    tree.toy.rotation.z = Math.sin(t * 1.3) * 0.12;
  });

  // guirnalda de luces
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    pts.push([-1.0 + k * 1.95, 2.12 - Math.sin(k * Math.PI) * 0.16 - Math.sin(k * Math.PI * 3) * 0.02, 0.02]);
  }
  add(wall, tube(pts, 0.0016, 120, 4), mat('#1a1a1a')).castShadow = false;
  const bulbs = [];
  for (let i = 1; i < 40; i += 2) {
    const tint = new THREE.Color(i % 4 === 1 ? '#ffc078' : '#ffe2b8');
    const m = glow(tint, 1.5);
    bulbs.push({ m, tint });
    add(wall, sphere(0.011, 10, 8), m, [pts[i][0], pts[i][1] - 0.012, 0.025]).castShadow = false;
  }
  // relleno cálido desde el cuarto (la lámpara del escritorio rebotando): sin él, Kira y la cama
  // quedaban a contraluz de las guirnaldas
  const fill = new THREE.PointLight('#ffcf9e', 0.35, 1.6, 2);
  fill.position.set(-0.3, 1.05, 1.35);
  wall.add(fill);
  const fairy = new THREE.PointLight('#ffb36b', 0.9, 2.6, 2);
  fairy.position.set(-0.08, 1.9, 0.3);
  fairy.name = 'fairy';
  wall.add(fairy);
  ticks.push((t) => bulbs.forEach(({ m, tint }, i) => m.color.copy(tint).multiplyScalar(1.35 + Math.sin(t * 1.2 + i * 0.9) * 0.3)));

  // ───────── balda de los logros, encima de la tele (sale de cv.achievements) ─────────
  // un hueco por logro y uno más, bloqueado, como en las pantallas de logros de los juegos
  const wood = mat('#6b4a33', { roughness: 0.5 });
  const awards = (cv.achievements ?? []).slice(0, 3);
  const SW = 0.17 * (awards.length + 1) + 0.08;
  const shelf = group(wall, [-1.33, 1.3, 0.0]);
  add(shelf, rbox(SW, 0.032, 0.16, 0.006), wood, [0, 0, 0.08]);
  const gold = mat('#e1b54b', { metalness: 0.9, roughness: 0.34 });
  const plateAt = (x, title, sub, col) => {
    const pl = canvasTex(256, 80, (ctx, W, H) => {
      ctx.fillStyle = '#16151c';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText(ctx, title, W - 20, 34, 600, F.pixel);
      ctx.fillText(title, W / 2, 30);
      font(ctx, 22, 400, F.mono);
      ctx.fillStyle = '#b9b2a0';
      ctx.fillText(sub, W / 2, 62);
    });
    add(shelf, new THREE.PlaneGeometry(0.096, 0.03), mat('#ffffff', { map: pl, roughness: 0.4 }), [x, 0, 0.1612]).castShadow = false;
  };
  const slotX = (i) => -SW / 2 + 0.125 + i * 0.17;
  awards.forEach((a, i) => {
    const g = group(shelf, [slotX(i), 0.016, 0.075]);
    g.scale.setScalar(1.3);
    if (a.icon === 'trophy') trophy(g, gold);
    else starAward(g);
    plateAt(slotX(i), a.short ?? a.title.split(' ')[0].toUpperCase(), String(a.year ?? ''), '#e1b54b');
  });
  const locked = group(shelf, [slotX(awards.length), 0.016, 0.075]);
  locked.scale.setScalar(1.3);
  lockedAward(locked);
  plateAt(slotX(awards.length), '???', 'bloqueado', '#7d7f9c');
  // la medalla de la hackathon, colgando del canto de la balda
  if (awards.some((a) => a.icon === 'trophy')) medal(shelf, [-SW / 2 + 0.03, -0.016, 0.158]);
  items.push({ key: 'achievements', root: shelf, label: 'Balda de logros · la hackathon y el vóley' });

  // ───────── cascos colgados de un gancho, encima del cabecero ─────────
  const hook = group(wall, [0.98, 1.27, 0.0]);
  const steel = mat('#a9adb8', { metalness: 0.85, roughness: 0.3 });
  add(hook, cyl(0.014, 0.014, 0.006, 20), steel, [0, 0, 0.003], [Math.PI / 2, 0, 0]);
  add(hook, tube([[0, 0, 0.006], [0, -0.004, 0.05], [0, 0.004, 0.08], [0, 0.026, 0.086]], 0.0035, 20, 6), steel);
  const phones = group(hook, [0, 0.02, 0.07]);
  const padMat = mat('#2a2933', { roughness: 0.8 });
  const shellMat = mat('#e9e6f2', { roughness: 0.35 });
  add(phones, new THREE.TorusGeometry(0.085, 0.009, 10, 40, Math.PI), shellMat, [0, -0.085, 0]);
  add(phones, new THREE.TorusGeometry(0.08, 0.007, 8, 40, Math.PI * 0.6), padMat, [0, -0.085, 0.0], [0, 0, Math.PI * 0.2]);
  for (const s of [-1, 1]) {
    const cup = group(phones, [s * 0.088, -0.115, 0]);
    add(cup, cyl(0.042, 0.04, 0.03, 32), shellMat, [0, 0, 0], [0, 0, Math.PI / 2]);
    add(cup, new THREE.TorusGeometry(0.034, 0.011, 10, 32), padMat, [-s * 0.017, 0, 0], [0, Math.PI / 2, 0]);
    add(cup, cyl(0.026, 0.026, 0.002, 24), mat('#a259ff', { roughness: 0.4 }), [s * 0.0155, 0, 0], [0, 0, Math.PI / 2]);
  }
  add(wall, tube([[1.07, 1.16, 0.07], [1.1, 1.04, 0.09], [1.06, 0.93, 0.08], [1.09, 0.84, 0.06]], 0.003, 40, 6), padMat).castShadow = false;
  items.push({ key: 'likes:music', root: phones, label: 'Cascos · qué escucho' });

  // ───────── foto enmarcada de Kira, Misi y Sheldon (encima de los cascos, junto al rascador) ─────────
  // un marco de madera de verdad (cuatro listones con fondo), con paspartú y el pie escrito a mano;
  // lejos de la guirnalda, que encima de la pista la quemaba
  const photo = group(wall, [0.98, 1.64, 0], [0, 0, -0.014]);
  const FW = 0.25; // marco por fuera
  const FB = 0.017; // ancho del listón
  const FD = 0.022; // fondo del marco
  const walnut = mat('#3a2a20', { roughness: 0.42 });
  for (const s of [-1, 1]) {
    add(photo, rbox(FW, FB, FD, 0.003), walnut, [0, (s * (FW - FB)) / 2, FD / 2]);
    add(photo, rbox(FB, FW - 2 * FB + 0.002, FD, 0.003), walnut, [(s * (FW - FB)) / 2, 0, FD / 2]);
  }
  const pic = canvasTex(512, 512, (ctx, W, H) => {
    // paspartú crudo con la ventana biselada
    ctx.fillStyle = '#ece6d8';
    ctx.fillRect(0, 0, W, H);
    noise(ctx, W, H, 2500, 1.5, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.04, 1);
    const S = 352; // 32 píxeles × 11
    const x0 = (W - S) / 2;
    const y0 = 64;
    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(x0 - 6, y0 - 6, S + 12, S + 12);
    ctx.fillStyle = '#cfc6b3';
    ctx.fillRect(x0 - 2, y0 - 2, S + 4, S + 4);
    ctx.save();
    ctx.translate(x0, y0);
    pixelPets(ctx, S, S);
    ctx.restore();
    ctx.fillStyle = '#4a4036';
    ctx.textAlign = 'center';
    fitText(ctx, 'Kira, Misi y Sheldon', W - 90, 36, 400, F.hand);
    ctx.fillText('Kira, Misi y Sheldon', W / 2, y0 + S + 56);
  });
  add(photo, new THREE.PlaneGeometry(FW - 2 * FB + 0.002, FW - 2 * FB + 0.002), mat('#ffffff', { map: pic, roughness: 0.55 }), [0, 0, 0.006]).castShadow = false;
  items.push({ key: 'about', root: photo, label: 'Foto · un poco sobre mí' });
  return wall;
}

// Trofeo dorado de copa
function trophy(g, gold) {
  add(g, rbox(0.07, 0.03, 0.055, 0.004), mat('#1d1b22', { roughness: 0.4 }), [0, 0.015, 0]);
  add(g, lathe([[0.001, 0], [0.018, 0], [0.014, 0.006], [0.005, 0.012], [0.005, 0.03], [0.012, 0.036], [0.028, 0.05], [0.033, 0.075], [0.034, 0.09], [0.03, 0.09], [0.029, 0.076], [0.001, 0.05]], 40), gold, [0, 0.03, 0]);
  for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(0.014, 0.0028, 8, 20, Math.PI), gold, [s * 0.034, 0.1, 0], [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]);
}
// Premio con forma de estrella (metacrilato morado)
function starAward(g) {
  add(g, rbox(0.06, 0.022, 0.045, 0.004), mat('#1d1b22', { roughness: 0.4 }), [0, 0.011, 0]);
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.017 : 0.04;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  add(g, extrude(s, 0.008, 0.002, 4), new THREE.MeshPhysicalMaterial({ color: '#b48bff', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }), [0, 0.064, 0]);
}

// Logro bloqueado: la silueta de un trofeo, mate, con un candado delante
function lockedAward(g) {
  trophy(g, mat('#2c2b3a', { roughness: 0.95 }));
  const steel = mat('#9a9db4', { metalness: 0.75, roughness: 0.35 });
  const lk = group(g, [0, 0.062, 0.03]);
  add(lk, rbox(0.032, 0.028, 0.012, 0.003), steel);
  add(lk, new THREE.TorusGeometry(0.0095, 0.0026, 8, 18, Math.PI), steel, [0, 0.014, 0]);
  add(lk, cyl(0.003, 0.003, 0.002, 10), mat('#1b1830'), [0, 0.002, 0.0062], [Math.PI / 2, 0, 0]);
}
// Medalla con cinta en V
function medal(parent, pos) {
  const m = group(parent, pos);
  const ribbon = canvasTex(64, 256, (ctx, W, H) => {
    ctx.fillStyle = '#6b3cc8';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd65e';
    ctx.fillRect(W * 0.38, 0, W * 0.24, H);
  });
  const rMat = mat('#ffffff', { map: ribbon, roughness: 0.8, side: THREE.DoubleSide });
  for (const s of [-1, 1]) add(m, new THREE.PlaneGeometry(0.016, 0.075), rMat, [s * 0.007, -0.034, 0.002], [0, 0, s * 0.2]).castShadow = false;
  const gold = mat('#e1b54b', { metalness: 0.95, roughness: 0.25 });
  add(m, cyl(0.026, 0.026, 0.005, 32), gold, [0, -0.096, 0.004], [Math.PI / 2, 0, 0]);
  const face = canvasTex(128, 128, (ctx, W, H) => {
    ctx.fillStyle = '#c99a2e';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#8a6418';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#8a6418';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 64, 600, F.pixel);
    ctx.fillText('1', W / 2, H / 2 + 4);
  });
  add(m, new THREE.CircleGeometry(0.021, 32), mat('#ffffff', { map: face, metalness: 0.6, roughness: 0.35 }), [0, -0.096, 0.0068]).castShadow = false;
}
// Las fotos son dibujitos de píxel (nada de fotos reales): se pintan a 32×32 y se escalan sin suavizar
function pixelArt(ctx, W, H, draw) {
  const n = 32;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const p = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => {
    p.fillStyle = col;
    p.fillRect(x, y, w, h);
  };
  draw(R, n);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, 0, 0, W, H);
}
// cada mascota es un sprite de letras: una letra, un color ('.' = transparente)
const blit = (R, rows, pal, ox, oy) => rows.forEach((row, y) => [...row].forEach((ch, x) => pal[ch] && R(pal[ch], ox + x, oy + y)));
const MISI_PX = ['.k......k.', '.kk....kk.', '.kek..kek.', '.kkkkkkkk.', 'kkkkwwkkkk', 'kkgkwwkgkk', 'kkkwwwwkkk', '.kwwppwwk.', '..wwwwww..', '..kwwwwk..', '.kkwwwwkk.', 'kkkwwwwkkk', 'kkkwwwwkkk', 'kkwwwwwwkk', '.ww.kk.ww.'];
const SHELDON_PX = ['.b......k.', '.bb....kk.', '.beb..kek.', '.bbwwwwkk.', 'bbbwwwwkkw', 'bbawwwwakw', 'bwwwwwwwww', '.wwwppwww.', '..wwwwww..', '..wwwwbb..', '.wwwwbbbw.', 'kkwwwwbbww', 'kkkwwwwwww', 'wkwwwwwwbb', '.ww....ww.'];
const KIRA_PX = ['...lcl...', '..clccc..', '.DcccccD.', 'DDcncncDD', 'DDclnlcDD', 'DDcclccDD', 'DD.ccc.DD', '.D.cdc.D.', '..ccdcc..', '.cdcccdc.', '.ccdcdcc.', '.cdcccdc.', '.ll...ll.'];
// Kira, Misi y Sheldon en el sofá, con una guirnalda como la del cuarto
function pixelPets(ctx, W, H) {
  pixelArt(ctx, W, H, (R) => {
    R('#4b3d5f', 0, 0, 32, 32);
    R('#56476c', 0, 0, 14, 7);
    R('#2a2236', 0, 3, 32, 1);
    for (let x = 2; x < 32; x += 5) R('#ffd28a', x, 4);
    // sofá: respaldo, brazos, asiento y suelo
    R('#2f3b5e', 2, 10, 28, 1);
    R('#2f3b5e', 1, 11, 30, 11);
    R('#283350', 1, 20, 30, 2);
    R('#3a4872', 2, 22, 28, 4);
    R('#46568a', 2, 22, 28, 1);
    R('#262f4c', 2, 26, 28, 3);
    R('#2a3554', 0, 15, 3, 14);
    R('#2a3554', 29, 15, 3, 14);
    R('#3a4872', 0, 15, 3, 1);
    R('#3a4872', 29, 15, 3, 1);
    R('#5e4230', 0, 29, 32, 3);
    R('#6b4a33', 0, 29, 32, 1);
    // las colas, sobre los brazos del sofá
    R('#1d1b1f', 1, 19, 1, 4);
    R('#8a5530', 30, 19, 1, 3);
    R('#1d1b1f', 30, 22);
    blit(R, MISI_PX, { k: '#1d1b1f', w: '#f1efea', e: '#c98585', g: '#a9c23e', p: '#d98c90' }, 2, 9);
    blit(R, SHELDON_PX, { b: '#8a5530', k: '#1d1b1f', w: '#f1efea', e: '#d9a0a0', a: '#d89a2c', p: '#c98579' }, 20, 9);
    blit(R, KIRA_PX, { c: '#a26a3c', d: '#7a4a28', l: '#c98d58', D: '#5e361f', n: '#120b07' }, 11, 13);
  });
}

// Sansevieria de verdad: hojas dobladas en V que se estrechan hasta la punta, con las bandas
// irregulares en zigzag y el borde amarillo, en una maceta de cerámica moteada con tierra y gravilla
function buildSnakePlant(g) {
  g.name = 'planta';
  const r = rng(17);
  const potTex = canvasTex(512, 128, (ctx, W, H) => {
    ctx.fillStyle = '#e4ddd0';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${70 + Math.round(r() * 40)},${55 + Math.round(r() * 30)},${40 + Math.round(r() * 20)},${(0.25 + r() * 0.45).toFixed(2)})`;
      const d = r() < 0.9 ? 1 : 2;
      ctx.fillRect(r() * W, r() * H, d, d);
    }
    noise(ctx, W, H, 2500, 9, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.05, 2);
  });
  const ceramic = mat('#ffffff', { map: potTex, roughness: 0.48 });
  // plato, y la maceta encima: pie, barriga y borde redondeado
  add(g, lathe([[0, 0], [0.118, 0], [0.124, 0.004], [0.126, 0.014], [0.12, 0.016], [0.112, 0.006], [0, 0.006]], 48), ceramic);
  const pot = group(g, [0, 0.006, 0]);
  add(pot, lathe([[0, 0], [0.084, 0], [0.09, 0.004], [0.092, 0.014], [0.112, 0.06], [0.126, 0.14], [0.13, 0.22], [0.129, 0.262], [0.137, 0.268], [0.141, 0.279], [0.137, 0.289], [0.127, 0.29], [0.121, 0.282], [0.12, 0.27], [0, 0.27]], 48), ceramic);
  // tierra y gravilla
  add(pot, cyl(0.12, 0.12, 0.008, 40), mat('#2a1d15', { roughness: 1 }), [0, 0.266, 0]).castShadow = false;
  const stones = ['#b9b2a6', '#8f877c', '#d8d1c4'].map((c) => mat(c, { roughness: 0.8 }));
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.105;
    add(pot, sphere(0.005 + r() * 0.005, 8, 6), stones[i % 3], [Math.cos(a) * d, 0.271, Math.sin(a) * d], [0, r() * 3, 0], [1, 0.6, 1]).castShadow = false;
  }
  // la hoja: verde con bandas transversales oscuras y gris verdosas, borde crema y un nervio suave
  const leafTex = canvasTex(128, 512, (ctx, W, H) => {
    ctx.fillStyle = '#3f6a3e';
    ctx.fillRect(0, 0, W, H);
    for (let y = -10; y < H + 10; ) {
      const th = 3 + r() * 6;
      const dark = r() < 0.62;
      ctx.strokeStyle = dark ? `rgba(22,44,28,${(0.55 + r() * 0.35).toFixed(2)})` : `rgba(150,170,128,${(0.25 + r() * 0.25).toFixed(2)})`;
      ctx.lineWidth = th;
      const amp = 2 + r() * 5;
      const fr = 0.08 + r() * 0.1;
      const ph = r() * 6;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const yy = y + Math.sin(x * fr + ph) * amp + (r() - 0.5) * 2;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
      y += th + 2 + r() * 9;
    }
    noise(ctx, W, H, 2500, 4, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.08, 2);
    ctx.fillStyle = '#d6c66a';
    for (let y = 0; y < H; y += 4) {
      const e = 6 + Math.sin(y * 0.05) * 1.5 + r() * 1.2;
      ctx.fillRect(0, y, e, 4);
      ctx.fillRect(W - e, y, e, 4);
    }
    ctx.fillStyle = 'rgba(20,40,25,0.25)';
    ctx.fillRect(W / 2 - 1, 0, 2, H);
  });
  const leafMat = mat('#ffffff', { map: leafTex, roughness: 0.42, side: THREE.DoubleSide });
  // una hoja: tira a lo largo con 5 vértices de ancho, doblada en V, que se abre hacia fuera y se gira
  const leafGeo = (len, wid, lean, twist, fold) => {
    const NV = 18;
    const NU = 4;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= NV; i++) {
      const v = i / NV;
      const w = wid * (v < 0.22 ? 0.55 + 0.45 * (v / 0.22) : v < 0.72 ? 1 : Math.pow(1 - (v - 0.72) / 0.28, 0.75));
      const tw = twist * v;
      for (let j = 0; j <= NU; j++) {
        const u = (j / NU) * 2 - 1;
        const x0 = u * w * 0.5;
        const z0 = fold * (1 - u * u) * w;
        pos.push(x0 * Math.cos(tw) - z0 * Math.sin(tw), len * v, x0 * Math.sin(tw) + z0 * Math.cos(tw) + lean * v * v * len);
        uv.push(j / NU, v);
      }
    }
    for (let i = 0; i < NV; i++) {
      for (let j = 0; j < NU; j++) {
        const a = i * (NU + 1) + j;
        const b = a + NU + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  // tres matas de hojas de alturas distintas
  [[0, 0, 6, 0.5], [0.045, 0.03, 4, 0.36], [-0.04, 0.035, 4, 0.34]].forEach(([cx, cz, n, base], k) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.6 + k;
      const leaf = add(pot, leafGeo(base + r() * 0.16, 0.044 + r() * 0.016, 0.12 + r() * 0.12, (r() - 0.5) * 0.9, 0.18 + r() * 0.1), leafMat, [cx + Math.cos(a) * 0.012, 0.262, cz + Math.sin(a) * 0.012], [0, Math.PI / 2 - a, 0]);
      leaf.rotateX(0.05 + r() * 0.12);
    }
  });
}

// ═════════════ IZQUIERDA: FORMACIÓN, HABILIDADES E IDIOMAS ═════════════
// Tres piezas grandes, cada una con su ficha y sin repetirse: la pizarra con el mapa de niveles
// (formación), la hoja de personaje (habilidades) y el menú de opciones de un juego (idiomas).
const FACE = ['..hhhhhh..', '.hhhhhhhh.', 'hhsssssshh', 'hsseessesh', 'hsssssssss', '.sssmmsss.', '..ssssss..', '.cccccccc.', 'cccccccccc', 'cccccccccc'];
const FACE_PAL = { h: '#3a2a22', s: '#f0c29b', e: '#1b1530', m: '#b5655a', c: '#5d4bd6' };
const drawFace = (ctx, ox, oy, px) => FACE.forEach((row, y) => [...row].forEach((ch, x) => {
  if (!FACE_PAL[ch]) return;
  ctx.fillStyle = FACE_PAL[ch];
  ctx.fillRect(ox + x * px, oy + y * px, px, px);
}));

// ───────── el cajón de la cómoda: lo conseguido en cada nivel (y el hueco de lo que falta) ─────────
// Es un cajón de verdad: caja abierta por arriba con forro de terciopelo. Cerrado queda dentro del
// mueble; al abrir su ficha sale con un muelle, y del forro sube un brillo cálido con chispas.
const DRAWER_OUT = 0.3;
// lo que ocupa cada cosa en el forro (ancho × fondo)
const KIND_SIZE = { diploma: [0.2, 0.036], cert: [0.13, 0.095], badge: [0.062, 0.088], letter: [0.12, 0.07] };
// [x, z, giro] dentro del cajón (z hacia fuera): primero lo conseguido, luego los huecos
const DRAWER_SLOTS = [[-0.165, 0.07, 0], [0.055, -0.03, 0.1], [0.245, 0.02, -0.3], [-0.165, -0.045, 0], [0.075, 0.085, 0.03], [-0.02, 0.04, 0]];

let spiralTex = null;
function rollEnd() {
  spiralTex ??= canvasTex(64, 64, (ctx, W, H) => {
    ctx.fillStyle = '#eadfc2';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#b39660';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 8; a += 0.1) {
      const r = 2 + a * 1.15;
      const x = W / 2 + Math.cos(a) * r;
      const y = H / 2 + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
  return spiralTex;
}

// título enrollado con su cinta y el lacre
function diplomaRoll(at) {
  const R = 0.017;
  const g = group(at, [0, R, 0]);
  const end = mat('#ffffff', { map: rollEnd(), roughness: 0.85 });
  add(g, cyl(R, R, 0.2, 28), [mat('#f3ead2', { roughness: 0.8 }), end, end], [0, 0, 0], [0, 0, Math.PI / 2]);
  add(g, cyl(R + 0.0009, R + 0.0009, 0.016, 28, true), mat('#c8283c', { roughness: 0.55, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, Math.PI / 2]);
  add(g, cyl(0.0105, 0.0105, 0.004, 22), mat('#e0a82e', { metalness: 0.55, roughness: 0.35 }), [0, R + 0.0015, 0]);
  // las puntas de la cinta caen hacia delante, sobre el terciopelo
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.008, 0.0012, 0.03), mat('#c8283c', { roughness: 0.6 }), [s * 0.008, -R * 0.6, R + 0.008], [0.8, s * 0.42, 0]);
}

// certificado con marco, firma y sello dorado
function certificate(at, r) {
  const W = 0.13;
  const D = 0.095;
  const serif = 'Georgia, "Times New Roman", serif';
  const tex = canvasTex(390, 285, (ctx, w, h) => {
    ctx.fillStyle = '#f7f3e6';
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 1500, 61, 'rgba(120,90,40,', 'rgba(255,255,255,', 0.06, 1.5);
    ctx.strokeStyle = '#b8964a';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.fillStyle = '#3b2f5e';
    ctx.textAlign = 'center';
    font(ctx, 38, 700, serif);
    ctx.fillText('CERTIFICADO', w / 2, 80);
    fitText(ctx, r.name, w - 80, 22, 400, serif);
    ctx.fillText(r.name, w / 2, 118);
    ctx.fillStyle = '#a79fc4';
    for (let i = 0; i < 3; i++) ctx.fillRect(60, 145 + i * 16, w - 120 - i * 40, 5);
    ctx.strokeStyle = '#3b2f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(60, 232);
    ctx.bezierCurveTo(80, 205, 95, 250, 115, 225);
    ctx.bezierCurveTo(130, 210, 140, 240, 165, 228);
    ctx.stroke();
    ctx.fillStyle = '#6a5f8a';
    ctx.textAlign = 'left';
    font(ctx, 18, 400, F.mono);
    ctx.fillText(String(r.year ?? ''), 60, 258);
  });
  const paper = mat('#efe9d8', { roughness: 0.85 });
  add(at, new THREE.BoxGeometry(W, 0.0016, D), [paper, paper, mat('#ffffff', { map: tex, roughness: 0.85 }), paper, paper, paper], [0, 0.0008, 0]);
  const sx = W / 2 - 0.028;
  const sz = D / 2 - 0.026;
  for (const s of [-1, 1]) add(at, new THREE.BoxGeometry(0.007, 0.0008, 0.026), mat('#c8283c', { roughness: 0.6 }), [sx + s * 0.005, 0.0022, sz + 0.014], [0, s * 0.3, 0]);
  add(at, cyl(0.0135, 0.0135, 0.0028, 26), mat('#e0a82e', { metalness: 0.6, roughness: 0.3 }), [sx, 0.003, sz]);
}

// acreditación de la hackathon, con su cinta enrollada alrededor
function badgeCard(at, r, who) {
  const W = 0.056;
  const D = 0.082;
  const tex = canvasTex(168, 246, (ctx, w, h) => {
    ctx.fillStyle = '#f4f2ff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff5ec8';
    ctx.fillRect(0, 0, w, 62);
    ctx.fillStyle = '#3a2d5a';
    ctx.fillRect(w / 2 - 14, 10, 28, 9);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    font(ctx, 24, 600, F.pixel);
    ctx.fillText('HACKATHON', w / 2, 48);
    // foto de píxeles y nombre
    ctx.fillStyle = '#8a6bff';
    ctx.fillRect(14, 78, 58, 66);
    ctx.fillStyle = '#ffd9b8';
    ctx.fillRect(28, 92, 30, 30);
    ctx.fillStyle = '#3a2a20';
    ctx.fillRect(26, 86, 34, 10);
    ctx.fillStyle = '#1a1430';
    ctx.fillRect(35, 104, 4, 5);
    ctx.fillRect(47, 104, 4, 5);
    ctx.fillStyle = '#5b4a8a';
    ctx.fillRect(22, 128, 42, 16);
    ctx.fillStyle = '#12152c';
    ctx.textAlign = 'left';
    fitText(ctx, who.toUpperCase(), w - 90, 20, 600, F.pixel);
    ctx.fillText(who.toUpperCase(), 82, 100);
    ctx.fillStyle = '#8a8fc0';
    font(ctx, 13, 400, F.mono);
    ctx.fillText('dev', 82, 120);
    ctx.fillStyle = '#ffd65e';
    ctx.fillRect(0, 168, w, 40);
    ctx.fillStyle = '#12152c';
    ctx.textAlign = 'center';
    font(ctx, 22, 600, F.pixel);
    ctx.fillText('GANADOR', w / 2, 196);
    ctx.fillStyle = '#8a8fc0';
    font(ctx, 14, 400, F.mono);
    ctx.fillText(String(r.year ?? ''), w / 2, 232);
  });
  const card = mat('#e9e6f5', { roughness: 0.4 });
  add(at, new THREE.BoxGeometry(W, 0.0014, D), [card, card, mat('#ffffff', { map: tex, roughness: 0.35 }), card, card, card], [0, 0.0007, 0]);
  add(at, rbox(0.014, 0.003, 0.012, 0.0012), mat('#c9ccd6', { metalness: 0.8, roughness: 0.25 }), [0, 0.0022, -D / 2 - 0.004]);
  const y = 0.0035;
  const strap = [[0, y, -D / 2 - 0.01], [-0.018, y, -D / 2 - 0.03], [-0.052, y, -0.03], [-0.05, y, 0.03], [-0.02, y, D / 2 + 0.018], [0.028, y, D / 2 + 0.01], [0.05, y, 0], [0.04, y, -D / 2 - 0.022], [0.008, y, -D / 2 - 0.012]];
  add(at, tube(strap, 0.0032, 80, 6), mat('#6c5ce7', { roughness: 0.6 }), [0, 0, 0], [0, 0, 0], [1, 0.45, 1]); // cinta plana
}

// carta (por si algún día deja de estar bloqueada)
function envelope(at) {
  const tex = canvasTex(240, 140, (ctx, w, h) => {
    ctx.fillStyle = '#f4f2ff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b9b6d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(w / 2, h * 0.62);
    ctx.lineTo(w - 4, 4);
    ctx.stroke();
    ctx.fillStyle = '#d63a4a';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.62, 14, 0, Math.PI * 2);
    ctx.fill();
  });
  const p = mat('#e6e3f2', { roughness: 0.8 });
  add(at, new THREE.BoxGeometry(0.12, 0.003, 0.07), [p, p, mat('#ffffff', { map: tex, roughness: 0.8 }), p, p, p], [0, 0.0015, 0]);
}

// candado de latón para los huecos de lo que falta
function padlock(parent, x, z, y0) {
  const p = group(parent, [x, y0, z], [0, -0.15, 0]);
  add(p, rbox(0.032, 0.026, 0.013, 0.004), mat('#d9a93a', { metalness: 0.6, roughness: 0.32 }), [0, 0.013, 0]);
  add(p, new THREE.TorusGeometry(0.0098, 0.0026, 8, 18, Math.PI), mat('#c9ccd6', { metalness: 0.85, roughness: 0.25 }), [0, 0.026, 0]);
  const hole = mat('#1a1012', { roughness: 0.9 });
  add(p, cyl(0.0034, 0.0034, 0.002, 12), hole, [0, 0.0155, 0.0066], [Math.PI / 2, 0, 0]);
  add(p, new THREE.BoxGeometry(0.0022, 0.006, 0.002), hole, [0, 0.0115, 0.0066]);
}

function buildDrawer(parent, rewards, who, DY, frontMat, pull) {
  const g = group(parent);
  // el frente y el tirador, como los de los otros dos cajones
  add(g, rbox(0.74, 0.16, 0.012, 0.01), frontMat, [0, DY + 0.005, 0.2]);
  barPull(g, [0, DY + 0.03, 0.206], 0.14, pull);
  // la caja: fondo, laterales y trasera
  const TW = 0.68;
  const TD = 0.36;
  const TH = 0.1;
  const bottom = DY - 0.06;
  const TZ = 0.194 - TD / 2;
  const box = mat('#6e4a2e', { roughness: 0.75 });
  add(g, new THREE.BoxGeometry(TW, 0.01, TD), box, [0, bottom - 0.005, TZ]);
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.012, TH, TD), box, [s * (TW / 2 - 0.006), bottom + TH / 2, TZ]);
  add(g, new THREE.BoxGeometry(TW, TH, 0.012), box, [0, bottom + TH / 2, TZ - TD / 2 + 0.006]);
  // el forro va en una bandeja alta, como en un joyero: así lo de dentro se ve por encima del frente
  const floor = DY + 0.012;

  // forro de terciopelo: un hueco hundido por cosa; lo que falta, vacío, a trazos y con su año
  const LW = TW - 0.024;
  const LD = TD - 0.012;
  const LZ0 = TZ - TD / 2 + 0.012;
  const PX = 1000;
  const slots = [...rewards.filter((r) => !r.locked), ...rewards.filter((r) => r.locked)]
    .slice(0, DRAWER_SLOTS.length)
    .map((r, i) => ({ ...r, x: DRAWER_SLOTS[i][0], z: DRAWER_SLOTS[i][1], rot: DRAWER_SLOTS[i][2], size: KIND_SIZE[r.kind] ?? KIND_SIZE.cert }));
  const lining = canvasTex(Math.round(LW * PX), Math.round(LD * PX), (ctx, W, H) => {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.75, 20, W * 0.5, H * 0.7, W * 0.65);
    bg.addColorStop(0, '#54306f');
    bg.addColorStop(1, '#2a1642');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    noise(ctx, W, H, 14000, 51, 'rgba(10,0,20,', 'rgba(255,200,255,', 0.09, 1.4);
    ctx.strokeStyle = 'rgba(255,214,94,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.setLineDash([]);
    for (const s of slots) {
      const w = s.size[0] * PX;
      const d = s.size[1] * PX;
      const m = s.locked ? 14 : 9;
      ctx.save();
      ctx.translate((s.x + LW / 2) * PX, (s.z - LZ0) * PX);
      ctx.rotate(-s.rot);
      ctx.beginPath();
      ctx.roundRect(-w / 2 - m, -d / 2 - m, w + m * 2, d + m * 2, 16);
      ctx.fillStyle = s.locked ? '#150a22' : 'rgba(18,6,30,0.5)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 7;
      ctx.stroke();
      if (s.locked) {
        ctx.beginPath();
        ctx.roundRect(-w / 2 - m + 6, -d / 2 - m + 6, w + m * 2 - 12, d + m * 2 - 12, 11);
        ctx.setLineDash([9, 7]);
        ctx.strokeStyle = 'rgba(255,214,94,0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,214,94,0.8)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        font(ctx, 30, 600, F.pixel);
        ctx.fillText(s.year ? String(s.year) : '¿?', w * 0.22, 2);
      }
      ctx.restore();
    }
  });
  add(g, new THREE.PlaneGeometry(LW, LD), mat('#ffffff', { map: lining, roughness: 0.95 }), [0, floor + 0.0008, LZ0 + LD / 2], [-Math.PI / 2, 0, 0]);
  add(g, new THREE.BoxGeometry(LW, floor - bottom, LD), mat('#2a1642', { roughness: 1 }), [0, (floor + bottom) / 2, LZ0 + LD / 2]);

  // lo que hay dentro
  const y0 = floor + 0.001;
  for (const s of slots) {
    if (s.locked) {
      const off = -s.size[0] * 0.24;
      padlock(g, s.x + off * Math.cos(s.rot), s.z - off * Math.sin(s.rot), y0);
      continue;
    }
    const at = group(g, [s.x, y0, s.z], [0, s.rot, 0]);
    if (s.kind === 'diploma') diplomaRoll(at);
    else if (s.kind === 'badge') badgeCard(at, s, who);
    else if (s.kind === 'letter') envelope(at);
    else certificate(at, s);
  }

  // brillo cálido que sale del cajón y chispas que suben (solo con el cajón abierto)
  const haze = canvasTex(128, 128, (ctx, W, H) => {
    const up = ctx.createLinearGradient(0, H, 0, 0);
    up.addColorStop(0, 'rgba(255,255,255,1)');
    up.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    up.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = up;
    ctx.fillRect(0, 0, W, H);
    const side = ctx.createLinearGradient(0, 0, W, 0);
    side.addColorStop(0, 'rgba(0,0,0,1)');
    side.addColorStop(0.24, 'rgba(0,0,0,0)');
    side.addColorStop(0.76, 'rgba(0,0,0,0)');
    side.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = side;
    ctx.fillRect(0, 0, W, H);
  });
  const pool = canvasTex(128, 64, (ctx, W, H) => {
    const r = ctx.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2);
    r.addColorStop(0, 'rgba(255,255,255,0.9)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  });
  const additive = (map) => new THREE.MeshBasicMaterial({ map, color: '#ffc46a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const hazeM = additive(haze);
  const poolM = additive(pool);
  const hazeP = add(g, new THREE.PlaneGeometry(TW - 0.06, 0.2), hazeM, [0, floor + 0.1, -0.085]);
  const poolP = add(g, new THREE.PlaneGeometry(TW - 0.04, 0.22), poolM, [0, floor + 0.003, 0.02], [-Math.PI / 2, 0, 0]);
  const star = canvasTex(64, 64, (ctx, W, H) => {
    const c = W / 2;
    const r = ctx.createRadialGradient(c, c, 0, c, c, c);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(c, 2);
    ctx.lineTo(c + 3, c - 3);
    ctx.lineTo(W - 2, c);
    ctx.lineTo(c + 3, c + 3);
    ctx.lineTo(c, H - 2);
    ctx.lineTo(c - 3, c + 3);
    ctx.lineTo(2, c);
    ctx.lineTo(c - 3, c - 3);
    ctx.closePath();
    ctx.fill();
  });
  const rnd = rng(7);
  const sparks = Array.from({ length: 10 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, color: i % 3 ? '#ffd65e' : '#fff4d6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.raycast = () => {};
    g.add(s);
    return { s, x: (rnd() - 0.5) * 0.56, z: -0.07 + rnd() * 0.17, ph: rnd(), sp: 0.22 + rnd() * 0.18, size: 0.012 + rnd() * 0.012 };
  });
  for (const m of [hazeP, poolP]) m.raycast = () => {};
  // lo que se mueve no proyecta sombra (las sombras se calculan una vez)
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });

  let k = 0;
  let v = 0;
  let target = 0;
  return {
    setOpen(on) {
      target = on ? 1 : 0;
    },
    tick(t, dt) {
      if (motion.reduced) {
        k = target;
        v = 0;
      } else {
        // un muelle: sale con un pequeño rebote y al cerrar se para en seco
        v += (target - k) * 160 * dt;
        v *= Math.exp(-16 * dt);
        k += v * dt;
        if (k < 0) {
          k = 0;
          v = 0;
        }
      }
      g.position.z = k * DRAWER_OUT;
      const o = THREE.MathUtils.clamp(k, 0, 1);
      const on = o > 0.02;
      hazeP.visible = on;
      poolP.visible = on;
      hazeM.opacity = 0.3 * o * (0.85 + 0.15 * Math.sin(t * 2.3));
      poolM.opacity = 0.5 * o;
      for (const p of sparks) {
        p.s.visible = on;
        if (!on) continue;
        const u = (t * p.sp + p.ph) % 1;
        p.s.position.set(p.x + Math.sin(t * 1.3 + p.ph * 9) * 0.012, floor + 0.01 + u * 0.2, p.z);
        p.s.material.opacity = o * Math.sin(u * Math.PI) * 0.9;
        p.s.scale.setScalar(p.size * (0.6 + 0.4 * Math.sin(u * Math.PI)));
      }
    },
  };
}

// ───────── la mochila: al abrir su ficha (el inventario) se abre la tapa y asoman cosas ─────────
function buildBag(parent, cv) {
  const POS = [-0.62, 0, 0.19];
  const ROT = [-0.09, 0.1, 0];
  const bag = group(parent, POS, ROT);
  const cloth = mat('#2f5d62', { roughness: 0.85 });
  const dark = mat('#27504f', { roughness: 0.85 });
  const zip = mat('#c9ccd6', { metalness: 0.8, roughness: 0.3 });
  const black = mat('#1c1c22', { roughness: 0.7 });
  add(bag, rbox(0.3, 0.34, 0.15, 0.035), cloth, [0, 0.175, 0]);
  // bolsillo de delante con su cremallera
  add(bag, rbox(0.22, 0.17, 0.06, 0.035), dark, [0, 0.13, 0.08]);
  add(bag, tube([[-0.1, 0.212, 0.111], [0, 0.219, 0.114], [0.1, 0.212, 0.111]], 0.0025, 16, 6), zip);
  add(bag, rbox(0.012, 0.022, 0.005, 0.002), black, [0.07, 0.2, 0.116]);
  // bolsillo lateral con una botella
  add(bag, rbox(0.045, 0.13, 0.1, 0.02), dark, [0.165, 0.075, 0]);
  add(bag, cyl(0.021, 0.021, 0.17, 20), mat('#7fd8e8', { roughness: 0.35, metalness: 0.35 }), [0.168, 0.145, 0]);
  add(bag, cyl(0.014, 0.016, 0.022, 16), mat('#ff5ec8', { roughness: 0.4 }), [0.168, 0.241, 0]);
  // parche de la uni
  const patch = canvasTex(128, 80, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#b3242f';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 40, 600, F.pixel);
    ctx.fillText(cv.uni, Wd / 2, Hd / 2 + 2);
  });
  add(bag, new THREE.PlaneGeometry(0.08, 0.05), mat('#ffffff', { map: patch, roughness: 0.9 }), [0, 0.268, 0.0765]).castShadow = false;
  // cremallera de la tapa y la boca, oscura (se ve con la tapa abierta)
  add(bag, tube([[-0.135, 0.33, 0.074], [-0.06, 0.336, 0.0775], [0.06, 0.336, 0.0775], [0.135, 0.33, 0.074]], 0.0022, 24, 6), zip);
  add(bag, rbox(0.012, 0.024, 0.005, 0.002), black, [-0.09, 0.318, 0.079]);
  add(bag, new THREE.CircleGeometry(1, 32), mat('#0c1214', { roughness: 1 }), [0, 0.3456, 0], [-Math.PI / 2, 0, 0], [0.105, 0.036, 1]).castShadow = false;
  // la tapa gira sobre su borde de atrás
  const lid = group(bag, [0, 0.333, -0.072]);
  add(lid, rbox(0.3, 0.1, 0.152, 0.045), cloth, [0, 0.04, 0.072]);
  add(lid, new THREE.TorusGeometry(0.035, 0.008, 8, 20, Math.PI), black, [0, 0.092, 0.072]);

  // lo que asoma: la libreta de apuntes, un lápiz y el patito de goma
  const loot = [];
  const nb = group(bag, [-0.055, 0.205, -0.02], [0, 0, 0.07]);
  add(nb, rbox(0.15, 0.2, 0.014, 0.004), mat('#3a6fd8', { roughness: 0.6 }));
  const label = canvasTex(220, 70, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#f4f2ff';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#2747a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 38, 400, F.hand);
    ctx.fillText('apuntes', Wd / 2, Hd / 2 + 2);
  });
  add(nb, new THREE.PlaneGeometry(0.1, 0.032), mat('#ffffff', { map: label, roughness: 0.8 }), [0, 0.068, 0.0072]);
  loot.push({ g: nb, y: nb.position.y, rise: 0.075, delay: 0.1 });
  const pencil = group(bag, [0.115, 0.215, -0.03], [0, 0, -0.22]);
  add(pencil, cyl(0.0065, 0.0065, 0.15, 6), mat('#ffd65e', { roughness: 0.5 }));
  add(pencil, cyl(0.0065, 0.0065, 0.012, 12), zip, [0, 0.081, 0]);
  add(pencil, cyl(0.0063, 0.0063, 0.014, 12), mat('#ff8fb8', { roughness: 0.7 }), [0, 0.094, 0]);
  loot.push({ g: pencil, y: pencil.position.y, rise: 0.07, delay: 0.04 });
  const duck = group(bag, [0.07, 0.262, 0.012]);
  const yellow = mat('#ffd84a', { roughness: 0.35 });
  add(duck, sphere(0.03, 22, 16), yellow, [0, 0, 0], [0, 0, 0], [1.2, 0.82, 1]);
  add(duck, sphere(0.021, 20, 14), yellow, [0.012, 0.034, 0]);
  add(duck, cyl(0.004, 0.011, 0.018, 12), mat('#ff7a2a', { roughness: 0.4 }), [0.038, 0.032, 0], [0, 0, -Math.PI / 2]);
  for (const s of [-1, 1]) add(duck, sphere(0.0035, 8, 6), mat('#111114', { roughness: 0.3 }), [0.024, 0.042, s * 0.012]);
  loot.push({ g: duck, y: duck.position.y, rise: 0.088, delay: 0.18, wobble: true });
  // al abrirla sale un brillo cálido de la boca, como del cajón
  const glowT = canvasTex(64, 64, (ctx, W, H) => {
    const r = ctx.createRadialGradient(W / 2, H * 0.72, 1, W / 2, H * 0.72, W * 0.5);
    r.addColorStop(0, 'rgba(255,255,255,0.95)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  });
  const glowM = new THREE.MeshBasicMaterial({ map: glowT, color: '#ffc46a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glowP = add(bag, new THREE.PlaneGeometry(0.36, 0.24), glowM, [0, 0.38, -0.005]);
  glowP.raycast = () => {};
  for (const o of [lid, nb, pencil, duck, glowP]) {
    o.traverse((m) => {
      if (m.isMesh) m.castShadow = false;
    });
  }

  // caja invisible que encuadra la mochila abierta (para acercar la cámara)
  const frame = group(parent, POS, ROT);
  add(frame, new THREE.BoxGeometry(0.34, 0.5, 0.22), mat('#000000'), [0, 0.25, 0.01]).visible = false;

  let k = 0;
  let v = 0;
  let target = 0;
  return {
    root: bag,
    frame,
    setOpen(on) {
      target = on ? 1 : 0;
    },
    tick(t, dt) {
      if (motion.reduced) {
        k = target;
        v = 0;
      } else {
        v += (target - k) * 140 * dt;
        v *= Math.exp(-14 * dt);
        k += v * dt;
        if (k < 0) {
          k = 0;
          v = 0;
        }
      }
      lid.rotation.x = -0.92 * k;
      const o = THREE.MathUtils.clamp(k, 0, 1);
      glowP.visible = o > 0.02;
      glowM.opacity = 0.4 * o * (0.85 + 0.15 * Math.sin(t * 2.3));
      for (const l of loot) {
        const e = THREE.MathUtils.clamp((k - l.delay) / (1 - l.delay), 0, 1.15);
        l.g.position.y = l.y + l.rise * e;
        if (l.wobble) l.g.rotation.z = Math.sin(t * 2.6) * 0.12 * THREE.MathUtils.clamp(k, 0, 1);
      }
    },
  };
}

export function buildStudyWall(scene, cv, items, ticks) {
  const wall = group(scene, [-ROOM.w / 2, 0, 0.25], [0, Math.PI / 2, 0]);

  // ───────── pizarra blanca con el mapa de niveles (sale de cv.path) ─────────
  const MW = 1.04;
  const MH = 0.66;
  const levels = cv.path ?? [];
  const nodes = levels.map((l, i) => {
    const k = levels.length > 1 ? i / (levels.length - 1) : 0.5;
    return { ...l, u: 0.09 + k * 0.82, v: i % 2 ? 0.4 : 0.68 };
  });
  const title = cv.education?.[0]?.title ?? '';
  const board = canvasTex(1024, 650, (ctx, W, H) => {
    ctx.fillStyle = '#f3f5f7';
    ctx.fillRect(0, 0, W, H);
    // restos de borrar: manchas grises muy suaves
    const r = rng(77);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(120,130,150,${0.025 + r() * 0.035})`;
      ctx.beginPath();
      ctx.ellipse(r() * W, r() * H, 40 + r() * 120, 12 + r() * 30, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const P = nodes.map((n) => [n.u * W, n.v * H]);
    const blue = '#2747a8';
    const green = '#1f8a4c';
    const red = '#d0303f';
    const grey = '#8a93ad';
    // título: lo primero, el Grado (el mapa de debajo va en orden, desde el Bachillerato)
    ctx.fillStyle = blue;
    fitText(ctx, title, W - 90, 60, 400, F.hand);
    ctx.fillText(title, 34, 74);
    const tw = ctx.measureText(title).width;
    ctx.strokeStyle = blue;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, 90);
    ctx.quadraticCurveTo(34 + tw * 0.55, 102, 34 + tw, 88);
    ctx.stroke();
    ctx.fillStyle = grey;
    font(ctx, 34, 400, F.hand);
    ctx.fillText(`mundo 1 · ${cv.center} · ${cv.uni}`, 38, 132);
    // camino: hecho en verde continuo, lo que falta en gris a trazos
    const nowIdx = Math.max(0, nodes.findIndex((n) => n.now));
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, y0] = P[i];
      const [x1, y1] = P[i + 1];
      const done = i < nowIdx;
      ctx.strokeStyle = done ? green : grey;
      ctx.lineWidth = done ? 9 : 7;
      ctx.setLineDash(done ? [] : [18, 16]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + (x1 - x0) * 0.5, y0, x0 + (x1 - x0) * 0.5, y1, x1, y1);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // niveles
    nodes.forEach((n, i) => {
      const [x, y] = P[i];
      const up = n.v < 0.5;
      ctx.lineWidth = 7;
      if (n.goal) {
        // castillo de la meta con su bandera
        ctx.strokeStyle = red;
        ctx.fillStyle = '#f3f5f7';
        ctx.beginPath();
        ctx.moveTo(x - 46, y + 34);
        ctx.lineTo(x - 46, y - 22);
        for (let k = 0; k < 4; k++) {
          ctx.lineTo(x - 46 + k * 23, y - 38);
          ctx.lineTo(x - 46 + k * 23 + 11, y - 38);
          ctx.lineTo(x - 46 + k * 23 + 11, y - 22);
          ctx.lineTo(x - 46 + k * 23 + 23, y - 22);
        }
        ctx.lineTo(x + 46, y + 34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y + 34, 14, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y - 38);
        ctx.lineTo(x, y - 96);
        ctx.stroke();
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.moveTo(x, y - 96);
        ctx.lineTo(x + 44, y - 82);
        ctx.lineTo(x, y - 68);
        ctx.fill();
        ctx.fillStyle = red;
        font(ctx, 36, 400, F.hand);
        ctx.textAlign = 'center';
        ctx.fillText('¡META!', x, y + 80);
        // estrellitas alrededor
        ctx.strokeStyle = '#e0a21c';
        ctx.lineWidth = 4;
        [[64, -40], [-74, 10]].forEach(([dx, dy]) => {
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (k * 4 * Math.PI) / 5 - Math.PI / 2;
            ctx[k ? 'lineTo' : 'moveTo'](x + dx + Math.cos(a) * 12, y + dy + Math.sin(a) * 12);
          }
          ctx.closePath();
          ctx.stroke();
        });
      } else {
        ctx.strokeStyle = n.done ? green : n.now ? red : grey;
        ctx.fillStyle = '#f3f5f7';
        ctx.setLineDash(n.done || n.now ? [] : [10, 9]);
        ctx.beginPath();
        ctx.arc(x, y, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        if (n.done) {
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(x - 15, y + 1);
          ctx.lineTo(x - 3, y + 14);
          ctx.lineTo(x + 17, y - 13);
          ctx.stroke();
        } else if (n.now) {
          ctx.beginPath();
          ctx.arc(x, y, 46, 0, Math.PI * 2);
          ctx.lineWidth = 4;
          ctx.stroke();
        } else {
          ctx.fillStyle = grey;
          font(ctx, 44, 400, F.hand);
          ctx.textAlign = 'center';
          ctx.fillText('?', x, y + 15);
        }
      }
      // nombre del nivel (arriba o abajo del círculo, por fuera del camino)
      ctx.textAlign = 'center';
      ctx.fillStyle = n.done ? green : n.now ? red : n.goal ? red : '#5a6488';
      font(ctx, 40, 400, F.hand);
      if (!n.goal) ctx.fillText(n.name, x, up ? y - 58 : y + 82);
      else ctx.fillText(n.name, Math.min(x, W - 34 - ctx.measureText(n.name).width / 2), y - 112); // (sin tocar el marco)
      if (n.now) {
        font(ctx, 30, 400, F.hand);
        ctx.fillText('← estás aquí', x + 118, y + 10);
      }
    });
    // el jefe final antes de la meta (en 4.º siempre está el TFG)
    const pre = nodes.length - 2;
    if (pre > 0 && !nodes[pre].done) {
      const [x, y] = P[pre];
      ctx.fillStyle = '#5a6488';
      font(ctx, 30, 400, F.hand);
      ctx.textAlign = 'center';
      const ty = nodes[pre].v < 0.5 ? y - 96 : y + 118;
      ctx.fillText('jefe final: TFG', x, ty);
    }
    // leyenda
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5a6488';
    font(ctx, 28, 400, F.hand);
    ctx.fillText('✓ superado   ○ estás aquí   ? por jugar', 34, H - 26);
  });
  const mapG = group(wall, [-0.84, 1.44, 0.0]);
  const alu = mat('#b9bec9', { metalness: 0.8, roughness: 0.35 });
  add(mapG, new THREE.BoxGeometry(MW, MH, 0.012), mat('#e8ebef', { roughness: 0.5 }), [0, 0, 0.006]);
  add(mapG, new THREE.PlaneGeometry(MW - 0.004, MH - 0.004), mat('#ffffff', { map: board, roughness: 0.42 }), [0, 0, 0.0122]).castShadow = false;
  for (const s of [-1, 1]) {
    add(mapG, rbox(MW + 0.03, 0.016, 0.022, 0.004), alu, [0, s * (MH / 2 + 0.006), 0.011]);
    add(mapG, rbox(0.016, MH + 0.03, 0.022, 0.004), alu, [s * (MW / 2 + 0.006), 0, 0.011]);
  }
  // bandeja con rotuladores y borrador
  add(mapG, rbox(0.46, 0.012, 0.05, 0.004), alu, [0.18, -MH / 2 - 0.02, 0.03]);
  [['#2747a8', 0.06], ['#d0303f', 0.13], ['#1f8a4c', 0.2]].forEach(([c, x], i) => {
    const mk = group(mapG, [x, -MH / 2 - 0.006, 0.034], [0, 0, Math.PI / 2 + (i - 1) * 0.08]);
    add(mk, cyl(0.0075, 0.0075, 0.1, 16), mat('#eceef2', { roughness: 0.4 }));
    add(mk, cyl(0.0082, 0.0082, 0.03, 16), mat(c, { roughness: 0.4 }), [0, 0.06, 0]);
  });
  const eraser = group(mapG, [0.33, -MH / 2 - 0.0, 0.034], [0, 0.1, 0]);
  add(eraser, rbox(0.1, 0.022, 0.042, 0.006), mat('#2b2f55', { roughness: 0.6 }), [0, 0.006, 0]);
  add(eraser, rbox(0.1, 0.008, 0.042, 0.003), mat('#45474f', { roughness: 0.95 }), [0, -0.008, 0]);
  // imanes: mi cara donde estoy y una estrella en la meta
  const toBoard = (n) => [(n.u - 0.5) * MW, (0.5 - n.v) * MH];
  const now = nodes.find((n) => n.now);
  if (now) {
    const [x, y] = toBoard(now);
    const faceTex = canvasTex(128, 128, (ctx, W) => {
      ctx.fillStyle = '#ffd65e';
      ctx.fillRect(0, 0, W, W);
      drawFace(ctx, 14, 14, 10);
    });
    const mag = group(mapG, [x, y, 0.012]);
    add(mag, cyl(0.03, 0.03, 0.012, 32), mat('#ffd65e', { roughness: 0.35 }), [0, 0, 0.006], [Math.PI / 2, 0, 0]);
    add(mag, new THREE.CircleGeometry(0.027, 32), mat('#ffffff', { map: faceTex, roughness: 0.4 }), [0, 0, 0.0122]).castShadow = false;
  }
  const goal = nodes.find((n) => n.goal);
  if (goal) {
    const [x, y] = toBoard(goal);
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? 0.012 : 0.026;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    add(mapG, extrude(st, 0.008, 0.002, 4), mat('#ffd65e', { roughness: 0.35 }), [x - 0.064, y + 0.058, 0.013]);
  }
  items.push({ key: 'edu', root: mapG, label: 'Pizarra · el mapa de mi formación' });

  // ───────── hoja de personaje (habilidades), más grande y con letra que se lee ─────────
  const groups = ['Lenguajes', 'Herramientas', 'Base académica y entornos'];
  const sheet = canvasTex(768, 1024, (ctx, W, H) => {
    ctx.fillStyle = '#131830';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e9e6ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.fillStyle = '#ffd65e';
    ctx.textAlign = 'center';
    font(ctx, 54, 600, F.pixel);
    ctx.fillText('HOJA DE PERSONAJE', W / 2, 94);
    drawFace(ctx, 58, 132, 13);
    ctx.strokeStyle = '#5df2ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 122, 150, 150);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f0ff';
    fitText(ctx, cv.name, W - 270, 44, 600, F.pixel);
    ctx.fillText(cv.name, 222, 164);
    ctx.fillStyle = '#c9c6e8';
    fitText(ctx, cv.role, W - 270, 28, 400, F.sans);
    ctx.fillText(cv.role, 222, 204);
    // el nivel, de broma y en pequeño
    ctx.fillStyle = '#9b98c0';
    font(ctx, 20, 400, F.mono);
    ctx.fillText(`${cv.stats.clase} · nivel ${cv.stats.nivel}`, 222, 236);
    ctx.fillStyle = '#2a2f55';
    ctx.fillRect(222, 247, 488, 6);
    ctx.fillStyle = '#5df2a0';
    ctx.fillRect(222, 247, 488 * cv.stats.xp, 6);
    ctx.fillStyle = '#9b98c0';
    ctx.fillText('XP → siguiente nivel: prácticas', 222, 274);
    const list = groups.map((g) => [g, cv.skills.filter((k) => k.group === g)]).filter(([, l]) => l.length);
    const lines = list.reduce((n, [, l]) => n + l.length + 1.25, 0);
    const lh = Math.min(50, (H - 306 - 40) / lines);
    let y = 306;
    for (const [g, l] of list) {
      ctx.fillStyle = '#ff9ee0';
      font(ctx, Math.round(lh * 0.72), 600, F.pixel);
      ctx.fillText(g.toUpperCase(), 54, y + lh * 0.84);
      y += lh * 1.25;
      for (const s of l) {
        // el nombre (con su nivel en una rayita debajo) y, a la derecha, dónde lo he usado
        const size = Math.round(lh * 0.7);
        ctx.fillStyle = '#f2f0ff';
        fitText(ctx, s.name, 330, size, 600, F.sans);
        ctx.fillText(s.name, 54, y + lh * 0.62);
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i < s.level ? '#ffd65e' : '#2a2f55';
          ctx.fillRect(54 + i * 24, y + lh * 0.8, 21, 4);
        }
        const used = usedIn(s, cv);
        fitText(ctx, used.map((u) => u.name).join('  ·  '), 316, size, 600, F.sans);
        let x = W - 54;
        ctx.textAlign = 'right';
        for (let i = used.length - 1; i >= 0; i--) {
          ctx.fillStyle = used[i].color ?? '#9b98c0';
          ctx.fillText(used[i].name, x, y + lh * 0.62);
          x -= ctx.measureText(used[i].name).width;
          if (!i) break;
          ctx.fillStyle = '#6d6a94';
          ctx.fillText('  ·  ', x, y + lh * 0.62);
          x -= ctx.measureText('  ·  ').width;
        }
        ctx.textAlign = 'left';
        y += lh;
      }
    }
  });
  const sheetG = group(wall, [0.14, 1.4, 0.0]);
  add(sheetG, rbox(0.8, 1.06, 0.024, 0.006), mat('#0d0d12', { roughness: 0.4 }), [0, 0, 0.012]);
  add(sheetG, new THREE.PlaneGeometry(0.76, 1.013), mat('#ffffff', { map: sheet, roughness: 0.55 }), [0, 0, 0.0245]).castShadow = false;
  items.push({ key: 'skills', root: sheetG, label: 'Hoja de personaje · mis habilidades' });

  // ───────── menú de OPCIONES de un juego: el idioma ─────────
  const langs = cv.languages ?? [];
  const optTex = canvasTex(768, 560, (ctx, W, H) => {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#3346b8');
    gr.addColorStop(1, '#101a5c');
    ctx.fillStyle = '#0b0d1a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.roundRect(18, 18, W - 36, H - 36, 22);
    ctx.fill();
    ctx.strokeStyle = '#f4f2ff';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(34, 34, W - 68, H - 68, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    font(ctx, 56, 600, F.pixel);
    ctx.fillText('OPCIONES', 70, 92);
    ctx.fillStyle = '#5df2ff';
    ctx.textAlign = 'right';
    font(ctx, 44, 600, F.pixel);
    ctx.fillText('idiomas', W - 70, 94);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(70, 132, W - 140, 3);
    const rh = Math.min(116, (H - 246) / Math.max(1, langs.length));
    langs.forEach((l, i) => {
      const y = 148 + i * rh + rh / 2;
      if (i === 0) {
        ctx.fillStyle = '#ffd65e';
        ctx.beginPath();
        ctx.moveTo(56, y - 16);
        ctx.lineTo(80, y);
        ctx.lineTo(56, y + 16);
        ctx.fill();
      }
      // (en letra normal: en la de píxel, la C de FRANCÉS parece una O)
      ctx.fillStyle = i === 0 ? '#ffd65e' : '#ffffff';
      font(ctx, 52, 600, F.sans);
      ctx.fillText(l.name, 100, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dfe6ff';
      fitText(ctx, l.level, 380, 42, 400, F.sans);
      ctx.fillText(l.level, W - 70, y - 10);
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = b < l.bar ? '#5df2ff' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(W - 70 - (5 - b) * 38 + 4, y + 24, 34, 8);
      }
      ctx.textAlign = 'left';
    });
    // lo demás del menú, en el pie
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    font(ctx, 21, 400, F.mono);
    ctx.fillText('Subtítulos: sí · Dificultad: ingeniería', 70, H - 88);
    ctx.fillText('A: aceptar    B: volver', 70, H - 58);
  });
  const opts = group(wall, [1.02, 1.4, 0.0]);
  add(opts, rbox(0.66, 0.495, 0.02, 0.006), mat('#0d0d12', { roughness: 0.4 }), [0, 0, 0.01]);
  add(opts, new THREE.PlaneGeometry(0.64, 0.467), mat('#ffffff', { map: optTex, roughness: 0.55 }), [0, 0, 0.0205]).castShadow = false;
  items.push({ key: 'langs', root: opts, label: 'Menú de opciones · idiomas' });

  // ───────── reloj de agujas con la hora real ─────────
  const clock = group(wall, [1.02, 1.89, 0.0]);
  add(clock, cyl(0.115, 0.115, 0.03, 48), mat('#23212d', { roughness: 0.45 }), [0, 0, 0.015], [Math.PI / 2, 0, 0]);
  const dial = canvasTex(256, 256, (ctx, W) => {
    ctx.fillStyle = '#ece8f4';
    ctx.fillRect(0, 0, W, W);
    ctx.translate(W / 2, W / 2);
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0;
      ctx.fillStyle = big ? '#23212d' : '#9a96ad';
      ctx.save();
      ctx.rotate((i / 60) * Math.PI * 2);
      ctx.fillRect(-(big ? 4 : 1.5), -116, big ? 8 : 3, big ? 20 : 9);
      ctx.restore();
    }
    // el fantasmita de Computerror como marca del reloj
    const g = ['.####.', '######', '#.##.#', '######', '#.#.#.'];
    ctx.fillStyle = '#8a6bff';
    g.forEach((row, y) => [...row].forEach((c, x) => c === '#' && ctx.fillRect(-18 + x * 6, -70 + y * 6, 6, 6)));
  });
  add(clock, new THREE.CircleGeometry(0.104, 48), mat('#ffffff', { map: dial, roughness: 0.6 }), [0, 0, 0.0305]).castShadow = false;
  const hand = (w, len, color, z) => {
    const pivot = group(clock, [0, 0, z]);
    add(pivot, new THREE.BoxGeometry(w, len, 0.002), mat(color, { roughness: 0.5 }), [0, len / 2 - 0.012, 0]).castShadow = false;
    return pivot;
  };
  const hH = hand(0.007, 0.06, '#23212d', 0.033);
  const hM = hand(0.005, 0.088, '#23212d', 0.0355);
  const hS = hand(0.002, 0.096, '#ff5ec8', 0.038);
  add(clock, cyl(0.006, 0.006, 0.006, 16), mat('#ff5ec8', { roughness: 0.4 }), [0, 0, 0.039], [Math.PI / 2, 0, 0]);
  ticks.push(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    hS.rotation.z = -(Math.floor(s) / 60) * Math.PI * 2;
    hM.rotation.z = -(m / 60) * Math.PI * 2;
    hH.rotation.z = -(h / 12) * Math.PI * 2;
  });

  // ───────── cómoda bajo el menú: el cajón de arriba guarda lo conseguido en cada nivel ─────────
  // (sale al abrir su ficha y vuelve a entrar al salir; lo de encima es decoración)
  const dresser = group(wall, [1.0, 0, 0.21]);
  const chest = group(dresser); // lo que se pincha: el mueble, no lo que hay encima
  // madera de cerezo con su veta (cada pieza con la suya) y tiradores de barra negros
  const wood = mat('#ffffff', { map: woodTex('#8a5d3b', 51), roughness: 0.5 });
  const frontMat = mat('#ffffff', { map: woodTex('#946545', 52), roughness: 0.45 });
  const pull = mat('#1c1c22', { metalness: 0.7, roughness: 0.3 });
  add(chest, rbox(0.8, 0.6, 0.4, 0.012), wood, [0, 0.3, 0]);
  add(chest, rbox(0.82, 0.025, 0.42, 0.008), mat('#ffffff', { map: woodTex('#9a6b45', 53, { knots: 2 }), roughness: 0.42 }), [0, 0.6125, 0]);
  // zócalo hundido al pie del frente
  add(chest, rbox(0.76, 0.022, 0.01, 0.003), mat('#2a1b12', { roughness: 0.8 }), [0, 0.011, 0.198]);
  for (let i = 0; i < 2; i++) {
    const y = 0.1 + i * 0.18;
    add(chest, rbox(0.74, 0.16, 0.012, 0.01), frontMat, [0, y + 0.005, 0.2]);
    barPull(chest, [0, y + 0.03, 0.206], 0.14, pull);
  }
  for (const x of [-0.37, 0.37]) add(chest, rbox(0.03, 0.03, 0.03, 0.006), mat('#1c1c22'), [x, 0.0, 0.17]);
  // el hueco del cajón de arriba: oscuro, solo se ve con el cajón fuera
  add(chest, new THREE.PlaneGeometry(0.72, 0.15), mat('#0b0806', { roughness: 1 }), [0, 0.465, 0.2015]).castShadow = false;
  const drawer = buildDrawer(chest, cv.rewards ?? [], cv.short, 0.46, frontMat, pull);
  // la cámara mira el cajón abierto desde arriba: encuadra esta caja invisible
  const chestView = group(dresser);
  add(chestView, new THREE.BoxGeometry(0.72, 0.12, 0.34), mat('#000000'), [0, 0.5, 0.33]).visible = false;
  items.push({ key: 'drawer', root: chest, label: 'Cómoda · el cajón de lo conseguido', setOpen: drawer.setOpen, frame: chestView, pitch: 0.85 });
  ticks.push((t, dt) => drawer.tick(t, dt));
  const TOP = 0.625;
  // cubo de Rubik a medio resolver
  const cube = group(dresser, [-0.24, TOP + 0.035, 0.02], [0, 0.6, 0]);
  add(cube, rbox(0.07, 0.07, 0.07, 0.006), mat('#111114', { roughness: 0.4 }));
  const cubeCols = ['#e63946', '#ffffff', '#2a9d8f', '#f4a261', '#ffd65e', '#3a86ff'];
  const sticker = new THREE.PlaneGeometry(0.0195, 0.0195);
  for (let f = 0; f < 3; f++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const m = mat(cubeCols[(f * 3 + a * 2 + b * 5 + 9) % 6], { roughness: 0.35 });
    if (f === 0) add(cube, sticker, m, [a * 0.0222, b * 0.0222, 0.0352]).castShadow = false;
    if (f === 1) add(cube, sticker, m, [a * 0.0222, 0.0352, b * 0.0222], [-Math.PI / 2, 0, 0]).castShadow = false;
    if (f === 2) add(cube, sticker, m, [0.0352, a * 0.0222, b * 0.0222], [0, Math.PI / 2, 0]).castShadow = false;
  }
  // consola portátil en pausa
  const handheld = group(dresser, [0.04, TOP, 0.06], [0, 0.35, 0]);
  add(handheld, rbox(0.19, 0.018, 0.08, 0.03), mat('#6c5ce7', { roughness: 0.4 }), [0, 0.009, 0]);
  add(handheld, rbox(0.1, 0.004, 0.06, 0.004), mat('#0d0e14', { roughness: 0.2 }), [0, 0.018, 0]);
  add(handheld, new THREE.PlaneGeometry(0.09, 0.052), new THREE.MeshBasicMaterial({ map: canvasTex(180, 104, (ctx, Wd, Hd) => {
    ctx.fillStyle = '#1b2a5a';
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.fillStyle = '#5df2a0';
    ctx.fillRect(0, 74, Wd, 30);
    ctx.fillStyle = '#ffd65e';
    ctx.fillRect(40, 54, 14, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 16px ${F.pixel}`;
    ctx.fillText('PAUSA', 64, 34);
  }), color: new THREE.Color(0.85, 0.85, 0.85) }), [0, 0.0205, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  add(handheld, rbox(0.022, 0.006, 0.007, 0.002), mat('#1c1c22'), [-0.073, 0.02, 0]);
  add(handheld, rbox(0.007, 0.006, 0.022, 0.002), mat('#1c1c22'), [-0.073, 0.02, 0]);
  [['#ff5ec8', 0.068, -0.008], ['#5df2ff', 0.078, 0.006]].forEach(([c, x, z]) => add(handheld, cyl(0.0055, 0.0055, 0.006, 14), mat(c, { roughness: 0.3 }), [x, 0.02, z]));
  // suculenta en su maceta
  const pot = group(dresser, [0.27, TOP, 0.0]);
  add(pot, lathe([[0, 0], [0.04, 0], [0.05, 0.07], [0.054, 0.075], [0.054, 0.085], [0, 0.085]], 32), mat('#c46a44', { roughness: 0.8 }));
  add(pot, cyl(0.048, 0.048, 0.004, 24), mat('#3a2a1e', { roughness: 1 }), [0, 0.082, 0]);
  const leaf = mat('#6aa37a', { roughness: 0.7 });
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + ring * 0.45;
    const l = group(pot, [Math.cos(a) * (0.012 + ring * 0.01), 0.088 + ring * 0.008, Math.sin(a) * (0.012 + ring * 0.01)], [0, -a, 0]);
    add(l, sphere(0.012, 10, 8), leaf, [0.022 - ring * 0.006, 0.006, 0], [0, 0, 0.5 + ring * 0.4], [1.9 - ring * 0.4, 0.5, 0.8]);
  }

  // ───────── mochila de clase: el inventario de la carrera (se abre con su ficha) ─────────
  const bag = buildBag(wall, cv);
  items.push({ key: 'bag', root: bag.root, label: 'Mochila · el inventario de la carrera', setOpen: bag.setOpen, frame: bag.frame, pitch: 0.3 });
  ticks.push((t, dt) => bag.tick(t, dt));

  // interruptor de la luz (solo decora: la luz del cuarto va siempre encendida)
  const sw = group(wall, [-1.46, 0.98, 0.01]);
  add(sw, rbox(0.08, 0.12, 0.012, 0.01), mat('#f0f0f4', { roughness: 0.4 }));
  add(sw, rbox(0.03, 0.05, 0.012, 0.008), mat('#ffffff', { roughness: 0.3 }), [0, 0, 0.01]);
  return wall;
}
