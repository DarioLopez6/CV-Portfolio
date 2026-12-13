// ───────── Música de fondo: «Flowers», de The Deli (del disco Vibes 3), en bucle ─────────
// Suena desde el MP3 del repo con un reproductor hecho a juego con el cuarto: una ventanita de
// dario-os con una cinta de casete cuyos carretes giran de verdad (la cinta pasa de uno a otro según
// avanza la canción, y corre hacia delante o hacia atrás si la mueves) y un ecualizador que escucha lo que suena.
// Empieza sola y muy flojita: nada más entrar si el navegador lo deja (alguno lo hace si ya has entrado
// antes) y, si no, con el primer clic, toque o tecla, que es lo antes que dejan sonar los navegadores.
// Con dos barras se mueve la canción y se cambia el volumen (que se recuerda). Con «–» el reproductor se
// minimiza y la música sigue (vuelve con el botón «música»); con ✕ se quita y no vuelve en toda la visita.
// Si cambias de pestaña, se pausa.
import { ICONS } from './icons.js';
import { motion } from './lib.js';

const OFF_KEY = 'restory-musica';
const MINI_KEY = 'restory-reproductor';
const VOL_KEY = 'restory-volumen';
const VOL_START = 0.35; // la barra del volumen la primera vez: muy flojito (un 12 % de la potencia)
const gainOf = (v) => v * v; // la barra va «a oído»: el volumen que se percibe no es lineal
const PAUSE_ICON = '<svg viewBox="0 0 8 8" aria-hidden="true"><rect x="1.2" y="1" width="2" height="6"/><rect x="4.8" y="1" width="2" height="6"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M2 1l5 3-5 3z"/></svg>';
const MIN_ICON = '<svg viewBox="0 0 8 8" aria-hidden="true"><rect x="1" y="3.2" width="6" height="1.6"/></svg>';
// bandas del ecualizador (en trozos de 187,5 Hz) y cuánto se realza cada una: los agudos tienen menos energía
const BANDS = [[1, 1, 0.9], [2, 4, 1], [5, 10, 1.15], [11, 24, 1.4], [25, 50, 1.8]];

