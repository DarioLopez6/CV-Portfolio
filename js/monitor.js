// La pantalla del monitor: un mini sistema operativo con el resumen del CV (perfil.exe)
// y el chat donde las figuras responden (pregunta.exe). Es HTML real: nítido y con enlaces.
// Se dibuja dos veces con el mismo estado: dentro del 3D y a pantalla completa (móvil / "Ampliar").
import { ICONS } from './icons.js';
import { usedIn } from './data.js';

export const OS_W = 880;
export const OS_H = 508;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const real = (h) => h && h !== '#';

// Avatar pixelado (el mismo que en la hoja de personaje): sale si no hay foto en data.js
// Iconos de píxel para los logros
const AVATAR = (() => {
  const rows = ['..hhhhhh..', '.hhhhhhhh.', 'hhsssssshh', 'hsseessesh', 'hsssssssss', '.sssmmsss.', '..ssssss..', '.cccccccc.', 'cccccccccc', 'cccccccccc'];
  const pal = { h: '#3a2a22', s: '#f0c29b', e: '#1b1530', m: '#b5655a', c: '#5d4bd6' };
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[ch]}"/>`; }));
  return `<svg viewBox="0 0 10 10" shape-rendering="crispEdges">${r}</svg>`;
})();

// Claude en píxeles (13×7) con dos juegos de patas que se alternan al correr, y el disquete
const pixSVG = (rows, pal, cls = '') => {
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[ch]}"/>`; }));
  return cls ? `<g class="${cls}">${r}</g>` : r;
};
const BOT = (() => {
  const pal = { o: '#d97757', k: '#141414' };
  const body = pixSVG(['..ooooooooo..', '..ookoookoo..', 'ooookoookoooo', 'ooooooooooooo', '..ooooooooo..'], pal);
  const fa = pixSVG(['', '', '', '', '', '...o.o.o.o...', '...o...o.....'], pal, 'fa');
  const fb = pixSVG(['', '', '', '', '', '...o.o.o.o...', '.....o...o...'], pal, 'fb');
  return `<svg viewBox="0 0 13 7" shape-rendering="crispEdges">${body}${fa}${fb}</svg>`;
})();
const DISK = (c) => `<svg viewBox="0 0 8 8" shape-rendering="crispEdges">${pixSVG(['cccccccc', 'ccsssscc', 'ccsskscc', 'cccccccc', 'cwwwwwwc', 'cwkwwkwc', 'cwwwwwwc', 'cccccccc'], { c, s: '#c9ccd6', w: '#f3f1ea', k: '#8a8fa3' })}</svg>`;

