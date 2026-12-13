// El escritorio: lo primero que se ve. Monitor (con el resumen del CV), teclado RGB,
// PC con ventiladores, flexo, móvil, CV impreso, taza y el soporte de las figuras.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, glow, add, group, rbox, cyl, sphere, canvasTex, noise, roundedRect, extrude, tube, lathe, F, font, fitText, imageTexture, rng } from './lib.js';

export const DESK = { top: 0.74, z: -1.43, depth: 0.7, w: 1.8 };
// (24 pulgadas largas: más grande para que el resumen se lea bien desde la silla)
export const SCREEN = { w: 0.84, h: 0.485, center: new THREE.Vector3(0, 1.115, -1.478) };
// el soporte de metacrilato de las figuras
export const STAND = { x: -0.625, front: -1.47, back: -1.59 };
// la bandeja donde las figuras dejan los disquetes con las respuestas
export const TRAY = { x: 0.29, z: -1.4, floor: DESK.top + 0.005 };

export function buildDesk(scene, cv, items) {
  const g = group(scene);
  const T = DESK.top;

  // ───────── mesa: tablero de roble y patas de acero negro ─────────
  const oak = canvasTex(1024, 256, (ctx, W, H) => {
    ctx.fillStyle = '#c99a69';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      const y = Math.random() * H;
      ctx.strokeStyle = `rgba(110,62,28,${0.05 + Math.random() * 0.12})`;
      ctx.lineWidth = 0.6 + Math.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.008 + i) * 5);
      ctx.stroke();
    }
    noise(ctx, W, H, 6000, 5, 'rgba(90,50,20,', 'rgba(255,240,220,', 0.08);
  });
  // (satinada: con el barniz brillante el flexo dejaba un reflejo que se comía el CV)
  const deskMat = mat('#ffffff', { map: oak, roughness: 0.62 });
  add(g, rbox(DESK.w, 0.036, DESK.depth, 0.012), deskMat, [0, T - 0.018, DESK.z]);
  const steel = mat('#17181d', { roughness: 0.35, metalness: 0.6 });
  for (const x of [-DESK.w / 2 + 0.06, DESK.w / 2 - 0.06]) {
    for (const z of [DESK.z - DESK.depth / 2 + 0.06, DESK.z + DESK.depth / 2 - 0.06]) add(g, rbox(0.04, T - 0.036, 0.04, 0.006), steel, [x, (T - 0.036) / 2, z]);
    add(g, rbox(0.04, 0.04, DESK.depth - 0.1, 0.006), steel, [x, 0.1, DESK.z]);
  }
  add(g, rbox(DESK.w - 0.14, 0.05, 0.03, 0.006), steel, [0, T - 0.06, DESK.z - DESK.depth / 2 + 0.06]);

  // ───────── alfombrilla con Computerror estampado ─────────
  const mt = imageTexture('assets/computerror.svg', 1800, 680, (ctx, W, H) => {
    const gr = ctx.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#141629');
    gr.addColorStop(1, '#1e1238');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(162,89,255,0.10)';
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.translate(W * 0.36, 0);
  }, 40);
  add(g, rbox(0.92, 0.004, 0.35, 0.002), mat('#ffffff', { map: mt, roughness: 0.85 }), [0.04, T + 0.002, -1.22]);

  // ───────── monitor ─────────
  const mon = group(g, [0, 0, 0]);
  const dark = mat('#14151b', { roughness: 0.45, metalness: 0.3 });
  const baseShape = roundedRect(0.28, 0.18, 0.05);
  add(mon, extrude(baseShape, 0.008, 0.003), dark, [0, T + 0.007, -1.47], [Math.PI / 2, 0, 0]);
  add(mon, rbox(0.06, 0.29, 0.03, 0.008), dark, [0, T + 0.15, -1.535], [-0.06, 0, 0]);
  add(mon, rbox(SCREEN.w + 0.024, SCREEN.h + 0.026, 0.026, 0.008), dark, [0, SCREEN.center.y, -1.495]);
  add(mon, rbox(0.34, 0.22, 0.05, 0.03), dark, [0, SCREEN.center.y - 0.01, -1.525]);
  const screenMat = new THREE.MeshBasicMaterial({ color: '#0d1020', toneMapped: false });
  const screen = add(mon, new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat, [0, SCREEN.center.y, SCREEN.center.z]);
  screen.castShadow = false;
  // halo morado detrás del monitor: un degradado aditivo hace de luz de fondo (sin coste de luz real)
  const haloTex = canvasTex(256, 256, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(150,100,255,0.3)');
    gr.addColorStop(0.5, 'rgba(120,80,255,0.1)');
    gr.addColorStop(1, 'rgba(100,60,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  const halo = add(scene, new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), [0, SCREEN.center.y + 0.03, -1.62]);
  halo.castShadow = false;
  halo.receiveShadow = false;
  // la pantalla ilumina la mesa y el teclado con luz fría
  const screenGlow = new THREE.PointLight('#8ea4ff', 0.32, 1.4, 2);
  screenGlow.position.set(0, SCREEN.center.y - 0.06, -1.36);
  screenGlow.name = 'screenGlow';
  scene.add(screenGlow);
  items.push({ key: 'monitor', root: mon, label: 'Monitor · ver el resumen de cerca' });

  // ───────── teclado mecánico TKL en ISO español (con su Ñ), caja de aluminio y RGB por tecla ─────────
  const U = 0.019; // 1u: lo que mide una tecla normal
  const kb = group(g, [-0.03, T, -1.225], [0.045, 0, 0]);
  const KW = 18.25 * U + 0.026;
  const KD = 6.4 * U + 0.026;
  const kbAlu = mat('#b9b2d8', { roughness: 0.5, metalness: 0.45 });
  add(kb, rbox(KW, 0.018, KD, 0.006), kbAlu, [0, 0.009, 0]);
  // marco elevado alrededor de las teclas (caja "high profile")
  const rim = 0.0115;
  add(kb, rbox(KW, 0.008, rim, 0.003), kbAlu, [0, 0.021, -KD / 2 + rim / 2]);
  add(kb, rbox(KW, 0.008, rim, 0.003), kbAlu, [0, 0.021, KD / 2 - rim / 2]);
  for (const s of [-1, 1]) add(kb, rbox(rim, 0.008, KD, 0.003), kbAlu, [s * (KW / 2 - rim / 2), 0.021, 0]);
  // tira RGB en el canto delantero: tiñe un poco la alfombrilla
  add(kb, rbox(KW - 0.03, 0.003, 0.002, 0.001), rgbMaterial(0.8), [0, 0.004, KD / 2 + 0.0004]).castShadow = false;
  // la distribución: [rótulo, ancho en u, tipo] · null = hueco
  const LAYOUT = [
    [['Esc', 1, 'x'], [null, 1], ['F1'], ['F2'], ['F3'], ['F4'], [null, 0.5], ['F5', 1, 'm'], ['F6', 1, 'm'], ['F7', 1, 'm'], ['F8', 1, 'm'], [null, 0.5], ['F9'], ['F10'], ['F11'], ['F12'], [null, 0.25], ['Impr', 1, 'm'], ['Bloq', 1, 'm'], ['Pausa', 1, 'm']],
    [['º'], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9'], ['0'], ["'"], ['¡'], ['⌫', 2, 'm'], [null, 0.25], ['Ins', 1, 'm'], ['Inicio', 1, 'm'], ['RePág', 1, 'm']],
    [['Tab', 1.5, 'm'], ['Q'], ['W'], ['E'], ['R'], ['T'], ['Y'], ['U'], ['I'], ['O'], ['P'], ['`'], ['+'], ['↵', 1.5, 'e'], [null, 0.25], ['Supr', 1, 'm'], ['Fin', 1, 'm'], ['AvPág', 1, 'm']],
    [['Mayús', 1.75, 'm'], ['A'], ['S'], ['D'], ['F'], ['G'], ['H'], ['J'], ['K'], ['L'], ['Ñ', 1, 'n'], ['´'], ['Ç'], ['', 1.25, 'e2']],
    [['⇧', 1.25, 'm'], ['<'], ['Z'], ['X'], ['C'], ['V'], ['B'], ['N'], ['M'], [','], ['.'], ['-'], ['⇧', 2.75, 'm'], [null, 1.25], ['▲', 1, 'm']],
    [['Ctrl', 1.25, 'm'], ['◆', 1.25, 'm'], ['Alt', 1.25, 'm'], ['', 6.25, 's'], ['AltGr', 1.25, 'm'], ['Fn', 1.25, 'm'], ['☰', 1.25, 'm'], ['Ctrl', 1.25, 'm'], [null, 0.25], ['◀', 1, 'm'], ['▼', 1, 'm'], ['▶', 1, 'm']],
  ];
  const ROWZ = [0, 1.4, 2.4, 3.4, 4.4, 5.4];
  const CAPS = { a: '#e7e2f1', m: '#8b80bd', x: '#ff5ec8', n: '#ffd65e', e: '#5df2ff', e2: '#5df2ff', s: '#8b80bd' };
  const keys = [];
  LAYOUT.forEach((row, r) => {
    let x = 0;
    for (const [label, w = 1, kind = 'a'] of row) {
      if (label !== null) keys.push({ label, w, kind, cx: (x + w / 2 - 9.125) * U, cz: (ROWZ[r] + 0.5 - 3.2) * U, r });
      x += w;
    }
  });
  // teclas con perfil: falda abajo y la parte de arriba más estrecha (como un DSA), una malla instanciada por ancho
  const capGeo = new Map();
  const capFor = (w, rows = 1) => {
    const k = `${w}x${rows}`;
    if (!capGeo.has(k)) {
      const bw = w * U - 0.0017;
      const bd = rows * U - 0.0017;
      const base = rbox(bw, 0.0056, bd, 0.0012, 2).translate(0, 0.0028, 0);
      const top = rbox(bw - 0.0042, 0.003, bd - 0.0042, 0.0016, 2).translate(0, 0.0064, 0);
      capGeo.set(k, mergeGeometries([base, top]));
    }
    return capGeo.get(k);
  };
  const groups = new Map();
  for (const key of keys) {
    const rows = key.kind === 'e2' ? 2 : 1;
    const id = `${key.w}x${rows}`;
    if (!groups.has(id)) groups.set(id, { geo: capFor(key.w, rows), list: [] });
    groups.get(id).list.push(key);
  }
  const capMat = mat('#ffffff', { roughness: 0.46 });
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  const CAP_Y = 0.0215;
  for (const { geo, list } of groups.values()) {
    const im = new THREE.InstancedMesh(geo, capMat, list.length);
    list.forEach((key, i) => {
      // la parte de abajo del Enter ISO sube hasta la fila de arriba
      const dz = key.kind === 'e2' ? -U / 2 : 0;
      im.setMatrixAt(i, m4.makeTranslation(key.cx, CAP_Y, key.cz + dz));
      im.setColorAt(i, col.set(CAPS[key.kind] ?? CAPS.a));
    });
    im.castShadow = true;
    im.receiveShadow = true;
    kb.add(im);
  }
  // rótulos: una sola textura transparente encima de todas las teclas
  const PXU = 112;
  const legendTex = canvasTex(Math.round(18.25 * PXU), Math.round(6.4 * PXU), (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const key of keys) {
      if (!key.label) continue;
      const x = (key.cx / U + 9.125) * PXU;
      const y = (key.cz / U + 3.2) * PXU;
      const short = key.label.length === 1;
      ctx.fillStyle = key.kind === 'm' ? '#f1edfb' : '#3b3352';
      font(ctx, short ? 34 : 20, 600, short ? F.sans : F.mono);
      ctx.fillText(key.label, x, y + 1);
    }
    // en la barra espaciadora, el fantasmita de Computerror
    const sp = keys.find((k) => k.kind === 's');
    const gx = (sp.cx / U + 9.125) * PXU - 15;
    const gy = (sp.cz / U + 3.2) * PXU - 13;
    ctx.fillStyle = '#e7e2f1';
    ['.####.', '######', '#.##.#', '######', '#.#.#.'].forEach((row, y) => [...row].forEach((c, xx) => c === '#' && ctx.fillRect(gx + xx * 5, gy + y * 5, 5, 5)));
  });
  const legends = add(kb, new THREE.PlaneGeometry(18.25 * U, 6.4 * U), mat('#ffffff', { map: legendTex, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [0, CAP_Y + 0.0081, 0], [-Math.PI / 2, 0, 0]);
  legends.castShadow = false;
  legends.renderOrder = 2;
  // la placa: oscura, con la luz de cada LED asomando entre las teclas
  const maskTex = canvasTex(Math.round(18.25 * 48), Math.round(6.4 * 48), (ctx, W, H) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    for (const key of keys) {
      const x = (key.cx / U + 9.125) * 48;
      const y = (key.cz / U + 3.2 - (key.kind === 'e2' ? 0.5 : 0)) * 48;
      const rw = key.w * 26;
      const gr = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rw, 30));
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - rw - 30, y - 40, (rw + 30) * 2, 80);
    }
  }, { srgb: false });
  add(kb, new THREE.PlaneGeometry(18.25 * U + 0.004, 6.4 * U + 0.004), rgbMaterial(0.75, maskTex), [0, 0.0185, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  // cable en espiral con conector de aviador, hacia detrás del monitor
  const cableMat = mat('#d8d2ea', { roughness: 0.55 });
  const kbBack = -KD / 2;
  add(kb, cyl(0.0045, 0.0045, 0.012, 16), kbAlu, [-0.06, 0.008, kbBack - 0.006], [Math.PI / 2, 0, 0]);
  add(kb, tube(coil([-0.06, 0.006, kbBack - 0.012], [0.04, 0.005, kbBack - 0.07], 0.0042, 16), 0.0016, 360, 6), cableMat);
  add(kb, cyl(0.0058, 0.0058, 0.016, 16), kbAlu, [0.048, 0.006, kbBack - 0.075], [Math.PI / 2, 0, 0.4]);
  add(kb, cyl(0.0058, 0.0052, 0.012, 16), mat('#1c1c24', { roughness: 0.4, metalness: 0.5 }), [0.055, 0.006, kbBack - 0.089], [Math.PI / 2, 0, 0.4]);
  add(kb, tube([[0.06, 0.005, kbBack - 0.095], [0.1, 0.004, kbBack - 0.15], [0.2, 0.004, kbBack - 0.21], [0.32, 0.004, kbBack - 0.24], [0.45, 0.004, kbBack - 0.33]], 0.0022, 48, 6), cableMat);

  // ratón: cuerpo, botones, rueda y su anillo RGB
  const mouse = group(g, [0.28, T, -1.21], [0, -0.12, 0]);
  const mouseMat = mat('#1c1d26', { roughness: 0.32, metalness: 0.25 });
  add(mouse, sphere(0.032, 32, 20), mouseMat, [0, 0.013, 0], [0, 0, 0], [0.95, 0.52, 1.45]);
  add(mouse, rbox(0.0012, 0.004, 0.036, 0.0005, 1), mat('#07070a'), [0, 0.0285, -0.024], [-0.32, 0, 0]).castShadow = false;
  add(mouse, cyl(0.0052, 0.0052, 0.004, 16), mat('#3a3b48', { roughness: 0.6 }), [0, 0.0272, -0.026], [0, 0, Math.PI / 2]);
  add(mouse, new THREE.TorusGeometry(0.03, 0.0014, 6, 48), rgbMaterial(0.9), [0, 0.005, 0], [Math.PI / 2, 0, 0], [0.95, 1.45, 1]).castShadow = false;
  add(mouse, new THREE.CircleGeometry(0.006, 6), rgbMaterial(0.8), [0, 0.0287, 0.018], [-Math.PI / 2 + 0.35, 0, 0]).castShadow = false;

  // ───────── torre del PC: cristal templado, placa, gráfica, refrigeración líquida y cables ─────────
  const pc = group(g, [0.68, T, -1.53], [0, 0.5, 0]); // girada hacia la silla: el cristal se ve, no de canto
  const PW = 0.22;
  const PH = 0.46;
  const PD = 0.42;
  const caseMat = mat('#111218', { roughness: 0.42, metalness: 0.45 });
  const darkMetal = mat('#16171f', { roughness: 0.38, metalness: 0.65 });
  // chasis: lateral de la placa, techo, suelo, trasera y el marco del frontal
  add(pc, rbox(0.012, PH, PD, 0.004), caseMat, [PW / 2 - 0.006, PH / 2, 0]);
  add(pc, rbox(PW, 0.014, PD, 0.005), caseMat, [0, PH - 0.007, 0]);
  add(pc, rbox(PW, 0.02, PD, 0.005), caseMat, [0, 0.01, 0]);
  add(pc, rbox(PW, PH, 0.01, 0.004), caseMat, [0, PH / 2, -PD / 2 + 0.005]);
  add(pc, rbox(PW, 0.024, 0.016, 0.004), caseMat, [0, PH - 0.012, PD / 2 - 0.008]);
  add(pc, rbox(PW, 0.03, 0.016, 0.004), caseMat, [0, 0.015, PD / 2 - 0.008]);
  for (const s of [-1, 1]) add(pc, rbox(0.01, PH, 0.014, 0.003), caseMat, [s * (PW / 2 - 0.005), PH / 2, PD / 2 - 0.007]);
  // frontal de malla: deja pasar la luz de los ventiladores
  const meshTex = canvasTex(128, 256, (ctx, W, H) => {
    ctx.fillStyle = '#1b1c24';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#050507';
    for (let y = 3, r = 0; y < H; y += 6, r++) for (let x = r % 2 ? 3 : 6; x < W; x += 6) ctx.fillRect(x - 1.6, y - 1.6, 3.2, 3.2);
  }, { repeat: [2, 2] });
  add(pc, new THREE.PlaneGeometry(PW - 0.02, PH - 0.05), new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.55, metalness: 0.4, transparent: true, opacity: 0.7 }), [0, PH / 2, PD / 2 - 0.004]).castShadow = false;
  // tira de luz vertical en la esquina del frontal y botonera de arriba
  add(pc, rbox(0.003, PH - 0.07, 0.003, 0.001), rgbMaterial(0.9), [-PW / 2 + 0.012, PH / 2, PD / 2 + 0.0008]).castShadow = false;
  add(pc, cyl(0.0075, 0.0075, 0.003, 24), darkMetal, [-0.05, PH + 0.0015, PD / 2 - 0.03]);
  add(pc, new THREE.TorusGeometry(0.0075, 0.0009, 6, 28), glow('#5df2ff', 0.9), [-0.05, PH + 0.0031, PD / 2 - 0.03], [Math.PI / 2, 0, 0]).castShadow = false;
  [[-0.02, 0.009], [0.0, 0.009], [0.02, 0.006], [0.038, 0.0035]].forEach(([x, w]) => add(pc, new THREE.PlaneGeometry(w, 0.0035), mat('#050507', { roughness: 0.6 }), [x, PH + 0.0003, PD / 2 - 0.03], [-Math.PI / 2, 0, 0]).castShadow = false);
  // cristal templado con su serigrafía negra, reflejo y tornillos de mano
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#cdd8ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, envMapIntensity: 3 });
  const glassX = -PW / 2 - 0.0015;
  add(pc, new THREE.PlaneGeometry(PD - 0.006, PH - 0.006), glassMat, [glassX, PH / 2, 0], [0, -Math.PI / 2, 0]).castShadow = false;
  const print = mat('#060609', { roughness: 0.3, metalness: 0.2 });
  add(pc, new THREE.PlaneGeometry(PD - 0.006, 0.016), print, [glassX - 0.0003, PH - 0.011, 0], [0, -Math.PI / 2, 0]).castShadow = false;
  add(pc, new THREE.PlaneGeometry(PD - 0.006, 0.016), print, [glassX - 0.0003, 0.011, 0], [0, -Math.PI / 2, 0]).castShadow = false;
  for (const s of [-1, 1]) add(pc, new THREE.PlaneGeometry(0.014, PH - 0.006), print, [glassX - 0.0003, PH / 2, s * (PD / 2 - 0.01)], [0, -Math.PI / 2, 0]).castShadow = false;
  const shine = canvasTex(256, 256, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    const gr = ctx.createLinearGradient(0, H, W, 0);
    gr.addColorStop(0.28, 'rgba(255,255,255,0)');
    gr.addColorStop(0.36, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.42, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(0.53, 'rgba(255,255,255,0.3)');
    gr.addColorStop(0.57, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  add(pc, new THREE.PlaneGeometry(PD - 0.04, PH - 0.04), new THREE.MeshBasicMaterial({ map: shine, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false }), [glassX - 0.0006, PH / 2, 0], [0, -Math.PI / 2, 0]).castShadow = false;
  for (const y of [0.012, PH - 0.012]) for (const z of [-PD / 2 + 0.012, PD / 2 - 0.016]) add(pc, cyl(0.0045, 0.0045, 0.004, 16), mat('#9aa0b4', { roughness: 0.3, metalness: 0.9 }), [glassX - 0.002, y, z], [0, 0, Math.PI / 2]);

  // placa base (dibujada) y sus piezas en relieve
  const MX = PW / 2 - 0.013;
  const MBY = 0.275;
  const MBZ = -0.035;
  const MBS = 0.33;
  const at = (u, v) => [MBY + MBS / 2 - v * MBS, MBZ - MBS / 2 + u * MBS]; // (u,v) de la textura → (y, z)
  const mbTex = canvasTex(512, 512, drawBoard);
  add(pc, new THREE.PlaneGeometry(MBS, MBS), mat('#ffffff', { map: mbTex, roughness: 0.55, metalness: 0.2 }), [MX, MBY, MBZ], [0, -Math.PI / 2, 0]).castShadow = false;
  const sinkMat = mat('#2b2d38', { roughness: 0.35, metalness: 0.8 });
  const box3 = (u0, v0, u1, v1, depth, m) => {
    const [ya, za] = at(u0, v0);
    const [yb, zb] = at(u1, v1);
    return add(pc, rbox(depth, Math.abs(ya - yb), Math.abs(zb - za), 0.002, 2), m, [MX - depth / 2, (ya + yb) / 2, (za + zb) / 2]);
  };
  box3(0.17, 0.12, 0.29, 0.46, 0.016, sinkMat); // disipadores de la alimentación (VRM)
  box3(0.25, 0.05, 0.62, 0.14, 0.014, sinkMat);
  const io = box3(0.0, 0.03, 0.15, 0.44, 0.022, darkMetal); // tapa del panel trasero
  io.castShadow = false;
  {
    const [ya] = at(0, 0.06);
    const [yb] = at(0, 0.41);
    const [, zc] = at(0.143, 0);
    add(pc, rbox(0.0015, ya - yb, 0.002, 0.0005), rgbMaterial(0.8), [MX - 0.023, (ya + yb) / 2, zc]).castShadow = false;
  }
  box3(0.7, 0.72, 0.9, 0.9, 0.01, sinkMat); // disipador del chipset
  // RAM: cuatro módulos con difusor RGB
  for (let i = 0; i < 4; i++) {
    const u = 0.7 + i * 0.038;
    const [ya] = at(u, 0.08);
    const [yb, z] = at(u, 0.48);
    add(pc, rbox(0.034, ya - yb, 0.0058, 0.0015), darkMetal, [MX - 0.017, (ya + yb) / 2, z]);
    add(pc, rbox(0.004, ya - yb - 0.004, 0.006, 0.0015), rgbMaterial(0.9), [MX - 0.036, (ya + yb) / 2, z]).castShadow = false;
  }
  // gráfica en horizontal: carcasa, placa trasera y la tira con el nombre (edición Computerror)
  const gpu = group(pc, [MX - 0.064, 0.212, -0.05]);
  add(gpu, rbox(0.124, 0.052, 0.3, 0.01), mat('#1d1e27', { roughness: 0.34, metalness: 0.6 }));
  add(gpu, rbox(0.118, 0.004, 0.292, 0.0015), mat('#2e303c', { roughness: 0.3, metalness: 0.85 }), [0.002, 0.028, 0]);
  add(gpu, rbox(0.004, 0.024, 0.1, 0.002), mat('#3a3c4a', { roughness: 0.3, metalness: 0.8 }), [-0.062, 0.0, 0.1]);
  const gpuName = canvasTex(512, 48, (ctx, W, H) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 34, 600, F.pixel);
    ctx.fillText('COMPUTERROR  EDITION', W / 2, H / 2 + 2);
  }, { srgb: false });
  add(gpu, new THREE.PlaneGeometry(0.17, 0.016), rgbMaterial(1.0, gpuName), [-0.0622, 0.006, -0.04], [0, -Math.PI / 2, 0]).castShadow = false;
  add(gpu, rbox(0.002, 0.004, 0.27, 0.001), rgbMaterial(0.7), [-0.0622, -0.017, 0]).castShadow = false;
  add(gpu, rbox(0.12, 0.05, 0.004, 0.001), mat('#9aa0b4', { roughness: 0.3, metalness: 0.9 }), [0, 0, -0.152]); // chapa trasera
  // refrigeración líquida: bomba con pantallita, radiador arriba y los dos tubos
  const [pumpY, pumpZ] = at(0.45, 0.28);
  const pump = group(pc, [MX - 0.002, pumpY, pumpZ], [0, -Math.PI / 2, 0]);
  add(pump, cyl(0.033, 0.033, 0.024, 40), mat('#17181f', { roughness: 0.3, metalness: 0.6 }), [0, 0, 0.012], [Math.PI / 2, 0, 0]);
  const pumpRing = add(pump, new THREE.TorusGeometry(0.029, 0.0026, 10, 48), rgbMaterial(1.0), [0, 0, 0.0245]);
  pumpRing.castShadow = false;
  const lcd = document.createElement('canvas');
  lcd.width = lcd.height = 128;
  const lcdTex = new THREE.CanvasTexture(lcd);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  add(pump, new THREE.CircleGeometry(0.025, 40), new THREE.MeshBasicMaterial({ map: lcdTex, color: new THREE.Color(0.85, 0.85, 0.85) }), [0, 0, 0.0252]).castShadow = false;
  const drawLcd = (temp, blink) => {
    const c = lcd.getContext('2d');
    const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, '#2a1c5c');
    gr.addColorStop(1, '#0b0820');
    c.fillStyle = gr;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#c9b6ff';
    ['.####.', '######', blink ? '######' : '#.##.#', '######', '#.#.#.'].forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && c.fillRect(46 + x * 6, 30 + y * 6, 6, 6)));
    c.fillStyle = '#5df2ff';
    c.textAlign = 'center';
    font(c, 26, 600, F.pixel);
    c.fillText(`${temp}°C`, 64, 96);
    lcdTex.needsUpdate = true;
  };
  drawLcd(41, false);
  const hose = mat('#15151b', { roughness: 0.62 });
  const radY = PH - 0.034;
  add(pc, rbox(0.11, 0.026, 0.3, 0.004), mat('#1a1b22', { roughness: 0.5, metalness: 0.5 }), [-0.02, radY, -0.01]);
  const finTex = canvasTex(256, 32, (ctx, W, H) => {
    ctx.fillStyle = '#26272f';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0b0b0f';
    for (let x = 0; x < W; x += 3) ctx.fillRect(x, 3, 1, H - 6);
  });
  add(pc, new THREE.PlaneGeometry(0.28, 0.02), mat('#ffffff', { map: finTex, roughness: 0.6, metalness: 0.4 }), [-0.0755, radY, -0.01], [0, -Math.PI / 2, 0]).castShadow = false;
  add(pc, tube([[MX - 0.03, pumpY + 0.012, pumpZ + 0.02], [MX - 0.06, pumpY + 0.05, pumpZ + 0.05], [-0.03, radY - 0.04, 0.12], [-0.04, radY - 0.016, 0.135]], 0.0055, 32, 10), hose);
  add(pc, tube([[MX - 0.03, pumpY - 0.012, pumpZ + 0.024], [MX - 0.072, pumpY + 0.03, pumpZ + 0.08], [-0.012, radY - 0.05, 0.13], [-0.005, radY - 0.016, 0.142]], 0.0055, 32, 10), hose);
  // cubierta de la fuente con el logo de darío-os y su rejilla
  add(pc, rbox(PW - 0.026, 0.1, PD - 0.03, 0.005), darkMetal, [-0.002, 0.07, 0]);
  const shroudTex = canvasTex(512, 128, (ctx, W, H) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    font(ctx, 44, 600, F.pixel);
    ctx.fillText('◆ darío-os', 34, H / 2 + 2);
    for (let x = 330; x < W - 30; x += 14) ctx.fillRect(x, 30, 6, H - 60);
  }, { srgb: false });
  add(pc, new THREE.PlaneGeometry(0.3, 0.075), rgbMaterial(0.55, shroudTex), [-PW / 2 + 0.0095, 0.072, 0.0], [0, -Math.PI / 2, 0]).castShadow = false;
  add(pc, rbox(0.002, 0.003, PD - 0.06, 0.001), rgbMaterial(0.6), [-PW / 2 + 0.0105, 0.1195, 0]).castShadow = false;
  // cables mallados: el de 24 pines, el de la gráfica y el del procesador
  const sleeve = [mat('#bdb8d0', { roughness: 0.75 }), mat('#5d43c8', { roughness: 0.75 })];
  const bundle = (pts, n, dir) => {
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 0.0046;
      add(pc, tube(pts.map(([x, y, z]) => [x + dir[0] * off, y + dir[1] * off, z + dir[2] * off]), 0.0022, 40, 6), sleeve[i % 2]).castShadow = false;
    }
  };
  {
    const [y24, z24] = at(0.95, 0.45);
    bundle([[MX - 0.006, y24, z24 - 0.004], [MX - 0.03, y24 - 0.008, z24 + 0.006], [MX - 0.056, 0.17, z24 + 0.006], [MX - 0.056, 0.124, z24 + 0.004]], 8, [0, 0, 1]);
  }
  bundle([[-0.031, 0.213, 0.05], [-0.05, 0.208, 0.058], [-0.056, 0.16, 0.08], [-0.05, 0.124, 0.096]], 4, [0, 0, 1]);
  {
    const [ye, ze] = at(0.08, 0.0);
    bundle([[MX - 0.006, ye - 0.01, ze + 0.02], [MX - 0.03, PH - 0.03, ze + 0.02], [MX - 0.03, PH - 0.02, ze - 0.004]], 3, [0, 0, 1]);
  }
  // ventiladores: tres delante, uno detrás y el aro de la bomba
  const fans = [];
  const bladeMat = mat('#22232d', { roughness: 0.5, transparent: true, opacity: 0.9 });
  const fanRing = rgbMaterial(1.0);
  const fan = (pos, rotY) => {
    const f = group(pc, pos, [0, rotY, 0]);
    add(f, new THREE.TorusGeometry(0.052, 0.0042, 10, 48), fanRing).castShadow = false;
    add(f, new THREE.TorusGeometry(0.057, 0.003, 6, 48), darkMetal, [0, 0, -0.004]).castShadow = false;
    const blades = group(f, [0, 0, -0.004]);
    for (let b = 0; b < 7; b++) {
      const pivot = group(blades, [0, 0, 0], [0, 0, (b / 7) * Math.PI * 2]);
      add(pivot, rbox(0.017, 0.04, 0.002, 0.006), bladeMat, [0, 0.03, 0], [0, 0.45, 0]).castShadow = false;
    }
    add(f, cyl(0.015, 0.015, 0.008, 24), mat('#0c0c10', { roughness: 0.3 }), [0, 0, -0.003], [Math.PI / 2, 0, 0]);
    fans.push({ blades });
  };
  for (let i = 0; i < 3; i++) fan([0, 0.1 + i * 0.13, PD / 2 - 0.03], 0);
  fan([0, 0.34, -PD / 2 + 0.03], Math.PI);
  // tira de LED en el techo y una luz suave dentro: así se ve todo lo de dentro
  add(pc, rbox(0.004, 0.003, PD - 0.08, 0.001), rgbMaterial(0.7), [-PW / 2 + 0.02, PH - 0.016, 0]).castShadow = false;
  const caseLight = new THREE.PointLight('#c4b4ff', 0.55, 0.62, 2);
  caseLight.position.set(-0.06, 0.36, -0.03);
  caseLight.name = 'caseLight';
  pc.add(caseLight);
  // y otra abajo, fría, que saca la gráfica y la cubierta de la fuente
  const caseLow = new THREE.PointLight('#8fd8ff', 0.28, 0.45, 2);
  caseLow.position.set(-0.07, 0.16, 0.06);
  pc.add(caseLow);
  items.push({ key: 'likes:pc', root: pc, label: 'PC · fuera de clase' });
  const pcState = { lcdT: 0, temp: 41 };

  // ───────── flexo de arquitecto ─────────
  const lampG = group(g, [-0.88, T, -1.67]);
  const lampBlack = mat('#1b1c22', { roughness: 0.35, metalness: 0.5 });
  add(lampG, cyl(0.06, 0.068, 0.02, 32), lampBlack, [0, 0.01, 0]);
  const p0 = new THREE.Vector3(0, 0.02, 0);
  const p1 = new THREE.Vector3(0.05, 0.36, 0.06);
  const p2 = new THREE.Vector3(0.24, 0.42, 0.18);
  rod(lampG, p0, p1, 0.006, lampBlack);
  rod(lampG, p1, p2, 0.006, lampBlack);
  add(lampG, sphere(0.012), lampBlack, p1.toArray());
  const head = group(lampG, p2.toArray());
  head.lookAt(new THREE.Vector3(0.36, 0, 0.47).add(lampG.position));
  const shade = add(head, lathe([[0.001, 0], [0.02, 0.005], [0.03, 0.03], [0.055, 0.085], [0.057, 0.088]], 32), mat('#1b1c22', { roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  shade.castShadow = false;
  // bombilla y el interior de la pantalla: se apagan de verdad con la luz
  const bulbOn = new THREE.Color('#ffd9a0').multiplyScalar(1.7);
  const bulbOff = new THREE.Color('#4a4438');
  // (empieza apagado: se enciende con un clic)
  const bulbMat = new THREE.MeshBasicMaterial({ color: bulbOff.clone(), toneMapped: false });
  add(head, sphere(0.02), bulbMat, [0, 0, 0.05]).castShadow = false;
  const innerOn = new THREE.Color('#ffc27a').multiplyScalar(0.55);
  const innerOff = new THREE.Color('#101014');
  const innerMat = new THREE.MeshBasicMaterial({ color: innerOff.clone(), side: THREE.BackSide });
  add(head, lathe([[0.004, 0.004], [0.019, 0.008], [0.028, 0.032], [0.052, 0.084]], 32), innerMat, [0, 0, 0], [Math.PI / 2, 0, 0]).castShadow = false;
  const LAMP = 1.15;
  const lampLight = new THREE.SpotLight('#ffc48a', 0, 0, 0.62, 0.95, 2);
  lampLight.name = 'lampLight';
  lampLight.position.set(0, 0, 0.06);
  head.add(lampLight);
  lampLight.target.position.set(0, 0, 1);
  head.add(lampLight.target);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.shadow.bias = -0.0008;
  lampLight.shadow.normalBias = 0.02;
  items.push({ key: 'lamp', root: lampG, label: 'Flexo · encender o apagar', halo: 'pool' });
  const lamp = { target: 0, level: 0, flicker: 0, dirty: false };

  // ───────── móvil (se enciende con cada mensaje) ─────────
  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.width = 256;
  phoneCanvas.height = 512;
  const phoneTex = new THREE.CanvasTexture(phoneCanvas);
  phoneTex.colorSpace = THREE.SRGBColorSpace;
  // (la pantalla brilla un poco siempre: con el flexo apagado, si no, no se vería)
  const phoneScreen = new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false, color: new THREE.Color(0.78, 0.78, 0.78) });
  const phone = group(g, [0.4, T, -1.15], [0, -0.42, 0]);
  add(phone, rbox(0.074, 0.009, 0.155, 0.008), mat('#1d1e26', { roughness: 0.3, metalness: 0.5 }), [0, 0.0045, 0]);
  add(phone, new THREE.PlaneGeometry(0.068, 0.148), phoneScreen, [0, 0.0094, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  let phoneMsg = null;
  let phoneMin = -1;
  const drawPhone = (msg) => {
    phoneMsg = msg;
    const ctx = phoneCanvas.getContext('2d');
    const gr = ctx.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#2b1f5c');
    gr.addColorStop(1, '#0f1230');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 256, 512);
    const d = new Date();
    phoneMin = d.getMinutes();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    font(ctx, 64, 600, F.sans);
    ctx.fillText(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, 128, 120);
    if (msg) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.roundRect(16, 170, 224, 96, 18);
      ctx.fill();
      ctx.fillStyle = '#1a1730';
      ctx.textAlign = 'left';
      font(ctx, 18, 600, F.sans);
      ctx.fillText(msg.from, 30, 200);
      font(ctx, 18, 400, F.sans);
      fitText(ctx, msg.text, 200, 18, 400, F.sans);
      ctx.fillText(msg.text, 30, 232);
    }
    phoneTex.needsUpdate = true;
  };
  drawPhone(null);
  // la hora del móvil va con la del monitor (si no, se queda en la de cuando cargó la página)
  setInterval(() => {
    if (new Date().getMinutes() !== phoneMin) drawPhone(phoneMsg);
  }, 5000);
  items.push({ key: 'contact', root: phone, label: 'Móvil · contacto' });

  // ───────── CV impreso con un clip ─────────
  // la hoja es el propio PDF (cv.cvSheet: la misma página en imagen, 3 px por milímetro); mientras carga,
  // o si no está, un boceto de su maqueta: la columna negra con su filo rojo y el nombre
  const cvTex = canvasTex(630, 891, (ctx, W, H) => {
    ctx.fillStyle = '#fbfaf7';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1a1a1d';
    ctx.fillRect(0, 0, 198, H);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(194, 0, 4, H);
    const [first, ...rest] = (cv.fullName ?? cv.name).toUpperCase().split(' ');
    let size = 34;
    font(ctx, size, 700, F.sans);
    while (ctx.measureText(`${first} ${rest.join(' ')}`).width > W - 262 && size > 20) font(ctx, --size, 700, F.sans);
    ctx.fillStyle = '#141416';
    ctx.fillText(first, 226, 70);
    ctx.fillStyle = '#c8102e';
    ctx.fillText(rest.join(' '), 226 + ctx.measureText(`${first} `).width, 70);
  });
  if (cv.cvSheet) {
    const img = new Image();
    img.onload = () => {
      const ctx = cvTex.image.getContext('2d');
      ctx.drawImage(img, 0, 0, cvTex.image.width, cvTex.image.height);
      cvTex.needsUpdate = true;
    };
    img.src = cv.cvSheet;
  }
  const cvG = group(g, [-0.44, T, -1.2], [0, 0.14, 0], [0.9, 1, 0.9]);
  // papel mate de verdad (Lambert: sin brillo especular), que con el flexo tan cerca hacía de espejo,
  // y con un pelín de luz propia: con el flexo apagado, si no, la hoja casi no se ve
  const sheet = new THREE.MeshLambertMaterial({ color: '#dcd8ce', emissive: '#dcd8ce', emissiveIntensity: 0.1 });
  for (let i = 0; i < 3; i++) add(cvG, new THREE.BoxGeometry(0.21, 0.0012, 0.297), sheet, [i * 0.004, 0.0006 + i * 0.0013, -i * 0.003], [0, i * 0.03, 0]);
  add(cvG, new THREE.PlaneGeometry(0.21, 0.297), new THREE.MeshLambertMaterial({ color: '#d6d1c5', map: cvTex, emissive: '#ffffff', emissiveMap: cvTex, emissiveIntensity: 0.17 }), [0.008, 0.0046, -0.006], [-Math.PI / 2, 0, 0.06]).castShadow = false;
  add(cvG, tube([[-0.05, 0.006, -0.14], [-0.05, 0.007, -0.16], [-0.035, 0.007, -0.16], [-0.035, 0.006, -0.12]], 0.0016, 24, 6), mat('#c9ccd6', { metalness: 0.9, roughness: 0.25 }));
  items.push({ key: 'cv', root: cvG, label: 'CV impreso · descargar en PDF' });

  // ───────── taza: chocolate caliente con nubes ─────────
  const mug = group(g, [0.47, T, -1.34]);
  const mugMat = mat('#2b2440', { roughness: 0.3 });
  add(mug, lathe([[0, 0], [0.036, 0], [0.04, 0.004], [0.04, 0.09], [0.036, 0.09], [0.036, 0.012], [0, 0.012]], 40), mugMat);
  add(mug, new THREE.TorusGeometry(0.022, 0.006, 10, 24, Math.PI * 1.2), mugMat, [0.04, 0.048, 0], [0, 0, -Math.PI * 0.6]);
  // el chocolate: espeso, con su brillo, y más claro en el borde, donde sube un poco por la taza y
  // quedan cuatro burbujitas de espuma
  const chocoTex = canvasTex(128, 128, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, '#552b17');
    gr.addColorStop(0.8, '#5f331d');
    gr.addColorStop(0.93, '#86512f');
    gr.addColorStop(1, '#9a6440');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    const r = rng(11);
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2;
      const d = W / 2 - 1.5 - r() * r() * 7;
      ctx.fillStyle = `rgba(196,150,112,${(0.25 + r() * 0.35).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, 0.7 + r() * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const SURF = 0.081; // la superficie del chocolate (el disco va de 0.079 a 0.081)
  add(mug, cyl(0.035, 0.035, 0.002, 32), mat('#ffffff', { map: chocoTex, roughness: 0.36 }), [0, SURF - 0.001, 0]);
  // tres nubes de las pequeñas: cilindros blanditos con los cantos redondeados, medio hundidos. Se mecen
  // un poco y van dando la vuelta a la taza muy despacio, como cuando aún está recién removido
  const nubeGeo = (() => {
    const rr = 0.0062;
    const h = 0.0104;
    const c = 0.0034; // lo redondeado del canto
    const pts = [[0, 0]];
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
      pts.push([rr - c + Math.cos(a) * c, c + Math.sin(a) * c]);
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      pts.push([rr - c + Math.cos(a) * c, h - c + Math.sin(a) * c]);
    }
    pts.push([0, h]);
    const geo = lathe(pts, 22);
    geo.translate(0, -h / 2, 0); // que gire sobre su centro
    return geo;
  })();
  const nubes = [
    // color, distancia al centro, ángulo, inclinación (tumbada o de pie), cuánto asoma, sentido de giro
    { color: '#f6f0e8', d: 0.018, a: 0.35, tilt: 1.5, roll: 0.2, up: 0.0026, spin: 1 },
    { color: '#f3bccb', d: 0.0155, a: 2.45, tilt: 0.16, roll: -0.1, up: 0.0021, spin: -1 },
    { color: '#f6f0e8', d: 0.0195, a: 4.25, tilt: 1.15, roll: 0.5, up: 0.0024, spin: 1 },
  ].map((n, i) => {
    const m = add(mug, nubeGeo, mat(n.color, { roughness: 0.9 }), [0, SURF, 0], [n.tilt, n.a, n.roll], [1 + i * 0.04, 1 - i * 0.03, 1]);
    m.rotation.order = 'YXZ'; // primero se tumba y luego gira alrededor de la vertical
    m.castShadow = false;
    m.userData.noMerge = true;
    m.userData.nube = { ...n, ph: i * 2.3 };
    return m;
  });
  items.push({ key: 'taza', root: mug, label: 'Chocolate con nubes', hoverOnly: true, spark: false });
  // vapor del chocolate: unas volutas que suben, se ensanchan y se deshacen
  const steamTex = canvasTex(64, 128, (ctx, W, H) => {
    for (let i = 0; i < 7; i++) {
      const y = H * (0.15 + i * 0.12);
      const x = W / 2 + Math.sin(i * 1.7) * W * 0.16;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, W * 0.34);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    }
  });
  const steam = [];
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: '#b9c6ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.raycast = () => {};
    sp.userData.noHalo = true;
    sp.castShadow = false;
    mug.add(sp);
    steam.push(sp);
  }

  // ───────── soporte de metacrilato para las figuras ─────────
  const acrylic = new THREE.MeshPhysicalMaterial({ color: '#dfe7ff', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false });
  add(g, rbox(0.34, 0.03, 0.12, 0.006), acrylic, [STAND.x, T + 0.015, STAND.front]).castShadow = false;
  add(g, rbox(0.34, 0.075, 0.11, 0.006), acrylic, [STAND.x, T + 0.0375, STAND.back]).castShadow = false;
  // luz de vitrina: un foco cálido y estrecho desde arriba a la izquierda (del lado del flexo), para
  // que las figuras tengan su luz, sus brillos y su sombra, en vez de quedarse en la penumbra
  const figSpot = new THREE.SpotLight('#ffe6cc', 2.2, 1.5, 0.4, 0.8, 2);
  figSpot.name = 'figSpot';
  figSpot.position.set(STAND.x - 0.16, T + 0.6, STAND.front + 0.3);
  figSpot.target.position.set(STAND.x + 0.01, T + 0.05, (STAND.front + STAND.back) / 2);
  g.add(figSpot, figSpot.target);
  // y una tira de LED en el canto delantero de cada escalón (luz suave hacia arriba)
  const led = glow('#ffd2a6', 0.9);
  for (const [z, y] of [[STAND.front + 0.0605, T + 0.0012], [STAND.back + 0.0555, T + 0.0312]]) {
    const strip = add(g, rbox(0.32, 0.0018, 0.0012, 0.0006, 1), led, [STAND.x, y, z]);
    strip.castShadow = false;
    strip.userData.noHalo = true;
  }

  // ───────── interruptor de las IAs: una cajita en la mesa, a la derecha del soporte ─────────
  // El de toda la vida de las regletas: un basculante rojo en su marco cuadrado, sobre una cajita blanca
  // con la cara inclinada hacia la silla. En ON (apretado por la «I») se enciende en rojo y las figuras
  // salen de la peana a por cada respuesta y se meten en la pantalla; en OFF (apretado por la «O») se
  // apaga, aunque el botón sigue siendo rojo, y contestan sin moverse de su sitio. Por detrás le sale el
  // cable que va al soporte: es lo que enciende y apaga.
  const BOX = { w: 0.052, d: 0.048, hf: 0.016, hb: 0.046 };
  const SW = { x: STAND.x + 0.17 + 0.046, z: STAND.front + 0.01 };
  const yaw = Math.atan2(0 - SW.x, -0.31 - SW.z);
  const swG = group(g, [SW.x, T, SW.z], [0, yaw, 0]);
  // la caja, de perfil: un trapecio con las esquinas redondeadas, extruido a lo ancho
  const prof = new THREE.Shape();
  {
    const r = 0.004;
    const f = BOX.d / 2;
    const b = -BOX.d / 2;
    const len = Math.hypot(BOX.d, BOX.hb - BOX.hf);
    const ux = -BOX.d / len;
    const uy = (BOX.hb - BOX.hf) / len;
    prof.moveTo(b + r, 0);
    prof.lineTo(f - r, 0);
    prof.quadraticCurveTo(f, 0, f, r);
    prof.lineTo(f, BOX.hf - r);
    prof.quadraticCurveTo(f, BOX.hf, f + ux * r, BOX.hf + uy * r);
    prof.lineTo(b - ux * r, BOX.hb - uy * r);
    prof.quadraticCurveTo(b, BOX.hb, b, BOX.hb - r);
    prof.lineTo(b, r);
    prof.quadraticCurveTo(b, 0, b + r, 0);
  }
  const plastic = mat('#e9e6df', { roughness: 0.4 });
  add(swG, extrude(prof, BOX.w - 0.004, 0.002), plastic, [0, 0.002, 0], [0, -Math.PI / 2, 0]);
  // la cara inclinada: aquí van el marco, el hueco y el basculante (+z de la cara = hacia la silla)
  const SLOPE = Math.atan2(BOX.hb - BOX.hf, BOX.d);
  const face = group(swG, [0, 0.002 + (BOX.hf + BOX.hb) / 2 + 0.002 * Math.cos(SLOPE), 0.002 * Math.sin(SLOPE)], [SLOPE, 0, 0]);
  const flat = [-Math.PI / 2, 0, 0];
  const bezelShape = roundedRect(0.032, 0.026, 0.004);
  bezelShape.holes.push(roundedRect(0.0245, 0.0185, 0.002));
  add(face, extrude(bezelShape, 0.0024, 0.0007), mat('#131317', { roughness: 0.3, metalness: 0.1 }), [0, 0.0012, 0], flat).castShadow = false;
  add(face, new THREE.PlaneGeometry(0.0245, 0.0185), mat('#050506', { roughness: 1 }), [0, 0.0002, 0], flat).castShadow = false;
  // el basculante: rojo translúcido, con la «O» arriba y la «I» abajo en relieve
  const TILT = 0.2;
  const rocker = group(face, [0, 0.0006, 0]);
  const rockerMat = new THREE.MeshPhysicalMaterial({ color: '#b3121b', roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2, emissive: '#ff0a06', emissiveIntensity: 0 });
  add(rocker, rbox(0.0225, 0.0052, 0.0168, 0.0016), rockerMat, [0, 0.0026, 0]).castShadow = false;
  const glyphTex = canvasTex(128, 96, (ctx, W, H) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(W / 2, H * 0.27, 10, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W / 2, H * 0.6);
    ctx.lineTo(W / 2, H * 0.84);
    ctx.stroke();
  });
  const glyphOff = new THREE.Color(0.62, 0.22, 0.22);
  const glyphOn = new THREE.Color(2.0, 0.62, 0.52);
  const glyphMat = new THREE.MeshBasicMaterial({ map: glyphTex, color: glyphOff.clone(), transparent: true, depthWrite: false, toneMapped: false });
  const glyphs = add(rocker, new THREE.PlaneGeometry(0.02, 0.015), glyphMat, [0, 0.0054, 0], flat);
  glyphs.castShadow = false;
  glyphs.userData.noHalo = true;
  // el resplandor rojo que suelta sobre el marco y la caja cuando está encendido (sin luz real: un degradado)
  const swGlowTex = canvasTex(128, 128, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(255,30,20,0.9)');
    gr.addColorStop(0.35, 'rgba(255,20,14,0.32)');
    gr.addColorStop(1, 'rgba(255,10,8,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  const swGlow = add(face, new THREE.PlaneGeometry(0.075, 0.062), new THREE.MeshBasicMaterial({ map: swGlowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), [0, 0.0062, 0], flat);
  swGlow.castShadow = swGlow.receiveShadow = false;
  swGlow.userData.noHalo = true;
  swGlow.raycast = () => {};
  // el cable: sale por detrás de la caja y va por la mesa hasta un conector en el lado del soporte
  const toDesk = (x, y, z) => [SW.x + x * Math.cos(yaw) + z * Math.sin(yaw), T + y, SW.z - x * Math.sin(yaw) + z * Math.cos(yaw)];
  const swCable = mat('#e3e0d9', { roughness: 0.5 });
  const plugX = STAND.x + 0.17 + 0.006;
  add(g, tube([toDesk(0, 0.011, -BOX.d / 2 - 0.001), toDesk(0, 0.005, -BOX.d / 2 - 0.013), [SW.x - 0.016, T + 0.0028, -1.565], [plugX + 0.02, T + 0.0028, -1.598], [plugX + 0.006, T + 0.0055, -1.6]], 0.0022, 48, 8), swCable).castShadow = false;
  add(g, rbox(0.012, 0.011, 0.01, 0.002), mat('#cfcac0', { roughness: 0.45 }), [plugX, T + 0.0055, -1.6]);
  // un pósit pegado al escalón de atrás, al lado de la cajita, que dice a boli si está en ON o en OFF.
  // Es parte del interruptor (pincharlo también lo cambia); va de cara al cuarto, no girado
  const noteTex = (on) => canvasTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#ffe873';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(150,110,0,0.1)'; // la tira de pegamento
    ctx.fillRect(0, 0, W, 44);
    const shade = ctx.createLinearGradient(0, H * 0.55, 0, H); // la parte despegada, un poco en sombra
    shade.addColorStop(0, 'rgba(120,90,0,0)');
    shade.addColorStop(1, 'rgba(120,90,0,0.18)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);
    noise(ctx, W, H, 2500, on ? 3 : 4, 'rgba(120,90,0,', 'rgba(255,255,255,', 0.05, 1.2);
    ctx.translate(W / 2, H / 2 - 6);
    ctx.rotate(-0.05);
    ctx.fillStyle = ctx.strokeStyle = '#1d2b6b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 48, 400, F.hand);
    ctx.fillText('animaciones', 0, -50);
    font(ctx, 112, 400, F.hand);
    ctx.fillText(on ? 'ON' : 'OFF', 0, 30);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(on ? -56 : -80, 86);
    ctx.quadraticCurveTo(0, 96, on ? 60 : 84, 82);
    ctx.stroke();
  });
  const noteOn = noteTex(true);
  const noteOff = noteTex(false);
  const noteMat = mat('#ffffff', { map: noteOn, roughness: 0.85 });
  // 5 × 5 cm, pegado arriba y con la parte de abajo un poco despegada
  const NOTE = 0.05;
  const noteGeo = new THREE.PlaneGeometry(NOTE, NOTE, 1, 10);
  const np = noteGeo.attributes.position;
  for (let i = 0; i < np.count; i++) {
    const t = Math.max(0, (NOTE / 2 - np.getY(i)) / NOTE - 0.3) / 0.7;
    np.setZ(i, 0.004 * t * t);
  }
  noteGeo.computeVertexNormals();
  // de la cara del escalón de atrás (en la mesa) al grupo del interruptor, que está girado
  const noteAt = new THREE.Vector3(STAND.x + 0.13 - SW.x, 0.048, STAND.back + 0.0558 - SW.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
  const note = add(swG, noteGeo, noteMat, noteAt.toArray(), [0, -yaw, 0]);
  note.castShadow = false;
  // en el móvil la cajita se queda pequeña: ahí una caja invisible algo mayor hace de zona de toque
  // (no llega a Perplexity ni a ChatGPT). Ni se pinta ni cuenta para el halo
  const tapArea = add(swG, new THREE.BoxGeometry(0.075, 0.06, 0.07), new THREE.MeshBasicMaterial({ visible: false }), [0, 0.03, 0.006]);
  tapArea.castShadow = tapArea.receiveShadow = false;
  tapArea.visible = false;
  const iaSwitch = { target: 1, level: 1, flick: 0 };
  items.push({
    key: 'iaswitch',
    root: swG,
    get label() {
      return `Interruptor · animaciones de las IAs (${iaSwitch.target ? 'ON' : 'OFF'})`;
    },
  });

  // ───────── bandeja de respuestas: aquí dejan las figuras los disquetes ─────────
  const tray = group(g, [TRAY.x, T, TRAY.z], [0, -0.12, 0]);
  const trayMat = mat('#20212b', { roughness: 0.35, metalness: 0.55 });
  add(tray, rbox(0.118, 0.005, 0.092, 0.002), trayMat, [0, 0.0025, 0]);
  add(tray, rbox(0.118, 0.013, 0.004, 0.0015), trayMat, [0, 0.0065, 0.044]);
  add(tray, rbox(0.118, 0.022, 0.004, 0.0015), trayMat, [0, 0.011, -0.044]);
  for (const s of [-1, 1]) add(tray, rbox(0.004, 0.018, 0.092, 0.0015), trayMat, [s * 0.057, 0.009, 0]);
  add(tray, new THREE.PlaneGeometry(0.07, 0.0085), mat('#ffffff', { map: canvasTex(512, 64, (ctx, W, H) => {
    ctx.fillStyle = '#20212b';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#7fe9f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    font(ctx, 44, 600, F.pixel);
    ctx.fillText('RESPUESTAS', W / 2, H / 2 + 2);
  }), emissive: '#ffffff', emissiveIntensity: 0.15, roughness: 0.5 }), [0, 0.0068, 0.0461]).castShadow = false;

  // ───────── un cactus en el alféizar ─────────
  const pot = group(g, [-0.42, 1.0, -1.74]);
  add(pot, lathe([[0, 0], [0.032, 0], [0.04, 0.06], [0.036, 0.062], [0, 0.062]], 24), mat('#c96f4a', { roughness: 0.8 }));
  add(pot, sphere(0.03, 20, 14), mat('#5c8a4a', { roughness: 0.7 }), [0, 0.09, 0], [0, 0, 0], [0.8, 1.4, 0.8]);
  add(pot, sphere(0.016, 14, 10), mat('#5c8a4a', { roughness: 0.7 }), [0.03, 0.1, 0], [0, 0, -0.6], [0.8, 1.5, 0.8]);

  return {
    screenAnchor: { position: SCREEN.center.clone(), width: SCREEN.w, height: SCREEN.h },
    notifyPhone(msg) {
      drawPhone(msg);
      phoneScreen.color.setScalar(1.4);
      clearTimeout(phone._t);
      phone._t = setTimeout(() => {
        drawPhone(null);
        phoneScreen.color.setScalar(0.78);
      }, 6000);
    },
    toggleLamp() {
      lamp.target = lamp.target ? 0 : 1;
      if (lamp.target) lamp.flicker = 0.34; // al encender, parpadea un poco como una bombilla de verdad
      return !!lamp.target;
    },
    get lampOn() {
      return !!lamp.target;
    },
    // el interruptor de las IAs (al cargar, sin animar la palanca)
    setIaSwitch(on, instant = false) {
      iaSwitch.target = on ? 1 : 0;
      if (instant) iaSwitch.level = iaSwitch.target;
      else if (on) iaSwitch.flick = 0.2; // al encender, la lamparita de dentro titubea un instante
      noteMat.map = on ? noteOn : noteOff;
    },
    // la zona de toque grande del interruptor, solo en el móvil
    setTapArea(on) {
      tapArea.visible = on;
    },
    // para el cono de luz visible (atmos.js): el foco y cuánto está encendido ahora mismo
    lampSpot: lampLight,
    get lampLevel() {
      return lamp.level;
    },
    tick(t, dt) {
      rgbTime.value = t;
      // el basculante salta en una décima y se enciende (o se apaga) con él
      if (iaSwitch.level !== iaSwitch.target) {
        iaSwitch.level += (iaSwitch.target - iaSwitch.level) * Math.min(1, dt * 26);
        if (Math.abs(iaSwitch.target - iaSwitch.level) < 0.002) iaSwitch.level = iaSwitch.target;
      }
      rocker.rotation.x = THREE.MathUtils.lerp(-TILT, TILT, iaSwitch.level);
      let lit = iaSwitch.level;
      if (iaSwitch.flick > 0) {
        iaSwitch.flick -= dt;
        lit *= 0.45 + 0.55 * Math.abs(Math.sin(t * 70));
      }
      rockerMat.emissiveIntensity = lit * 1.25;
      glyphMat.color.copy(glyphOff).lerp(glyphOn, lit);
      swGlow.material.opacity = lit * 0.5;
      swGlow.visible = lit > 0.01;
      steam.forEach((sp, i) => {
        const k = (t * 0.22 + i / steam.length) % 1;
        sp.position.set(Math.sin(t * 1.1 + i * 2.3) * 0.012 * k, 0.1 + k * 0.17, Math.cos(t * 0.9 + i) * 0.006 * k);
        sp.scale.set(0.04 + k * 0.06, 0.08 + k * 0.1, 1);
        sp.material.rotation = Math.sin(t * 0.7 + i * 1.9) * 0.5;
        sp.material.opacity = Math.sin(Math.PI * k) * 0.2;
      });
      // las nubes: una vuelta a la taza cada tres minutos, con su vaivén, y cada una flotando a su ritmo
      for (const m of nubes) {
        const n = m.userData.nube;
        const a = n.a + t * 0.035 + Math.sin(t * 0.21 + n.ph) * 0.1;
        const d = n.d + Math.sin(t * 0.17 + n.ph * 1.7) * 0.0012;
        m.position.set(Math.cos(a) * d, SURF + n.up + Math.sin(t * 1.3 + n.ph) * 0.0005, Math.sin(a) * d);
        m.rotation.set(n.tilt + Math.sin(t * 0.9 + n.ph) * 0.06, -a + n.spin * t * 0.05, n.roll + Math.sin(t * 0.7 + n.ph * 1.3) * 0.05);
      }
      fans.forEach((f) => {
        if (f.blades) f.blades.rotation.z -= dt * 9;
      });
      pumpRing.rotation.z -= dt * 0.8;
      // la pantallita de la bomba: temperatura que baila un poco y el fantasma que parpadea
      pcState.lcdT += dt;
      if (pcState.lcdT > 2.4) {
        pcState.lcdT = 0;
        pcState.temp = 39 + Math.round(Math.random() * 6);
        drawLcd(pcState.temp, Math.random() < 0.35);
      }
      // flexo: va hacia encendido/apagado en unas centésimas (con parpadeo al encender)
      if (lamp.flicker > 0) lamp.flicker -= dt;
      const want = lamp.target * (lamp.flicker > 0 ? (Math.sin(lamp.flicker * 95) > -0.2 ? 1 : 0.12) : 1);
      if (Math.abs(want - lamp.level) > 1e-3) {
        lamp.level += (want - lamp.level) * (1 - Math.exp(-dt * 32));
        // al llegar se queda justo en su valor: apagado es 0 de verdad (y la luz deja de calcularse)
        if (Math.abs(want - lamp.level) <= 1e-3) lamp.level = want;
        lampLight.intensity = LAMP * (lampLight.userData.k ?? 1) * lamp.level;
        bulbMat.color.lerpColors(bulbOff, bulbOn, lamp.level);
        innerMat.color.lerpColors(innerOff, innerOn, lamp.level);
        lamp.dirty = true;
      }
    },
    // las sombras se recalculan solo cuando algo cambia
    takeDirty() {
      const d = lamp.dirty;
      lamp.dirty = false;
      return d;
    },
  };
}

// ─────────── RGB sincronizado: teclado, ratón y PC comparten la misma ola de color ───────────
// (cian → violeta → rosa, los colores del cuarto; la ola avanza por el espacio, de una cosa a otra)
const rgbTime = { value: 0 };
const RGB_GLSL = /* glsl */ `
vec3 rgbPal(float t) {
  t = fract(t) * 3.0;
  vec3 a = vec3(0.10, 0.85, 1.0);
  vec3 b = vec3(0.25, 0.10, 1.0);
  vec3 c = vec3(1.0, 0.10, 0.55);
  if (t < 1.0) return mix(a, b, smoothstep(0.0, 1.0, t));
  if (t < 2.0) return mix(b, c, smoothstep(0.0, 1.0, t - 1.0));
  return mix(c, a, smoothstep(0.0, 1.0, t - 2.0));
}`;
function rgbMaterial(k = 1, mask = null) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: rgbTime, uK: { value: k }, uMask: { value: mask } },
    defines: mask ? { USE_MASK: '' } : {},
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec2 vUv2;
      void main() {
        vUv2 = uv;
        vec4 w = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        w = modelMatrix * w;
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uK;
      varying vec3 vW;
      varying vec2 vUv2;
      #ifdef USE_MASK
        uniform sampler2D uMask;
      #endif
      ${RGB_GLSL}
      void main() {
        vec3 c = rgbPal(vW.x * 1.3 - vW.y * 1.1 + vW.z * 0.4 - uTime * 0.12) * uK;
        #ifdef USE_MASK
          c *= texture2D(uMask, vUv2).r;
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

// Puntos de un muelle (el cable en espiral del teclado) de a hasta b
function coil(a, b, r, turns) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const axis = B.clone().sub(A);
  const len = axis.length();
  axis.normalize();
  const n1 = new THREE.Vector3(0, 1, 0).cross(axis);
  if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0);
  n1.normalize();
  const n2 = axis.clone().cross(n1).normalize();
  const pts = [];
  const N = Math.round(turns * 14);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const ang = t * turns * Math.PI * 2;
    const p = A.clone().addScaledVector(axis, t * len).addScaledVector(n1, Math.cos(ang) * r).addScaledVector(n2, Math.sin(ang) * r);
    pts.push([p.x, p.y, p.z]);
  }
  return pts;
}

// La placa base: pistas, zócalo, ranuras, condensadores y la serigrafía
function drawBoard(ctx, W, H) {
  ctx.fillStyle = '#121319';
  ctx.fillRect(0, 0, W, H);
  const r = rng(31);
  ctx.strokeStyle = 'rgba(120,130,190,0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 80; i++) {
    const x = r() * W;
    const y = r() * H;
    const dx = (r() - 0.5) * 140;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y);
    ctx.lineTo(x + dx, y + (r() - 0.5) * 100);
    ctx.stroke();
  }
  ctx.fillStyle = '#23252e';
  ctx.fillRect(0.36 * W, 0.19 * H, 0.18 * W, 0.18 * H);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#1c1d24';
    ctx.fillRect((0.69 + i * 0.038) * W, 0.07 * H, 0.022 * W, 0.42 * H);
  }
  [0.58, 0.74, 0.88].forEach((v, i) => {
    ctx.fillStyle = i ? '#20212a' : '#3a3d4c';
    ctx.fillRect(0.2 * W, v * H, 0.62 * W, 0.026 * H);
    if (!i) {
      ctx.fillStyle = '#9aa0b8';
      ctx.fillRect(0.2 * W, v * H, 0.62 * W, 0.007 * H);
    }
  });
  ctx.fillStyle = '#2b2d38';
  ctx.fillRect(0.3 * W, 0.64 * H, 0.36 * W, 0.06 * H);
  ctx.fillStyle = '#c9b6ff';
  font(ctx, 14, 600, F.pixel);
  ctx.fillText('M.2 · 1 TB', 0.32 * W, 0.68 * H);
  ctx.fillStyle = '#e8e8ee';
  ctx.fillRect(0.94 * W, 0.36 * H, 0.035 * W, 0.18 * H);
  ctx.fillStyle = '#3a3b46';
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.arc((0.33 + i * 0.02) * W, 0.17 * H, 4, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#c9ccd6';
  ctx.beginPath();
  ctx.arc(0.6 * W, 0.82 * H, 10, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,220,240,0.55)';
  font(ctx, 13, 400, F.mono);
  ctx.fillText('DARÍO B650 · rev 1.0', 0.22 * W, 0.965 * H);
  ctx.fillText('CPU_FAN', 0.56 * W, 0.06 * H);
}

// barra entre dos puntos
const Y = new THREE.Vector3(0, 1, 0);
function rod(parent, a, b, r, material) {
  const dir = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 12), material);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(Y, dir.normalize());
  m.castShadow = true;
  parent.add(m);
  return m;
}
export { rod };
