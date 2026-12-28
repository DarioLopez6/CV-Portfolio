// Fichas: ventanas del mismo "sistema operativo" que el monitor.
// Los proyectos llevan su mini demo arriba (la app funcionando) y la explicación debajo.
import { DEMOS } from './demos.js';
import { WORK_DEMOS } from './trabajos.js';
import { findWork, usedIn } from './data.js';
import { ICONS } from './icons.js';
import { LOOT_ICONS } from './loot.js';

const RARITY = { comun: 'Común', raro: 'Raro', epico: 'Épico', legendario: 'Legendario' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const real = (h) => h && h !== '#';
const link = (u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`;
const btn = (label, href, cls = '') => (real(href) ? `<a class="pbtn ${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>` : `<span class="pbtn off" title="Todavía no disponible">${esc(label)}</span>`);

// dónde se ha usado algo: un botón por trabajo, del color del trabajo (lo que no tiene ficha, solo texto)
const usedHTML = (list) => `<div class="used">${list.map((u) => (u.key ? `<button type="button" data-open="${u.key}" style="--c:${u.color}">${esc(u.name)}</button>` : `<span>${esc(u.name)}</span>`)).join('')}</div>`;

export function createPanels(cv) {
  const panel = document.getElementById('panel');
  const body = panel.querySelector('.pw-body');
  const titleEl = panel.querySelector('.pw-title');
  let cleanup = null;

  const content = (key) => {
    const [type, arg] = key.split(':');
    if (type === 'project') {
      const p = cv.projects.find((x) => x.id === arg);
      return {
        title: `${p.name.toLowerCase().replace(/\s+/g, '_')}.exe`,
        wide: true,
        // aviso bien visible: esto es una demo hecha para la web, el proyecto de verdad es mejor
        html: `
          <div class="pj-demo-bar"><b>DEMO WEB</b><span>Recreación reducida hecha para esta web. <strong>El proyecto de verdad es más completo y está mejor.</strong></span></div>
          <div class="pj-demo" data-demo="${p.demo}"></div>
          <p class="pj-real">${p.real ? `<b>Lo que no tiene la demo:</b> ${esc(p.real)}` : ''}<span>↑ ${esc(p.hint ?? 'Pruébala.')}</span></p>
          <div class="pj-info">
            <div class="pj-head"><h2 style="--c:${p.color}">${esc(p.name)}</h2><p>${esc(p.course)} · ${p.year}</p>${p.title ? `<p class="pj-title">${esc(p.title)}</p>` : ''}</div>
            <p class="pj-what">${esc(p.what)}</p>
            <div class="pj-rows">
              <div><b>Mi parte</b><p>${esc(p.mine)}</p></div>
              <div><b>Aprendí</b><p>${esc(p.learned)}</p></div>
            </div>
            <ul class="tags">${p.tech.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            ${p.repo ? btn('Ver el repositorio en GitHub', p.repo) : '<span class="pbtn off">Repositorio privado</span>'}
          </div>`,
        demo: p.demo,
      };
    }
    if (type === 'work') {
      const w = findWork(key, cv);
      if (!w) return { title: '', html: '' };
      return {
        title: w.file,
        wide: !!w.demo,
        html: `
          ${w.demo ? `<div class="pj-demo-bar"><b>${esc(w.bar)}</b><span>${esc(w.real)}</span></div>
          <div class="pj-demo" data-demo="${w.demo}"></div>
          <p class="pj-real"><span>↑ ${esc(w.hint)}</span></p>` : ''}
          <div class="pj-info">
            <div class="pj-head"><h2${w.code ? ' class="plain"' : ''} style="--c:${w.color}">${esc(w.name)}</h2><p>${esc(w.course)} · ${w.year}</p><p class="pj-title">${esc(w.title)}</p></div>
            <p class="pj-what">${esc(w.what)}</p>
            ${w.facts ? `<dl class="wk-facts">${w.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
            <div class="pj-rows">${w.rows.map(([k, v]) => `<div><b>${esc(k)}</b>${Array.isArray(v) ? `<ul>${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(v)}</p>`}</div>`).join('')}</div>
            <ul class="tags">${w.tech.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            <div class="prow">${w.live ? btn('Probar la app entera', w.live) : ''}${w.repo ? btn('Ver el repositorio en GitHub', w.repo) : `<span class="pbtn off">${esc(w.noRepo)}</span>`}</div>
          </div>`,
        demo: w.demo,
      };
    }
    if (type === 'skills') {
      // lo que importa es dónde se ha usado cada cosa; el nivel queda en una rayita bajo el nombre
      const groups = ['Lenguajes', 'Herramientas', 'Base académica y entornos'];
      return {
        title: 'hoja_de_personaje.txt',
        html: `<div class="sheet-head"><h2>${esc(cv.name)}</h2><p>${esc(cv.stats.clase)} · nivel ${cv.stats.nivel}</p><div class="xp"><i style="width:${cv.stats.xp * 100}%"></i></div><small>XP hasta el siguiente nivel: unas prácticas</small></div>
          <p class="sk-hint">Cada cosa, con el trabajo donde la he usado. Pincha y te lo enseño.</p>
          ${groups.map((g) => `<h3>${g}</h3><ul class="skill-list">${cv.skills.filter((s) => s.group === g).map((s) => `<li><div class="sk-n"><span>${esc(s.name)}</span><b role="img" aria-label="Nivel ${s.level} de 5" title="Nivel ${s.level} de 5">${'<i class="on"></i>'.repeat(s.level)}${'<i></i>'.repeat(5 - s.level)}</b></div>${usedHTML(usedIn(s, cv))}</li>`).join('')}</ul>`).join('')}`,
      };
    }
    if (type === 'edu') {
      const now = cv.path?.find((l) => l.now);
      const goal = cv.path?.find((l) => l.goal);
      return {
        title: 'formacion.txt',
        html: `<h2>Formación</h2>${cv.education.map((e) => `<div class="edu${e.done ? '' : ' now'}"><b>${esc(e.title)}</b><p>${esc(e.place)}</p><small>${esc(e.dates)}${e.note ? ` · ${esc(e.note)}` : ''}</small></div>`).join('')}
          ${now && goal ? `<p class="edu-next">Nivel actual: <b>${esc(now.name)}</b> · siguiente meta: <b>${esc(goal.name)}</b></p>` : ''}
          <div class="prow"><button type="button" class="pbtn" data-open="skills">Ver la hoja de personaje</button></div>`,
      };
    }
    if (type === 'bag') return bagPanel(cv);
    if (type === 'drawer') {
      // el cajón: lo conseguido en cada nivel y, bloqueado, lo que falta
      const list = cv.rewards ?? [];
      const got = list.filter((r) => !r.locked).length;
      return {
        title: 'cajon.sav',
        html: `<div class="chest-head"><div class="chest-ico">${LOOT_ICONS.chest}</div><div><h2>El cajón</h2><p>Lo que guardo de cada nivel superado. Lo que falta ya tiene su hueco.</p></div></div>
          <ul class="loot">${list.map((r, i) => `<li class="${r.locked ? 'locked' : 'got'}" style="--i:${i}"><span class="loot-ico">${LOOT_ICONS[r.kind] ?? LOOT_ICONS.cert}${r.locked ? `<i>${LOOT_ICONS.lock}</i>` : ''}</span><div><b>${esc(r.name)}</b><p>${esc(r.note)}</p></div><small>${r.locked ? `¿${esc(r.year ?? '')}?` : esc(r.year ?? '')}</small></li>`).join('')}</ul>
          <p class="loot-sum"><b>${got}</b> de ${list.length} conseguidos · lo que falta, bloqueado</p>
          <div class="prow"><button type="button" class="pbtn" data-open="contact">Ofrecerme unas prácticas</button><button type="button" class="pbtn alt" data-open="edu">Ver el mapa de niveles</button></div>`,
      };
    }
    if (type === 'langs') {
      return {
        title: 'opciones.cfg',
        html: `<h2>Idiomas</h2><ul class="lang-list">${cv.languages.map((l) => `<li><b>${esc(l.name)}</b><span>${esc(l.level)}</span><i>${'<em class="on"></em>'.repeat(l.bar ?? 0)}${'<em></em>'.repeat(5 - (l.bar ?? 0))}</i></li>`).join('')}</ul>`,
      };
    }
    if (type === 'likes') {
      const l = arg && cv.likes.find((x) => x.id === arg);
      const others = cv.likes.filter((x) => x !== l);
      const more = `<h3>${l ? 'Más cosas que me gustan' : 'Pincha una'}</h3><ul class="like-more">${others.map((x) => `<li><button type="button" data-open="likes:${x.id}">${ICONS[x.id] ?? ICONS.star}<span>${esc(x.name)}</span></button></li>`).join('')}</ul>`;
      if (!l) return { title: 'fuera_de_clase.txt', html: `<h2>Fuera de clase</h2><p>Lo que hago cuando no estoy programando para clase (y a veces mientras).</p>${more}` };
      const files = { games: 'partidas.sav', sports: 'deporte.txt', tech: 'intereses.txt', music: 'playlist.m3u', dragonball: 'dragon_ball.txt', cubes: 'cubos.txt', pets: 'mascotas.txt' };
      let extra = '';
      if (l.id === 'games') extra = `<ol class="saves">${(l.list ?? []).map((t, i) => `<li><span>Ranura ${i + 1}</span><b>${esc(t)}</b></li>`).join('')}</ol>`;
      else if (l.id === 'music') {
        // la que suena en el cuarto (el ecualizador solo se mueve si de verdad está sonando)
        const s = cv.song;
        extra = `<div class="player"><div class="eq" aria-hidden="true">${'<i></i>'.repeat(7)}</div><div class="np">${s ? `<small>la que suena en el cuarto</small><b>${esc(s.title)}</b><span>${esc(s.artist)} · ${esc(s.album)}</span><button type="button" class="pbtn mu-toggle" data-music><span class="when-off">▶ Ponla de fondo</span><span class="when-on">■ Quitar la música</span></button>` : ''}</div></div>${l.list?.length ? `<ul class="tags">${l.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
      }
      // lo que lo respalda (los trabajos de cada tema) o, si no, la lista tal cual
      else if (l.proof) extra = `<ul class="skill-list">${l.proof.map(([k, keys]) => `<li><div class="sk-n"><span>${esc(k)}</span></div>${usedHTML(usedIn({ used: keys }, cv))}</li>`).join('')}</ul>`;
      else if (l.list?.length) extra = `<ul class="tags">${l.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
      if (l.id === 'games') {
        let best = 0;
        try {
          best = +localStorage.getItem('restory-osu-combo') || 0;
        } catch {
          /* sin almacenamiento */
        }
        const phone = window.innerWidth < 760;
        extra += `<p class="pj-real"><span>${phone ? '↑ La tele es tuya: toca cada carril' : '← La tele es tuya: pulsa <kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> (o toca el carril)'} cuando la nota llegue a la línea.${best ? ` Tu mejor combo: ${best}.` : ''}</span></p>`;
      }
      if (l.id === 'sports') {
        let best = 0;
        try {
          best = +localStorage.getItem('restory-toques') || 0;
        } catch {
          /* sin almacenamiento */
        }
        extra += `<p class="pj-real"><span>${window.innerWidth < 760 ? '↑' : '←'} Toca el balón de la pista y dale toques, que no caiga.${best ? ` Tu récord: ${best}.` : ''}</span></p>`;
      }
      return {
        title: files[l.id] ?? `${l.id}.txt`,
        html: `<div class="like-head">${ICONS[l.id] ?? ICONS.star}<h2>${esc(l.name)}</h2></div><p>${esc(l.note)}</p>${extra}${more}`,
      };
    }
    if (type === 'achievements') {
      // un segmento por logro (también el oculto): la cuenta y la barra siempre coinciden
      const list = cv.achievements ?? [];
      const total = list.length + 1;
      return {
        title: 'logros.sav',
        html: `<h2>Logros</h2>
          <div class="ach-prog"><p><b>${list.length}</b> de ${total} desbloqueados</p><span class="pips" aria-hidden="true">${'<i class="on"></i>'.repeat(list.length)}<i></i></span></div>
          <ul class="ach">${list.map((a) => `<li>${ICONS[a.icon] ?? ICONS.star}<div><b>${esc(a.title)}</b><p>${esc(a.detail)}</p></div><small>${esc(a.year ?? '')}</small></li>`).join('')}
          <li class="locked">${ICONS.lock}<div><b>Logro oculto</b><p>Se desbloquea con unas prácticas en un equipo de verdad.</p></div><small>¿?</small></li></ul>
          <div class="prow"><button type="button" class="pbtn" data-open="contact">Ayúdame a desbloquearlo</button></div>`,
      };
    }
    if (type === 'about') {
      return {
        title: 'sobre_mi.txt',
        html: `<div class="about"><div><h2>Hola, soy ${esc(cv.short)}</h2>${cv.about.map((p) => `<p>${esc(p)}</p>`).join('')}<p class="muted">${esc(cv.school)} · ${esc(cv.uniFull ?? cv.uni)}</p></div></div>
          <div class="prow">${btn('GitHub', cv.github)}<a class="pbtn" href="mailto:${esc(cv.email)}">Escríbeme</a></div>`,
      };
    }
    if (type === 'contact') {
      const rows = [
        ['email', `<a href="mailto:${esc(cv.email)}">${esc(cv.email)}</a>`],
        cv.phone ? ['teléfono', `<a href="tel:${esc(cv.phone.replace(/\s+/g, ''))}">${esc(cv.phone)}</a>`] : null,
        ['github', link(cv.github)],
        ['linkedin', real(cv.linkedin) ? link(cv.linkedin) : '<em>pronto</em>'],
        ...(cv.social ?? []).filter((x) => real(x.url)).map((x) => [x.name.toLowerCase(), link(x.url)]),
      ].filter(Boolean);
      return {
        title: 'contacto.txt',
        html: `<h2>Contacto</h2><p>${esc(cv.available?.text ?? '')}</p><ul class="contact">${rows.map(([k, v]) => `<li><span>${esc(k)}</span>${v}</li>`).join('')}</ul>
          <div class="prow">${real(cv.cvPdf) ? `<a class="pbtn" href="${esc(cv.cvPdf)}" download>⬇ CV en PDF</a>` : ''}<a class="pbtn" href="mailto:${esc(cv.email)}">✉ Escribir</a></div>`,
      };
    }
    if (type === 'cv') {
      return {
        title: 'cv.pdf',
        html: `<h2>Mi CV</h2>${real(cv.cvPdf) ? `<p>La versión clásica, para imprimir o adjuntar.</p><a class="pbtn" href="${esc(cv.cvPdf)}" download>⬇ Descargar PDF</a>` : '<p>El PDF está en camino. Mientras tanto, todo el CV está en el monitor de la mesa.</p><button type="button" class="pbtn" data-open="text">Ver el CV en texto</button>'}`,
      };
    }
    if (type === 'next') return { title: 'proximo_proyecto.zip', html: '<h2>Próximo proyecto</h2><p>Esta caja está esperando lo siguiente que haga. Si tienes una idea o unas prácticas en las que encaje, ya sabes dónde escribir.</p>' };
    return { title: '', html: '' };
  };

  // los botones que abren otra ficha (también los que aparecen después, como en la mochila)
  let onOpenCb = null;
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b) onOpenCb?.(b.dataset.open);
  });

  return {
    open(key, onOpen) {
      const c = content(key);
      titleEl.textContent = c.title;
      body.innerHTML = c.html;
      panel.classList.toggle('wide', !!c.wide);
      panel.classList.add('on');
      panel.setAttribute('aria-hidden', 'false');
      body.scrollTop = 0;
      cleanup?.();
      cleanup = null;
      onOpenCb = onOpen;
      if (c.demo) cleanup = (DEMOS[c.demo] ?? WORK_DEMOS[c.demo])(body.querySelector('.pj-demo'));
      c.setup?.(body);
      panel.querySelector('.pw-x').focus({ preventScroll: true });
    },
    close() {
      // el foco no se queda dentro de lo que se esconde (el navegador avisa y un lector de pantalla se pierde)
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      panel.classList.remove('on');
      panel.setAttribute('aria-hidden', 'true');
      cleanup?.();
      cleanup = null;
    },
    get isOpen() {
      return panel.classList.contains('on');
    },
  };
}

// La mochila: la carrera como inventario de RPG. Una fila por curso del mapa de niveles (lo hecho,
// lo que estoy cursando y, con candado, lo que falta) y otra con el equipo. Al pasar el ratón por
// un objeto se ve su ficha; al pincharlo (o con el teclado) se queda fija.
function bagPanel(cv) {
  const bag = cv.bag ?? [];
  const COLS = 5;
  const levels = (cv.path ?? []).filter((l) => /^\d/.test(l.name));
  const nowIdx = levels.findIndex((l) => l.now);
  let total = 0;
  const slot = (it) => `<button type="button" class="inv-slot r-${esc(it.rarity)}" data-k="${bag.indexOf(it)}" aria-label="${esc(it.name)}">${LOOT_ICONS[it.icon] ?? LOOT_ICONS.lock}</button>`;
  const row = (label, list, filler, cls, title) => {
    const n = Math.max(COLS, Math.ceil(list.length / COLS) * COLS);
    total += n;
    return `<div class="inv-row ${cls}"><span class="inv-lbl" title="${esc(title)}">${esc(label)}</span><div class="inv-grid">${list.map(slot).join('')}${filler(n - list.length)}</div></div>`;
  };
  const empty = (k) => '<span class="inv-slot empty" aria-hidden="true"></span>'.repeat(k);
  const wip = (k) => '<span class="inv-slot wip" title="En curso" aria-hidden="true"><i></i><i></i><i></i></span>'.repeat(k);
  const locked = (lv) => (k) => `<button type="button" class="inv-slot locked" data-lock="${esc(lv)}" aria-label="Hueco bloqueado hasta ${esc(lv)}">${LOOT_ICONS.lock}</button>`.repeat(k);
  const rows = levels.map((l, i) => {
    const list = bag.filter((it) => it.course === parseInt(l.name, 10));
    if (nowIdx < 0 || i < nowIdx) return row(l.name, list, empty, 'done', `${l.name} curso`);
    if (i === nowIdx) return row(l.name, list, wip, 'now', `${l.name} curso (ahora)`);
    return row(l.name, list, locked(l.name), 'next', `${l.name} curso`);
  });
  const gear = bag.filter((it) => !it.course);
  if (gear.length) rows.push(row('Eq.', gear, empty, 'gear', 'Equipo'));
  const card = (it) => `<div class="inv-ico">${LOOT_ICONS[it.icon] ?? ''}</div><div class="inv-txt"><b>${esc(it.name)}</b><small>${esc(it.subject ?? '')}${it.course ? ` · ${it.course}.º` : ''} · <span>${RARITY[it.rarity] ?? ''}</span></small><em>${esc(it.stat ?? '')}</em><p>${esc(it.note ?? '')}</p>${it.open ? `<button type="button" class="inv-go" data-open="${esc(it.open)}">${esc(it.openLabel ?? 'Ver más')} ›</button>` : ''}</div>`;
  const lockCard = (lv) => `<div class="inv-ico">${LOOT_ICONS.lock}</div><div class="inv-txt"><b>Hueco bloqueado</b><small>${esc(lv)} curso · <span>¿?</span></small><em>Se desbloquea en ${esc(lv)}</em><p>Aquí irá lo que aprenda el curso que viene.</p></div>`;
  const featured = Math.max(0, bag.findIndex((it) => it.rarity === 'legendario' && it.open));
  const f = bag[featured];
  const kg = (bag.length * 0.45).toFixed(1).replace('.', ',');
  return {
    title: 'mochila.inv',
    html: `<div class="inv-head"><h2>Mochila</h2><span>${bag.length}/${total} huecos</span></div>
      <p class="inv-sub">La carrera en objetos: cada asignatura es algo que llevo encima. Pasa el ratón por uno (o tócalo).</p>
      <div class="inv">${rows.join('')}</div>
      ${f ? `<div class="inv-card r-${esc(f.rarity)}" aria-live="polite">${card(f)}</div>` : ''}
      <p class="inv-foot"><span>Peso: ${kg} kg (casi todo apuntes)</span><span class="inv-key">${Object.entries(RARITY).map(([k, v]) => `<i class="r-${k}"></i>${v}`).join('')}</span></p>`,
    setup(root) {
      const cardEl = root.querySelector('.inv-card');
      const grid = root.querySelector('.inv');
      const slots = [...root.querySelectorAll('button.inv-slot')];
      if (!cardEl || !slots.length) return;
      let pinned = slots.find((s) => s.dataset.k === String(featured)) ?? slots[0];
      const show = (s) => {
        slots.forEach((x) => x.classList.toggle('on', x === s));
        const it = s.dataset.k !== undefined ? bag[+s.dataset.k] : null;
        cardEl.className = `inv-card r-${it ? it.rarity : 'locked'}`;
        cardEl.innerHTML = it ? card(it) : lockCard(s.dataset.lock);
      };
      for (const s of slots) {
        s.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'mouse') show(s);
        });
        s.addEventListener('focus', () => {
          pinned = s;
          show(s);
        });
        s.addEventListener('click', () => {
          pinned = s;
          show(s);
        });
      }
      grid.addEventListener('pointerleave', () => show(pinned));
      show(pinned);
    },
  };
}
