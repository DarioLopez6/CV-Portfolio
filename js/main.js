// Arranque: renderer, escena, monitor HTML en 3D, cámara "en la silla", ratón/teclado,
// el chat de preguntas y las figuras que van a por las respuestas.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPipeline } from './pipeline.js';
import { createMerger, HIDDEN_LAYER } from './merge.js';

import { CV } from './data.js';
import { cvText } from './cvtext.js';
import { tween, updateTweens, tweensActive, wait, Ease, setAniso, motion, gaze } from './lib.js';
import { buildRoom, ROOM } from './room.js';
import { buildDesk, SCREEN } from './desk.js';
import { buildFigures, idleFigures, hop, fetchAnswer, FIGURES, FIG_ORDER, hooks as figHooks, pixelsState } from './figures.js';
import { buildShowcase, buildBedWall, buildStudyWall } from './walls.js';
import { createMonitor, questionBank, VISITORS, OS_W, OS_H } from './monitor.js';
import { createPanels } from './panels.js';
import { createSparkles } from './sparkles.js';
import { createHalos } from './halos.js';
import { ICONS } from './icons.js';
import { createAtmos } from './atmos.js';
import { LOOK, applyLights, neutralEnvironment, roomEnvironment, createDof, patchOutput, primeOutput } from './look.js';
import { createMusic } from './music.js';
import { createAjustes } from './ajustes.js';
import { profileDevice, createPacer, recall, remember, gpuTier } from './device.js';

const $ = (s) => document.querySelector(s);
const loader = $('#loader');
const isPhone = () => window.innerWidth < 760;

// Las texturas con texto usan las fuentes web: esperamos a que carguen (máx. 2,5 s)
if (document.fonts) {
  await Promise.race([
    Promise.all(['600 40px "Pixelify Sans"', '400 40px "Pixelify Sans"', '400 40px "IBM Plex Sans"', '600 40px "IBM Plex Sans"', '400 40px "IBM Plex Mono"', '40px "Patrick Hand"'].map((f) => document.fonts.load(f).catch(() => null))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
}

// Una pestaña que se abre escondida puede empezar midiendo 0 × 0: con eso la cámara sale con NaN, el
// ordenador se toma por un móvil y el cuarto no llega a cargar. Se espera a que la ventana tenga tamaño.
if (!window.innerWidth || !window.innerHeight) {
  await new Promise((ok) => {
    const check = () => {
      if (!window.innerWidth || !window.innerHeight) return;
      removeEventListener('resize', check);
      document.removeEventListener('visibilitychange', check);
      clearInterval(poll);
      ok();
    };
    addEventListener('resize', check);
    document.addEventListener('visibilitychange', check);
    const poll = setInterval(check, 250);
  });
  // si la espera fue larga, el aviso de la pantalla de carga ya habrá dado la carga por fallida
  const p = loader.querySelector('p');
  if (p && /No ha cargado/.test(p.textContent)) p.innerHTML = 'preparando los gráficos (la primera vez tarda un poco)<span>...</span>';
}

// el PDF del CV: si todavía no está subido, el botón enseña el CV en texto en vez de dar un 404
if (CV.cvPdf && CV.cvPdf !== '#') {
  fetch(CV.cvPdf, { method: 'HEAD' })
    .then((r) => {
      if (!r.ok) CV.cvPdf = null;
    })
    .catch(() => (CV.cvPdf = null));
}

// el icono de la pestaña (la placa de gato) guiña un ojo de vez en cuando
{
  const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (icon && !motion.reduced) {
    const open = icon.href;
    const wink = open.replace('favicon.svg', 'favicon-guino.svg');
    new Image().src = wink; // precargado, para que el guiño no espere a la red
    const next = () =>
      setTimeout(() => {
        icon.href = wink;
        setTimeout(() => {
          icon.href = open;
          next();
        }, 650);
      }, 11000 + Math.random() * 9000);
    next();
  }
}

// ───────── renderer ─────────
const canvas = $('#scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  // sin WebGL no hay cuarto, pero todo su contenido sí: se abre el CV en texto. Debajo queda lo esencial
  // para contactar (y los avisos de carga ya no hacen falta)
  window.__ready = 'sin-3d';
  loader.firstElementChild.innerHTML = `${CV.photo ? `<img class="ld-photo" src="${CV.photo.face}" alt="">` : ''}<b>${CV.name}</b><p>${CV.role} · ${CV.center ? `${CV.center} · ` : ''}${CV.uni}</p><p>Tu navegador no puede mostrar el cuarto en 3D (WebGL).<br>Escríbeme a <a href="mailto:${CV.email}">${CV.email}</a>${CV.phone ? ` o llámame al ${CV.phone}` : ''}.<br>Mi código está en <a href="${CV.github}">${CV.github.replace('https://', '')}</a>.</p>`;
  cvText.setRoom('none');
  throw e;
}
// ───────── el equipo (device.js) y la escalera de calidad ─────────
// Del mejor al más ligero. La resolución de cada escalón tiene dos topes: el del escalón y un máximo de
// píxeles (en un monitor 4K no se puede pintar todo). Primero se quitan los efectos y lo último es la
// resolución: medido en una gráfica integrada a 1366×768, los efectos cuestan unos 8 ms por fotograma y
// bajar la resolución al 75 % ahorra menos de 3, pero deja borrosas las placas de la vitrina. 1,25 y no 1
// porque la mayoría de portátiles con Windows van al 125 %: ahí, a 1, la imagen ya saldría estirada.
const DEV = profileDevice(renderer);
const pacer = createPacer();
// sin pintar en coma flotante no hay oclusión, haz, desenfoque ni brillo (sus búferes lo necesitan)
const FX_OK = DEV.floatRT;
const AO_OK = FX_OK && !isPhone() && DEV.tier > 0;
const DEEP_OK = FX_OK && !isPhone(); // el haz y el desenfoque (en el móvil no se crean)
// levels: resolución, megapíxeles como mucho, MSAA, oclusión, efectos (2 todos, 1 sin haz ni desenfoque, 0 ninguno)
// start: por dónde se empieza según la gráfica (0 sin gráfica... 3 potente)
// soft: el primer escalón que ya se ve borroso · media, baja: los de esas calidades fijas
const LADDER = DEV.mobile ? {
  levels: [
    [1.75, 1.6, 4, 1, 2],
    [1.5, 1.3, 4, 1, 2],
    [1.5, 1.3, 2, 1, 2],
    [1.5, 1.3, 2, 0, 1],
    [1.25, 1.05, 2, 0, 1],
    [1.25, 1.05, 0, 0, 1],
    [1.25, 1.05, 0, 0, 0],
    [1, 0.8, 0, 0, 0],
    [0.8, 0.55, 0, 0, 0],
    [0.6, 0.3, 0, 0, 0],
  ],
  start: [9, 6, 3, 0], soft: 8, media: 4, baja: 6,
} : {
  levels: [
    [1.75, 8.3, 4, 1, 2],
    [1.5, 6, 4, 1, 2],
    [1.25, 4.2, 4, 1, 2],
    [1.25, 2.6, 2, 1, 2],
    [1.25, 2.6, 2, 0, 2],
    [1.25, 2.2, 2, 0, 1],
    [1.25, 2.2, 0, 0, 1],
    [1.25, 2.2, 0, 0, 0],
    [1, 1.5, 0, 0, 0],
    [0.8, 1.1, 0, 0, 0],
    [0.65, 0.8, 0, 0, 0],
    [0.5, 0.5, 0, 0, 0],
  ],
  start: [11, 7, 4, 0], soft: 9, media: 5, baja: 7,
};
const LEVELS = LADDER.levels;
function levelCfg(i, w = window.innerWidth, h = window.innerHeight) {
  const [pr, mp, msaa, ao, fx] = LEVELS[i];
  const p = Math.max(0.35, Math.min(DEV.dpr, 1.75, pr, Math.sqrt((mp * 1e6) / Math.max(1, w * h))));
  return {
    pr: Math.round(p * 1000) / 1000,
    msaa: Math.min(msaa, DEV.maxSamples || 4),
    ao: AO_OK ? ao : 0,
    haze: DEEP_OK && fx >= 2,
    dof: DEEP_OK && fx >= 2,
    bloom: FX_OK && fx >= 1,
    motes: fx >= 1,
  };
}
const sameCfg = (a, b) => a.pr === b.pr && a.msaa === b.msaa && a.ao === b.ao && a.haze === b.haze && a.bloom === b.bloom && a.motes === b.motes;
// el siguiente escalón que de verdad cambia algo (en una pantalla normal varios son iguales)
function lowerLevel(i) {
  const q = levelCfg(i);
  for (let j = i + 1; j < LEVELS.length; j++) if (!sameCfg(levelCfg(j), q)) return j;
  return i;
}
function higherLevel(i) {
  const q = levelCfg(i);
  for (let j = i - 1; j >= 0; j--) if (!sameCfg(levelCfg(j), q)) return j;
  return i;
}
// La calidad, automática (se mide y se ajusta: ver más abajo) o fija, elegida en los ajustes: alta (todo),
// media (sin los efectos caros), baja (sin efectos, pero nítida) o mínima (el último escalón).
// ?calidad= en la dirección manda sobre lo elegido.
const MODE_KEY = 'restory-calidad';
const MODES = ['auto', 'alta', 'media', 'baja', 'minima'];
function distinctLevels() {
  const out = [0];
  for (let i = 1; i < LEVELS.length; i++) if (!sameCfg(levelCfg(i), levelCfg(out[out.length - 1]))) out.push(i);
  return out;
}
function presetLevel(mode) {
  return { media: LADDER.media, baja: LADDER.baja, minima: LEVELS.length - 1 }[mode] ?? 0;
}
const startMode = DEV.forced !== null ? ['minima', 'baja', 'media', 'alta'][DEV.forced] : (() => {
  try {
    const m = localStorage.getItem(MODE_KEY);
    return MODES.includes(m) ? m : 'auto';
  } catch {
    return 'auto';
  }
})();
const fixedQ = startMode !== 'auto';
// en automática: lo que salió la última vez en este equipo; si no, lo que se espera de su gráfica
const savedQ = fixedQ ? null : recall(DEV);
const autoStart = (r) => Math.max(0, Math.min(LEVELS.length - 1, r?.level ?? LADDER.start[DEV.tier]));
const startLevel = fixedQ ? presetLevel(startMode) : autoStart(savedQ);
if (savedQ?.slow === 2) pacer.slow = 2;
// ups: cuántas veces puede probar un escalón mejor si va sobrado (sin recuerdo, hasta tres; con él, uno).
// full*: yendo a la mitad de fotogramas, cuándo se vuelve a probar el ritmo entero (y cuántas veces más)
const quality = { mode: startMode, level: startLevel, start: startLevel, calibrated: fixedQ, locked: fixedQ, drop: null, since: Infinity, t0: 0, prev: 0, dts: [], low: 0, fps: 0, ups: savedQ ? 1 : 3, probe: null, warned: false, fullTry: false, fullAt: 0, fullWait: 30000, fullLeft: 3 };
renderer.setPixelRatio(levelCfg(startLevel).pr);
renderer.toneMapping = LOOK.agx ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
// sin gráfica (lo pinta el procesador) no hay sombras: es lo que más cuesta por píxel
renderer.shadowMap.enabled = DEV.tier > 0;
renderer.localClippingEnabled = true; // la ballena se mete en la mesa como si fuera agua
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Lo opaco se pinta de delante hacia atrás. three lo agrupa por material, y así las paredes y el suelo
// (que se crearon los primeros) se pintaban enteros antes que todo lo que tienen delante, y luego otra
// vez encima: ahora lo que queda tapado ni se calcula. Misma imagen, ~40 % menos de GPU en la escena.
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

// ───────── la pantalla de carga: una barra que avanza de verdad (y deja pintar entre paso y paso) ─────────
const ldBar = loader.querySelector('.ld-bar');
const ldPct = loader.querySelector('.ld-pct');
let ldShown = 0;
function setProgress(f) {
  const v = Math.max(ldShown, Math.min(1, f));
  if (v === ldShown && v > 0) return;
  ldShown = v;
  const pct = Math.round(v * 100);
  if (ldBar) {
    ldBar.firstElementChild.style.width = `${(v * 100).toFixed(1)}%`;
    ldBar.setAttribute('aria-valuenow', String(pct));
  }
  if (ldPct) ldPct.textContent = `${pct}%`;
  cvText.progress(pct);
}
// cede el hilo hasta el siguiente fotograma (o 50 ms, por si la pestaña está escondida y no los hay)
const breathe = () => new Promise((ok) => {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    ok();
  };
  requestAnimationFrame(go);
  setTimeout(go, 50);
});
setProgress(0.04);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b0c18');
const pmrem = new THREE.PMREMGenerator(renderer);
// Con el look, el ambiente provisional (una habitación neutra) ya tiene el tamaño del definitivo (el
// propio cuarto): así los sombreadores que se compilan con él siguen valiendo y no hay una segunda
// tanda de compilación al cambiarlo.
scene.environment = LOOK.on ? neutralEnvironment(renderer, pmrem) : pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.12;
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.02, 40);
let fovBase = 50;
let timeScale = 1;

// ───────── la habitación ─────────
const items = [];
const ticks = [];
await breathe();
performance.mark('cuarto:inicio', { detail: renderer.info.programs?.length });
const room = buildRoom(scene);
setProgress(0.08);
await breathe();
const desk = buildDesk(scene, CV, items);
setProgress(0.13);
await breathe();
// el interruptor de la mesa: en OFF las IAs contestan sin salir del soporte. Se recuerda entre visitas
// y, si el sistema pide menos movimiento, empieza apagado
const IAS_KEY = 'restory-ias';
let iasOn = !motion.reduced;
try {
  const saved = localStorage.getItem(IAS_KEY);
  if (saved) iasOn = saved === 'on';
} catch {
  /* sin almacenamiento: vale lo de por defecto */
}
desk.setIaSwitch(iasOn, true);
const figs = buildFigures(scene, items);
setProgress(0.17);
await breathe();
buildShowcase(scene, CV, items, ticks);
setProgress(0.21);
await breathe();
buildBedWall(scene, CV, items, ticks);
setProgress(0.26);
await breathe();
buildStudyWall(scene, CV, items, ticks);
// el haz de luna por la ventana, el cono del flexo y el polvo que flota en los dos
const atmos = createAtmos(scene, { lampSpot: desk.lampSpot, quality: isPhone() ? 0.6 : 1 });
setProgress(0.3);
await breathe();

// ───────── compilar antes de pintar ─────────
// Todos los sombreadores del cuarto se compilan a la vez (en paralelo, sin bloquear la página) antes de
// pintar nada: pintando sin más, el navegador los compila uno a uno y la primera visita tardaba casi
// medio minuto en un portátil. La barra avanza según van estando listos y, mientras, se van subiendo
// las texturas a la tarjeta (más de un segundo que antes se iba en la primera foto del cuarto).
// Para que sirvan, cada programa tiene que salir idéntico al que pedirá three al pintar:
//  · se compilan contra un búfer como el de la escena (sin tono ni sRGB, que cambian el programa);
//  · las sombras se pintan con materiales internos de three (la profundidad vista desde cada luz): se
//    crean sus equivalentes, con las mismas opciones y sin niebla (three las pinta sin escena);
//  · al compilar, three no mira cuántos planos de corte tiene cada material, sino los del último objeto
//    que pintó: se dejan puestos pintando una pieza invisible con los que toquen (ninguno casi siempre;
//    uno la ballena, que se mete en la mesa como en el agua). Sin esto, sus tres programas se
//    compilaban al final, uno detrás de otro y parando la página (más de 2 s en un portátil).
const flipSide = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
const depthBase = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
const clipStage = new THREE.Scene();
const clipPiece = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)));
clipPiece.frustumCulled = false;
clipStage.add(clipPiece);
const clipMats = new Map();
// con qué planos de corte se pinta un material ('0': ninguno); en las sombras, solo si los usa en ellas
function clipKey(m, shadow) {
  const n = m.clippingPlanes?.length ?? 0;
  if (!n || (shadow && !m.clipShadows)) return '0';
  return `${n}${m.clipIntersection ? 'i' : ''}`;
}
function setClipping(key) {
  if (!clipMats.has(key)) {
    const n = parseInt(key, 10);
    clipMats.set(key, new THREE.ShaderMaterial({
      vertexShader: 'void main() { gl_Position = vec4( 0.0 ); }',
      fragmentShader: 'void main() { gl_FragColor = vec4( 0.0 ); }',
      clippingPlanes: n ? Array.from({ length: n }, () => new THREE.Plane()) : null,
      clipIntersection: key.endsWith('i'),
      colorWrite: false,
      depthWrite: false,
      depthTest: false,
    }));
  }
  clipPiece.material = clipMats.get(key);
  renderer.render(clipStage, camera);
}
// texturas que aún no están en la tarjeta (las que ya se pueden subir)
function pendingTextures(root) {
  const out = new Set();
  const take = (t) => {
    if (!t?.isTexture || out.has(t) || t.version === 0 || t.isRenderTargetTexture || t.isVideoTexture || t.isDepthTexture) return;
    if (t.image?.complete === false) return;
    out.add(t);
  };
  root.traverse((o) => {
    for (const m of [].concat(o.material ?? [])) {
      if (!m) continue;
      for (const k in m) take(m[k]);
      if (m.uniforms) for (const k in m.uniforms) take(m.uniforms[k]?.value);
    }
  });
  return [...out];
}
const texels = (t) => (t.image?.width ?? 0) * (t.image?.height ?? 0) * (t.generateMipmaps ? 1.34 : 1);

