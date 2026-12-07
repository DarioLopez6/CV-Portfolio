// ───────── Música de fondo: «Flowers», de The Deli (del disco Vibes 3), en bucle ─────────
// Suena con el reproductor de YouTube y siempre a la vista, que es lo que piden sus normas: mínimo
// 200 × 200, nada por encima y nunca sonando escondido. Por eso en el móvil, donde una ficha lo
// taparía, se pausa y se esconde mientras está abierta, y vuelve a sonar al cerrarla.
// No se carga nada de YouTube hasta que hace falta: en el ordenador, la primera vez que tocas algo
// del cuarto; en el móvil, solo si le das al botón de la música. Y si la quitas, no vuelve sola.
import { ICONS } from './icons.js';

const OFF_KEY = 'restory-musica';
const VOLUME = 40; // de fondo, sin tapar nada

const stored = () => {
  try {
    return localStorage.getItem(OFF_KEY);
  } catch {
    return null;
  }
};
const store = (v) => {
  try {
    if (v) localStorage.setItem(OFF_KEY, v);
    else localStorage.removeItem(OFF_KEY);
  } catch {
    /* sin almacenamiento: vale para esta visita */
  }
};

// la API de YouTube se pide una sola vez, y solo cuando suena la primera
let api = null;
const loadApi = () =>
  (api ??= new Promise((ok, ko) => {
    if (window.YT?.Player) return ok(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      ok(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => {
      api = null;
      ko(new Error('YouTube no carga'));
    };
    document.head.append(s);
  }));

export function createMusic(song, { isPhone }) {
  const win = document.getElementById('music');
  const btn = document.getElementById('btn-music');
  const full = document.getElementById('os-full');
  const logros = document.getElementById('logros');
  const loader = document.getElementById('loader');
  const box = win.querySelector('.mu-yt');
  const body = document.body;
  const watch = `https://www.youtube.com/watch?v=${song.youtube}`;
  const ready = () => loader.classList.contains('off'); // con la pantalla de carga encima, nada
  let player = null;
  let open = false;
  let playing = false;
  let held = false; // pausada porque ahora mismo no se vería (en el móvil, con algo abierto encima)

  btn.innerHTML = `${ICONS.music}<span>música</span>`;
  btn.title = `Música de fondo: ${song.title} · ${song.artist} (M)`;
  win.querySelector('.mu-t').textContent = `${song.title} · ${song.artist}`;

  // en el móvil solo se ve (y suena) con el cuarto despejado
  const canShow = () => !isPhone() || (body.dataset.state === 'explore' && !full.classList.contains('on') && logros.hidden);

  function sync() {
    const vis = open && canShow();
    win.hidden = !vis;
    body.classList.toggle('music-open', open);
    body.classList.toggle('music-vis', vis);
    body.classList.toggle('music-on', open && playing);
    btn.setAttribute('aria-pressed', String(open));
    if (!player?.pauseVideo) return;
    if (!vis && playing) {
      held = true;
      player.pauseVideo();
    } else if (vis && held) {
      held = false;
      player.playVideo();
    }
  }

  function fail() {
    // sin conexión, un bloqueador o que YouTube no la deje sonar aquí: se dice y se da el enlace
    try {
      player?.destroy();
    } catch {
      /* ya no estaba */
    }
    player = null;
    playing = false;
    box.innerHTML = `<p class="mu-err">Aquí no puede sonar.<a href="${watch}" target="_blank" rel="noopener">Escúchala en YouTube ↗</a></p>`;
    sync();
  }

  async function start() {
    if (open) return;
    open = true;
    held = false;
    store(null);
    sync();
    // el reproductor (sin cookies) empieza a cargar ya, a la vez que la API; solo esta canción, una y otra vez.
    // No arranca solo: lo arranca la API después de bajar el volumen (si no, el primer segundo sonaría a tope)
    const f = document.createElement('iframe');
    const q = new URLSearchParams({ enablejsapi: 1, loop: 1, playlist: song.youtube, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin });
    f.src = `https://www.youtube-nocookie.com/embed/${song.youtube}?${q}`;
    f.title = `${song.title} · ${song.artist} (YouTube)`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    box.replaceChildren(f);
    const loaded = new Promise((ok) => f.addEventListener('load', ok, { once: true }));
    let YT;
    try {
      // la API se engancha cuando el reproductor ya ha cargado (antes, el navegador se queja en la consola)
      [YT] = await Promise.all([loadApi(), loaded]);
    } catch {
      // sin la API (un bloqueador, por ejemplo) no se podría pausar ni bajar el volumen: mejor el enlace
      if (open && box.contains(f)) fail();
      return;
    }
    if (!open || !box.contains(f)) return; // la quitaron mientras cargaba
    held = !canShow();
    player = new YT.Player(f, {
      events: {
        onReady: (e) => {
          e.target.setVolume(VOLUME);
          if (canShow()) e.target.playVideo();
          else held = true;
        },
        onStateChange: (e) => {
          playing = e.data === 1 || e.data === 3;
          // por si el bucle de YouTube no salta: al acabar, otra vez desde el principio
          if (e.data === 0) {
            e.target.seekTo(0, true);
            e.target.playVideo();
          }
          sync();
        },
        onError: fail,
      },
    });
  }

  function stop() {
    if (!open) return;
    open = false;
    playing = false;
    held = false;
    try {
      player?.destroy();
    } catch {
      /* ya no estaba */
    }
    player = null;
    box.replaceChildren();
    store('off');
    sync();
  }
  const toggle = () => (open ? stop() : start());

  btn.addEventListener('click', toggle);
  win.querySelector('.mu-x').addEventListener('click', stop);
  // el botón de la ficha de los cascos («qué escucho»)
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-music]')) toggle();
  });
  window.addEventListener('keydown', (e) => {
    if (!ready() || e.key.toLowerCase() !== 'm' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    toggle();
  });

  // en el ordenador empieza sola la primera vez que tocas algo (antes el navegador no deja sonar nada)
  const fine = window.matchMedia('(pointer: fine)');
  const auto = (e) => {
    if (!ready()) return;
    removeEventListener('pointerdown', auto, true);
    removeEventListener('keydown', auto, true);
    if (open || stored() === 'off' || isPhone() || !fine.matches) return;
    if (e.target.closest?.('#btn-music, #music, [data-music]')) return;
    if (e.type === 'keydown' && e.key.toLowerCase() === 'm') return;
    start();
  };
  addEventListener('pointerdown', auto, true);
  addEventListener('keydown', auto, true);

  // lo que la puede tapar en el móvil: las fichas, el CV a pantalla completa y la lista de logros
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['data-state'] });
  new MutationObserver(sync).observe(full, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(sync).observe(logros, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', sync);
  sync();

  return {
    start,
    stop,
    get open() {
      return open;
    },
    get playing() {
      return playing;
    },
  };
}
