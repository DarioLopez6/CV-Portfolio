// ───────── Ajustes: la rueda de arriba a la derecha ─────────
// Una ventanita más de dario-os con lo típico de un juego, sin pasarse:
//  · Sonido: poner o quitar la música y su volumen. Son los mismos que los del reproductor: lo que
//    cambias aquí se ve allí y al revés.
//  · Gráficos: la calidad, automática (se ajusta sola a cada equipo: main.js) o fija, y la pantalla
//    completa si el navegador la deja (el iPhone no). Debajo, cómo va: las rayitas de calidad que hay
//    puestas, los fps, los hercios de la pantalla y qué gráfica tiene el equipo.
// Se cierra con la ✕, con Esc, con la propia rueda o pinchando fuera.
import { ICONS } from './icons.js';
import { speaker } from './music.js';

const QUALITY = [['auto', 'Auto'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja'], ['minima', 'Mínima']];

// el nombre de la gráfica sin lo que le añade el navegador:
// «ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164C) Direct3D11 vs_5_0 ps_5_0, D3D11)» → «AMD Radeon Graphics»
export function gpuName(raw) {
  let g = String(raw || '').trim();
  const m = g.match(/^ANGLE \((.*)\)$/);
  if (m) {
    const parts = m[1].split(', ');
    g = parts.length > 1 ? parts[1] : parts[0];
  }
  return g
    .replace(/^Vulkan [\d.]+ \((.*)\)$/i, '$1') // (con Vulkan: «Vulkan 1.3.0 (NVIDIA GeForce …)»)
    .replace(/^ANGLE \w+ Renderer:\s*/i, '') // (en los Mac: «ANGLE Metal Renderer: Apple M1»)
    .replace(/\((TM|R|C)\)/gi, '')
    .replace(/\s*\(0x[0-9a-f]+\)/gi, '')
    .replace(/\s+(Direct3D|vs_|ps_|D3D)\S*/gi, '')
    .replace(/,? or similar$/i, '') // (Firefox lo dice así, por privacidad)
    .replace(/\s+/g, ' ')
    .trim();
}

export function createAjustes({ music, quality, closeLogros, gpu, software }) {
  const btn = document.getElementById('btn-ajustes');
  const win = document.getElementById('ajustes');
  const root = document.documentElement;
  // pantalla completa: casi todos los navegadores; el iPhone solo la deja para los vídeos
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen) && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
  // las teclas, solo si hay teclado y ratón (en el móvil no pintan nada)
  const keys = matchMedia('(hover: hover) and (pointer: fine)').matches;

  btn.innerHTML = ICONS.gear;
  win.innerHTML = `
    <header class="aj-head"><span class="aj-t">${ICONS.gear}ajustes.cfg</span><button class="aj-x" type="button" aria-label="Cerrar los ajustes" title="Cerrar (Esc)">✕</button></header>
    <div class="aj-body">${music ? `
      <section class="aj-sec" aria-labelledby="aj-son">
        <h3 id="aj-son">Sonido</h3>
        <div class="aj-row"><span id="aj-mus">Música</span><button class="aj-sw aj-music" type="button" role="switch" aria-checked="false" aria-labelledby="aj-mus" data-music><i></i></button></div>
        <div class="aj-row"><span id="aj-vol">Volumen</span><span class="aj-vol"><span class="mu-spk aj-spk" aria-hidden="true"></span><input class="mu-range aj-volr" type="range" min="0" max="100" step="1" aria-labelledby="aj-vol"><b class="aj-num"></b></span></div>
      </section>` : ''}
      <section class="aj-sec" aria-labelledby="aj-gfx">
        <h3 id="aj-gfx">Gráficos</h3>
        <div class="aj-seg" role="radiogroup" aria-label="Calidad de los gráficos">${QUALITY.map(([id, name]) => `<button type="button" role="radio" aria-checked="false" data-q="${id}">${name}</button>`).join('')}</div>
        <p class="aj-hint" aria-live="polite"></p>${canFull ? `
        <div class="aj-row"><span id="aj-full">Pantalla completa</span><button class="aj-sw aj-fullsw" type="button" role="switch" aria-checked="false" aria-labelledby="aj-full"><i></i></button></div>` : ''}
        <div class="aj-now">
          <div class="aj-meter"><span class="aj-bars" aria-hidden="true"></span><span class="aj-fps"></span></div>
          <p class="aj-gpu"></p>
        </div>
      </section>${keys ? `
      <p class="aj-keys"><kbd>◀</kbd> <kbd>▶</kbd> girar · <kbd>Esc</kbd> volver${music ? ' · <kbd>M</kbd> música' : ''}</p>` : ''}
    </div>`;
  const $ = (s) => win.querySelector(s);

  // ── sonido: lo lleva el reproductor (music.js); aquí solo se enseña y se mueve la barra ──
  const sw = $('.aj-music');
  const volr = $('.aj-volr');
  function renderSound() {
    if (!music) return;
    const v = music.volume;
    const pct = Math.round(v * 100);
    sw.setAttribute('aria-checked', String(music.open));
    if (+volr.value !== pct) volr.value = String(pct);
    volr.style.setProperty('--f', v.toFixed(4));
    volr.setAttribute('aria-valuetext', `${pct} %`);
    $('.aj-num').textContent = `${pct} %`;
    $('.aj-spk').innerHTML = speaker(v);
  }
  if (music) {
    // (la música la pone o la quita el propio reproductor: el interruptor lleva data-music)
    volr.addEventListener('input', () => music.setVolume(volr.value / 100));
    // con el ratón, al soltar la barra se le quita el foco: así las flechas vuelven a girar el cuarto
    volr.addEventListener('pointerup', () => setTimeout(() => volr.blur(), 0));
    music.subscribe(() => {
      if (!win.hidden) renderSound();
    });
  }

  // ── gráficos ──
  const radios = [...win.querySelectorAll('[data-q]')];
  const hint = $('.aj-hint');
  const bars = $('.aj-bars');
  const fpsEl = $('.aj-fps');
  const gpuEl = $('.aj-gpu');
  const fullSw = $('.aj-fullsw');
  const name = gpuName(gpu);
  gpuEl.textContent = software ? 'Sin gráfica: lo pinta el procesador' : name ? `Gráfica: ${name}` : '';
  gpuEl.title = gpu || '';
  gpuEl.hidden = !gpuEl.textContent;
  let shownBars = '';
  function renderQuality(q = quality.info()) {
    for (const b of radios) {
      const on = b.dataset.q === q.mode;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    const h = q.mode === 'minima' ? 'Fija: solo se ve nítida al quedarte quieto.' : q.mode !== 'auto' ? 'Fija: no cambia aunque vaya lento.' : !q.calibrated ? 'Midiendo cómo va tu equipo…' : q.slow > 1 ? `Va justo: a ${Math.round(q.cap)} fps fijos, sin tirones.` : 'Se ajusta sola a tu equipo.';
    if (hint.textContent !== h) hint.textContent = h; // (se lee en voz alta solo si cambia)
    const b = `${q.bars}/${q.of}`;
    if (b !== shownBars) {
      shownBars = b;
      bars.innerHTML = Array.from({ length: q.of }, (_, i) => `<i${i < q.bars ? ' class="on"' : ''}></i>`).join('');
      bars.parentElement.title = `Calidad puesta: ${q.bars} de ${q.of}`;
    }
  }
  function pick(b) {
    quality.setMode(b.dataset.q);
    renderQuality();
  }
  $('.aj-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) pick(b);
  });
  // con el teclado, como unos botones de radio: las flechas cambian la elegida
  $('.aj-seg').addEventListener('keydown', (e) => {
    const i = radios.indexOf(document.activeElement);
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (i < 0 || !d) return;
    e.preventDefault();
    const b = radios[(i + d + radios.length) % radios.length];
    b.focus();
    pick(b);
  });

  // lo que va dando, mientras están abiertos: los fps, contando los fotogramas que de verdad se pintan
  let lastN = 0;
  let lastT = 0;
  let fps = null;
  let live = 0;
  function tick() {
    const q = quality.info();
    const now = performance.now();
    if (lastT) {
      const f = ((q.drawn - lastN) * 1000) / (now - lastT);
      fps = fps === null ? f : fps * 0.4 + f * 0.6;
    }
    lastN = q.drawn;
    lastT = now;
    fpsEl.textContent = `${fps === null ? '··' : Math.round(fps)} fps · ${q.hz} Hz${q.resting ? ' · en reposo' : ''}`;
    renderQuality(q);
  }

  // ── pantalla completa ──
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const renderFull = () => fullSw?.setAttribute('aria-checked', String(isFull()));
  fullSw?.addEventListener('click', () => {
    const go = isFull() ? document.exitFullscreen || document.webkitExitFullscreen : null;
    const r = go ? go.call(document) : (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' });
    r?.catch?.(() => {}); // (si el navegador dice que no, el interruptor se queda como estaba)
  });
  document.addEventListener('fullscreenchange', renderFull);
  document.addEventListener('webkitfullscreenchange', renderFull);

  // ── abrir y cerrar ──
  function open() {
    if (!win.hidden) return;
    closeLogros?.();
    renderSound();
    renderFull();
    lastT = 0;
    fps = null;
    tick();
    win.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    live = setInterval(tick, 500);
  }
  function close(refocus = false) {
    if (win.hidden) return;
    win.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    clearInterval(live);
    if (refocus) btn.focus();
  }
  btn.addEventListener('click', () => (win.hidden ? open() : close()));
  $('.aj-x').addEventListener('click', () => close(true));
  document.addEventListener('pointerdown', (e) => {
    if (!win.hidden && !e.target.closest?.('#ajustes, #btn-ajustes')) close();
  });
  // Esc los cierra a ellos y a nada más (antes que el Esc del cuarto, que cerraría también la ficha abierta)
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || win.hidden) return;
      e.stopPropagation();
      close(win.contains(document.activeElement));
    },
    true,
  );

  return {
    open,
    close,
    get isOpen() {
      return !win.hidden;
    },
  };
}