async function compileAll(root, cam, from, to, { shadows = false } = {}) {
  const tmp = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const before = new Set(renderer.info.programs);
  // lo que va aparte: piezas con planos de corte (una copia que comparte geometría y material) y
  // las de profundidad de las sombras, una por cada combinación de opciones
  const stages = new Map();
  const stage = (key, depth) => {
    const k = `${depth ? 'sombra' : 'pieza'}:${key}`;
    if (!stages.has(k)) stages.set(k, { key, depth, scene: new THREE.Scene() });
    return stages.get(k).scene;
  };
  const hidden = [];
  const seenDepth = new Set();
  root.traverse((o) => {
    const mats = [].concat(o.material ?? []).filter(Boolean);
    if (!mats.length) return;
    const key = clipKey(mats[0], false);
    if (key !== '0' && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh) {
      const p = new THREE.Mesh(o.geometry, o.material);
      p.receiveShadow = o.receiveShadow;
      stage(key, false).add(p);
      hidden.push([o, o.material]);
    }
    if (!shadows || !o.isMesh || !o.castShadow || o.customDepthMaterial) return;
    for (const m of mats) {
      // lo mismo que copia three de cada material al suyo de profundidad
      const side = m.shadowSide ?? flipSide[m.side];
      const ck = clipKey(m, true);
      const id = [ck, o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, side, m.map?.channel, !!m.alphaMap, m.alphaTest > 0, !!m.displacementMap, m.wireframe, Object.keys(o.geometry.attributes).sort().join()].join('|');
      if (seenDepth.has(id)) continue;
      seenDepth.add(id);
      const v = depthBase.clone();
      Object.assign(v, { side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest, clipShadows: m.clipShadows, clippingPlanes: m.clippingPlanes, clipIntersection: m.clipIntersection, displacementMap: m.displacementMap, displacementScale: m.displacementScale, displacementBias: m.displacementBias, wireframe: m.wireframe });
      const p = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, v, 1) : new THREE.Mesh(o.geometry, v);
      if (o.isInstancedMesh) p.instanceColor = o.instanceColor;
      p.receiveShadow = o.receiveShadow;
      stage(ck, true).add(p);
    }
  });
  let timer = 0;
  try {
    renderer.setRenderTarget(tmp);
    const jobs = [];
    const fog = root.fog ?? null;
    // las piezas invisibles se compilan antes que nada: si no, esperarían su turno detrás de todo lo
    // demás (con la página parada)
    for (const key of new Set(['0', ...[...stages.values()].map((st) => st.key)])) setClipping(key);
    setClipping('0');
    for (const [o] of hidden) o.material = null;
    try {
      jobs.push(renderer.compileAsync(root, cam));
    } finally {
      for (const [o, m] of hidden) o.material = m;
    }
    for (const { key, depth, scene: s } of [...stages.values()].sort((a, b) => (a.key > b.key) - (a.key < b.key))) {
      setClipping(key);
      if (depth) root.fog = null;
      try {
        jobs.push(renderer.compileAsync(s, cam, root));
      } finally {
        root.fog = fog;
      }
    }
    setClipping('0');
    renderer.setRenderTarget(null);
    const uploads = pendingTextures(root);
    const fresh = renderer.info.programs.filter((p) => !before.has(p));
    const poll = () => {
      // las texturas, a puñados: todas de golpe pararían la página más de un segundo
      for (let budget = 2.5e6; uploads.length && budget > 0; ) {
        const t = uploads.pop();
        budget -= texels(t);
        renderer.initTexture(t);
      }
      const ready = fresh.filter((p) => p.isReady()).length;
      setProgress(from + (to - from) * (fresh.length ? ready / fresh.length : 1));
      timer = setTimeout(poll, 60);
    };
    poll();
    await Promise.all(jobs);
    clearTimeout(timer);
    for (const t of uploads) renderer.initTexture(t);
  } catch (e) {
    console.warn('compileAsync', e);
  } finally {
    clearTimeout(timer);
    renderer.setRenderTarget(null);
    tmp.dispose();
    setProgress(to);
  }
}

// el look de tráiler: luces con más contraste, niebla de noche y reflejos del propio cuarto
if (LOOK.on) {
  applyLights(scene);
  scene.fog = new THREE.Fog('#0b0f1c', 2.5, 18);
}
scene.updateMatrixWorld(true);
performance.mark('cuarto:construido', { detail: renderer.info.programs?.length });
await compileAll(scene, camera, 0.3, 0.78, { shadows: true });
performance.mark('cuarto:compilado', { detail: renderer.info.programs?.length });
if (LOOK.on) {
  // (el cuarto se fotografía tal y como está al construirlo: con la luz del techo aún apagada)
  scene.environment = roomEnvironment(renderer, scene, pmrem, new THREE.Vector3(0, 1.25, 0.1));
  scene.environmentIntensity = 0.9;
}
performance.mark('cuarto:entorno', { detail: renderer.info.programs?.length });
setProgress(0.82);
await breathe();