// lo que dura la visita (también al recargar): si la quitas, se queda quitada, y si minimizas el reproductor,
// sigue minimizado; la próxima vez vuelve a sonar. Para no oírla nunca, el volumen a cero, que ese sí se recuerda
const visit = {
  get(k) {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v) sessionStorage.setItem(k, v);
      else sessionStorage.removeItem(k);
    } catch {
      /* sin almacenamiento: vale para esta visita */
    }
  },
};
const stored = () => visit.get(OFF_KEY);
const store = (v) => visit.set(OFF_KEY, v);
try {
  localStorage.removeItem(OFF_KEY); // antes se guardaba para siempre: que no deje muda a quien la quitó entonces
} catch {
  /* nada que limpiar */
}
const readVol = () => {
  try {
    const v = parseFloat(localStorage.getItem(VOL_KEY));
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : VOL_START;
  } catch {
    return VOL_START;
  }
};
const saveVol = (v) => {
  try {
    localStorage.setItem(VOL_KEY, v.toFixed(2));
  } catch {
    /* sin almacenamiento: vale para esta visita */
  }
};
// el altavoz de píxeles junto a la barra del volumen: con una onda, con dos o tachado si está a cero
// (también lo usan los ajustes, que tienen el mismo volumen)
export function speaker(v) {
  const px = [[0, 2, 2, 4], [2, 1, 1, 6], [3, 0, 1, 8]];
  if (v <= 0) px.push([5, 2, 1, 1], [8, 2, 1, 1], [6, 3, 2, 2], [5, 5, 1, 1], [8, 5, 1, 1]);
  else {
    px.push([5, 3, 1, 2]);
    if (v >= 0.5) px.push([7, 1, 1, 1], [8, 2, 1, 4], [7, 6, 1, 1]);
  }
  return `<svg viewBox="0 0 9 8" shape-rendering="crispEdges">${px.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</svg>`;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ───────── la cinta ─────────
const TW = 72; // tamaño en la pantalla (px)
const TH = 46;
const R_MIN = 4.2; // radio de un carrete vacío y de uno lleno
const R_MAX = 9.5;
const TAPE_SPEED = 18; // px/s en el borde de la cinta: el carrete pequeño gira más rápido
function shape(x, X, Y, w, h, r) {
  x.beginPath();
  if (x.roundRect) x.roundRect(X, Y, w, h, r);
  else x.rect(X, Y, w, h);
}
function dot(x, cx, cy, r) {
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fill();
}
// lo que no se mueve de la cinta (carcasa, etiqueta, ventana, cabezales y tornillos) se pinta una vez en
// otro lienzo: cada fotograma se copia y encima van los carretes, que es lo único que gira. Nada de lo de
// abajo pisa la ventana, así que sale igual que pintándolo todo en orden
const TAPE_FONT = '600 6.5px "Pixelify Sans", monospace';
const tapeBase = { cv: null, key: '' };
let tapeFont = false;
function drawTapeBase(x, title) {
  // carcasa
  shape(x, 1, 1, TW - 2, TH - 2, 5);
  x.fillStyle = '#1b1f3d';
  x.fill();
  x.lineWidth = 1.5;
  x.strokeStyle = '#e9e6ff';
  x.stroke();
  // etiqueta: amarilla, con el título, la cara A y una franja rosa
  shape(x, 6, 5, TW - 12, 25, 2.5);
  x.fillStyle = '#ffd65e';
  x.fill();
  x.fillStyle = '#ff5ec8';
  x.fillRect(6, 26.4, TW - 12, 2.4);
  x.fillStyle = '#1b1f3d';
  x.font = TAPE_FONT;
  x.textBaseline = 'top';
  x.fillText(title.toUpperCase(), 10, 6.6);
  x.fillText('A', TW - 14.5, 6.6);
  // la ventana
  shape(x, 15, 13.5, TW - 30, 11, 3);
  x.fillStyle = '#07080f';
  x.fill();
  // abajo, la zona de los cabezales, y los tornillos
  x.beginPath();
  x.moveTo(16, TH - 1.5);
  x.lineTo(20, 33);
  x.lineTo(TW - 20, 33);
  x.lineTo(TW - 16, TH - 1.5);
  x.closePath();
  x.fillStyle = '#12152c';
  x.fill();
  x.lineWidth = 1;
  x.strokeStyle = '#8a8fc0';
  x.stroke();
  x.fillStyle = '#07080f';
  for (const hx of [27, TW - 27]) dot(x, hx, 38.6, 1.7);
  x.fillStyle = '#8a8fc0';
  for (const [sx, sy] of [[4.6, 4.6], [TW - 4.6, 4.6], [4.6, TH - 4.6], [TW - 4.6, TH - 4.6], [TW / 2, 38.6]]) dot(x, sx, sy, 1.1);
}
function drawTape(cv, title, s) {
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const w = Math.round(TW * dpr);
  const h = Math.round(TH * dpr);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  // (se rehace si cambia el tamaño o el título, y una vez más cuando llega la letra pixelada)
  tapeFont ||= !document.fonts || document.fonts.check(TAPE_FONT);
  const key = `${w}x${h}|${title}|${tapeFont}`;
  if (tapeBase.key !== key) {
    const b = (tapeBase.cv ??= document.createElement('canvas'));
    b.width = w;
    b.height = h;
    const bx = b.getContext('2d');
    bx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTapeBase(bx, title);
    tapeBase.key = key;
  }
  const x = cv.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, w, h);
  x.drawImage(tapeBase.cv, 0, 0);
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  // por la ventana, la cinta enrollada en cada carrete (lo que se ve de ella)
  const cy = 19;
  const reels = [[25, s.rL, s.aL], [TW - 25, s.rR, s.aR]];
  x.save();
  shape(x, 15, 13.5, TW - 30, 11, 3);
  x.clip();
  for (const [cx, r] of reels) {
    x.fillStyle = '#4a3428';
    dot(x, cx, cy, r);
    x.lineWidth = 0.6;
    x.strokeStyle = 'rgba(255, 214, 170, .28)';
    x.stroke();
  }
  x.restore();
  // los ejes: blancos, con tres dientes que giran
  for (const [cx, , a] of reels) {
    x.fillStyle = '#e9e6ff';
    dot(x, cx, cy, 3.6);
    x.fillStyle = '#1b1f3d';
    for (let k = 0; k < 3; k++) {
      const t = a + (k * Math.PI * 2) / 3;
      dot(x, cx + Math.cos(t) * 2.2, cy + Math.sin(t) * 2.2, 0.85);
    }
    dot(x, cx, cy, 1.05);
  }
}

