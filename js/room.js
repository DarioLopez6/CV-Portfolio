// La habitación de noche: paredes, suelo, ventana con la ciudad, cortinas, alfombra y luces base.
//   -Z = escritorio y ventana · +X = vitrina de proyectos · +Z = cama · -X = pared de formación
import * as THREE from 'three';
import { mat, glow, add, group, canvasTex, noise, rng, cyl, rbox, sphere } from './lib.js';
import { LOOK } from './look.js';

export const ROOM = { w: 3.6, d: 3.6, h: 2.6 };
export const WIN = { x: 0.62, y0: 1.02, y1: 2.06, z: -ROOM.d / 2 };
// la luna: de dónde viene su luz y hacia dónde apunta (el haz de atmos.js usa la misma dirección).
// Apunta al centro del cuarto para que su cámara de sombras lo cubra entero: lo que se queda fuera
// no recibe sombra y la luna lo ilumina a través de las paredes.
export const MOON_AT = new THREE.Vector3(0, 1.3, 0);
export const MOON_POS = MOON_AT.clone().addScaledVector(new THREE.Vector3(3.6, -4.96, 5.12).normalize(), -8);

const noShadow = (m) => {
  m.castShadow = false;
  return m;
};

// Oscurece lo que queda cerca de las esquinas, del suelo y del techo (en las paredes) o de las paredes
// (en el suelo), según la posición en el mundo
function cornerShade(material, w, d, h, kind) {
  const f = (n) => n.toFixed(3);
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vCornerP;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
  vCornerP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`);
    const edge = kind === 'wall' ? 'max( dx, dz )' : 'min( dx, dz )';
    const shade = kind === 'wall'
      ? `mix( 0.5, 1.0, smoothstep( 0.0, 0.55, vCornerP.y ) ) * mix( 0.68, 1.0, smoothstep( 0.0, 0.4, ${f(h)} - vCornerP.y ) ) * mix( 0.58, 1.0, smoothstep( 0.0, 0.55, e ) )`
      : 'mix( 0.5, 1.0, smoothstep( 0.0, 0.42, e ) )';
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vCornerP;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    float dx = ${f(w / 2)} - abs( vCornerP.x );
    float dz = ${f(d / 2)} - abs( vCornerP.z );
    float e = ${edge};
    diffuseColor.rgb *= ${shade};
  }`);
  };
}