// ───────── monitor: HTML real proyectado sobre la pantalla ─────────
// En vez de CSS3DRenderer (Chrome no deja pinchar dentro de su capa 3D), se proyectan las cuatro
// esquinas de la pantalla y se deforma el HTML con una sola matrix3d. Se ve igual y los clics funcionan.
const cssLayer = document.createElement('div');
cssLayer.id = 'css3d';
document.body.insertBefore(cssLayer, canvas.nextSibling);
const panels = createPanels(CV);
const monitor = createMonitor(CV, { onAction: (a) => action(a), onAsk: (i) => ask(i, false) });
cssLayer.appendChild(monitor.el);
// Claude cruza la pantalla corriendo cuando le toca contestar
figHooks.screenRun = (o) => monitor.runner(o);
Object.assign(monitor.el.style, { position: 'absolute', left: '0', top: '0', width: OS_W + 'px', height: OS_H + 'px', transformOrigin: '0 0' });
const screenCorners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => SCREEN.center.clone().add(new THREE.Vector3((sx * SCREEN.w) / 2, (sy * SCREEN.h) / 2, 0.0015)));
const projected = new THREE.Vector3();
let screenStyle = '';
// homografía del rectángulo (0,0)-(w,h) al cuadrilátero p0..p3 (Heckbert)
function quadToMatrix3d(w, h, p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-9) return null;
  const g = (sx * dy2 - dx2 * sy) / den;
  const k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + k * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${x0},${y0},0,1)`;
}
function placeScreen(visible) {
  const el = monitor.el;
  let style = 'none';
  if (visible) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const pts = [];
    for (const c of screenCorners) {
      projected.copy(c).project(camera);
      if (projected.z > 1 || projected.z < -1) break;
      pts.push([(projected.x * 0.5 + 0.5) * W, (-projected.y * 0.5 + 0.5) * H]);
    }
    if (pts.length === 4) style = quadToMatrix3d(OS_W, OS_H, pts) ?? 'none';
  }
  if (style === screenStyle) return;
  screenStyle = style;
  if (style === 'none') el.style.display = 'none';
  else {
    el.style.display = '';
    el.style.transform = style;
  }
}

// ───────── postprocesado ─────────
// (la cadena está en pipeline.js: la escena se pinta una sola vez, con su profundidad en una textura,
// y la oclusión, el haz de luz, el brillo y el desenfoque salen de esa imagen)
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), LOOK.on ? 0.5 : 0.48, LOOK.on ? 0.6 : 0.42, LOOK.on ? 0.84 : 0.9);
// profundidad de campo (con el look; en el móvil no, que no tiene la profundidad en una textura)
const dof = isPhone() || !FX_OK ? null : createDof(atmos);
// salida: tono, la luz del haz, viñeta y grano (y con el look, desenfoque y etalonaje)
const output = new OutputPass();
patchOutput(output, { atmos, dof });
const pipe = createPipeline(renderer, scene, camera, {
  ao: AO_OK,
  depth: !isPhone() && FX_OK,
  atmos: isPhone() || !FX_OK ? null : atmos,
  type: FX_OK ? THREE.HalfFloatType : THREE.UnsignedByteType,
  bloom,
  dof,
  output,
  aoIntensity: LOOK.on ? 1.0 : 0.85,
  aoParams: { radius: LOOK.on ? 0.28 : 0.18, distanceExponent: 1.5, thickness: 1, scale: 1, samples: 10, distanceFallOff: 1, screenSpaceRadius: false },
  pdParams: { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 },
});
const gtao = pipe.gtao;
// las gráficas flojas, con mapas de sombras más pequeños (se notan menos que los fotogramas perdidos)
if (DEV.tier <= 1) {
  scene.traverse((o) => {
    if (o.isLight && o.castShadow) o.shadow.mapSize.multiplyScalar(0.5);
  });
}
applyQuality(startLevel);
quality.since = Infinity;

// ───────── cámara: sentado en la silla, girando entre 4 vistas ─────────
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
function frontPose() {
  const aspect = window.innerWidth / window.innerHeight;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect;
  // (la silla, un poco más atrás: se ve más mesa alrededor y la pantalla, que es más grande, ocupa algo más)
  const d = THREE.MathUtils.clamp(SCREEN.w / (0.44 * 2 * tanH), 1.05, 1.75);
  return { pos: V(0, 1.24, SCREEN.center.z + d), look: V(0, 1.02, SCREEN.center.z) };
}
// En vertical (móvil, tablet) se ve mucho menos de ancho: la silla se echa un poco hacia atrás
// para que las paredes laterales quepan enteras.
const pullBack = (pose, k) => {
  if (window.innerWidth < window.innerHeight) pose.pos.addScaledVector(pose.pos.clone().sub(pose.look).setY(0).normalize(), k);
  return pose;
};
const VIEWS = [
  { name: 'Escritorio', sub: 'resumen', pose: frontPose },
  { name: 'Proyectos', sub: 'vitrina', pose: () => pullBack({ pos: V(-0.34, 1.15, 0.25), look: V(1.8, 1.03, 0.25) }, 0.45) },
  { name: 'Cama', sub: 'sobre mí', pose: () => pullBack({ pos: V(0.05, 1.14, -0.62), look: V(0.05, 1.0, 1.8) }, 0.45) },
  { name: 'Formación', sub: 'habilidades', pose: () => pullBack({ pos: V(0.56, 1.15, 0.18), look: V(-1.8, 1.08, 0.18) }, 0.45) },
];
const quatLook = (pos, look) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, UP));
let view = 0;
const seenViews = new Set([0]); // las paredes que ya has mirado (logro de la vuelta completa)
let state = 'explore'; // explore | moving | focus | zoom
const parallax = new THREE.Vector2();
// adónde se mira (para enfocar): la pared de la vista, un objeto de cerca o el monitor en grande
const aim = { p: V(0, 1.0, -1.5), mode: 'view' };
// 2.5D: con el ratón la silla también se desplaza un poco (no solo gira), así lo de cerca se mueve
// más que lo de lejos, como las capas de un tráiler
const PAR = LOOK.on ? { x: 0.045, y: 0.025 } : { x: 0, y: 0 };
const camRight = V(0, 0, 0);
const camUp = V(0, 0, 0);
const goalPos = V(0, 0, 0);
const pointer = { x: 0, y: 0, nx: 0, ny: 0, inside: false };
const base = { pos: V(0, 0, 0), quat: new THREE.Quaternion() };
function setBase(pose) {
  base.pos.copy(pose.pos);
  base.quat.copy(quatLook(pose.pos, pose.look));
}
setBase(VIEWS[0].pose());
camera.position.copy(base.pos);
camera.quaternion.copy(base.quat);

// Con el look de tráiler, el giro de una pared a otra es un barrido de cámara: arranca con un poco
// de anticipación, pasa rápido (con desenfoque de movimiento y el plano algo más abierto) y se
// asienta con un ligero rebote.
async function moveTo(pose, dur = 1.0, whip = false) {
  const p0 = camera.position.clone();
  const q0 = camera.quaternion.clone();
  const q1 = quatLook(pose.pos, pose.look);
  await tween(dur, (e) => {
    camera.position.lerpVectors(p0, pose.pos, e);
    camera.quaternion.slerpQuaternions(q0, q1, e);
    if (whip) {
      camera.fov = fovBase * (1 + 0.09 * Math.sin(Math.PI * THREE.MathUtils.clamp(e, 0, 1)));
      camera.updateProjectionMatrix();
    }
  }, whip ? Ease.whip : Ease.inOut);
  if (whip) {
    camera.fov = fovBase;
    camera.updateProjectionMatrix();
  }
}
async function goView(i) {
  if (state === 'moving') return;
  const next = (i + VIEWS.length) % VIEWS.length;
  const pose = VIEWS[next].pose();
  view = next;
  seeView(next);
  aim.p.copy(pose.look);
  aim.mode = 'view';
  syncTabs();
  state = 'moving';
  hideHint();
  await moveTo(pose, LOOK.on ? 0.85 : 1.05, LOOK.on);
  setBase(pose);
  state = 'explore';
}
let returnView = null;
// lo que se abre en 3D mientras su ficha está abierta (el cajón de la cómoda, la mochila)
let opened = null;
let focused = null; // lo que tienes delante ahora mismo (su halo se apaga)
function setOpened(it) {
  if (opened === it) return;
  opened?.setOpen(false);
  opened = it;
  opened?.setOpen(true);
}
const back = async () => {
  setOpened(null);
  focused = null;
  if (panels.isOpen) panels.close();
  if (monitor.fullOpen) monitor.closeFull();
  if (state === 'focus' || state === 'zoom') {
    if (returnView !== null && returnView !== view) {
      view = returnView;
      syncTabs();
    }
    returnView = null;
    state = 'moving';
    aim.p.copy(VIEWS[view].pose().look);
    aim.mode = 'view';
    await moveTo(VIEWS[view].pose(), 0.9);
    setBase(VIEWS[view].pose());
    state = 'explore';
  }
  document.body.dataset.state = 'explore';
};

// Acercarse a un objeto: de frente, a la distancia justa para que quepa entero y colocado en
// el hueco que deja libre la ficha (a su izquierda; en el móvil, por encima).
const panelEl = $('#panel');
function freeArea() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  if (isPhone()) {
    const top = Math.max(H * 0.18, H - panelEl.offsetHeight);
    const y0 = 56; // botones de arriba
    const h = Math.max(60, top - y0);
    return { fw: 1, fh: h / H, sx: 0, sy: 1 - (2 * (y0 + h / 2)) / H };
  }
  const left = W - parseFloat(getComputedStyle(panelEl).right) - panelEl.offsetWidth - 20;
  const fw = THREE.MathUtils.clamp(left / W, 0.25, 1);
  return { fw, fh: 0.82, sx: 1 - fw, sy: 0 };
}
// la cámara nunca sale del cuarto: a un palmo de las paredes, del suelo y del techo
const ROOM_IN = { x: ROOM.w / 2 - 0.12, z: ROOM.d / 2 - 0.12, y0: 0.12, y1: ROOM.h - 0.12 };
const inRoom = (p) => Math.abs(p.x) <= ROOM_IN.x && Math.abs(p.z) <= ROOM_IN.z && p.y >= ROOM_IN.y0 && p.y <= ROOM_IN.y1;
// Dónde se pone la cámara para mirar algo: de frente (lo de la mesa, desde la silla), a la distancia
// justa para que quepa en el hueco que deja la ficha, y desplazada para que quede en ese hueco
function focusPose(item) {
  // (frame: una caja invisible para encuadrar algo que cambia al abrirse, como el cajón)
  const box = new THREE.Box3().setFromObject(item.frame ?? item.root);
  const center = box.getCenter(V(0, 0, 0));
  const size = box.getSize(V(0, 0, 0));
  // lo de la mesa se mira desde la silla; lo de las paredes, de frente a la pared
  const vp = VIEWS[view].pose();
  const dir0 = (view === 0 ? base.pos.clone().sub(center) : vp.pos.clone().sub(vp.look)).setY(0).normalize();
  // en el móvil la cámara se queda más lejos y, de frente y a media altura, a veces se mete otro mueble
  // en medio: eso se mira un poco de lado y desde arriba
  const phone = isPhone();
  if (phone && item.phoneYaw) dir0.applyAxisAngle(UP, item.phoneYaw);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanH = tanV * camera.aspect;
  const { fw, fh, sx, sy } = freeArea();
  const from = (dir) => {
    const right = V(0, 0, 0).crossVectors(dir.clone().negate(), UP).normalize();
    const wObj = Math.abs(size.x * right.x) + Math.abs(size.z * right.z);
    const dObj = Math.abs(size.x * dir.x) + Math.abs(size.z * dir.z);
    // lo que está tumbado (el CV, la alfombrilla...) se mira desde arriba; algunos dicen cuánto
    const pitch = (phone ? item.phonePitch : null) ?? item.pitch ?? (size.y < 0.45 * dObj ? 0.62 : 0.07);
    const fwd = dir.clone().negate().multiplyScalar(Math.cos(pitch)).setY(-Math.sin(pitch)).normalize();
    const upC = V(0, 0, 0).crossVectors(right, fwd).normalize();
    const hApp = size.y * Math.cos(pitch) + dObj * Math.sin(pitch);
    const fit = Math.max(wObj / (2 * tanH * fw * 0.86), hApp / (2 * tanV * fh * 0.86));
    const dist = THREE.MathUtils.clamp(fit, 0.36, 1.7) + 0.5 * (dObj * Math.cos(pitch) + size.y * Math.sin(pitch));
    const pos = center.clone()
      .addScaledVector(fwd, -dist)
      .addScaledVector(right, sx * dist * tanH)
      .addScaledVector(upC, -sy * dist * tanV);
    return { pos, fwd };
  };
  let pose = from(dir0);
  let fix = null; // (para las pruebas: si hubo que girar o acercar)
  if (!inRoom(pose.pos)) {
    // lo de los rincones (el rascador de Misi, junto a la pared) de frente se miraría desde detrás de la
    // pared: se mira un poco de lado, lo justo para que la cámara quede dentro
    let ok = null;
    for (let deg = 6; deg <= 72 && !ok; deg += 6) {
      for (const s of [1, -1]) {
        const p = from(dir0.clone().applyAxisAngle(UP, THREE.MathUtils.degToRad(deg * s)));
        if (inRoom(p.pos)) {
          ok = p;
          fix = `giro ${deg * s}°`;
          break;
        }
      }
    }
    if (ok) pose = ok;
    else {
      // y si ni así, se acerca en línea recta hasta quedar dentro (sigue en el mismo sitio de la pantalla)
      const off = pose.pos.clone().sub(center);
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 12; i++) {
        const k = (lo + hi) / 2;
        if (inRoom(center.clone().addScaledVector(off, k))) lo = k;
        else hi = k;
      }
      pose.pos.copy(center).addScaledVector(off, lo);
      fix = `cerca ×${lo.toFixed(2)}`;
    }
  }
  return { center, pos: pose.pos, look: pose.pos.clone().add(pose.fwd), fix };
}
async function focusOn(item) {
  focused = item;
  const { center, pos, look } = focusPose(item);
  state = 'moving';
  aim.p.copy(center);
  aim.mode = 'item';
  await moveTo({ pos, look }, 0.9);
  state = 'focus';
}
async function zoomMonitor() {
  if (isPhone()) {
    monitor.openFull();
    return;
  }
  if (view !== 0) await goView(0);
  if (!logrosEl.hidden) closeLogros();
  state = 'moving';
  const c = SCREEN.center;
  const aspect = window.innerWidth / window.innerHeight;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = Math.max(SCREEN.w / (0.86 * 2 * tanH), SCREEN.h / (0.84 * 2 * tanV));
  aim.p.copy(c);
  aim.mode = 'zoom';
  await moveTo({ pos: V(c.x, c.y, c.z + d), look: c.clone() }, 1.1);
  state = 'zoom';
  document.body.dataset.state = 'zoom';
}

// ───────── acciones (desde el monitor, las fichas, los objetos y el chat) ─────────
const firstItem = (key) => items.find((it) => it.key === key);
function viewOf(item) {
  const c = new THREE.Box3().setFromObject(item.root).getCenter(V(0, 0, 0));
  let best = view;
  let bestDot = -2;
  VIEWS.forEach((v, i) => {
    const p = v.pose();
    const f = p.look.clone().sub(p.pos).setY(0).normalize();
    const d = f.dot(c.clone().sub(p.pos).setY(0).normalize());
    if (d > bestDot) {
      bestDot = d;
      best = i;
    }
  });
  return best;
}
async function action(a, srcItem = null) {
  const [type] = a.split(':');
  clearCue();
  noteFound(a);
  // el mismo botón del monitor sirve para entrar en el zoom y para salir
  if (a === 'zoom') return state === 'zoom' ? back() : zoomMonitor();
  if (a === 'text') return cvText.open();
  if (a === 'github') return window.open(CV.github, '_blank', 'noopener');
  if (a === 'cv' && CV.cvPdf && CV.cvPdf !== '#') return window.open(CV.cvPdf, '_blank', 'noopener');
  if (a === 'lamp') {
    if (desk.toggleLamp()) unlock('flexo');
    return;
  }
  if (a === 'iaswitch') {
    iasOn = !iasOn;
    desk.setIaSwitch(iasOn);
    try {
      localStorage.setItem(IAS_KEY, iasOn ? 'on' : 'off');
    } catch {
      /* sin almacenamiento: dura lo que la visita */
    }
    if (hovered?.key === 'iaswitch') tip.textContent = hovered.label;
    toast(iasOn ? 'aiOn' : 'aiOff', `Animaciones de las IAs: ${iasOn ? 'ON' : 'OFF'}`, iasOn ? 'Al preguntar, una irá al monitor con la respuesta' : 'Contestarán sin salir del soporte', 'ias');
    return;
  }
  if (a === 'monitor') return zoomMonitor();
  if (type === 'fig') return wakeFigure(a.split(':')[1]);
  monitor.closeFull();
  hideHint();
  if (state === 'explore') returnView = view;
  panels.open(a, action);
  setOpened(items.find((it) => it.key === a && it.setOpen) ?? null);
  document.body.dataset.state = 'focus';
  // la cámara va detrás de la ficha hasta el objeto que lo representa
  const item = srcItem ?? firstItem(a) ?? firstItem(type);
  if (item) {
    const v = viewOf(item);
    if (v !== view) {
      view = v;
      seeView(v);
      syncTabs();
      setBase(VIEWS[v].pose());
    }
    focusOn(item);
  }
}

// ───────── descubrir: destellos sobre lo que no has abierto, contador y logro al final ─────────
const sparkles = createSparkles(scene);
const NOT_COUNTED = /^(monitor|lamp|light|github|zoom|text|fig:|iaswitch)/;
const foundKeys = [...new Set(items.filter((it) => !it.hoverOnly && !NOT_COUNTED.test(it.key)).map((it) => it.key))];
{
  // un destello por cosa y por vista, en la esquina de arriba (vista desde la silla) del objeto más alto
  scene.updateMatrixWorld(true);
  const best = new Map();
  for (const it of items) {
    if (!foundKeys.includes(it.key) || it.spark === false) continue;
    const box = new THREE.Box3().setFromObject(it.root);
    const v = viewOf(it);
    const id = `${it.key}@${v}`;
    if (!best.has(id) || box.max.y > best.get(id).box.max.y) best.set(id, { it, box, v });
  }
  const spots = [...best.values()].map(({ it, box, v }, i) => {
    const p = VIEWS[v].pose();
    const f = p.look.clone().sub(p.pos).setY(0).normalize();
    const right = V(0, 0, 0).crossVectors(f, UP).normalize();
    const size = box.getSize(V(0, 0, 0));
    const half = (Math.abs(size.x * right.x) + Math.abs(size.z * right.z)) / 2;
    const at = box.getCenter(V(0, 0, 0)).addScaledVector(right, Math.max(0, half - 0.015)).addScaledVector(f, -0.05).setY(box.max.y + 0.025);
    return { key: it.key, p: at, phase: i * 2.1 };
  });
  sparkles.set(foundKeys, spots);
}
const foundEl = $('#found');
const toastEl = $('#toast');
// los avisos van en cola: si se desbloquean dos cosas a la vez, salen una detrás de otra
// los que llevan id (el del interruptor) no se apilan: si ya está en pantalla o esperando, se cambia por el nuevo
const toasts = [];
let toastNow = null;
let toastTimer = 0;
function toast(icon, title, text, id = null) {
  const t = { icon, title, text, id };
  if (id && toastNow?.id === id) return showToast(t);
  const i = id ? toasts.findIndex((x) => x.id === id) : -1;
  if (i >= 0) toasts[i] = t;
  else toasts.push(t);
  if (!toastNow) nextToast();
}
function showToast(t) {
  toastNow = t;
  toastEl.innerHTML = `${ICONS[t.icon] ?? ''}<div><b>${t.title}</b><span>${t.text}</span></div>`;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('on');
    toastTimer = setTimeout(() => {
      toastNow = null;
      nextToast();
    }, 450);
  }, 3600);
}
function nextToast() {
  const t = toasts.shift();
  if (t) showToast(t);
}
// cuánto del cuarto has abierto, en porcentaje y con su barra
function syncFound(bump = false) {
  const pct = Math.round((100 * sparkles.count) / Math.max(1, sparkles.total));
  foundEl.querySelector('b').textContent = `${pct}%`;
  foundEl.querySelector('.bar em').style.width = `${pct}%`;
  foundEl.setAttribute('aria-label', `Has descubierto el ${pct} % del cuarto`);
  foundEl.classList.toggle('all', sparkles.count >= sparkles.total);
  if (bump) {
    foundEl.classList.remove('bump');
    void foundEl.offsetWidth;
    foundEl.classList.add('bump');
  }
}
const PROJECT_KEYS = foundKeys.filter((k) => k.startsWith('project:'));
function noteFound(key) {
  if (!sparkles.discover(key)) return;
  syncFound(true);
  if (sparkles.count === 1) toast('star', 'Primer descubrimiento', 'Lo que brilla ✦ aún no lo has abierto');
  if (key === 'likes:pets') unlock('mascotas');
  if (key === 'contact' || key === 'cv') unlock('contacto');
  if (PROJECT_KEYS.length && PROJECT_KEYS.every((k) => sparkles.has(k))) unlock('proyectos');
  if (sparkles.count === sparkles.total) unlock('todo');
}
syncFound();

// ───────── tus logros: pocos y con nombre (lo descubierto va aparte, en porcentaje) ─────────
const LOGROS = [
  { id: 'vuelta', name: 'Vuelta completa', text: 'Mira las cuatro paredes del cuarto.' },
  { id: 'flexo', name: 'Luz de estudio', text: 'Enciende el flexo de la mesa.' },
  { id: 'ia', name: 'Curioso', text: 'Hazles una pregunta a las IAs de la mesa.' },
  { id: 'proyectos', name: 'Ojeador', text: 'Abre mis tres proyectos.' },
  { id: 'cve', name: 'Agujero cerrado', text: 'Repite el laboratorio y cierra el fallo.' },
  { id: 'mascotas', name: 'La familia', text: 'Conoce a Kira, Misi y Sheldon.' },
  { id: 'voley', name: 'Rally', text: 'Da 10 toques seguidos en la pista de vóley.' },
  { id: 'osu', name: 'Combo ×30', text: 'Llega a 30 de combo en el osu!mania de la tele.' },
  { id: 'contacto', name: '¿Hablamos?', text: 'Abre mi contacto o mi CV.' },
  { id: 'todo', name: 'Lo has visto todo', text: 'Descubre el 100 % del cuarto.' },
];
const LOGROS_KEY = 'darioos-logros';
const logros = new Set();
try {
  for (const id of JSON.parse(sessionStorage.getItem(LOGROS_KEY) || '[]')) if (LOGROS.some((l) => l.id === id)) logros.add(id);
} catch {
  /* sin almacenamiento: se cuentan igual en esta visita */
}
// lo ya descubierto en esta pestaña (al recargar) cuenta para los logros que dependen de ello
if (sparkles.has('likes:pets')) logros.add('mascotas');
if (sparkles.has('contact') || sparkles.has('cv')) logros.add('contacto');
if (PROJECT_KEYS.length && PROJECT_KEYS.every((k) => sparkles.has(k))) logros.add('proyectos');
if (sparkles.count === sparkles.total) logros.add('todo');
if (logros.has('cve')) window.dispatchEvent(new CustomEvent('cuarto:cve')); // (el candado sigue cerrado)
const logrosBtn = $('#btn-logros');
const logrosEl = $('#logros');
let ajustes = null; // (la rueda de arriba: se monta al final)
// los juegos se pueden repetir aunque ya tengas el logro; lo demás, una vez hecho, ya no lleva a ningún sitio
const REPLAY = new Set(['voley', 'osu']);
function renderLogros() {
  const left = logros.size < LOGROS.length;
  logrosEl.innerHTML = `<h2>Tus logros <small>${logros.size} de ${LOGROS.length}</small></h2>${left ? '<p class="lg-hint">Pincha en uno y te llevo a donde se consigue.</p>' : ''}<ul>${LOGROS.map((l) => {
    const on = logros.has(l.id);
    const body = `${on ? ICONS.trophy : ICONS.lock}<span class="lg-t"><b>${l.name}</b><span>${l.text}</span></span>`;
    if (on && !REPLAY.has(l.id)) return `<li class="on">${body}</li>`;
    return `<li class="${on ? 'on' : ''}"><button type="button" data-go="${l.id}" title="${on ? 'Volver a jugar' : 'Llévame'}">${body}<em>${on ? 'jugar' : 'ir'} ›</em></button></li>`;
  }).join('')}</ul>`;
}
function syncLogros(bump = false) {
  logrosBtn.innerHTML = `${ICONS.trophy}<b>${logros.size}</b><span>/${LOGROS.length}</span>`;
  logrosBtn.setAttribute('aria-label', `Tus logros: ${logros.size} de ${LOGROS.length}`);
  logrosBtn.classList.toggle('all', logros.size === LOGROS.length);
  if (!logrosEl.hidden) renderLogros();
  if (bump) {
    logrosBtn.classList.remove('bump');
    void logrosBtn.offsetWidth;
    logrosBtn.classList.add('bump');
  }
}
function unlock(id) {
  const l = LOGROS.find((x) => x.id === id);
  if (!l || logros.has(id)) return;
  logros.add(id);
  try {
    sessionStorage.setItem(LOGROS_KEY, JSON.stringify([...logros]));
  } catch {
    /* sin almacenamiento */
  }
  syncLogros(true);
  toast('trophy', 'Logro desbloqueado', l.name);
}
function closeLogros() {
  logrosEl.hidden = true;
  logrosBtn.setAttribute('aria-expanded', 'false');
}
logrosBtn.addEventListener('click', () => {
  if (!logrosEl.hidden) return closeLogros();
  ajustes?.close();
  renderLogros();
  logrosEl.hidden = false;
  logrosBtn.setAttribute('aria-expanded', 'true');
});
document.addEventListener('pointerdown', (e) => {
  if (!logrosEl.hidden && !e.target.closest?.('#logros, #btn-logros')) closeLogros();
});
logrosEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (!b) return;
  closeLogros();
  goLogro(b.dataset.go);
});
// los juegos (la pista de vóley, el osu de la tele) avisan con un evento
window.addEventListener('restory:logro', (e) => unlock(e.detail));
function seeView(v) {
  seenViews.add(v);
  if (seenViews.size >= VIEWS.length) unlock('vuelta');
}
syncLogros();

// ───────── atajos: cada logro de la lista te lleva a donde se consigue (por si no lo encuentras) ─────────
// cierra lo que tengas abierto sin mover la cámara (el atajo ya la lleva a su sitio)
function leave() {
  setOpened(null);
  focused = null;
  if (panels.isOpen) panels.close();
  if (monitor.fullOpen) monitor.closeFull();
  returnView = null;
  if (state === 'focus' || state === 'zoom') state = 'explore';
  document.body.dataset.state = 'explore';
}
// si la cámara aún se está moviendo, el atajo espera a que pare
const settled = () => new Promise((ok) => {
  const f = () => (state === 'moving' ? requestAnimationFrame(f) : ok());
  f();
});
// lo que se consigue pinchando algo de la mesa: la cámara vuelve a la silla y una flecha lo señala
async function pointFromDesk(key, text) {
  const was = state;
  leave();
  if (view !== 0 || was !== 'explore') await goView(0);
  pointAt(firstItem(key), text);
}
async function goLogro(id) {
  await settled();
  hideHint();
  const next = (keys) => keys.find((k) => !sparkles.has(k));
  if (id === 'vuelta') {
    // una vuelta en la silla, pared a pared, hasta haberlas visto todas (si pinchas algo, se para)
    leave();
    while (seenViews.size < VIEWS.length && state === 'explore') {
      await goView(view + 1);
      await wait(0.45);
    }
    return;
  }
  if (id === 'flexo') return pointFromDesk('lamp', desk.lampOn ? 'el flexo' : 'enciéndelo');
  if (id === 'ia') {
    leave();
    await zoomMonitor();
    monitor.nudgeAsk();
    return;
  }
  const key = {
    proyectos: next(PROJECT_KEYS) ?? PROJECT_KEYS[0],
    cve: 'work:cve',
    mascotas: 'likes:pets',
    voley: 'likes:sports',
    osu: 'likes:games',
    contacto: 'contact',
    todo: next(foundKeys),
  }[id];
  if (!key) return;
  // el CV de la mesa abre el PDF en otra pestaña: aquí solo se señala
  if (key === 'cv') return pointFromDesk('cv', 'mi CV en PDF');
  action(key);
}

// la flecha de los atajos: va pegada al objeto (en pantalla) hasta que lo pinchas o pasa un rato
const cueEl = $('#cue');
const cue = { on: false, until: 0, p: V(0, 0, 0), s: V(0, 0, 0) };
function pointAt(item, text, secs = 6) {
  if (!item) return;
  // encima de la pieza más alta (la pantalla del flexo, no el hueco entre su pie y su cabeza)
  let box = null;
  item.root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const b = new THREE.Box3().setFromObject(o);
    if (!box || b.max.y > box.max.y) box = b;
  });
  if (!box) return;
  cue.p.set((box.min.x + box.max.x) / 2, box.max.y + 0.02, (box.min.z + box.max.z) / 2);
  cue.on = true;
  cue.until = performance.now() + secs * 1000;
  cueEl.firstElementChild.textContent = text;
  cueEl.classList.add('on');
}
function clearCue() {
  cue.on = false;
  cueEl.classList.remove('on');
}
function updateCue() {
  if (!cue.on) return;
  if (performance.now() > cue.until || state !== 'explore') return clearCue();
  const s = cue.s.copy(cue.p).project(camera);
  cueEl.style.transform = `translate(${((s.x + 1) / 2) * window.innerWidth}px, ${((1 - s.y) / 2) * window.innerHeight}px)`;
}

// ───────── lo que se puede pinchar brilla un poco a su alrededor (sin pasarse) ─────────
// (cada pared se mira desde su vista: así el halo rodea a cada cosa tal y como se ve)
const halos = createHalos(scene, items.filter((it) => it.key !== 'monitor' && !it.hoverOnly), {
  eyes: { 'z-': VIEWS[0].pose().pos, 'x+': VIEWS[1].pose().pos, 'z+': VIEWS[2].pose().pos, 'x-': VIEWS[3].pose().pos },
});

// ───────── luz del cuarto: siempre encendida, para que se vea todo bien ─────────
const lightOn = true;
room.setMainLight(true);
// con la luz encendida casi nada debe brillar de más
bloom.threshold = 1.02;
bloom.strength = 0.34;
renderer.shadowMap.needsUpdate = true;
$('#os-full-x').addEventListener('click', () => monitor.closeFull());
$('#panel .pw-x').addEventListener('click', back);

// ───────── chat: preguntas de visitas y figuras que responden ─────────
// Las figuras salen por turnos, siempre en el mismo orden, y las preguntas esperan en cola:
// así salen todas y no se pierde ninguna pregunta aunque pulses varias seguidas.
// Si pinchas una, se presenta («Soy Gemini. Pregúntame algo…») y la siguiente pregunta que llegue, tuya o
// de una visita, la contesta ella; después los turnos siguen a partir de ella.
const bank = questionBank(CV);
const asked = new Set();
const queue = []; // (preguntas y, si se pinchó una figura mientras otras contestaban, su presentación)
let chatBusy = false;
let turn = 0;
let invited = null; // (la que se ha presentado y espera su pregunta)
const drops = [];
// las visitas solo preguntan cuando el chat lleva un buen rato callado (ni preguntas ni respuestas ni
// figuras saludando): así no se cruzan con lo que preguntas tú ni se mezclan las respuestas
const QUIET_MS = 25000;
let quietUntil = Infinity; // (hasta que el cuarto no se ve, nadie pregunta)
const hushChat = () => (quietUntil = performance.now() + QUIET_MS + Math.random() * 5000);
let suggested = [];
const refreshSuggestions = () => {
  const pool = bank.filter((q) => !asked.has(q.i));
  suggested = (pool.length >= 3 ? pool : bank).slice(0, 3);
  monitor.setSuggestions(suggested);
};
refreshSuggestions();
function ask(i, fromVisitor) {
  const q = bank[i];
  const who = fromVisitor ? VISITORS[Math.floor(Math.random() * VISITORS.length)] : 'tú';
  monitor.push({ name: who, text: q.q });
  if (!fromVisitor) unlock('ia');
  if (fromVisitor) desk.notifyPhone({ from: who, text: q.q });
  asked.add(i);
  refreshSuggestions();
  hushChat();
  queue.push(q);
  if (!chatBusy) runQueue();
}
async function runQueue() {
  chatBusy = true;
  while (queue.length) {
    const job = queue.shift();
    if (!job.intro) await answer(job, nextFigure());
    else {
      introduce(job.intro);
      await hop(figs[job.intro], 0.035, 0.35);
    }
  }
  chatBusy = false;
  // el rato de silencio cuenta desde la última respuesta, no desde la pregunta
  hushChat();
}
// quién contesta: la que se ha presentado, si hay una esperando; si no, la siguiente en turno
function nextFigure() {
  if (!invited) return FIG_ORDER[turn++ % FIG_ORDER.length];
  const id = invited;
  invited = null;
  turn = FIG_ORDER.indexOf(id) + 1;
  return id;
}
function introduce(id) {
  const { name, color } = FIGURES[id];
  monitor.push({ fig: true, name, color, text: `Soy ${name}. Pregúntame algo sobre Darío con los botones de abajo ↓` });
  invited = id;
}
async function answer(q, id) {
  const fig = figs[id];
  const { name, color } = FIGURES[id];
  monitor.push({ typing: true, name, color });
  const reply = () => monitor.replaceTyping({ fig: true, name, color, text: q.a, action: q.action, actionLabel: q.label });
  // si no se puede ver la mesa (otra pared, una ficha abierta...) o el interruptor está en OFF, contesta sin salir
  const canWatch = iasOn && view === 0 && (state === 'explore' || state === 'zoom') && !panels.isOpen && !monitor.fullOpen && !cvText.isOpen && !document.hidden;
  if (!canWatch) {
    await wait(1.2);
    reply();
    return;
  }
  // desde el zoom no se ven las figuras: la cámara se echa atrás para verla salir
  if (state === 'zoom') await back();
  await hop(fig, 0.03, 0.3);
  const dropped = await fetchAnswer(fig, q.color ?? '#5df2ff', (disk) => {
    scene.add(disk);
    const it = { key: q.action, root: disk, label: `Disquete · ${q.label}`, born: performance.now() };
    items.push(it);
    drops.push(it);
    reply();
  }).catch(() => false);
  // si algo se torció por el camino, la respuesta sale igual
  if (!dropped) reply();
}
// Una visita pregunta algo si el chat lleva ~25 s callado y llevas unos segundos mirando la mesa (sin
// nada abierto y sin el ratón encima del chat, que es cuando vas a preguntar tú). Escoge una pregunta
// que no esté en los botones: así no cambian justo cuando ibas a pulsar uno.
let calm = 0;
setInterval(() => {
  const watching = view === 0 && state === 'explore' && !panels.isOpen && !monitor.fullOpen && !cvText.isOpen && !monitor.chatHover && !document.hidden;
  calm = watching ? calm + 1 : 0;
  if (calm < 3 || performance.now() < quietUntil || chatBusy || queue.length) return;
  const free = (q) => !suggested.includes(q);
  let pool = bank.filter((q) => !asked.has(q.i) && free(q));
  if (!pool.length) pool = bank.filter(free);
  ask(pool[Math.floor(Math.random() * pool.length)].i, true);
}, 1000);

// Al pincharla da un saltito y se presenta. Si otras están contestando, se presenta cuando acaben (así no
// se mezclan los mensajes): lo que preguntaste antes de pincharla sigue su turno y lo de después es suyo.
// Pinchar otra antes de preguntar nada cambia quién contesta; la misma dos veces no se repite.
function wakeFigure(id) {
  const f = figs[id];
  if (f.busy) return; // (está yendo a por una respuesta)
  if (chatBusy || queue.length) {
    const last = queue[queue.length - 1];
    if (last?.intro) last.intro = id;
    else queue.push({ intro: id });
  } else if (invited !== id) introduce(id);
  hushChat();
  return hop(f, 0.035, 0.35);
}

// ───────── HUD ─────────
const tabs = VIEWS.map((v, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `${v.name}<small>${v.sub}</small>`;
  b.addEventListener('click', () => { if (state === 'focus' || state === 'zoom') back().then(() => goView(i)); else goView(i); });
  $('#tabs').appendChild(b);
  return b;
});
function syncTabs() {
  tabs.forEach((b, i) => b.setAttribute('aria-current', String(i === view)));
  document.body.dataset.view = String(view);
}
syncTabs();
$('#turn-l').addEventListener('click', () => goView(view - 1));
$('#turn-r').addEventListener('click', () => goView(view + 1));
$('#btn-back').addEventListener('click', back);
const hideHint = () => $('#hint').classList.add('off');

// ───────── ratón y teclado ─────────
const raycaster = new THREE.Raycaster();
// (las piezas fusionadas siguen ahí, en una capa que no se pinta: el ratón las mira a ellas)
raycaster.layers.enable(HIDDEN_LAYER);
// por defecto three.js da por tocada una línea (bigotes, aristas) o un punto a 1 m de distancia:
// así los cubos de Rubik se comían media pared. Aquí solo cuenta tocarlos de verdad
raycaster.params.Line.threshold = 0.002;
raycaster.params.Points.threshold = 0.002;
const ndc = new THREE.Vector2();
let hovered = null;
let peekTip = null;
let aiming = false;
let drag = null;
const tip = $('#tip');
function pick() {
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(items.map((i) => i.root), true);
  for (const h of hits) {
    let o = h.object;
    let visible = true;
    for (let p = o; p; p = p.parent) if (!p.visible) visible = false;
    if (!visible) continue;
    while (o) {
      const it = items.find((x) => x.root === o);
      if (it) return it;
      o = o.parent;
    }
  }
  return null;
}
canvas.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.inside = true;
  pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.ny = -(e.clientY / window.innerHeight) * 2 + 1;
  if (drag) {
    drag.dx = e.clientX - drag.x;
    if (Math.abs(drag.dx) > 6) drag.moved = true;
  }
});
canvas.addEventListener('pointerleave', () => (pointer.inside = false));
canvas.addEventListener('pointerdown', (e) => {
  // con la pista de vóley abierta, cada clic dentro es un toque (no cierra la ficha)
  if (state === 'focus' && opened?.tap) {
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (opened.tap(raycaster.ray)) {
      drag = null;
      return;
    }
  }
  drag = { x: e.clientX, dx: 0, moved: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', (e) => {
  const d = drag;
  drag = null;
  if (!d) return;
  if (d.moved) {
    if (state === 'explore' && Math.abs(d.dx) > 50) goView(view + (d.dx < 0 ? 1 : -1));
    return;
  }
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  let it = pick();
  if (it?.hoverOnly) {
    // lo que solo dice lo que es (la taza) no se abre: pincharlo es como pinchar en vacío. En el móvil,
    // donde no hay "pasar por encima", el toque enseña su nombre un momento
    if (e.pointerType !== 'mouse' && state === 'explore') peekTip = { it, x: e.clientX, y: e.clientY, until: performance.now() + 1800 };
    it = null;
  }
  if (it && state !== 'moving') {
    hideHint();
    action(it.key, it);
  } else if (!it && (state === 'focus' || state === 'zoom')) back();
});
window.addEventListener('keydown', (e) => {
  if (cvText.isOpen || e.target.closest?.('input, textarea, #ajustes')) return;
  if (e.key === 'Escape' && !logrosEl.hidden) return closeLogros();
  // con la tele abierta, D F J K son las teclas del osu!mania
  if (state === 'focus' && opened?.press && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!e.repeat && opened.press(e.key.toLowerCase())) {
      e.preventDefault();
      return;
    }
    if ('dfjk'.includes(e.key.toLowerCase()) && e.key.length === 1) return;
  }
  if (e.key === 'Escape') back();
  if (state !== 'explore' || panels.isOpen || monitor.fullOpen) return;
  if (e.key === 'ArrowLeft') goView(view - 1);
  if (e.key === 'ArrowRight') goView(view + 1);
});

// ───────── tamaño ─────────
// En los escalones borrosos (un equipo muy justo, o la calidad mínima elegida a mano) se pinta con menos
// resolución solo mientras algo se mueve: al quedarse quieto, el cuarto se pinta nítido (ver «nítido en reposo»)
const still = { on: false, from: Infinity, cost: 0, fence: null, t0: 0 };
// los búferes de la imagen, a la resolución que toque (la cámara no se toca)
function sizeBuffers() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!w || !h) return;
  // (el tope de píxeles de cada escalón depende del tamaño de la ventana)
  const pr = levelCfg(still.on ? LADDER.baja : quality.level, w, h).pr;
  if (Math.abs(renderer.getPixelRatio() - pr) > 1e-3) renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  const px = renderer.getDrawingBufferSize(new THREE.Vector2());
  pipe.setSize(px.x, px.y);
  if (output.uniforms.uTexel) output.uniforms.uTexel.value.set(1 / px.x, 1 / px.y);
  // si la imagen va por debajo de la pantalla, un poco de nitidez antes de que el navegador la estire
  if (output.uniforms.uSharp) output.uniforms.uSharp.value = pr < Math.min(DEV.dpr, 1.25) - 0.02 ? 0.22 : 0;
}
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  fovBase = w / h < 1 ? 68 : 50;
  camera.fov = fovBase;
  camera.updateProjectionMatrix();
  sizeBuffers();
  if (output.uniforms.uAspect) output.uniforms.uAspect.value = (w / h) * 0.75;
  screenStyle = '';
  if (state === 'explore') {
    setBase(VIEWS[view].pose());
    camera.position.copy(base.pos);
  }
  document.body.classList.toggle('phone', isPhone());
  desk.setTapArea(isPhone());
}
window.addEventListener('resize', resize);
resize();

// ───────── sombras: solo se recalculan cuando algo se mueve, y cada luz por su cuenta ─────────
// (el flexo apagado no proyecta nada: su mapa no se vuelve a pintar hasta que se enciende)
renderer.shadowMap.autoUpdate = false;
const shadowLights = [];
scene.traverse((o) => {
  if (!o.isLight || !o.castShadow) return;
  o.shadow.autoUpdate = false;
  shadowLights.push(o);
});
function refreshShadows(all = true) {
  let any = false;
  for (const l of shadowLights) {
    if (!all && l.intensity <= 0) continue;
    l.shadow.needsUpdate = true;
    any = true;
  }
  if (any) renderer.shadowMap.needsUpdate = true;
}
refreshShadows();
let shadowClock = 0;
let lampLit = false;
// Las sombras se rehacen cuando algo que da sombra se mueve de verdad: una figura que sale a contestar,
// los píxeles en los que se convierte, un disquete que cae, el flexo... y cada medio segundo por lo que
// se mueve poquito (los gatos, la ballena, los ventiladores). Antes bastaba con que una figura estuviera
// ocupada para rehacerlas en cada fotograma, aunque estuviera quieta (corriendo dentro de la pantalla) o
// el disquete llevara rato en la mesa: era lo más caro de cada fotograma.
const lastPose = new Map();
function poseChanged(o) {
  const p = o.position;
  const q = o.quaternion;
  const k = o.scale;
  const v = o.visible ? 1 : 0;
  let s = lastPose.get(o);
  if (s && s[0] === p.x && s[1] === p.y && s[2] === p.z && s[3] === q.x && s[4] === q.y && s[5] === q.z && s[6] === q.w && s[7] === k.x && s[8] === k.y && s[9] === k.z && s[10] === v) return false;
  if (!s) lastPose.set(o, (s = new Float64Array(11)));
  s.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w, k.x, k.y, k.z, v]);
  return true;
}
let lastPixels = -1;
function castersMoved() {
  let any = false;
  const check = (o) => {
    if (poseChanged(o)) any = true;
  };
  for (const f of Object.values(figs)) if (f.busy) f.root.traverse(check);
  for (const d of drops) d.root.traverse(check);
  const px = pixelsState();
  if (px !== lastPixels) {
    lastPixels = px;
    any = true;
  }
  return any;
}
// Mientras algo se mueve, basta con rehacerlas unas 30 veces por segundo: una figura de unos centímetros
// avanza décimas de milímetro entre una y otra (y si se para justo entre dos, la última postura también
// se pinta).
let shadowPending = false;
let shadowAt = 0;
function updateShadows(dt) {
  shadowClock += dt;
  if (castersMoved()) shadowPending = true;
  if (desk.takeDirty()) shadowPending = true;
  const lit = desk.lampSpot.intensity > 0;
  const turnedOn = lit && !lampLit;
  lampLit = lit;
  const now = performance.now();
  if (turnedOn || shadowClock > 0.5 || (shadowPending && now - shadowAt >= 32)) {
    refreshShadows(false);
    shadowClock = 0;
    shadowAt = now;
    shadowPending = false;
  }
}

// ───────── calidad adaptable ─────────
// Con el cuarto ya a la vista se mide a cuántos fps va (sin el descanso de 30 fps), contando con lo que
// da la pantalla: a 60 Hz se pide llegar a 45; si el navegador va a 30 (ahorro de batería), a 22. Se
// empieza por lo que se espera de la gráfica (o por lo que salió la última vez en este equipo):
//  · si no llega, se baja de escalón: primero la resolución que sobra en pantallas de alta densidad,
//    luego la oclusión, el haz y el desenfoque, el antialiasing y el brillo;
//  · si va sobrado, se prueba uno mejor (y si no lo aguanta, se vuelve);
//  · si lo siguiente ya sería emborronar la imagen, antes se pinta a la mitad de fotogramas pero a ritmo
//    constante y con la imagen entera: para leer la vitrina es mejor nítida a 30 que borrosa a 60 (y de vez
//    en cuando se vuelve a probar el ritmo entero, también en la visita siguiente). Si ni así, se emborrona.
// Una vez calibrada, solo vuelve a bajar si el equipo se queda corto un buen rato mientras lo usas (un
// portátil que se calienta, una ventana más grande...). Lo que sale se recuerda para la próxima visita.
function applyQuality(level) {
  const q = levelCfg(level);
  quality.level = level;
  pipe.setMSAA(q.msaa);
  pipe.setAO(q.ao > 0);
  if (pipe.haze) pipe.haze.enabled = q.haze;
  bloom.enabled = q.bloom;
  atmos.motes.visible = q.motes;
  if (Math.abs(renderer.getPixelRatio() - q.pr) > 1e-3) {
    renderer.setPixelRatio(q.pr);
    resize();
  }
  document.body.dataset.quality = String(level);
  // la siguiente medida empieza de cero, cuando el cambio ya se ha asentado
  quality.t0 = 0;
  quality.since = Math.max(quality.since === Infinity ? 0 : quality.since, performance.now() + 500);
}
function saveQuality() {
  remember(DEV, { level: quality.level, slow: pacer.slow, hz: pacer.hz });
}
function settleQuality() {
  quality.calibrated = true;
  quality.probe = quality.drop = null;
  saveQuality();
  // si ni así llega, se dice (una vez): el CV en texto está a un clic
  if (!quality.warned && quality.fps < 0.6 * pacer.fps) {
    quality.warned = true;
    toast('pc', 'Tu equipo va justo', 'Si el cuarto va a tirones, tienes el CV en texto arriba a la derecha');
  }
}
// a la mitad de fotogramas (pero constantes); el ritmo entero se vuelve a probar más adelante
function halfRate(now) {
  pacer.slow = 2;
  quality.since = now + 500;
  quality.fullAt = now + quality.fullWait;
  quality.fullWait *= 2;
}
function adaptQuality(now, resting) {
  if (quality.locked || resting || document.hidden || state === 'moving' || now < quality.since) {
    quality.t0 = 0;
    return;
  }
  if (!quality.t0) {
    quality.t0 = quality.prev = now;
    quality.dts.length = 0;
    return;
  }
  quality.dts.push(now - quality.prev);
  quality.prev = now;
  if (now - quality.t0 < 1200) return;
  // el ritmo medio sin los fotogramas más raros: un tirón suelto no decide nada (y no la mediana, que con la
  // pantalla marcando el paso solo puede dar 60, 30 o 20 y no nota lo que se gana entre medias)
  const dts = quality.dts.sort((a, b) => a - b);
  const cut = Math.floor(dts.length * 0.1);
  const mid = dts.slice(cut, dts.length - cut);
  const fps = 1000 / (mid.reduce((s, d) => s + d, 0) / mid.length);
  quality.t0 = 0;
  const cap = pacer.fps; // lo que deja la pantalla (y el ritmo elegido)
  // sin el foco, hay navegadores (y apps que enseñan la página en un panel) que la frenan desde fuera, a
  // 30 fps o a 3: eso no es la gráfica. Así que, sin el foco, una medida baja no cuenta (ni para bajar
  // ni para recordarlo); una buena sí, porque frenar desde fuera nunca hace que vaya más rápido
  if (fps < 0.75 * cap && !document.hasFocus()) return;
  quality.fps = fps;
  // probando el ritmo entero (venía de ir a la mitad): si lo aguanta, se queda; si no, otra vez a la mitad
  if (quality.fullTry) {
    quality.fullTry = false;
    if (fps < 0.75 * cap) {
      halfRate(now);
      return quality.calibrated ? saveQuality() : settleQuality();
    }
    // lo aguanta: lo que frenaba ya no está, así que se recalibra (y puede recuperar lo que bajó por ello)
    saveQuality();
    quality.calibrated = false;
    quality.ups = Math.max(quality.ups, 2);
  }
  // a la mitad de fotogramas y sobrado: se prueba el ritmo entero (lo que frenaba pudo ser pasajero, o de
  // la visita anterior), con cada vez más espera entre pruebas
  if (pacer.slow === 2 && quality.fullLeft > 0 && now >= quality.fullAt && fps >= 0.95 * cap) {
    quality.fullLeft--;
    quality.fullTry = true;
    pacer.slow = 1;
    quality.since = now + 500;
    return;
  }
  const down = lowerLevel(quality.level);
  // lo siguiente ya emborrona (o no hay siguiente) y aún se puede ir a la mitad de fotogramas
  const edge = pacer.slow === 1 && (down >= LADDER.soft || down === quality.level);
  if (!quality.calibrated) {
    const d = quality.drop;
    if (d && fps >= d.fps * 1.08) quality.drop = null; // va sirviendo: lo siguiente se compara con esto
    else if (d && (d.n >= 2 || down === quality.level)) {
      // si quitar un par de cosas no ha servido de nada, lo que no llega es el procesador, no la gráfica: se
      // vuelve a la calidad de antes (no tiene sentido verlo peor) y a la mitad de fotogramas, constantes
      applyQuality(d.from);
      quality.drop = null;
      if (fps < 0.6 * cap && pacer.slow === 1) halfRate(now);
      return settleQuality();
    }
    // probando un escalón mejor: si lo aguanta, se queda (y prueba otro si le quedan); si no, vuelve
    if (quality.probe !== null) {
      const back = quality.probe;
      quality.probe = null;
      if (fps < (pacer.slow === 1 ? 0.9 : 0.95) * cap) {
        quality.ups = 0;
        applyQuality(back);
        return settleQuality();
      }
    }
    if (fps >= (pacer.slow === 1 ? 0.75 : 0.85) * cap) {
      const up = higherLevel(quality.level);
      if (quality.ups > 0 && fps >= 0.95 * cap && up !== quality.level) {
        quality.ups--;
        quality.probe = quality.level;
        applyQuality(up);
        return;
      }
      return settleQuality();
    }
    quality.ups = 0; // si ha tenido que bajar, ya no se prueba a subir
    if (edge) {
      if (fps >= 0.65 * cap) return settleQuality();
      // a la mitad de fotogramas hay el doble de tiempo para cada uno: puede que quepa algo de lo quitado
      halfRate(now);
      quality.ups = 2;
      quality.drop = null;
      return;
    }
    if (down !== quality.level) {
      quality.drop ??= { from: quality.level, fps, n: 0 };
      quality.drop.n++;
      // muy lejos de llegar: de dos en dos (pero sin saltar a lo borroso)
      const two = lowerLevel(down);
      applyQuality(fps < 0.42 * cap && (pacer.slow === 2 || two < LADDER.soft) ? two : down);
      return;
    }
    return settleQuality();
  }
  quality.low = fps < 0.5 * cap ? quality.low + 1 : 0;
  if (quality.low >= 3) {
    quality.low = 0;
    if (edge) halfRate(now);
    else if (down !== quality.level) applyQuality(down);
    else return;
    saveQuality();
  }
}
// desde los ajustes: fija (se queda, aunque vaya lento) o automática (se vuelve a medir desde lo que salió
// la última vez en este equipo). Lo elegido se recuerda
function setQualityMode(mode) {
  if (!MODES.includes(mode)) return;
  quality.mode = mode;
  try {
    if (mode === 'auto') localStorage.removeItem(MODE_KEY);
    else localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* sin almacenamiento: vale para esta visita */
  }
  quality.drop = quality.probe = null;
  quality.fullTry = false;
  quality.low = 0;
  pacer.slow = 1;
  if (mode === 'auto') {
    const r = recall(DEV);
    quality.locked = quality.calibrated = false;
    quality.ups = r ? 1 : 3;
    quality.fullAt = 0;
    quality.fullWait = 30000;
    quality.fullLeft = 3;
    applyQuality(autoStart(r));
  } else {
    quality.locked = quality.calibrated = true;
    applyQuality(presetLevel(mode));
  }
}
// lo que enseñan los ajustes: cuántas rayitas de calidad (de las que hay distintas en esta pantalla), si se
// está midiendo, a qué ritmo va y cuántos fotogramas lleva pintados (para contar los fps)
function qualityInfo() {
  const d = distinctLevels();
  const cfg = levelCfg(quality.level);
  const at = d.findIndex((i) => sameCfg(levelCfg(i), cfg));
  return { mode: quality.mode, bars: d.length - (at < 0 ? d.length - 1 : at), of: d.length, calibrated: quality.calibrated, slow: pacer.slow, hz: pacer.hz, cap: pacer.fps, resting: still.on || restGap(performance.now()) > 0, drawn };
}
// si cambian los hercios (otra pantalla, el ahorro de batería que se enciende...), se vuelve a calibrar
pacer.onChange = () => {
  if (!quality.calibrated || quality.locked) return;
  quality.calibrated = false;
  quality.ups = 0;
  quality.fullTry = false;
  pacer.slow = 1;
  quality.t0 = 0;
  quality.since = performance.now() + 500;
};

// ───────── descanso: si no tocas nada, el cuarto sigue vivo pero a 30 fps (la mitad de trabajo) ─────────
// En cuanto mueves el ratón, pulsas algo, la cámara viaja, una IA sale a contestar o juegas (vóley, osu!),
// vuelve a ir a todo lo que dé la pantalla. Con el perfil a pantalla completa el cuarto casi no se ve
// detrás: ahí basta con 20 fps.
let lastInput = performance.now();
const poke = () => (lastInput = performance.now());
for (const ev of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart']) window.addEventListener(ev, poke, { capture: true, passive: true });
// (y lo que vacía el lienzo, que hay que volver a pintarlo ya)
window.addEventListener('resize', poke);
canvas.addEventListener('webglcontextrestored', poke);
// (la cámara viaja, se está jugando a algo o una IA ha salido a contestar)
const lively = () => state === 'moving' || !!drag || (state === 'focus' && !!(opened?.aim || opened?.press || opened?.tap)) || tweensActive() || Object.values(figs).some((f) => f.busy || f.acting);
function restGap(now) {
  if (monitor.fullOpen) return 1000 / 20;
  if (!quality.calibrated) return 0;
  if (now - lastInput < 2500 || lively()) return 0;
  return 1000 / 30;
}

// ───────── nítido en reposo ─────────
// Donde la calidad ha tenido que bajar hasta emborronar, quedarse quieto (para leer una placa, por ejemplo)
// pone la imagen entera. Va al ritmo que aguante el equipo, midiendo lo que tarda cada fotograma: si es poco,
// el cuarto sigue vivo; si es mucho, queda casi como una foto que se repasa de vez en cuando. En cuanto
// tocas algo, vuelve a ir ligero.
function wantStill(now) {
  if (quality.level < LADDER.soft || !quality.calibrated || now < still.from || now - lastInput < 900) return false;
  return halos.ready && !monitor.fullOpen && !lively() && levelCfg(quality.level).pr < levelCfg(LADDER.baja).pr - 0.02;
}
function setStill(on) {
  still.on = on;
  still.cost = 0;
  if (still.fence) renderer.getContext().deleteSync(still.fence);
  still.fence = null;
  sizeBuffers();
}
// cada cuánto se repinta en reposo (sin mandar otro mientras la gráfica no haya acabado el anterior)
function stillGap(now) {
  if (still.fence) {
    const gl = renderer.getContext();
    if (gl.getSyncParameter(still.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return Infinity;
    gl.deleteSync(still.fence);
    still.fence = null;
    still.cost = now - still.t0;
  }
  return still.cost < 60 ? Math.max(1000 / 30, still.cost * 2) : Math.max(3000, still.cost * 8);
}
function fenceStill(now) {
  const gl = renderer.getContext();
  if (still.fence) gl.deleteSync(still.fence);
  still.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  still.t0 = now;
  gl.flush();
}

// ───────── bucle ─────────
const clock = new THREE.Clock();
let t = 0;
const fwd = V(0, 0, 0);
const toScreen = V(0, 0, 0);
let monitorBlur = '';
// desenfoque de movimiento: dónde estaba el centro de la imagen el fotograma anterior
const prevAim = V(0, 0, 0);
const aimNdc = V(0, 0, 0);
let hasPrevAim = false;
// qué hay bajo el ratón: solo se vuelve a mirar si se ha movido el ratón o la cámara (o cada poco, por
// si se mueve lo de debajo); comprobar cada fotograma todos los triángulos del cuarto salía caro
const under = { x: NaN, y: NaN, t: 0, it: null, cam: new THREE.Matrix4() };
let lastFrame = 0;
let skipped = false;
let drawn = 0; // (fotogramas pintados: los ajustes cuentan con ellos los fps)
function frame(time) {
  const now = performance.now();
  const ts = time ?? now;
  // con el CV en texto delante, el cuarto no se ve: no se pinta nada hasta que se cierra
  if (cvText.isOpen) {
    pacer.tick(ts, true);
    skipped = true;
    return;
  }
  // descanso (30 fps quieto) o ritmo de la pantalla (en una de 120/144 Hz, ~60-72): este refresco se salta
  const swap = wantStill(now) !== still.on;
  if (swap) setStill(!still.on);
  const settle = swap && still.on; // (la cámara acaba de llegar a su sitio de una vez, y ya no se mueve)
  const rest = still.on ? stillGap(now) : restGap(now);
  const gap = Math.max(rest, pacer.gap);
  pacer.tick(ts, skipped);
  skipped = !swap && !!gap && ts - lastFrame < gap - pacer.slack;
  if (skipped) return;
  lastFrame = ts;
  drawn++;
  const dt = Math.min(clock.getDelta(), 0.1) * timeScale;
  t += dt;
  updateTweens(dt);
  idleFigures(figs, t, dt);
  desk.tick(t, dt);
  room.tick(t);
  ticks.forEach((f) => f(t, dt));
  sparkles.update(t, camera, renderer);
  halos.update(t, dt, lightOn ? 0.55 : 1, state === 'focus' ? focused : null);
  atmos.update(t, camera, renderer, { lampLevel: desk.lampLevel, roomLight: lightOn });
  if (output.uniforms.uTime) {
    output.uniforms.uTime.value = motion.reduced ? 0 : t;
    output.uniforms.tHaze.value = atmos.hazeTexture;
  }

  // balanceo suave con el ratón cuando estás quieto
  if (state === 'explore' && !drag) {
    parallax.lerp(new THREE.Vector2(pointer.inside ? pointer.nx : 0, pointer.inside ? pointer.ny : 0), settle ? 1 : 1 - Math.exp(-dt * 3));
    const q = base.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(parallax.y * 0.03, -parallax.x * 0.05, 0, 'YXZ')));
    camRight.set(1, 0, 0).applyQuaternion(base.quat);
    camUp.set(0, 1, 0).applyQuaternion(base.quat);
    goalPos.copy(base.pos).addScaledVector(camRight, -parallax.x * PAR.x).addScaledVector(camUp, -parallax.y * PAR.y);
    camera.quaternion.slerp(q, settle ? 1 : 1 - Math.exp(-dt * 8));
    camera.position.lerp(goalPos, settle ? 1 : 1 - Math.exp(-dt * 8));
    // al llegar, se fija del todo (así la pantalla HTML deja de recalcularse cada fotograma)
    if (camera.quaternion.angleTo(q) < 2e-5) camera.quaternion.copy(q);
    if (camera.position.distanceToSquared(goalPos) < 1e-10) camera.position.copy(goalPos);
  } else if (state === 'explore' && drag?.moved) {
    const q = base.quat.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, drag.dx * 0.0016));
    camera.quaternion.slerp(q, 1 - Math.exp(-dt * 14));
  }

  // el ratón en el mundo: las mascotas lo miran y lo que se juega (la pista de vóley) lo usa de mano
  ndc.set(pointer.nx, pointer.ny);
  raycaster.setFromCamera(ndc, camera);
  gaze.on = pointer.inside && state !== 'moving';
  gaze.ray.copy(raycaster.ray);
  gaze.cam.copy(camera.position);
  const aimNow = state === 'focus' && !!opened?.aim && opened.aim(raycaster.ray, pointer.inside && !drag);
  if (aimNow !== aiming) {
    aiming = aimNow;
    document.body.classList.toggle('hovering', aimNow || (!!hovered && !hovered.hoverOnly));
  }

  updateCue();

  // hover
  let it = null;
  if (pointer.inside && !drag && (state === 'explore' || state === 'zoom') && !panels.isOpen) {
    if (pointer.x !== under.x || pointer.y !== under.y || now - under.t > 200 || !under.cam.equals(camera.matrixWorld)) {
      ndc.set(pointer.nx, pointer.ny);
      under.it = pick();
      under.x = pointer.x;
      under.y = pointer.y;
      under.t = now;
      under.cam.copy(camera.matrixWorld);
    }
    it = under.it;
  } else under.t = 0;
  // (el nombre de la taza tras un toque en el móvil, donde está el dedo)
  let at = pointer;
  if (peekTip && (now > peekTip.until || state !== 'explore' || panels.isOpen)) peekTip = null;
  if (!it && peekTip) {
    it = peekTip.it;
    at = peekTip;
  }
  if (it !== hovered) {
    hovered = it;
    document.body.classList.toggle('hovering', !!it && !it.hoverOnly);
    tip.textContent = it?.label ?? '';
  }
  tip.classList.toggle('on', !!it);
  if (it) {
    // que no se salga por los bordes de la ventana
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    // (con el dedo, encima de él, que si no lo tapa)
    let x = at === pointer ? at.x + 16 : at.x - w / 2;
    let y = at === pointer ? at.y + 18 : at.y - h - 30;
    if (x + w > window.innerWidth - 8) x = at === pointer ? at.x - w - 12 : window.innerWidth - 8 - w;
    if (y + h > window.innerHeight - 8) y = at.y - h - 12;
    tip.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`;
  }

  // los disquetes que dejan las figuras desaparecen al rato
  for (let i = drops.length - 1; i >= 0; i--) {
    if (performance.now() - drops[i].born > 25000) {
      scene.remove(drops[i].root);
      items.splice(items.indexOf(drops[i]), 1);
      drops.splice(i, 1);
    }
  }

  // la pantalla HTML solo se dibuja cuando miramos hacia ella
  camera.getWorldDirection(fwd);
  toScreen.copy(SCREEN.center).sub(camera.position).normalize();
  const screenVisible = fwd.dot(toScreen) > 0.55;

  // enfoque: lo que miras, nítido; explorando solo se desenfoca lo que queda detrás (la ciudad)
  if (dof) {
    const dist = camera.position.distanceTo(aim.p);
    if (!levelCfg(quality.level).dof) dof.set(dist, 0, 0);
    else if (aim.mode === 'item') dof.set(dist, 0.55 * THREE.MathUtils.clamp(dist / 1.3, 0.3, 1), 1); // de cerca, menos desenfoque
    else if (aim.mode === 'zoom') dof.set(dist, 0, 0);
    else dof.set(dist, 0.5, 0);
    dof.update(dt, camera);
    output.uniforms.tDof.value = dof.pass.blur.texture;
    // el HTML del monitor también se desenfoca si no es lo que miras
    const blur = screenVisible ? dof.coc(camera.position.distanceTo(SCREEN.center)) / (2 * renderer.getPixelRatio()) : 0;
    const css = blur > 0.35 ? `blur(${blur.toFixed(1)}px)` : '';
    if (css !== monitorBlur) monitor.el.style.filter = monitorBlur = css;
  }

  if (output.uniforms.uMBlur) {
    const mb = output.uniforms.uMBlur.value;
    mb.set(0, 0);
    if (hasPrevAim && state === 'moving' && dt > 0) {
      aimNdc.copy(prevAim).project(camera);
      // (en UV, con un "obturador" de medio fotograma y un tope)
      mb.set(-aimNdc.x * 0.25, -aimNdc.y * 0.25);
      if (mb.length() > 0.045) mb.setLength(0.045);
      if (mb.length() < 0.0015) mb.set(0, 0);
    }
    prevAim.copy(camera.position).addScaledVector(fwd, 2);
    hasPrevAim = true;
  }

  merger.update();
  updateShadows(dt);
  adaptQuality(now, rest > 0);
  pipe.render(dt);
  if (still.on) fenceStill(now);
  placeScreen(screenVisible);
  // lo que tarda el procesador en preparar el fotograma (para saber si el que no llega es él o la gráfica)
  const cpu = performance.now() - now;
  quality.cpu = quality.cpu ? quality.cpu * 0.9 + cpu * 0.1 : cpu;
}