export function createMusic(song, { isPhone }) {
  const win = document.getElementById('music');
  const btn = document.getElementById('btn-music');
  const full = document.getElementById('os-full');
  const logros = document.getElementById('logros');
  const ajustes = document.getElementById('ajustes');
  const loader = document.getElementById('loader');
  const body = document.body;
  const pp = win.querySelector('.mu-pp');
  const cv = win.querySelector('.mu-tape');
  const by = win.querySelector('.mu-by');
  const seek = win.querySelector('.mu-seek');
  const volBar = win.querySelector('.mu-volr');
  const spk = win.querySelector('.mu-spk');
  const time = win.querySelector('.mu-time');
  const eq = [...win.querySelectorAll('.mu-eq i')];
  const byText = `${song.artist} · ${song.album}`;
  const ready = () => loader.classList.contains('off'); // con la pantalla de carga encima, nada
  let audio = null;
  let ctx = null;
  let gain = null;
  let analyser = null;
  let freq = null;
  let open = false; // la música está puesta (sonando o en pausa)
  let paused = false; // en pausa porque tú le has dado
  let held = false; // en pausa porque la pestaña está escondida
  let playing = false;
  let failed = false;
  let bare = false; // arrancó sola al cargar, sin Web Audio: con el primer toque pasa a sonar por él
  let dragging = false; // moviendo la barra de la canción
  let mini = visit.get(MINI_KEY) === 'mini'; // reproductor minimizado: sigue sonando, pero no se ve
  let shown = false;
  let freshT = 0;
  let vol = readVol();
  let pauseT = 0;
  let raf = 0;
  let last = 0;
  const subs = new Set(); // (los ajustes: se enteran de cada cambio)
  const emit = () => subs.forEach((f) => f());
  // p: hasta dónde va la cinta que se ve (sigue a la canción y, si la mueves, corre hasta alcanzarla)
  const tape = { aL: 0, aR: 0, rL: R_MAX, rR: R_MIN, p: 0 };

  btn.innerHTML = `${ICONS.music}<span>música</span>`;
  win.querySelector('.mu-min').innerHTML = MIN_ICON;
  win.querySelector('.mu-t').textContent = `♪ ${song.src.split('/').pop()}`;
  win.querySelector('.mu-name b').textContent = song.title;
  by.textContent = byText;

  // minimizado no se ve, y en el móvil solo con el cuarto despejado (la música sigue sonando igual)
  const canShow = () => !mini && (!isPhone() || (body.dataset.state === 'explore' && !full.classList.contains('on') && logros.hidden && (!ajustes || ajustes.hidden)));
  const length = () => Math.min(song.loopEnd ?? Infinity, audio?.duration || song.loopEnd || 1);

  function sync() {
    const vis = open && canShow();
    if (vis && !shown) {
      // recién aparecida, un momento sin hacer caso al puntero: el toque que la pone (y el clic que el
      // navegador manda justo detrás) no tiene que caer en sus barras ni en sus botones
      win.classList.add('fresh');
      clearTimeout(freshT);
      freshT = setTimeout(() => win.classList.remove('fresh'), 450);
    }
    shown = vis;
    win.hidden = !vis;
    body.classList.toggle('music-open', open);
    body.classList.toggle('music-vis', vis);
    body.classList.toggle('music-on', open && playing);
    btn.setAttribute('aria-pressed', String(open));
    btn.title = open && mini ? `Ver el reproductor: ${song.title} · ${song.artist}` : `Música de fondo: ${song.title} · ${song.artist} (M)`;
    const go = open && !paused && !failed;
    pp.innerHTML = go ? PAUSE_ICON : PLAY_ICON;
    pp.title = go ? 'Pausar' : failed ? 'Reintentar' : 'Seguir';
    pp.setAttribute('aria-label', pp.title);
    by.textContent = failed ? 'No se ha podido cargar la canción' : byText;
    win.classList.toggle('err', failed);
    if (vis) kick();
    emit();
  }
  // vuelve a mover los carretes y el ecualizador si estaban quietos
  function kick() {
    if (raf || win.hidden || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // el <audio>, sin descargar nada hasta que de verdad vaya a sonar
  function ensureElement() {
    if (audio) return;
    audio = new Audio();
    audio.preload = 'none';
    audio.loop = true; // por si acaso: el salto de verdad lo hace timeupdate, antes del silencio del final
    audio.src = song.src;
    audio.addEventListener('playing', () => {
      playing = true;
      failed = false;
      sync();
    });
    audio.addEventListener('pause', () => {
      playing = false;
      sync();
    });
    audio.addEventListener('timeupdate', () => {
      if (audio.currentTime >= length()) audio.currentTime = 0;
      progress();
    });
    audio.addEventListener('durationchange', progress);
    audio.addEventListener('error', fail);
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.artist, album: song.album });
        navigator.mediaSession.setActionHandler('play', () => setPaused(false));
        navigator.mediaSession.setActionHandler('pause', () => setPaused(true));
        navigator.mediaSession.setActionHandler('stop', stop);
        navigator.mediaSession.setActionHandler('seekto', (d) => seekTo(d.seekTime));
      } catch {
        /* el sistema no tiene controles de música: da igual */
      }
    }
  }
  // el sonido pasa por Web Audio: así entra y sale sin golpe (también en el iPhone, que no deja
  // cambiar el volumen de un <audio>) y el ecualizador puede escucharlo. Se monta con un clic de por
  // medio, que es cuando el navegador deja arrancarlo
  function ensureGraph() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      const src = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      freq = new Uint8Array(analyser.frequencyBinCount);
      gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(analyser).connect(gain).connect(ctx.destination);
      audio.volume = 1;
    } catch {
      ctx = gain = analyser = null;
    }
  }
  function fadeTo(v, secs) {
    if (!gain) return;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.setTargetAtTime(v, t, secs / 3);
  }
  // el volumen de la barra, si está sonando (en pausa se queda en silencio hasta que siga)
  function applyVolume(secs) {
    if (!audio || !open || paused || held) return;
    if (gain) fadeTo(gainOf(vol), secs);
    else audio.volume = gainOf(vol);
  }
  function resume() {
    if (!audio || failed) return;
    clearTimeout(pauseT);
    ctx?.resume?.();
    audio.preload = 'auto';
    applyVolume(1.2);
    audio
      .play()
      ?.then(disarm)
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        if (e?.name === 'NotAllowedError') blocked();
        else fail();
      });
  }
  // el navegador aún no la deja sonar: se queda escondida hasta el primer clic, toque o tecla
  function blocked() {
    open = false;
    paused = false;
    bare = false;
    arm();
    sync();
  }
  function hush() {
    if (!audio) return;
    fadeTo(0, 0.25);
    clearTimeout(pauseT);
    pauseT = setTimeout(() => audio.pause(), gain ? 260 : 0);
  }
  function fail() {
    failed = true;
    playing = false;
    sync();
  }
  const fill = (el, f) => el.style.setProperty('--f', Math.min(1, Math.max(0, f)).toFixed(4));
  const showTime = (t) => (time.textContent = `${clock(t)} / ${clock(length())}`);
  function progress() {
    if (dragging) return;
    const d = length();
    const t = Math.min(audio?.currentTime ?? 0, d);
    seek.value = String(Math.round((t / d) * 1000));
    fill(seek, t / d);
    showTime(t);
  }
  function seekTo(t) {
    if (!audio || !Number.isFinite(t)) return;
    audio.currentTime = Math.max(0, Math.min(t, length() - 0.25));
    progress();
    kick();
  }

  // los carretes y el ecualizador, solo mientras el reproductor está a la vista
  function frame(now) {
    raf = 0;
    if (!open || win.hidden || document.hidden) return;
    // a ~30 por segundo basta (los carretes giran despacio): en una pantalla de 120 Hz o en un móvil
    // justo, el resto del tiempo es para el cuarto
    if (now - last < 30) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const p = audio ? Math.min(1, audio.currentTime / length()) : 0;
    // la cinta sigue a la canción: al sonar, a su paso; si mueves la barra, corre (avance o rebobinado)
    const before = tape.p;
    tape.p += (p - tape.p) * Math.min(1, dt * 12);
    if (Math.abs(p - tape.p) < 1e-4) tape.p = p;
    // y se conserva: lo que pierde un carrete lo gana el otro
    tape.rL = Math.sqrt(R_MIN ** 2 + (1 - tape.p) * (R_MAX ** 2 - R_MIN ** 2));
    tape.rR = Math.sqrt(R_MIN ** 2 + tape.p * (R_MAX ** 2 - R_MIN ** 2));
    let moving = tape.p !== p;
    if (!motion.reduced) {
      // cada carrete gira lo que ha corrido la cinta partido por su radio (con un tope, que a toda
      // velocidad solo se vería un parpadeo)
      const run = (tape.p - before) * TAPE_SPEED * length();
      const turn = (r) => Math.max(-0.9, Math.min(0.9, run / r));
      tape.aL += turn(tape.rL);
      tape.aR += turn(tape.rR);
    }
    if (analyser && playing) analyser.getByteFrequencyData(freq);
    eq.forEach((el, i) => {
      const [a, b, k] = BANDS[i];
      let v = 0;
      if (playing && analyser) {
        for (let j = a; j <= b; j++) v += freq[j];
        // escucha antes del volumen: lo baja un poco con la barra y, a cero, se queda plano
        v = vol > 0 ? Math.min(1, (v / (b - a + 1) / 255) * k * (0.45 + 0.55 * Math.min(1, vol / VOL_START))) : 0;
      } else if (playing) v = 0.45 + 0.3 * Math.sin(now / 180 + i * 1.7); // sin Web Audio, un vaivén
      const s = playing && !motion.reduced ? 0.12 + 0.88 * v : playing ? 0.6 : 0.12;
      const old = +el.dataset.s || 0.12;
      const next = s > old ? s : old + (s - old) * Math.min(1, dt * 9); // sube de golpe y baja despacio
      el.dataset.s = next.toFixed(3);
      el.style.transform = `scaleY(${next.toFixed(3)})`;
      if (Math.abs(next - s) > 0.01) moving = true;
    });
    drawTape(cv, song.title, tape);
    if (moving || playing) raf = requestAnimationFrame(frame);
  }

  // show: la has puesto tú (botón, M o la ficha de los cascos), así que el reproductor se ve aunque lo minimizaras
  function start(show) {
    if (show) setMini(false);
    if (open) return;
    open = true;
    paused = false;
    held = false;
    store(null);
    ensureElement();
    ensureGraph();
    if (failed) {
      failed = false;
      audio.load();
    }
    if (audio.currentTime > 0) audio.currentTime = 0; // cada vez que la pones, desde el principio
    progress();
    resume();
    sync();
  }
  // nada más entrar: si el navegador deja sonar sin un clic, empieza ya (aún sin Web Audio, que sin
  // clic no arranca: el volumen va por el propio <audio>). Si no deja, no se descarga nada todavía
  function autoStart() {
    if (open || stored() === 'off' || document.hidden) return;
    ensureElement();
    audio.volume = gainOf(vol);
    audio
      .play()
      ?.then(() => {
        if (open) return;
        open = true;
        bare = !ctx;
        paused = held = false;
        progress();
        sync();
      })
      .catch(() => {
        /* sin permiso: suena con el primer clic, toque o tecla */
      });
  }
  // con el primer toque, lo que arrancó solo pasa a sonar por Web Audio (sin cortes)
  function upgrade() {
    bare = false;
    ensureGraph();
    if (!gain) return;
    if (open && !paused && !held) gain.gain.value = gainOf(vol); // si estaba quitada, que vuelva entrando poco a poco
    ctx.resume?.();
  }
  function stop() {
    if (!open) return;
    open = false;
    paused = false;
    held = false;
    hush();
    store('off');
    sync();
  }
  function setPaused(v) {
    if (!open) return;
    if (failed) {
      failed = false;
      audio.load();
      v = false;
    }
    paused = v;
    if (v) hush();
    else resume();
    sync();
  }
  function setMini(v) {
    if (mini === v) return;
    mini = v;
    visit.set(MINI_KEY, v ? 'mini' : null);
    sync();
  }
  const toggle = () => (open ? stop() : start(true));

  // el de arriba: si está minimizado, lo vuelve a sacar; si no, pone o quita la música
  btn.addEventListener('click', () => (open && mini ? setMini(false) : toggle()));
  win.querySelector('.mu-min').addEventListener('click', () => setMini(true));
  win.querySelector('.mu-x').addEventListener('click', stop);
  pp.addEventListener('click', () => setPaused(!paused && !failed));
  // el botón de la ficha de los cascos («qué escucho»)
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-music]')) toggle();
  });
  window.addEventListener('keydown', (e) => {
    if (!ready() || e.key.toLowerCase() !== 'm' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    toggle();
  });
  // si te vas a otra pestaña, se pausa; al volver, sigue (y si se abrió en segundo plano, empieza al mirarla)
  document.addEventListener('visibilitychange', () => {
    if (!open && !document.hidden && ready()) return autoStart();
    if (!open || paused || failed) return;
    if (document.hidden) {
      held = true;
      hush();
    } else if (held) {
      held = false;
      resume();
      sync();
    }
  });

  // ───────── las dos barras ─────────
  // la de la canción: mientras la arrastras se ve adónde vas; al soltar, salta ahí
  seek.addEventListener('input', () => {
    dragging = true;
    const f = seek.value / 1000;
    fill(seek, f);
    showTime(f * length());
  });
  seek.addEventListener('change', () => {
    dragging = false;
    seekTo((seek.value / 1000) * length());
  });
  seek.addEventListener('pointercancel', () => {
    dragging = false;
    progress();
  });
  // la del volumen: al momento, y se recuerda para la próxima visita
  const paintVol = () => {
    fill(volBar, vol);
    spk.innerHTML = speaker(vol);
    volBar.setAttribute('aria-valuetext', `${Math.round(vol * 100)} %`);
  };
  volBar.value = String(Math.round(vol * 100));
  paintVol();
  // (la misma, desde la barra del reproductor o desde la de los ajustes)
  function setVolume(v) {
    vol = Math.min(1, Math.max(0, v));
    saveVol(vol);
    applyVolume(0.08);
    if (+volBar.value !== Math.round(vol * 100)) volBar.value = String(Math.round(vol * 100));
    paintVol();
    emit();
  }
  volBar.addEventListener('input', () => setVolume(volBar.value / 100));
  // con el ratón, al soltar la barra se le quita el foco: así las flechas vuelven a girar el cuarto
  for (const r of [seek, volBar]) {
    r.addEventListener('pointerup', () => setTimeout(() => r.blur(), 0));
  }

  // ───────── que empiece sola ─────────
  // al primer clic, toque o tecla (en táctil cuenta al levantar el dedo, que es cuando el navegador da permiso)
  const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'];
  let armed = false;
  function onGesture(e) {
    if (!ready()) return;
    if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
    if (e.type === 'keydown' && (e.key === 'Escape' || e.repeat)) return;
    if (bare) {
      upgrade();
      disarm();
      return;
    }
    if (open || stored() === 'off') return disarm();
    if (e.target.closest?.('#btn-music, #music, [data-music]')) return; // esos la ponen o la quitan ellos
    if (e.type === 'keydown' && e.key.toLowerCase() === 'm') return; // y la M también
    start();
  }
  function arm() {
    if (armed) return;
    armed = true;
    GESTURES.forEach((t) => addEventListener(t, onGesture, true));
  }
  function disarm() {
    if (!armed || bare) return;
    armed = false;
    GESTURES.forEach((t) => removeEventListener(t, onGesture, true));
  }
  arm();
  // y nada más entrar al cuarto, por si el navegador ya deja
  const onLoaded = () => {
    if (!ready()) return;
    loadWatch.disconnect();
    autoStart();
  };
  const loadWatch = new MutationObserver(onLoaded);
  loadWatch.observe(loader, { attributes: true, attributeFilter: ['class'] });
  onLoaded();

  // en el móvil lo esconden las fichas, el CV a pantalla completa, la lista de logros y los ajustes
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['data-state'] });
  new MutationObserver(sync).observe(full, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(sync).observe(logros, { attributes: true, attributeFilter: ['hidden'] });
  if (ajustes) new MutationObserver(sync).observe(ajustes, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', sync);
  progress();
  drawTape(cv, song.title, tape);
  sync();

  return {
    start,
    stop,
    setVolume,
    get open() {
      return open;
    },
    get playing() {
      return playing;
    },
    get volume() {
      return vol;
    },
    subscribe(f) {
      subs.add(f);
      return () => subs.delete(f);
    },
  };
}
