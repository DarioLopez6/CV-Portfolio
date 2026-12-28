// El equipo de quien visita: qué gráfica tiene, si es un móvil, cuántos píxeles hay que pintar y a cuántos
// hercios va su pantalla. Con eso se decide por qué calidad se empieza (luego se mide de verdad y se ajusta
// en main.js) y se recuerda lo que salió para la próxima visita.
//  · La gráfica, por su nombre: una integrada de hace años no puede con lo mismo que una dedicada, y
//    empezar a lo grande en ella eran varios segundos a tirones hasta que la calibración bajaba.
//  · Los hercios, midiendo los fotogramas que da el navegador: en una pantalla de 120/144 Hz no hace falta
//    pintar el cuarto 144 veces por segundo (se va a ~60-72, con el ritmo constante), y si el navegador
//    se limita a 30 (ahorro de batería del portátil, modo de bajo consumo del iPhone) no hay que bajar la
//    calidad intentando llegar a 60, que no va a llegar nunca.
//  · ?calidad=alta|media|baja|minima en la dirección fuerza una calidad (para probar o si algo va mal).

const KEY = 'cuarto:calidad:v2'; // (v1 era con otros escalones)

// lo que se sabe de cada gráfica por su nombre: 0 sin gráfica (lo pinta el procesador), 1 floja,
// 2 normal, 3 potente; null si no se reconoce
export function gpuTier(name, mobile) {
  const g = String(name || '').toLowerCase();
  if (!g) return null;
  if (/swiftshader|llvmpipe|softpipe|lavapipe|software|basic render|gdi generic/.test(g)) return 0;
  let m;
  // ── móviles y tabletas ──
  if ((m = g.match(/adreno[^0-9]*(\d{3})/))) {
    const n = +m[1];
    return n >= 730 ? 3 : n >= 615 ? 2 : 1;
  }
  if (/immortalis/.test(g)) return 3;
  if ((m = g.match(/mali-g(\d+)/))) {
    const n = +m[1];
    if (n >= 100) return n >= 700 ? 3 : n >= 600 ? 2 : 1; // G310... G720, G925
    return n >= 76 ? 2 : 1; // G31... G78
  }
  if (/mali|powervr|tegra|videocore|vivante/.test(g)) return 1;
  if (/xclipse|maleoon/.test(g)) return 2;
  // ── ordenadores ──
  if (/apple m\d/.test(g)) return 3;
  if (/apple/.test(g)) return 2; // Safari solo dice «Apple GPU» (de un iPhone viejo a un Mac nuevo)
  if (/rtx|radeon rx|radeon pro|arc\(tm\) a\d|arc a\d|radeon (6|7|8)\d0m/.test(g)) return 3;
  if ((m = g.match(/gtx\s*(\d{3,4})/))) return +m[1] >= 950 ? 3 : 2;
  if (/\bmx\s*\d{3}|quadro|geforce|nvidia|iris\(r\) xe|iris xe|xe graphics|arc|radeon\(tm\) graphics|radeon graphics/.test(g)) return 2;
  if ((m = g.match(/vega\s*(\d+)/))) return +m[1] >= 8 ? 2 : 1;
  if (/intel|radeon|ati /.test(g)) return 1; // HD, UHD, Iris Plus; Radeon R5/R7/HD
  return mobile ? 1 : null;
}

export function profileDevice(renderer) {
  const gl = renderer.getContext();
  let gpu = '';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
  } catch {
    gpu = '';
  }
  const ua = navigator.userAgent || '';
  // (el iPad se presenta como un Mac, pero tiene pantalla táctil)
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 0; // (solo Chrome; en GB y como mucho 8)
  let tier = gpuTier(gpu, mobile);
  const known = tier !== null;
  if (!known) tier = 2;
  // poco procesador o poca memoria también cuentan (sobre todo en móviles baratos)
  if (tier > 0 && (cores <= 2 || (mem && mem <= 2))) tier = 1;
  else if (tier > 1 && mobile && mem && mem <= 4) tier = 2;
  // ¿puede pintar en coma flotante? (la imagen del cuarto se pinta así; casi todas pueden)
  const ext = renderer.extensions;
  const floatRT = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  const dpr = window.devicePixelRatio || 1;
  // lo que se recuerda va por equipo y pantalla (el mismo portátil con otro monitor puede ir distinto)
  const key = `${gpu}|${screen.width}x${screen.height}@${dpr}`;
  const forced = { alta: 3, media: 2, baja: 1, minima: 0, mínima: 0 }[new URLSearchParams(location.search).get('calidad')?.toLowerCase()];
  return { gpu, mobile, cores, mem, tier: forced ?? tier, known, floatRT, key, forced: forced ?? null, dpr, maxSamples: gl.getParameter(gl.MAX_SAMPLES) || 0 };
}