// Lo que se ha creado después de la primera tanda (halos, destellos, la cadena de imagen) también se
// compila en paralelo; luego se dibuja una vez cada vista (así se suben ya las texturas y el primer
// giro no da tirones) y se quita la pantalla de carga.
{
  primeOutput(output, renderer);
  const post = new THREE.Scene();
  const quad = new THREE.PlaneGeometry(2, 2);
  for (const m of pipe.materials()) post.add(new THREE.Mesh(quad, m));
  performance.mark('cuarto:cadena', { detail: renderer.info.programs?.length });
  await Promise.all([compileAll(scene, camera, 0.82, 0.9, { shadows: true }), compileAll(post, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), 0.82, 0.9)]);
  performance.mark('cuarto:compilado2', { detail: renderer.info.programs?.length });
  quad.dispose();
}
refreshShadows();
for (const [i, v] of VIEWS.entries()) {
  const p = v.pose();
  camera.position.copy(p.pos);
  camera.quaternion.copy(quatLook(p.pos, p.look));
  camera.updateMatrixWorld();
  pipe.render(0.016);
  setProgress(0.9 + (0.1 * (i + 1)) / VIEWS.length);
  await breathe();
}
camera.position.copy(base.pos);
camera.quaternion.copy(base.quat);
// lo que no se mueve se junta (merge.js): se observa un momento con el cuarto ya en marcha y luego se
// fusiona en unos pocos fotogramas; la calidad se calibra después, ya con el coste definitivo
const merger = createMerger(scene, {
  onDone() {
    quality.t0 = 0;
    quality.since = Math.max(quality.since, performance.now() + 300);
  },
});
pacer.stopOwn();
renderer.setAnimationLoop(frame);
merger.start();

