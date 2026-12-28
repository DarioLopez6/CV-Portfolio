// El CV en texto: todo lo que cuenta el cuarto, en una página normal que se lee de arriba abajo. No necesita
// el 3D ni espera a que cargue. Se abre:
//  · desde la pantalla de carga y desde el botón de arriba a la derecha;
//  · con #cv en la dirección (para mandar ese enlace): entonces el cuarto ni se carga hasta que se pide;
//  · sola, si el navegador no puede mostrar los gráficos o si el cuarto no llega a cargar.
// El texto sale de data.js, como el del cuarto.
import { CV, usedIn } from './data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const real = (h) => h && h !== '#';
const bare = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const out = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] ?? '');
const idOf = (key) => `cvt-${key.replace(':', '-')}`;

const section = (title, html, cls = '') => `<section class="cvt-sec ${cls}"><h2>${title}</h2><div>${html}</div></section>`;
const para = (label, body) => (Array.isArray(body)
  ? `<p><b>${esc(label)}</b></p><ul>${body.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
  : `<p><b>${esc(label)}.</b> ${esc(body)}</p>`);

function entry(key, p) {
  const rows = p.rows ?? [['Mi parte', p.mine], ['Aprendí', p.learned]];
  const links = [
    p.live ? out(p.live, 'Probar la app entera') : '',
    p.repo ? out(p.repo, 'Código en GitHub') : `<span>${esc(p.noRepo ?? 'Repositorio privado')}</span>`,
    p.demo ? `<button type="button" data-room="${esc(key)}">Probarlo en el cuarto</button>` : '',
  ].filter(Boolean).join('');
  return `<article id="${idOf(key)}" class="cvt-item" style="--c:${p.color}" tabindex="-1">
    <h3${p.code ? ' class="plain"' : ''}>${esc(p.name)}</h3><p class="cvt-sub">${esc(p.title)}</p><p class="cvt-when">${esc(p.course)} · ${p.year}</p>
    <p>${esc(p.what)}</p>
    ${p.facts ? `<dl class="cvt-facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${rows.map(([k, v]) => para(k, v)).join('')}
    <p class="cvt-tech">${p.tech.map(esc).join(' · ')}</p>
    <p class="cvt-links">${links}</p>
  </article>`;
}

function page(cv) {
  const a = cv.available ?? {};
  const groups = [...new Set(cv.skills.map((s) => s.group))];
  const contact = [
    `<a href="mailto:${esc(cv.email)}">${esc(cv.email)}</a>`,
    cv.phone ? `<a href="tel:${esc(cv.phone.replace(/\s+/g, ''))}">${esc(cv.phone)}</a>` : '',
    out(cv.github, bare(cv.github)),
    real(cv.linkedin) ? out(cv.linkedin, bare(cv.linkedin)) : '',
    ...(cv.social ?? []).filter((x) => real(x.url)).map((x) => out(x.url, bare(x.url))),
  ].filter(Boolean);
  const pdf = real(cv.cvPdf) ? `<a class="cvt-btn" href="${esc(cv.cvPdf)}" download>⬇ PDF</a>` : '';
  return `
  <header class="cvt-bar"><b><span class="plain">CV</span> en texto</b>${pdf}<button type="button" class="cvt-btn cvt-go"></button></header>
  <div class="cvt-page">
    <p class="cvt-note" role="status" hidden></p>
    <header class="cvt-top">
      ${cv.photo?.portrait ? `<img src="${esc(cv.photo.portrait)}" alt="Foto de ${esc(cv.fullName ?? cv.name)}" width="150" height="188">` : ''}
      <div>
        <h1 id="cvt-name" tabindex="-1" autofocus>${esc(cv.fullName ?? cv.name)}</h1>
        <p class="cvt-role">${esc(cv.role)}</p>
        <p class="cvt-when">${esc(cv.course)} · mención en ${esc(cv.mention)} · ${esc(cv.city)}</p>
        <ul class="cvt-contact">${contact.map((c) => `<li>${c}</li>`).join('')}</ul>
      </div>
    </header>
    ${section('Disponibilidad', `<p>${esc(a.text)} ${esc(a.where)}</p>`, 'cvt-open')}
    ${section('Perfil', cv.about.map((p) => `<p>${esc(p)}</p>`).join(''))}
    ${section('Formación', cv.education.map((e) => `<article class="cvt-edu"><h3>${esc(e.title)}</h3><p class="cvt-when">${esc(e.dates)}</p><p>${esc(e.place)}</p>${e.note ? `<p>${esc(e.note)}</p>` : ''}</article>`).join(''))}
    ${section('Proyectos', cv.projects.map((p) => entry(`project:${p.id}`, p)).join(''))}
    ${cv.works?.length ? section('Más trabajos', cv.works.map((p) => entry(`work:${p.id}`, p)).join('')) : ''}
    ${section('Tecnologías', `<p class="cvt-hint">Cada una, con el sitio donde la he usado.</p>${groups.map((g) => `<h3>${esc(g)}</h3><dl class="cvt-skills">${cv.skills.filter((s) => s.group === g).map((s) => `<div><dt>${esc(s.name)}</dt><dd>${usedIn(s, cv).map((u) => (u.key ? `<button type="button" data-goto="${idOf(u.key)}">${esc(u.name)}</button>` : esc(u.name))).join(', ')}</dd></div>`).join('')}</dl>`).join('')}`)}
    ${section('Idiomas', `<dl class="cvt-langs">${cv.languages.map((l) => `<div><dt>${esc(l.name)}</dt><dd>${esc(l.level)}</dd></div>`).join('')}</dl>`)}
    ${cv.achievements?.length ? section('Logros', cv.achievements.map((x) => `<article class="cvt-edu"><h3>${esc(x.title)}</h3>${x.year ? `<p class="cvt-when">${x.year}</p>` : ''}<p>${esc(x.detail)}</p></article>`).join('')) : ''}
    ${cv.aiMethod ? section('Cómo uso la IA', `<p>Trabajo con ${esc(list(cv.aiMethod.tools))}. Me sirven para ${esc(list(cv.aiMethod.uses))}.</p>`) : ''}
    ${cv.hobbies ? section('Aficiones', `<p>${esc(cv.hobbies)}</p>`) : ''}
    <footer class="cvt-end"><p>Esta es la versión en texto de mi portfolio. La otra es mi cuarto, de noche y en 3D, con los proyectos funcionando.</p><button type="button" class="cvt-btn cvt-go"></button></footer>
  </div>`;
}

const dlg = document.createElement('dialog');
dlg.id = 'cvtext';
dlg.className = 'cvt';
dlg.setAttribute('aria-labelledby', 'cvt-name');
dlg.innerHTML = page(CV);
document.body.append(dlg);

// cómo está el cuarto: off (no se ha pedido: se entró por #cv), loading, ready, none (sin WebGL) o failed
let room = window.__cuarto ? 'loading' : 'off';
let pct = 0;
let pending = null; // (la ficha que se ha pedido desde aquí mientras el cuarto cargaba)
const listeners = [];
const NOTES = {
  none: 'Tu navegador no puede mostrar el cuarto en 3D (le falta WebGL), así que aquí tienes todo el contenido en texto.',
  failed: 'El cuarto en 3D no ha cargado. Puede ser la conexión. Aquí tienes todo el contenido en texto.',
};
function sync() {
  dlg.dataset.room = room;
  const label = { off: 'Entrar al cuarto en 3D', loading: `Cargando el cuarto… ${pct} %`, ready: 'Ir al cuarto en 3D', failed: 'Reintentar el 3D', none: '' }[room];
  for (const b of dlg.querySelectorAll('.cvt-go')) {
    if (b.textContent !== label) b.textContent = label;
    b.hidden = room === 'none';
  }
  const note = dlg.querySelector('.cvt-note');
  note.hidden = !NOTES[room];
  if (NOTES[room]) note.textContent = NOTES[room];
}
// la dirección dice #cv mientras está abierto: así se puede copiar y recargar
function setHash(on) {
  if ((location.hash === '#cv') === on) return;
  try {
    history.replaceState(null, '', on ? '#cv' : location.pathname + location.search);
  } catch {
    /* (abierta como fichero suelto: da igual) */
  }
}
function leave() {
  if (room === 'failed') {
    setHash(false);
    location.reload();
    return;
  }
  dlg.close();
}

export const cvText = {
  get isOpen() {
    return dlg.open;
  },
  open() {
    if (dlg.open) return;
    // (modal: el navegador pone el foco dentro, lo deja ahí y cierra con Esc)
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
    setHash(true);
    listeners.forEach((f) => f(true));
  },
  close: leave,
  setRoom(state) {
    room = state;
    sync();
    if (NOTES[state]) this.open();
  },
  progress(p) {
    if (p === pct) return;
    pct = p;
    if (room === 'loading' && dlg.open) sync();
  },
  // la ficha que se pidió desde el texto antes de que el cuarto estuviera listo
  takePending() {
    const k = pending;
    pending = null;
    return k;
  },
  onToggle(f) {
    listeners.push(f);
  },
};

dlg.addEventListener('close', () => {
  setHash(false);
  if (room === 'off') {
    room = 'loading';
    sync();
    window.cargarCuarto?.();
  }
  listeners.forEach((f) => f(false));
});
dlg.addEventListener('cancel', (e) => {
  // sin cuarto al que volver, Esc no cierra nada
  if (room === 'none' || room === 'failed') e.preventDefault();
});
dlg.addEventListener('click', (e) => {
  const go = e.target.closest('.cvt-go');
  if (go) return leave();
  const r = e.target.closest('[data-room]');
  if (r) {
    pending = r.dataset.room;
    leave();
    return;
  }
  const to = e.target.closest('[data-goto]');
  if (to) {
    const el = document.getElementById(to.dataset.goto);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }
});
document.addEventListener('click', (e) => {
  if (e.target.closest?.('[data-cvtext]')) cvText.open();
});
window.addEventListener('cuarto:fallo', () => {
  if (room === 'loading') cvText.setRoom('failed');
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#cv') cvText.open();
});

sync();
if (window.__cuartoFallo && room === 'loading') cvText.setRoom('failed'); // (falló antes de llegar aquí)
if (location.hash === '#cv') cvText.open();