// lo que salió la última vez en este equipo
export function recall(dev) {
  if (dev.forced !== null) return null;
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}');
    const r = all[dev.key];
    return r && Number.isInteger(r.level) ? r : null;
  } catch {
    return null;
  }
}
export function remember(dev, data) {
  if (dev.forced !== null) return;
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}');
    all[dev.key] = { ...data, at: Date.now() };
    // (solo los últimos equipos, que esto no crezca sin fin)
    const keep = Object.entries(all).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 6);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep)));
  } catch {
    // (sin almacenamiento, p. ej. en privado: se calibra cada vez y ya)
  }
}

// ───────── los hercios de la pantalla ─────────
// Se miden los intervalos entre fotogramas del navegador. El más corto que se repite (el percentil 10) es
// el de la pantalla: un fotograma puede llegar tarde, pero no antes de tiempo. Mientras carga, un bucle
// propio que no pinta nada; después, solo los intervalos que siguen a un fotograma que el cuarto se saltó
// (al descansar, o en pantallas rápidas): tras uno pintado, si la gráfica va justa, el siguiente llega
// tarde y parecería una pantalla más lenta de lo que es.
const RATES = [24, 30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 240];
export function createPacer() {
  const ring = new Float32Array(90);
  let n = 0;
  let last = 0;
  let own = true;
  let pending = 0; // (un cambio de hercios se confirma dos veces seguidas antes de aplicarlo)
  const pacer = {
    hz: 60,
    measured: false,
    // cada cuántos refrescos se pinta: 1 hasta ~100 Hz, 2 a 120/144, 3 a 165...
    divisor: 1,
    // y si el equipo no llega ni en la calidad más baja, la mitad (un ritmo constante)
    slow: 1,
    get fps() {
      return this.hz / (this.divisor * this.slow);
    },
    // separación mínima entre fotogramas (0: los que dé la pantalla)
    get gap() {
      return this.divisor * this.slow > 1 ? 1000 / this.fps : 0;
    },
    // margen al saltarse refrescos (medio refresco: los tiempos bailan un poco)
    get slack() {
      return 500 / this.hz;
    },
    // cada fotograma del navegador; clean: el anterior no pintó nada
    tick(t, clean = true) {
      if (last && clean) {
        const d = t - last;
        if (d > 2 && d < 250) {
          ring[n++ % ring.length] = d;
          if (n >= 30 && n % 15 === 0) estimate();
        }
      }
      last = t;
    },
    stopOwn() {
      own = false;
    },
  };
  function estimate() {
    const d = Array.from(ring.subarray(0, Math.min(n, ring.length))).sort((a, b) => a - b);
    // con fotogramas limpios de sobra (descansando), el percentil 25 (el baile de tiempos no lo mueve);
    // si casi todos llegan tarde (cargando), el 10
    const p10 = d[Math.floor(d.length * 0.1)];
    const p25 = d[Math.floor(d.length * 0.25)];
    let hz = 1000 / (p25 < p10 * 1.1 ? p25 : p10);
    // y al valor de pantalla más cercano, si lo hay
    const near = RATES.reduce((a, r) => (Math.abs(r - hz) < Math.abs(a - hz) ? r : a), RATES[0]);
    hz = Math.abs(near - hz) / near < 0.1 ? near : Math.round(hz);
    if (!pacer.measured || Math.abs(hz - pacer.hz) / pacer.hz < 0.08) {
      pending = 0;
      set(hz);
    } else if (++pending >= 2) {
      pending = 0;
      set(hz);
    }
  }
  function set(hz) {
    pacer.measured = true;
    if (hz === pacer.hz && pacer.divisor === Math.max(1, Math.floor(hz / 60 + 0.25))) return;
    pacer.hz = hz;
    pacer.divisor = Math.max(1, Math.floor(hz / 60 + 0.25));
    pacer.onChange?.();
  }
  const loop = (t) => {
    if (!own) return;
    pacer.tick(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return pacer;
}