window.__ready = true;
performance.mark('cuarto:listo', { detail: renderer.info.programs?.length });
hushChat(); // la primera visita, cuando ya llevas un rato en el cuarto
setTimeout(() => loader.classList.add('off'), 300);
// la calidad se calibra cuando el cuarto ya se ve (sin la pantalla de carga fundiéndose encima)
quality.since = performance.now() + 1400;
still.from = performance.now() + 5000; // (con el cuarto ya asentado: fusionado y con sus halos)
// El CV en texto. Al cerrarlo se sigue donde se estaba (la medida de la calidad empieza de cero) y, si desde
// el texto se ha pedido una ficha, se abre; también la que se pidió mientras el cuarto aún cargaba
const openAsked = () => {
  const key = cvText.takePending();
  if (key) settled().then(() => action(key));
};
cvText.onToggle((on) => {
  if (on) return;
  hushChat();
  poke();
  quality.t0 = 0;
  quality.since = Math.max(quality.since, performance.now() + 800);
  openAsked();
});
cvText.setRoom('ready');
if (!cvText.isOpen) setTimeout(openAsked, 900);
// sin tarjeta gráfica (lo pinta el procesador) se avisa nada más entrar
if (DEV.tier === 0 && DEV.forced === null) {
  quality.warned = true;
  setTimeout(() => toast('pc', 'Sin tarjeta gráfica', 'Tu navegador pinta el cuarto sin la gráfica: irá a saltos. Tienes el CV en texto arriba a la derecha'), 1500);
}
const music = CV.song?.src ? createMusic(CV.song, { isPhone }) : null;
if (!music) $('#btn-music').remove();
ajustes = createAjustes({
  music,
  closeLogros,
  quality: { setMode: setQualityMode, info: qualityInfo },
  gpu: DEV.gpu,
  software: gpuTier(DEV.gpu, DEV.mobile) === 0,
});
window.room = {
  THREE, merger, halos, scene, camera, items, figs, action, goView, ask, renderer, output, pipeline: pipe, passes: { gtao, bloom, dof: dof?.pass }, back,
  get timeScale() {
    return timeScale;
  },
  set timeScale(v) {
    timeScale = v;
  },
  // calidad: el escalón actual y lo medido; setQuality(n, fija) para las pruebas
  get quality() {
    return {
      mode: quality.mode, level: quality.level, start: quality.start, calibrated: quality.calibrated, locked: quality.locked, fps: Math.round(quality.fps),
      cfg: levelCfg(quality.level), ladder: LEVELS.map((_, i) => levelCfg(i)), saved: !!savedQ,
      hz: pacer.hz, cap: +pacer.fps.toFixed(1), slow: pacer.slow, measured: pacer.measured,
      device: { gpu: DEV.gpu, tier: DEV.tier, known: DEV.known, mobile: DEV.mobile, cores: DEV.cores, mem: DEV.mem, floatRT: DEV.floatRT, forced: DEV.forced },
      gpuMs: +pipe.timing.gpuMs.toFixed(2), cpuMs: +(quality.cpu || 0).toFixed(2),
      still: still.on, stillMs: Math.round(still.cost), pr: renderer.getPixelRatio(), drawn,
    };
  },
  setQuality(level, lock = true) {
    applyQuality(Math.max(0, Math.min(LEVELS.length - 1, level)));
    quality.calibrated = true;
    quality.locked = lock;
  },
  // dónde se pondría la cámara para mirar cada cosa (para las pruebas)
  focusPose: (it) => focusPose(it),
  // (para las capturas de prueba: deja la cámara en un sitio y enfoca un punto)
  peek(p, l) {
    state = 'focus';
    aim.p.set(...l);
    aim.mode = 'item';
    camera.position.set(...p);
    camera.lookAt(...l);
  },
};