function osHTML(cv) {
  // cada cosa del stack, con un trabajo donde la he usado (en la hoja de personaje salen todos)
  const stack = cv.skills.filter((s) => s.group !== 'Base académica y entornos').slice(0, 7).map((s) => ({ ...s, at: usedIn(s, cv)[0] }));
  return `
  <div class="os-bar">
    <b class="os-logo">◆ darío-os</b>
    <span class="os-tab on">perfil.exe</span><span class="os-tab">pregunta.exe</span>
    <button class="os-zoom" data-act="zoom" type="button"><span class="z-in">⤢ ampliar</span><span class="z-out">⤡ salir</span></button>
    <span class="os-clock"></span>
  </div>
  <div class="os-desk">
    <section class="win w-profile">
      <header class="win-h"><span>perfil.exe</span><i></i><i></i><i></i></header>
      <div class="pf">
        <div class="pf-top">
          <div class="pf-av${cv.photo?.face ? ' photo' : ''}">${cv.photo?.face ? `<img src="${esc(cv.photo.face)}" alt="Foto de ${esc(cv.name)}" draggable="false">` : AVATAR}</div>
          <div>
            <h1>${esc(cv.name)}</h1>
            <p class="pf-role">${esc(cv.role)}</p>
            <p class="pf-meta">${cv.center ? `${esc(cv.center)} · ` : ''}${esc(cv.uni)} · ${esc(cv.course)} · ${esc(cv.city)}</p>
          </div>
          <button type="button" class="pf-lang" data-act="langs" aria-label="Idiomas: ${esc(cv.languages.map((l) => `${l.name}, ${l.level}`).join('; '))}">${cv.languages.map((l) => `<span>${esc(l.name)}</span><b>${esc(l.short ?? l.level)}</b>`).join('')}</button>
        </div>
        <p class="pf-status${cv.available.open ? ' on' : ''}"><i></i>${esc(cv.available.pill ?? cv.available.text)}</p>
        <div class="pf-actions">
          <button type="button" data-act="cv">⬇ CV en PDF</button>
          <a href="mailto:${esc(cv.email)}">✉ Email</a>
          ${cv.phone ? `<a href="tel:${esc(cv.phone.replace(/\s+/g, ''))}">☎ ${esc(cv.phone.replace(/^\+34\s*/, ''))}</a>` : ''}
          <a href="${esc(cv.github)}" target="_blank" rel="noopener">GitHub</a>
          ${real(cv.linkedin) ? `<a href="${esc(cv.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` : ''}
        </div>
        <div class="pf-cols">
          <div>
            <h2>Stack <small>(dónde lo uso)</small></h2>
            <ul class="pf-stack">${stack.map((s) => `<li><span style="--l:${s.level}" title="Nivel ${s.level} de 5">${esc(s.name)}</span>${s.at?.key ? `<button type="button" data-act="${s.at.key}" style="--c:${s.at.color}">${esc(s.at.name)}</button>` : `<em>${esc(s.at?.name ?? '')}</em>`}</li>`).join('')}</ul>
          </div>
          <div>
            <h2>Proyectos <small>(pincha uno)</small></h2>
            <ul class="pf-proj">${cv.projects.map((p) => `<li><button type="button" data-act="project:${p.id}" style="--c:${p.color}"><b>${esc(p.name)}</b><span>${esc(p.short)}</span></button></li>`).join('')}</ul>
            ${cv.achievements?.length ? `<h2 class="pf-h2b">Logros</h2><ul class="pf-ach">${cv.achievements.slice(0, 2).map((a) => `<li><button type="button" data-act="achievements">${ICONS[a.icon] ?? ICONS.star}<span>${esc(a.title)}</span>${a.year ? `<small>${a.year}</small>` : ''}</button></li>`).join('')}</ul>` : ''}
          </div>
        </div>
        ${cv.works?.length ? `<div><h2>Más trabajos</h2><ul class="pf-more">${cv.works.map((w) => `<li><button type="button" data-act="work:${w.id}" style="--c:${w.color}" title="${esc(w.name)}">${esc(w.topic)}</button></li>`).join('')}</ul></div>` : ''}
      </div>
    </section>
    <section class="win w-chat">
      <header class="win-h"><span>pregunta.exe</span><i></i><i></i><i></i></header>
      <div class="chat-log"></div>
      <div class="chat-suggest"></div>
    </section>
  </div>`;
}

export function createMonitor(cv, { onAction, onAsk }) {
  // instancia del 3D (tamaño fijo) y la de pantalla completa
  const el = document.createElement('div');
  el.className = 'os';
  el.style.width = `${OS_W}px`;
  el.style.height = `${OS_H}px`;
  el.innerHTML = osHTML(cv);
  const full = document.getElementById('os-full');
  full.querySelector('.os').innerHTML = osHTML(cv);
  const roots = [el, full.querySelector('.os')];

  const click = (e) => {
    const a = e.target.closest('[data-act]');
    if (a) {
      e.preventDefault();
      onAction(a.dataset.act);
      return;
    }
    const q = e.target.closest('[data-q]');
    if (q) onAsk(Number(q.dataset.q));
  };
  roots.forEach((r) => r.addEventListener('click', click));

  const messages = [];
  const renderLog = () => {
    const html = messages.slice(-5).map((m) => {
      if (m.typing) return `<div class="msg fig typing" style="--c:${m.color}"><span class="who">${esc(m.name)}</span><p><i></i><i></i><i></i></p></div>`;
      const act = m.action ? `<button type="button" data-act="${esc(m.action)}">${esc(m.actionLabel ?? 'Abrir')} →</button>` : '';
      return `<div class="msg ${m.fig ? 'fig' : 'visitor'}" style="--c:${m.color ?? '#9aa0c8'}"><span class="who">${esc(m.name)}</span><p>${esc(m.text)}</p>${act}</div>`;
    }).join('');
    roots.forEach((r) => {
      const log = r.querySelector('.chat-log');
      log.innerHTML = html || '<p class="chat-empty">Las IAs de la mesa (Claude, Gemini, ChatGPT, DeepSeek y Perplexity) contestan por turnos preguntas sobre Darío. Prueba una ↓</p>';
      log.scrollTop = log.scrollHeight;
    });
  };
  const setSuggestions = (list) => {
    const html = list.map((q) => `<button type="button" data-q="${q.i}">${esc(q.q)}</button>`).join('');
    roots.forEach((r) => (r.querySelector('.chat-suggest').innerHTML = html));
  };
  const tickClock = () => {
    const d = new Date();
    const s = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    roots.forEach((r) => (r.querySelector('.os-clock').textContent = s));
  };
  tickClock();
  setInterval(tickClock, 15000);
  renderLog();

  return {
    el,
    push(m) {
      messages.push(m);
      renderLog();
      return m;
    },
    replaceTyping(m) {
      const i = messages.findIndex((x) => x.typing);
      if (i >= 0) messages.splice(i, 1, m);
      else messages.push(m);
      renderLog();
    },
    setSuggestions,
    openFull() {
      full.classList.add('on');
      full.setAttribute('aria-hidden', 'false');
    },
    closeFull() {
      if (full.contains(document.activeElement)) document.activeElement.blur();
      full.classList.remove('on');
      full.setAttribute('aria-hidden', 'true');
    },
    get fullOpen() {
      return full.classList.contains('on');
    },
    // con el ratón encima del chat (vas a preguntar), las visitas esperan
    get chatHover() {
      return roots.some((r) => r.querySelector('.w-chat')?.matches(':hover'));
    },
    // atajo del logro de las IAs: las preguntas parpadean un momento (a pantalla completa, se baja hasta ellas)
    nudgeAsk() {
      roots.forEach((r) => {
        const s = r.querySelector('.chat-suggest');
        s.classList.remove('nudge');
        void s.offsetWidth;
        s.classList.add('nudge');
      });
      if (full.classList.contains('on')) full.querySelector('.w-chat')?.scrollIntoView({ block: 'end', behavior: 'smooth' });
    },
    // Claude entra en la pantalla hecho píxeles: aparece por la izquierda, corre a por el disquete
    // con la respuesta, lo coge y sale por la derecha (sólo en el monitor del 3D)
    async runner({ color = '#5df2ff', y = 498, x0 = 14, x1 = 790 } = {}) {
      const bot = document.createElement('div');
      bot.className = 'os-run';
      bot.innerHTML = BOT;
      const disk = document.createElement('div');
      disk.className = 'os-run-disk';
      disk.style.setProperty('--c', color);
      disk.innerHTML = DISK(color);
      // (tamaño en px del SO: el bicho mide 13×7 "píxeles" de 6 px y el disquete 8×8 de 4 px)
      const RW = 78, RH = 42, DS = 32;
      const mid = OS_W / 2 - DS / 2;
      const grab = mid - (RW - DS) / 2;
      disk.style.transform = `translate(${mid}px, ${y - DS}px)`;
      el.append(disk, bot);
      const at = (x, dy = 0) => `translate(${x}px, ${y - RH + dy}px)`;
      const go = (frames, ms, easing = 'linear') => bot.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished;
      try {
        disk.animate([{ opacity: 0, transform: `translate(${mid}px, ${y - DS - 40}px)` }, { opacity: 1, transform: `translate(${mid}px, ${y - DS}px)` }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' });
        await go([{ transform: at(x0) + ' scale(.1)', filter: 'brightness(4)' }, { transform: at(x0) + ' scale(1)', filter: 'brightness(1)' }], 260, 'steps(5)');
        await go([{ transform: at(x0) }, { transform: at(grab) }], 900);
        // lo coge: saltito y el disquete se queda en la cabeza
        bot.classList.add('idle');
        await go([{ transform: at(grab) }, { transform: at(grab, -14) }, { transform: at(grab) }], 260, 'ease-out');
        disk.getAnimations().forEach((a) => a.cancel());
        disk.style.transform = `translate(${(RW - DS) / 2}px, ${-DS + 4}px)`;
        bot.append(disk);
        bot.classList.remove('idle');
        await go([{ transform: at(grab) }, { transform: at(x1) }], 880);
        await go([{ transform: at(x1) + ' scale(1)', filter: 'brightness(1)', opacity: 1 }, { transform: at(x1) + ' scale(.1)', filter: 'brightness(4)', opacity: 0.2 }], 200, 'steps(4)');
      } finally {
        bot.remove();
        disk.remove();
      }
    },
  };
}

// ─────────── Banco de preguntas (todas salen de data.js) ───────────
export function questionBank(cv) {
  const game = cv.projects.find((p) => p.demo === 'ipokemon');
  const ui = cv.projects.find((p) => p.demo === 'tpv');
  const qc = cv.projects.find((p) => p.demo === 'petraker');
  const grado = cv.education.find((e) => !e.done) ?? cv.education[cv.education.length - 1];
  const win = cv.achievements?.[0];
  const work = (demo) => cv.works?.find((w) => w.demo === demo);
  const lab = work('cve');
  const ml = work('nli');
  const jam = work('rushhour');
  const own = work('chat');
  // (qué figura contesta lo decide el turno: salen siempre en el mismo orden)
  const qs = [
    { q: '¿Ha hecho algún juego?', a: `${game.name}: diseñó y animó su propio Pokémon, Computerror.`, action: `project:${game.id}`, label: 'Jugar', color: game.color },
    lab && { q: '¿Sabe de ciberseguridad?', a: `Montó un servidor con un fallo real, el ${lab.name}, entró como root y documentó cómo se cierra.`, action: `work:${lab.id}`, label: 'Ver el laboratorio', color: lab.color },
    { q: '¿Busca prácticas?', a: `${cv.available.text} ${cv.available.where ?? ''}`.trim(), action: 'contact', label: 'Contacto', color: '#5df2a0' },
    { q: '¿Diseña interfaces?', a: `Sí: ${ui.name} y la app de ${game.name}.`, action: `project:${ui.id}`, label: 'Ver ' + ui.name, color: ui.color },
    { q: '¿Ha hecho algo con mapas o IA?', a: `${qc.name}: un mapa de mascotas perdidas y protegidas, con una IA que analiza la foto de cada una.`, action: `project:${qc.id}`, label: 'Probarlo', color: qc.color },
    ml && { q: '¿Dónde ha usado Python?', a: `En ${ml.name}, con un equipo de seis: un modelo que lee dos frases y dice si se contradicen. Su parte fue agrupar los textos por temas.`, action: `work:${ml.id}`, label: 'Probar el juego', color: ml.color },
    jam && { q: '¿Y Java?', a: `Con Java hizo un programa que resuelve el ${jam.name}, el puzle de los coches, buscando la salida más corta o la más barata.`, action: `work:${jam.id}`, label: 'Jugar', color: jam.color },
    own && { q: '¿Tiene algún proyecto personal?', a: `${own.name}: una app web con chat anónimo. La hizo entera: la app, el servidor y la base de datos.`, action: `work:${own.id}`, label: 'Probarla', color: own.color },
    { q: '¿Qué está estudiando?', a: `${grado.title} en la ESI de Ciudad Real (${cv.uni}): ${cv.course}, mención en ${cv.mention}.`, action: 'edu', label: 'Formación', color: '#c9b6ff' },
    { q: '¿Dónde veo su código?', a: 'En su GitHub, con los repos de cada asignatura.', action: 'github', label: 'GitHub', color: '#e9e6ff' },
    { q: '¿Qué idiomas habla?', a: cv.languages.map((l) => `${l.name}: ${l.level.charAt(0).toLowerCase()}${l.level.slice(1)}`).join(' · ') + '.', action: 'langs', label: 'Idiomas', color: '#ffe27a' },
    { q: '¿Qué se le da mejor?', a: `${cv.skills.slice().sort((a, b) => b.level - a.level).slice(0, 3).map((s) => s.name).join(', ')}.`, action: 'skills', label: 'Hoja de personaje', color: '#ffd65e' },
  ];
  if (win) qs.push({ q: '¿Ha ganado algo?', a: `${win.title}${win.year ? ` (${win.year})` : ''}${win.brief ? `: ${win.brief}` : ''}.`, action: 'achievements', label: 'Logros', color: '#ffd65e' });
  if (cv.aiMethod) qs.push({ q: '¿Usa IA para programar?', a: `Sí, y con método: ${cv.aiMethod.tools.join(', ')} para ${cv.aiMethod.uses.slice(0, -1).join(', ')} y ${cv.aiMethod.uses.slice(-1)}. Por eso estamos en su mesa.`, action: 'skills', label: 'Hoja de personaje', color: '#d97757' });
  const sport = cv.likes?.find((l) => l.id === 'sports');
  if (sport) qs.push({ q: '¿Hace deporte?', a: sport.note, action: 'likes:sports', label: 'Deporte', color: '#ffb238' });
  const fav = cv.bag?.find((it) => it.course && it.rarity === 'legendario');
  if (fav) qs.push({ q: '¿Qué asignaturas ha hecho?', a: `Las lleva en la mochila, como objetos de RPG. Su favorita: ${fav.subject} (${fav.name}).`, action: 'bag', label: 'Abrir la mochila', color: '#ffb238' });
  const got = (cv.rewards ?? []).filter((r) => !r.locked);
  if (got.length) qs.push({ q: '¿Tiene algún título?', a: `${got.map((r) => r.name).join(', ')}. Lo guarda todo en el cajón de la cómoda.`, action: 'drawer', label: 'Abrir el cajón', color: '#ffd65e' });
  return qs.filter(Boolean).map((x, i) => ({ ...x, i }));
}

export const VISITORS = ['laura · RRHH', 'pablo_dev', 'marta (startup)', 'reclutador_tech', 'sergio · CTO', 'ana_backend', 'un compañero'];