export function buildRoom(scene) {
  const { w, d, h } = ROOM;

  // ───────── texturas ─────────
  const wallTex = canvasTex(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#e8e8ef';
    ctx.fillRect(0, 0, W, H);
    noise(ctx, W, H, 14000, 3, 'rgba(60,60,90,', 'rgba(255,255,255,', 0.09, 2);
  }, { repeat: [3, 2] });
  // pintura añil oscura: de noche se lee como pared pintada (no como un fondo negro) sin apagar los neones
  const WALL = LOOK.on ? '#5b5d92' : '#4c5384';
  const wallMat = mat(WALL, { map: wallTex, roughness: 0.92 });
  // sombra de contacto pintada: las esquinas y los bordes con el suelo y el techo, más oscuros
  // (es lo que hace que el cuarto "pese" aunque no haya oclusión ambiental)
  if (LOOK.on) cornerShade(wallMat, w, d, h, 'wall');

  const floorTex = canvasTex(1024, 1024, (ctx, W, H) => {
    const r = rng(11);
    const planks = 6;
    const pw = W / planks;
    for (let i = 0; i < planks; i++) {
      let y = -r() * 500;
      while (y < H) {
        const len = 420 + r() * 380;
        const l = 34 + r() * 8;
        ctx.fillStyle = `hsl(${26 + r() * 6}, ${36 + r() * 8}%, ${l}%)`;
        ctx.fillRect(i * pw, y, pw, len);
        for (let g = 0; g < 9; g++) {
          const gx = i * pw + 6 + r() * (pw - 12);
          ctx.strokeStyle = `rgba(60,30,12,${0.06 + r() * 0.1})`;
          ctx.lineWidth = 1 + r() * 1.5;
          ctx.beginPath();
          ctx.moveTo(gx, y);
          for (let s = 0; s <= len; s += 24) ctx.lineTo(gx + Math.sin((s + g * 37) * 0.015) * 4, y + s);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(30,14,6,0.55)';
        ctx.fillRect(i * pw, y + len - 3, pw, 3);
        y += len;
      }
      ctx.fillStyle = 'rgba(30,14,6,0.6)';
      ctx.fillRect(i * pw, 0, 3, H);
    }
  }, { repeat: [2.4, 2.4] });
  const floorMat = mat('#ffffff', { map: floorTex, roughness: 0.48 });
  if (LOOK.on) cornerShade(floorMat, w, d, h, 'floor');

  // ───────── suelo, techo y paredes ─────────
  const floor = add(scene, new THREE.PlaneGeometry(w, d), floorMat, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  noShadow(floor);
  const ceiling = add(scene, new THREE.PlaneGeometry(w, d), mat('#2e3150', { roughness: 1 }), [0, h, 0], [Math.PI / 2, 0, 0]);
  ceiling.receiveShadow = false;

  const walls = {};
  const defs = { front: [0, -d / 2, 0], back: [0, d / 2, Math.PI], left: [-w / 2, 0, Math.PI / 2], right: [w / 2, 0, -Math.PI / 2] };
  const baseMat = mat('#d9dbe6', { roughness: 0.5 });
  for (const [name, [x, z, ry]] of Object.entries(defs)) {
    const g = group(scene, [x, 0, z], [0, ry, 0]);
    walls[name] = g;
    const len = name === 'front' || name === 'back' ? w : d;
    if (name === 'front') {
      // pared con el hueco de la ventana
      const side = len / 2 - WIN.x;
      const piece = (pw, ph, px, py) => add(g, new THREE.PlaneGeometry(pw, ph), wallMat, [px, py, 0]);
      piece(len, WIN.y0, 0, WIN.y0 / 2);
      piece(len, h - WIN.y1, 0, (WIN.y1 + h) / 2);
      piece(side, WIN.y1 - WIN.y0, -(WIN.x + side / 2), (WIN.y0 + WIN.y1) / 2);
      piece(side, WIN.y1 - WIN.y0, WIN.x + side / 2, (WIN.y0 + WIN.y1) / 2);
    } else {
      const wall = add(g, new THREE.PlaneGeometry(len, h), wallMat, [0, h / 2, 0]);
      // la luna entra un poco de lado (desde -X): esta pared tiene que taparla, o su luz la
      // atraviesa y deja una mancha en la pared de la cama
      if (name !== 'left') noShadow(wall);
    }
    noShadow(add(g, rbox(len, 0.08, 0.016, 0.004), baseMat, [0, 0.04, 0.008]));
  }

  // ───────── ventana ─────────
  const fw = walls.front;
  const frameMat = mat('#a4a8bd', { roughness: 0.5 });
  const T = 0.15; // grosor del muro
  const reveal = mat(WALL, { map: wallTex, roughness: 0.92 });
  add(fw, new THREE.PlaneGeometry(T, WIN.y1 - WIN.y0), reveal, [-WIN.x, (WIN.y0 + WIN.y1) / 2, -T / 2], [0, Math.PI / 2, 0]);
  add(fw, new THREE.PlaneGeometry(T, WIN.y1 - WIN.y0), reveal, [WIN.x, (WIN.y0 + WIN.y1) / 2, -T / 2], [0, -Math.PI / 2, 0]);
  add(fw, new THREE.PlaneGeometry(WIN.x * 2, T), reveal, [0, WIN.y1, -T / 2], [Math.PI / 2, 0, 0]);
  // alféizar
  add(fw, rbox(WIN.x * 2 + 0.12, 0.035, T + 0.09, 0.01), frameMat, [0, WIN.y0 - 0.0175, -T / 2 + 0.045]);
  // marco y cruceta
  const bar = (bw, bh, x, y) => add(fw, rbox(bw, bh, 0.05, 0.008), frameMat, [x, y, -T + 0.03]);
  bar(WIN.x * 2, 0.05, 0, WIN.y1 - 0.025);
  bar(WIN.x * 2, 0.05, 0, WIN.y0 + 0.025);
  bar(0.05, WIN.y1 - WIN.y0, -WIN.x + 0.025, (WIN.y0 + WIN.y1) / 2);
  bar(0.05, WIN.y1 - WIN.y0, WIN.x - 0.025, (WIN.y0 + WIN.y1) / 2);
  bar(0.04, WIN.y1 - WIN.y0, 0, (WIN.y0 + WIN.y1) / 2);
  bar(WIN.x * 2, 0.035, 0, WIN.y0 + (WIN.y1 - WIN.y0) * 0.62);
  const glass = noShadow(add(fw, new THREE.PlaneGeometry(WIN.x * 2, WIN.y1 - WIN.y0), new THREE.MeshPhysicalMaterial({
    color: '#9fb8ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false,
  }), [0, (WIN.y0 + WIN.y1) / 2, -T + 0.02]));
  glass.receiveShadow = false;

  // ciudad de noche (dos capas: cielo/edificios y ventanas encendidas que brillan)
  const city = buildCity();
  // (la ciudad ya lleva su bruma pintada por capas: la niebla del cuarto no le toca)
  city.traverse((o) => o.material && (o.material.fog = false));
  scene.add(city);

  // ───────── cortinas con pliegues ─────────
  const curtainTex = canvasTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    noise(ctx, W, H, 6000, 7, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.12, 1.2);
    ctx.strokeStyle = 'rgba(0,0,0,0.05)';
    for (let y = 0; y < H; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }, { repeat: [3, 6] });
  const curtainMat = mat(LOOK.on ? '#34495e' : '#5a3f7a', { map: curtainTex, roughness: 0.95, side: THREE.DoubleSide });
  const curtain = (x, flip) => {
    const cw = 0.5;
    const chh = 2.06;
    const geo = new THREE.PlaneGeometry(cw, chh, 48, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const k = (px + cw / 2) / cw;
      const gather = 1 - 0.35 * (1 - (py + chh / 2) / chh) * (flip ? k : 1 - k);
      pos.setX(i, px * gather);
      pos.setZ(i, Math.sin(k * Math.PI * 7) * 0.028 + Math.sin(k * Math.PI * 2.3) * 0.012);
    }
    geo.computeVertexNormals();
    add(fw, geo, curtainMat, [x, 2.26 - chh / 2, 0.07]);
  };
  curtain(-WIN.x - 0.12, false);
  curtain(WIN.x + 0.12, true);
  add(fw, cyl(0.012, 0.012, 2.0, 12), mat('#202026', { metalness: 0.6, roughness: 0.4 }), [0, 2.28, 0.09], [0, 0, Math.PI / 2]);

  // ───────── alfombra ─────────
  const rugTex = canvasTex(1024, 1024, (ctx, W, H) => {
    const c = W / 2;
    const rings = ['#2b2340', '#3d2f63', '#e0a25b', '#3d2f63', '#c5487a', '#2b2340', '#3d2f63', '#5ec7c9', '#2b2340'];
    rings.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(c, c, c - i * (c / rings.length), 0, Math.PI * 2);
      ctx.fill();
    });
    noise(ctx, W, H, 40000, 9, 'rgba(0,0,0,', 'rgba(255,255,255,', 0.18, 2);
  });
  const rug = add(scene, new THREE.CircleGeometry(1.05, 72), mat('#ffffff', { map: rugTex, roughness: 1 }), [0.05, 0.006, 0.35], [-Math.PI / 2, 0, 0]);
  rug.castShadow = false;

  // ───────── lámpara de techo (apagada por defecto) ─────────
  const ceilLampMat = mat('#fff3df', { emissive: '#ffd9a8', emissiveIntensity: 0, roughness: 0.4 });
  add(scene, cyl(0.24, 0.26, 0.06, 48), ceilLampMat, [0, h - 0.03, 0.1]);

  // ───────── luces base ─────────
  const hemi = LOOK.on ? new THREE.HemisphereLight('#7f9be0', '#1e1c30', 1.7) : new THREE.HemisphereLight('#8796dc', '#2c2238', 1.7);
  hemi.name = 'hemi';
  scene.add(hemi);

  const moon = new THREE.DirectionalLight('#a9c0ff', 0.9);
  moon.position.copy(MOON_POS);
  moon.name = 'moon';
  moon.target.position.copy(MOON_AT);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.02;
  scene.add(moon, moon.target);

  const main = new THREE.PointLight('#ffd9b0', 0, 0, 2);
  main.position.set(0, h - 0.3, 0.1);
  // siempre presente (a 0 cuando está apagada): si apareciera y desapareciera, cada clic en
  // "Luz" obligaría a recompilar todos los sombreadores
  scene.add(main);

  return {
    walls,
    setMainLight(on) {
      main.intensity = on ? 5.5 : 0;
      hemi.intensity = (on ? 2.7 : 1.7) * (hemi.userData.k ?? 1);
      ceilLampMat.emissiveIntensity = on ? 2.5 : 0;
    },
    tick: city.userData.tick,
  };
}

// La ciudad por la ventana, en capas a distintas distancias para que tenga profundidad: cielo con
// luna y nubes que pasan, tres filas de edificios (cuanto más lejos, más claras por la bruma),
// ventanas que se encienden y se apagan, alguna tele, antenas que parpadean y un avión de vez en cuando.
function buildCity() {
  const g = new THREE.Group();
  const flat = (w, h, material, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(...pos);
    m.castShadow = m.receiveShadow = false;
    g.add(m);
    return m;
  };

  // ── cielo con estrellas ──
  const sr = rng(21);
  const sky = canvasTex(1024, 1024, (ctx, W, H) => {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#03061a');
    gr.addColorStop(0.45, '#0f0d35');
    gr.addColorStop(0.75, '#251b52');
    gr.addColorStop(1, '#43275f');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      const y = sr() * H * 0.72;
      ctx.fillStyle = `rgba(215,222,255,${(0.2 + sr() * 0.6) * (1 - y / H)})`;
      const s = sr() > 0.975 ? 2.2 : 1.1;
      ctx.fillRect(sr() * W, y, s, s);
    }
  });
  flat(28, 15, new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(0.85, 0.85, 0.9) }), [0, 4.6, -13.4]);

  // ── luna pequeña con halo suave (a la izquierda, de donde viene su luz) ──
  const moonTex = canvasTex(256, 256, (ctx, W) => {
    const c = W / 2;
    const halo = ctx.createRadialGradient(c, c, 26, c, c, c);
    halo.addColorStop(0, 'rgba(255,238,205,0.26)');
    halo.addColorStop(0.4, 'rgba(255,238,205,0.08)');
    halo.addColorStop(1, 'rgba(255,238,205,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = '#efe5cc';
    ctx.beginPath();
    ctx.arc(c, c, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,170,150,0.42)';
    for (const [dx, dy, rr] of [[-9, -7, 7], [8, 5, 5], [-2, 12, 4], [11, -10, 3], [-12, 8, 3]]) {
      ctx.beginPath();
      ctx.arc(c + dx, c + dy, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  flat(2.8, 2.8, new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, depthWrite: false, color: new THREE.Color(0.86, 0.86, 0.86) }), [-3.1, 3.75, -13.0]);

  // ── nubes finas que cruzan despacio (alguna tapa la luna un rato) ──
  const cloudTex = (seed) => canvasTex(512, 128, (ctx, W, H) => {
    const rr = rng(seed);
    for (let i = 0; i < 30; i++) {
      const x = W * 0.12 + rr() * W * 0.76;
      const y = H * 0.55 + (rr() - 0.5) * H * 0.3;
      const rx = 26 + rr() * 64;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.28 + rr() * 0.12);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, 'rgba(126,118,178,0.32)');
      gr.addColorStop(1, 'rgba(126,118,178,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  const clouds = [[3.75, 7.5, 0.07, 3], [4.5, 9, 0.045, 8], [3.2, 6, 0.06, 13]].map(([y, w, speed, seed], i) => {
    const m = flat(w, w / 4, new THREE.MeshBasicMaterial({ map: cloudTex(seed), transparent: true, depthWrite: false }), [-8 + i * 7, y, -12.4 + i * 0.1]);
    return { m, speed, w };
  });

  // ── edificios: tres capas ──
  const PAL = ['#ffcf7a', '#ffdca6', '#ffe9c4', '#ffb870', '#9fdcff'];
  const winGeo = new THREE.PlaneGeometry(1, 1);
  const layers = [];
  const antennas = [];
  const makeLayer = ({ z, w, base, minH, maxH, minW, maxW, color, haze, p, k, PX, seed, winW, winH }) => {
    const rr = rng(seed);
    const blocks = [];
    let x = -w / 2;
    while (x < w / 2) {
      const bw = minW + rr() * (maxW - minW);
      blocks.push({ x, bw, bh: minH + rr() * (maxH - minH), roof: rr(), seed: Math.floor(rr() * 9999) });
      x += bw + 0.04 + rr() * 0.25;
    }
    const top = Math.max(...blocks.map((b) => b.bh)) + 0.8;
    const tex = canvasTex(Math.ceil(w * PX), Math.ceil(top * PX), (ctx, W, H) => {
      ctx.fillStyle = color;
      for (const b of blocks) {
        const bx = (b.x + w / 2) * PX;
        const bw = b.bw * PX;
        const by = H - b.bh * PX;
        ctx.fillRect(bx, by, bw, b.bh * PX);
        const u = PX / 10;
        if (b.roof > 0.82) ctx.fillRect(bx + bw * 0.2, by - 2.4 * u, bw * 0.5, 2.4 * u);
        else if (b.roof > 0.66) {
          ctx.fillRect(bx + bw * 0.5 - 0.25 * u, by - 7 * u, 0.5 * u, 7 * u);
          ctx.fillRect(bx + bw * 0.5 - 1.2 * u, by - 3.6 * u, 2.4 * u, 0.4 * u);
        } else if (b.roof > 0.52) {
          // depósito de agua sobre patas
          const tx = bx + bw * 0.22;
          ctx.fillRect(tx, by - 3.6 * u, 3 * u, 2.3 * u);
          ctx.fillRect(tx + 0.3 * u, by - 1.3 * u, 0.35 * u, 1.3 * u);
          ctx.fillRect(tx + 2.35 * u, by - 1.3 * u, 0.35 * u, 1.3 * u);
          ctx.beginPath();
          ctx.moveTo(tx - 0.3 * u, by - 3.6 * u);
          ctx.lineTo(tx + 1.5 * u, by - 4.9 * u);
          ctx.lineTo(tx + 3.3 * u, by - 3.6 * u);
          ctx.fill();
        } else if (b.roof > 0.4) {
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + bw / 2, by - Math.min(bw * 0.35, 4 * u));
          ctx.lineTo(bx + bw, by);
          ctx.fill();
        }
      }
    });
    const y0 = base;
    flat(w, top, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5 }), [0, y0 + top / 2, z]);
    // bruma delante de la capa: más espesa abajo
    if (haze) {
      const hz = canvasTex(4, 256, (ctx, W, H) => {
        const gr = ctx.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, 'rgba(70,45,110,0)');
        gr.addColorStop(1, `rgba(70,45,110,${haze})`);
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, W, H);
      });
      flat(w, top * 0.75, new THREE.MeshBasicMaterial({ map: hz, transparent: true, depthWrite: false }), [0, y0 + top * 0.375, z + 0.25]);
    }
    // ventanas encendidas (solo las encendidas existen)
    const wins = [];
    for (const b of blocks) {
      const rw = rng(b.seed);
      const cols = Math.max(1, Math.floor((b.bw - winW) / (winW * 2.1)));
      const rows = Math.floor((b.bh - 0.3) / (winH * 1.9));
      const lit = p * (0.5 + rw());
      for (let c = 0; c < cols; c++) {
        for (let rI = 0; rI < rows; rI++) {
          if (rw() > lit) continue;
          const wx = b.x + (b.bw - (cols - 1) * winW * 2.1) / 2 + c * winW * 2.1;
          const wy = y0 + b.bh - 0.25 - rI * winH * 1.9;
          if (wy < -0.6) continue;
          const col = new THREE.Color(PAL[Math.floor(rw() * PAL.length)]).multiplyScalar(k * (0.6 + rw() * 0.4));
          wins.push({ x: wx, y: wy, col });
        }
      }
      if (b.roof > 0.66 && b.roof <= 0.82) antennas.push([b.x + b.bw / 2, y0 + b.bh + 0.7, z + 0.02, rw() * 6]);
    }
    const im = new THREE.InstancedMesh(winGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), wins.length);
    const m4 = new THREE.Matrix4();
    wins.forEach((wi, i) => {
      m4.makeScale(winW, winH, 1).setPosition(wi.x, wi.y, z + 0.01);
      im.setMatrixAt(i, m4);
      im.setColorAt(i, wi.col);
    });
    im.castShadow = im.receiveShadow = false;
    g.add(im);
    layers.push({ im, wins, off: new THREE.Color(color) });
  };
  makeLayer({ z: -11, w: 26, base: -1.5, minH: 3.2, maxH: 4.25, minW: 0.6, maxW: 1.4, color: '#2b2a5c', haze: 0.55, p: 0.2, k: 0.42, PX: 56, seed: 3, winW: 0.032, winH: 0.042 });
  makeLayer({ z: -8, w: 20, base: -1.0, minH: 2.35, maxH: 3.5, minW: 0.7, maxW: 1.6, color: '#1c193f', haze: 0.4, p: 0.24, k: 0.56, PX: 80, seed: 7, winW: 0.04, winH: 0.054 });
  makeLayer({ z: -5.2, w: 14, base: -1.0, minH: 1.8, maxH: 3.3, minW: 0.8, maxW: 1.9, color: '#110d27', haze: 0, p: 0.26, k: 0.68, PX: 120, seed: 12, winW: 0.05, winH: 0.068 });

  // dos letreros de neón lejanos, sin pasarse de brillo
  [['#ff4fd8', -2.3, 1.1, -8 + 0.02, 0.5, 0.07], ['#5df2ff', 1.9, 1.3, -5.2 + 0.02, 0.07, 0.5]].forEach(([c, x, y, z, w, h]) => {
    flat(w, h, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.95) }), [x, y, z]);
  });

  // luces rojas de las antenas
  const antMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b3b').multiplyScalar(1.1) });
  const ants = antennas.map(([x, y, z, ph]) => ({ m: flat(0.05, 0.05, antMat.clone(), [x, y, z]), ph }));

  // avión que cruza el cielo de vez en cuando
  const plane = new THREE.Group();
  const dot = (c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ color: c }));
    plane.add(m);
    return m;
  };
  const strobe = dot(new THREE.Color(1.2, 1.2, 1.2));
  const red = dot(new THREE.Color(0.9, 0.12, 0.12));
  const green = dot(new THREE.Color(0.12, 0.8, 0.3));
  red.position.x = -0.12;
  green.position.x = 0.12;
  plane.position.set(-14, 4.3, -12.2);
  g.add(plane);

  // vida: alguna ventana se apaga o se enciende, las teles parpadean, las antenas laten
  const rl = rng(99);
  const tvs = layers.flatMap((L, li) => L.wins.map((w, i) => ({ L, i, w })).filter(({ w }) => w.col.b > w.col.r)).slice(0, 4);
  const tmp = new THREE.Color();
  let nextFlip = 1.5;
  let last = 0;
  g.userData.tick = (t) => {
    const dt = Math.min(0.1, t - last);
    last = t;
    clouds.forEach((c) => {
      c.m.position.x += c.speed * dt;
      if (c.m.position.x > 15) c.m.position.x = -15;
    });
    if (t > nextFlip) {
      nextFlip = t + 0.8 + rl() * 2.2;
      const L = layers[Math.floor(rl() * layers.length)];
      if (L.wins.length) {
        const i = Math.floor(rl() * L.wins.length);
        const w = L.wins[i];
        w.on = w.on === false;
        L.im.setColorAt(i, w.on ? w.col : L.off);
        L.im.instanceColor.needsUpdate = true;
      }
    }
    tvs.forEach(({ L, i, w }, k) => {
      if (w.on === false) return;
      const f = 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3 + k * 2) * Math.sin(t * 3.1 + k));
      L.im.setColorAt(i, tmp.copy(w.col).multiplyScalar(f));
      L.im.instanceColor.needsUpdate = true;
    });
    ants.forEach(({ m, ph }) => m.material.color.setScalar(0).setRGB(Math.sin(t * 2.2 + ph) > 0.55 ? 1.1 : 0.18, 0.05, 0.05));
    // el avión: 70 s por vuelta, de izquierda a derecha
    const k = (t % 70) / 40;
    plane.visible = k < 1;
    plane.position.x = -14 + k * 28;
    plane.position.y = 4.3 + k * 0.3;
    strobe.visible = t % 1.3 < 0.09;
    red.visible = green.visible = Math.sin(t * 4) > -0.2;
  };
  return g;
}
