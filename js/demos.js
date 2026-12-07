// Mini demos de cada proyecto. Imitan la interfaz real (sacada de los repos y de capturas) y se pueden usar.
// Cada demo recibe un contenedor y devuelve una función para limpiarse al cerrar.
import { petSVG, CAT_COATS, DOG_COATS } from './pets.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ═════════════ IPOkemon (UWP: NavigationView + Pokédex + Visor + Combate) ═════════════
const ICON = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  library: '<svg viewBox="0 0 24 24"><path d="M4 3v18M9 3v18M14 4l5 16" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  apps: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
};
const TYPES = [
  ['Fuego', '#88FF0000', '#F08030'], ['Agua', '#8800A0FF', '#6890F0'], ['Planta', '#8800FF00', '#78C850'], ['Psíquico', '#88F85888', '#F85888'],
  ['Volador', '#88A890F0', '#A890F0'], ['Normal', '#88A8A878', '#A8A878'], ['Lucha', '#88C03028', '#C03028'], ['Veneno', '#88A040A0', '#A040A0'],
  ['Tierra', '#88E0C068', '#E0C068'], ['Roca', '#88B8A038', '#B8A038'], ['Bicho', '#88A8B820', '#A8B820'], ['Fantasma', '#88705898', '#705898'],
  ['Hielo', '#8898D8D8', '#98D8D8'], ['Dragón', '#887038F8', '#7038F8'], ['Siniestro', '#88705848', '#705848'], ['Acero', '#88B8B8D0', '#B8B8D0'],
  ['Hada', '#88EE99AC', '#EE99AC'], ['Eléctrico', '#88F8D030', '#F8D030'],
];
const argb = (h) => `rgba(${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${parseInt(h.slice(7, 9), 16)},${parseInt(h.slice(1, 3), 16) / 255})`;
const POKEBALL = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#222" stroke-width="2.5"/><path d="M2 20a18 18 0 0 1 36 0z" fill="#e3350d" stroke="#222" stroke-width="2.5"/><circle cx="20" cy="20" r="5.5" fill="#fff" stroke="#222" stroke-width="2.5"/></svg>';

function ipokemon(root) {
  root.innerHTML = `
    <div class="uwp">
      <aside class="uwp-nav">
        <button class="uwp-ham" type="button" aria-label="Menú">☰</button>
        <button type="button" data-p="home" class="on">${ICON.home}<span>Inicio</span></button>
        <button type="button" data-p="dex">${ICON.library}<span>Pokedex</span></button>
        <button type="button" data-p="fight">${ICON.apps}<span>Combate</span></button>
        <button type="button" data-p="about">${ICON.help}<span>Acerca De</span></button>
      </aside>
      <main class="uwp-frame"></main>
    </div>`;
  const frame = root.querySelector('.uwp-frame');
  let timers = [];
  const clear = () => { timers.forEach(clearInterval); timers.forEach(clearTimeout); timers = []; };
  const pages = {
    home() {
      frame.innerHTML = '<div class="uwp-home"><img class="cp-art idle" src="assets/computerror.svg" alt="Computerror"></div>';
    },
    dex() {
      frame.innerHTML = `
        <div class="dex">
          <div class="dex-head"><span class="dex-ball">${POKEBALL}</span><span class="dex-badge">POKÉDEX</span><input class="dex-search" placeholder="Buscar Pokémon..." aria-label="Buscar Pokémon"></div>
          <div class="dex-types">${TYPES.map(([n, bg, br]) => `<button type="button" style="background:${argb(bg)};border-color:${br}">${n}</button>`).join('')}</div>
          <div class="dex-grid">
            <button type="button" class="dex-card" data-name="computerror" data-type="fantasma eléctrico"><img src="assets/computerror.svg" alt=""><span>Computerror</span></button>
            <div class="dex-card mystery" data-name="torchic" data-type="fuego"><b>?</b><span>de un compañero</span></div>
            <div class="dex-card mystery" data-name="ditto" data-type="normal"><b>?</b><span>de un compañero</span></div>
          </div>
        </div>`;
      const filter = (txt, type) => frame.querySelectorAll('.dex-card').forEach((c) => {
        const ok = (!txt || c.dataset.name.includes(txt)) && (!type || c.dataset.type.includes(type));
        c.style.display = ok ? '' : 'none';
      });
      let type = '';
      frame.querySelector('.dex-search').addEventListener('input', (e) => filter(e.target.value.toLowerCase().trim(), type));
      frame.querySelectorAll('.dex-types button').forEach((b) => b.addEventListener('click', () => {
        type = type === b.textContent.toLowerCase() ? '' : b.textContent.toLowerCase();
        frame.querySelectorAll('.dex-types button').forEach((x) => x.classList.toggle('sel', x === b && !!type));
        filter(frame.querySelector('.dex-search').value.toLowerCase().trim(), type);
      }));
      frame.querySelector('.dex-card[data-name="computerror"]').addEventListener('click', pages.visor);
    },
    visor() {
      frame.innerHTML = `
        <div class="visor">
          <h3>Computerror</h3>
          <div class="visor-grid">
            <div class="visor-art"><label class="visor-anim">Animación <input type="checkbox" checked></label><img class="cp-art idle" src="assets/computerror.svg" alt="Computerror"></div>
            <div class="visor-info">
              <p class="visor-t">Información</p>
              <div class="visor-box">
                <p><span>Categoría:</span> <b>Pokemon Ordenador Fantasma</b></p>
                <p><span>Tipo:</span></p>
                <div class="visor-types"><i style="background:#705898">Fantasma</i><i style="background:#F8D030;color:#3a3000">Eléctrico</i></div>
                <p><span>Altura:</span> <b>1,6 m</b></p>
                <p><span>Peso:</span> <b>80 kg</b></p>
                <p><span>Evolución:</span> <b>PhantomServer</b></p>
              </div>
            </div>
          </div>
          <div class="visor-desc"><b>Descripción:</b><p>Un antiguo ordenador poseído por espíritus digitales.</p></div>
        </div>`;
      const img = frame.querySelector('.cp-art');
      frame.querySelector('.visor-anim input').addEventListener('change', (e) => img.classList.toggle('idle', e.target.checked));
    },
    fight() {
      frame.innerHTML = `
        <div class="fight">
          <div class="f-side f-foe"><div class="f-bars"><b>Antivirus</b><div class="bar hp"><i style="width:100%"></i></div></div><div class="f-foe-art"><svg viewBox="0 0 80 90"><path d="M40 4 74 16v28c0 22-15 36-34 42C21 80 6 66 6 44V16z" fill="#3fb6ff" stroke="#0d3d66" stroke-width="4"/><path d="M40 14 64 23v21c0 15-10 26-24 31-14-5-24-16-24-31V23z" fill="#bfe9ff"/><circle cx="30" cy="42" r="5" fill="#0d3d66"/><circle cx="50" cy="42" r="5" fill="#0d3d66"/><path d="M30 56q10 7 20 0" fill="none" stroke="#0d3d66" stroke-width="4" stroke-linecap="round"/></svg></div></div>
          <div class="f-side f-me"><img class="cp-art idle" src="assets/computerror.svg" alt="Computerror"><div class="f-bars"><b>Computerror</b><div class="bar hp"><i style="width:100%"></i></div><div class="bar en"><i style="width:100%"></i></div></div></div>
          <p class="f-log">¡Un Antivirus salvaje apareció!</p>
          <div class="f-moves">
            <button type="button" data-m="weak">Arañazo flojo</button>
            <button type="button" data-m="strong">Rayo de luz</button>
            <button type="button" data-m="shield">Protección</button>
            <button type="button" data-m="rest">Descanso</button>
          </div>
        </div>`;
      const st = { foe: 100, hp: 100, en: 100, shield: false, over: false };
      const $ = (s) => frame.querySelector(s);
      const art = $('.f-me .cp-art');
      const foe = $('.f-foe-art');
      const sync = () => {
        $('.f-foe .hp i').style.width = `${st.foe}%`;
        $('.f-me .hp i').style.width = `${st.hp}%`;
        $('.f-me .en i').style.width = `${st.en}%`;
      };
      const fx = (el, cls, ms = 600) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); timers.push(setTimeout(() => el.classList.remove(cls), ms)); };
      const log = (t) => ($('.f-log').textContent = t);
      const foeTurn = () => {
        if (st.over) return;
        timers.push(setTimeout(() => {
          const dmg = st.shield ? 4 : 14;
          st.hp = Math.max(0, st.hp - dmg);
          fx(art, 'hurt');
          log(st.shield ? 'El Antivirus ataca… ¡pero el escudo lo para!' : 'El Antivirus escanea a Computerror. ¡Le duele!');
          st.shield = false;
          art.classList.remove('shield');
          sync();
          if (st.hp <= 0) { st.over = true; log('Computerror se ha quedado sin batería…'); }
        }, 900));
      };
      $('.f-moves').addEventListener('click', (e) => {
        const m = e.target.closest('button')?.dataset.m;
        if (!m || st.over) return;
        if (m === 'weak') { st.foe = Math.max(0, st.foe - 12); st.en = Math.max(0, st.en - 5); fx(art, 'lunge'); fx(foe, 'hit'); log('¡Computerror usa Arañazo flojo!'); }
        if (m === 'strong') {
          if (st.en < 30) { log('No hay energía suficiente. Prueba Descanso.'); return; }
          st.foe = Math.max(0, st.foe - 32); st.en -= 30; fx(art, 'zap', 900); fx(foe, 'hit'); log('¡Rayo de luz! Es muy eficaz.');
        }
        if (m === 'shield') { st.shield = true; art.classList.add('shield'); log('Computerror levanta su escudo antivirus.'); }
        if (m === 'rest') { st.en = Math.min(100, st.en + 35); st.hp = Math.min(100, st.hp + 10); fx(art, 'heal', 900); log('Computerror se enchufa y recupera energía.'); }
        sync();
        if (st.foe <= 0) { st.over = true; fx(foe, 'faint', 1200); log('¡El Antivirus se ha desinstalado! Computerror gana.'); return; }
        foeTurn();
      });
    },
    about() {
      frame.innerHTML = '<div class="uwp-about"><h3>Acerca De</h3><p>IPOkemon · Interacción Persona-Ordenador (2025-26).</p><p>App UWP en C# y XAML. Cada miembro del equipo diseñó y animó su propio Pokémon; este es Computerror, de Darío.</p><p class="muted">Esta demo es una recreación en web de la app original.</p></div>';
    },
  };
  const nav = root.querySelector('.uwp-nav');
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (b) {
      clear();
      nav.querySelectorAll('[data-p]').forEach((x) => x.classList.toggle('on', x === b));
      pages[b.dataset.p]();
    } else if (e.target.closest('.uwp-ham')) root.querySelector('.uwp').classList.toggle('compact');
  });
  pages.home();
  return clear;
}

// ═════════════ TPV Orders (TPV de restaurante) ═════════════
const MENU = {
  Entrantes: [['Bruschetta', 'Pan, tomate, albahaca', 6.5, ['Gluten'], '#d98a3a'], ['Croquetas', 'Jamón ibérico, 8 uds', 7.0, ['Gluten', 'Lácteos'], '#c98a4a']],
  Primeros: [['Ensalada César', 'Lechuga, pollo, queso, croutons', 9.5, ['Gluten', 'Lácteos'], '#8fbf5a'], ['Tortilla de Patatas', 'Huevo, patata, cebolla', 8.0, ['Huevo'], '#e2b04a'], ['Paella', 'Arroz, marisco, verduras', 14.0, ['Marisco'], '#d9773a'], ['Salmón a la plancha', 'Salmón, limón, hierbas', 13.5, ['Pescado'], '#e07a5f']],
  Segundos: [['Entrecot', 'Ternera, patatas', 18.0, [], '#8a4a3a'], ['Merluza en salsa', 'Merluza, almejas', 15.5, ['Pescado'], '#d9cfa8']],
  Postres: [['Tarta de queso', 'Casera', 5.5, ['Lácteos'], '#f2d38a'], ['Flan', 'Con nata', 4.0, ['Huevo', 'Lácteos'], '#d9a45a']],
  Bebidas: [['Agua', '50 cl', 1.5, [], '#9fd3e6'], ['Refresco', '33 cl', 2.2, [], '#c94a4a']],
};
const eur = (n) => `${n.toFixed(2).replace('.', ',')} €`;
function tpv(root) {
  root.innerHTML = `
    <div class="tvp">
      <header class="tvp-top"><b class="tvp-logo">✕ TPV Orders</b><span class="tvp-sp"></span><button type="button">Ayuda</button><button type="button" class="tvp-new">+ Nuevo pedido</button><span class="tvp-user">María Pérez · Último acceso hoy</span></header>
      <aside class="tvp-rail"><button type="button" data-v="orders">Pedidos</button><button type="button" data-v="menu" class="on">Productos</button><button type="button" data-v="menu">Clientes</button></aside>
      <main class="tvp-main"></main>
      <aside class="tvp-order"><b>Pedido Actual</b><div class="tvp-type"><button type="button" class="on">En local</button><button type="button">Teléfono</button></div><ul class="tvp-lines"></ul><p class="tvp-total"><span>Total</span><b>0,00 €</b></p><div class="tvp-pay"><button type="button" class="on">Tarjeta</button><button type="button">Efectivo</button><button type="button">QR</button></div><div class="tvp-cta"><button type="button" class="tvp-clear">Limpiar</button><button type="button" class="tvp-charge">✓ Cobrar</button></div></aside>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const order = new Map();
  const orders = [{ id: 1028, who: 'Laura Gómez', items: '1x Tortilla, 2x Agua', total: 11.0, col: 0 }, { id: 1023, who: 'Ana López', items: '1x Paella, 1x Caprese', total: 21.0, col: 1 }];
  let cat = 'Primeros';
  let nextId = 1031;
  let timers = [];
  const renderOrder = () => {
    let total = 0;
    $('.tvp-lines').innerHTML = [...order.values()].map((l) => { total += l.p * l.q; return `<li><span>${esc(l.n)}</span><i>x${l.q}</i><b>${eur(l.p * l.q)}</b><button type="button" data-rm="${esc(l.n)}">×</button></li>`; }).join('') || '<li class="empty">Pulsa un plato para añadirlo</li>';
    $('.tvp-total b').textContent = eur(total);
    return total;
  };
  const menu = () => {
    $('.tvp-main').innerHTML = `
      <input class="tvp-search" placeholder="Buscar platos..." aria-label="Buscar platos">
      <div class="tvp-cats">${Object.keys(MENU).map((c) => `<button type="button" class="${c === cat ? 'on' : ''}">${c}</button>`).join('')}</div>
      <p class="tvp-h">${cat} · Detalle</p>
      <div class="tvp-dishes">${MENU[cat].map(([n, d, p, tags, col]) => `<button type="button" class="tvp-dish" data-n="${esc(n)}"><i style="--c:${col}"></i><span><b>${esc(n)}</b><small>${esc(d)}</small><em>${tags.map((t) => `<u>${t}</u>`).join('')}</em></span><strong>${eur(p)}</strong></button>`).join('')}</div>`;
  };
  const board = () => {
    const cols = ['Pendientes de pago', 'En elaboración', 'Listos'];
    $('.tvp-main').innerHTML = `<p class="tvp-h">Pedidos · Gestión</p><div class="tvp-board">${cols.map((c, i) => `<div class="tvp-col"><b>${c} <i>${orders.filter((o) => o.col === i).length}</i></b>${orders.filter((o) => o.col === i).map((o) => `<div class="tvp-card${o.fresh ? ' fresh' : ''}"><b>#${o.id} · ${esc(o.who)}</b><span>${eur(o.total)}</span><small>${esc(o.items)}</small></div>`).join('')}</div>`).join('')}</div>`;
  };
  const view = (v) => {
    root.querySelectorAll('.tvp-rail button').forEach((b, i) => b.classList.toggle('on', (v === 'orders' && i === 0) || (v === 'menu' && i === 1)));
    (v === 'orders' ? board : menu)();
  };
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.closest('.tvp-cats')) { cat = t.textContent; menu(); }
    else if (t.classList.contains('tvp-dish')) {
      const [n, , p] = MENU[cat].find((x) => x[0] === t.dataset.n);
      const l = order.get(n) ?? { n, p, q: 0 };
      l.q++;
      order.set(n, l);
      renderOrder();
      t.classList.remove('added'); void t.offsetWidth; t.classList.add('added');
    } else if (t.dataset.rm) { order.delete(t.dataset.rm); renderOrder(); }
    else if (t.classList.contains('tvp-clear')) { order.clear(); renderOrder(); }
    else if (t.classList.contains('tvp-charge')) {
      const total = renderOrder();
      if (!total) return;
      const o = { id: nextId++, who: 'Mesa 4', items: [...order.values()].map((l) => `${l.q}x ${l.n}`).join(', '), total, col: 1, fresh: true };
      orders.push(o);
      order.clear();
      renderOrder();
      view('orders');
      timers.push(setTimeout(() => { o.col = 2; o.fresh = false; if (root.querySelector('.tvp-board')) board(); }, 2600));
    } else if (t.dataset.v) view(t.dataset.v);
    else if (t.closest('.tvp-type, .tvp-pay')) t.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === t));
    else if (t.classList.contains('tvp-new')) { order.clear(); renderOrder(); view('menu'); }
  });
  root.addEventListener('input', (e) => {
    if (!e.target.classList.contains('tvp-search')) return;
    const q = e.target.value.toLowerCase();
    root.querySelectorAll('.tvp-dish').forEach((d) => (d.style.display = d.dataset.n.toLowerCase().includes(q) ? '' : 'none'));
  });
  view('menu');
  renderOrder();
  return () => timers.forEach(clearTimeout);
}

// ═════════════ isi-petracker: web para protectoras y veterinarios ═════════════
// Imita la app real (sacada de la captura): registrar una mascota con una foto que analiza una IA
// y el mapa de casos con filtros por distancia y especie. Aquí el mapa es un dibujo simplificado
// (la app usa OpenStreetMap) y la "IA" es de mentira: la foto no sale del navegador.
const PT_LOGO = '<svg viewBox="0 0 32 40" aria-hidden="true"><path d="M16 39S3 24.5 3 15a13 13 0 0 1 26 0c0 9.5-13 24-13 24Z" fill="#14b8a6"/><path d="M16 39S3 24.5 3 15" fill="none" stroke="#0f766e" stroke-width="1.6" opacity=".45"/><g fill="#fff"><ellipse cx="16" cy="18.8" rx="4.9" ry="4.1"/><circle cx="10.4" cy="13.7" r="2.05"/><circle cx="14" cy="10.8" r="2.05"/><circle cx="18" cy="10.8" r="2.05"/><circle cx="21.6" cy="13.7" r="2.05"/></g></svg>';
const PT_PAW = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="15.6" rx="5" ry="4.2"/><circle cx="6.2" cy="10.2" r="2.2"/><circle cx="9.8" cy="6.8" r="2.2"/><circle cx="14.2" cy="6.8" r="2.2"/><circle cx="17.8" cy="10.2" r="2.2"/></svg>';
const PT_UP = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9a4 4 0 0 1-1 8.9"/><path d="M12 12v8M9 15l3-3 3 3"/></svg>';
const PT_PIN = '<svg viewBox="0 0 25 41" aria-hidden="true"><path d="M12.5 40.2S1 24 1 12.5a11.5 11.5 0 0 1 23 0C24 24 12.5 40.2 12.5 40.2Z" fill="#3b82f6" stroke="#1d4ed8" stroke-width="1.2"/><path d="M7.6 13.6 12.5 9l4.9 4.6v4.8H7.6Z" fill="#fff"/><path d="M11 18.4v-2.9h3v2.9" fill="#3b82f6"/></svg>';

// Geografía (lon, lat) muy simplificada: lo justo para que se reconozca
const PT_GEO = (() => {
  const NORTH = [[-8.87, 41.87], [-8.89, 42.1], [-8.72, 42.24], [-8.87, 42.4], [-8.82, 42.6], [-9.03, 42.62], [-9.07, 42.78], [-9.3, 42.92], [-9.15, 43.1], [-9.27, 43.18], [-8.95, 43.3], [-8.55, 43.32], [-8.4, 43.38], [-8.2, 43.42], [-8.3, 43.55], [-7.95, 43.72], [-7.68, 43.78], [-7.3, 43.6], [-7.03, 43.55], [-6.5, 43.57], [-5.85, 43.66], [-5.6, 43.55], [-5.1, 43.48], [-4.5, 43.4], [-3.8, 43.48], [-3.4, 43.42], [-3.0, 43.38], [-2.5, 43.38], [-1.98, 43.32]];
  const PYR = [[-1.78, 43.38], [-1.62, 43.25], [-1.38, 43.18], [-1.1, 43.02], [-0.72, 42.92], [-0.3, 42.82], [0.1, 42.72], [0.65, 42.85], [0.98, 42.78], [1.43, 42.6], [1.72, 42.5], [1.98, 42.42], [2.3, 42.42], [2.7, 42.4], [3.17, 42.43]];
  const MED = [[3.32, 42.32], [3.15, 42.15], [3.2, 41.95], [2.95, 41.78], [2.62, 41.62], [2.18, 41.38], [1.7, 41.22], [1.25, 41.11], [0.88, 40.88], [0.72, 40.7], [0.58, 40.58], [0.3, 40.3], [0.05, 40.05], [-0.08, 39.88], [-0.32, 39.5], [-0.22, 39.15], [0.02, 38.88], [0.23, 38.73], [-0.05, 38.55], [-0.48, 38.34], [-0.62, 38.1], [-0.78, 37.82], [-0.7, 37.63], [-0.98, 37.58], [-1.32, 37.55], [-1.65, 37.35], [-1.85, 37.05], [-2.12, 36.74], [-2.46, 36.83], [-2.8, 36.72], [-3.52, 36.72], [-4.1, 36.73], [-4.42, 36.71], [-4.88, 36.5], [-5.18, 36.38], [-5.35, 36.16], [-5.6, 36.01], [-5.9, 36.2], [-6.1, 36.3], [-6.29, 36.53], [-6.38, 36.8], [-6.55, 36.95], [-6.95, 37.15]];
  const PTB = [[-7.4, 37.18], [-7.48, 37.52], [-7.3, 37.85], [-7.05, 38.05], [-7.18, 38.3], [-7.02, 38.65], [-7.08, 38.9], [-7.25, 39.1], [-7.42, 39.45], [-7.52, 39.66], [-7.02, 39.68], [-6.92, 40.0], [-6.86, 40.27], [-6.8, 40.55], [-6.86, 40.8], [-6.8, 41.03], [-6.48, 41.3], [-6.2, 41.58], [-6.55, 41.68], [-6.62, 41.95], [-7.2, 41.88], [-7.6, 41.87], [-7.9, 41.92], [-8.15, 42.05], [-8.2, 42.15], [-8.6, 42.05], [-8.87, 41.87]];
  const PT_COAST = [[-8.87, 41.87], [-8.78, 41.45], [-8.67, 41.15], [-8.75, 40.64], [-8.87, 40.15], [-8.98, 39.8], [-9.07, 39.6], [-9.38, 39.36], [-9.42, 39.05], [-9.5, 38.78], [-9.2, 38.66], [-8.95, 38.48], [-8.8, 38.2], [-8.87, 37.95], [-8.8, 37.5], [-8.99, 37.02], [-8.6, 37.12], [-7.93, 37.0]];
  return {
    spain: [...NORTH, ...PYR, ...MED, ...PTB],
    others: [
      [...PT_COAST, ...PTB],
      [...PYR, [3.05, 42.6], [3.04, 43.0], [3.5, 43.28], [4.2, 43.47], [5.0, 43.35], [6.8, 43.1], [6.8, 46], [-1.4, 46], [-1.25, 44.6], [-1.35, 44.0], [-1.52, 43.5]],
      [[-7.2, 33.5], [-6.25, 35.0], [-5.92, 35.79], [-5.6, 35.83], [-5.32, 35.9], [-5.28, 35.6], [-4.6, 35.2], [-3.93, 35.25], [-3.0, 35.3], [-2.2, 35.1], [-1.4, 35.3], [-0.64, 35.71], [0.1, 35.9], [1.3, 36.5], [2.3, 36.6], [3.06, 36.77], [4.5, 36.9], [6.8, 36.9], [6.8, 33.5]],
    ],
    islands: [
      [[2.35, 39.58], [2.48, 39.7], [2.7, 39.88], [3.1, 39.95], [3.2, 39.8], [3.47, 39.72], [3.38, 39.55], [3.22, 39.35], [2.95, 39.35], [2.75, 39.5], [2.62, 39.55], [2.45, 39.48]],
      [[3.8, 40.0], [4.08, 40.08], [4.32, 39.88], [4.25, 39.82], [3.85, 39.93]],
      [[1.22, 38.88], [1.33, 39.08], [1.58, 39.1], [1.62, 38.98], [1.4, 38.86]],
      [[1.38, 38.72], [1.58, 38.7], [1.45, 38.65]],
      // Canarias (van en el recuadro)
      [[-13.42, 29.22], [-13.47, 29.08], [-13.78, 28.86], [-13.87, 28.85], [-13.8, 29.0], [-13.55, 29.13]],
      [[-13.83, 28.75], [-13.86, 28.5], [-14.0, 28.27], [-14.3, 28.05], [-14.5, 28.07], [-14.2, 28.25], [-14.03, 28.6]],
      [[-15.42, 28.15], [-15.7, 28.15], [-15.83, 27.92], [-15.6, 27.74], [-15.38, 27.85]],
      [[-16.12, 28.57], [-16.35, 28.55], [-16.9, 28.37], [-16.83, 28.15], [-16.65, 28.0], [-16.42, 28.15]],
      [[-17.1, 28.15], [-17.33, 28.2], [-17.35, 28.05], [-17.18, 28.02]],
      [[-17.77, 28.85], [-17.97, 28.8], [-17.88, 28.48], [-17.75, 28.6]],
      [[-17.88, 27.85], [-18.15, 27.75], [-17.97, 27.64]],
    ],
    borders: [PTB, PYR],
    // alrededores de Ciudad Real (sólo se ven al acercarse)
    river: [[-3.55, 39.11], [-3.62, 39.1], [-3.7, 39.085], [-3.8, 39.08], [-3.88, 39.09], [-3.95, 39.08], [-4.05, 39.06], [-4.15, 39.08], [-4.32, 39.05]],
    roads: [
      [[-3.927, 38.995], [-3.9, 39.05], [-3.88, 39.11], [-3.856, 39.168], [-3.85, 39.25], [-3.9, 39.4]],
      [[-3.915, 38.99], [-3.85, 39.01], [-3.817, 39.019], [-3.75, 39.03], [-3.618, 39.07], [-3.5, 39.04], [-3.373, 38.999], [-3.25, 38.98]],
      [[-3.915, 38.98], [-3.885, 38.965], [-3.8, 38.93], [-3.711, 38.888], [-3.665, 38.906]],
      [[-3.711, 38.888], [-3.55, 38.82], [-3.385, 38.762]],
      [[-3.935, 38.978], [-3.987, 38.935], [-4.04, 38.86], [-4.077, 38.728], [-4.107, 38.687], [-4.15, 38.6]],
      [[-3.939, 38.99], [-4.05, 39.01], [-4.176, 39.034], [-4.35, 39.05]],
      [[-3.4, 39.4], [-3.373, 38.999], [-3.385, 38.762], [-3.4, 38.55]],
    ],
    ronda: [[-3.927, 38.995], [-3.916, 38.991], [-3.914, 38.982], [-3.926, 38.977], [-3.938, 38.981], [-3.94, 38.99]],
    park: [[-3.929, 38.9845], [-3.9225, 38.9835], [-3.9235, 38.9795], [-3.9295, 38.9805]],
  };
})();
// [nombre, lon, lat, radio del pueblo en km, zoom mínimo para la etiqueta]
const PT_TOWNS = [
  ['Ciudad Real', -3.927, 38.986, 1.9, 1], ['Puertollano', -4.107, 38.687, 2, 1.2], ['Daimiel', -3.618, 39.07, 1.2, 1.2], ['Almagro', -3.711, 38.888, 0.9, 1.2],
  ['Malagón', -3.856, 39.168, 0.8, 1.2], ['Piedrabuena', -4.176, 39.034, 0.6, 1.2], ['Manzanares', -3.373, 38.999, 1.3, 1.2], ['Valdepeñas', -3.385, 38.762, 1.6, 1.2],
  ['Torralba de Calatrava', -3.75, 39.017, 0.5, 14], ['Carrión de Calatrava', -3.817, 39.019, 0.5, 6], ['Fernán Caballero', -3.882, 39.068, 0.4, 6],
  ['Bolaños de Calatrava', -3.665, 38.906, 0.8, 14], ['Argamasilla de Calatrava', -4.077, 38.728, 0.6, 10], ['Poblete', -3.987, 38.935, 0.35, 6], ['Miguelturra', -3.885, 38.965, 0.8, 8],
];
const PT_LABELS = [
  ...[['Madrid', -3.7, 40.42], ['Barcelona', 2.17, 41.39], ['Valencia', -0.38, 39.47], ['Sevilla', -5.98, 37.39], ['Bilbao', -2.93, 43.26], ['Zaragoza', -0.88, 41.65], ['A Coruña', -8.41, 43.36], ['Málaga', -4.42, 36.72], ['Palma', 2.65, 39.57]].map(([t, lo, la]) => ({ t, at: [lo, la], k: 'city', max: 1 })),
  { t: 'PORTUGAL', at: [-8.15, 39.75], k: 'region', max: 1 }, { t: 'FRANCIA', at: [0.4, 43.8], k: 'region', max: 1 },
  { t: 'Mar Cantábrico', at: [-5.3, 44.0], k: 'sea', max: 1 }, { t: 'Mar Mediterráneo', at: [2.3, 38.55], k: 'sea', max: 1 },
  { t: 'Canarias', at: [-15.9, 29.4], k: 'sea', max: 1 },
  ...PT_TOWNS.map(([t, lo, la, , min], i) => ({ t, at: [lo, la], k: i ? 'town' : 'town big', min })),
];
// Casos de ejemplo (nombres inventados para la demo): [nombre, especie, pelaje, estado, lon, lat, dónde, cuándo, femenino]
const PT_CASES = [
  ['Toby', 'dog', 'beagle', 'safe', -3.921, 38.989, 'Ciudad Real', 'hace 3 días'], ['Kira', 'dog', 'negro', 'lost', -3.948, 38.995, 'Ciudad Real', 'ayer', 1],
  ['Luna', 'cat', 'negro', 'lost', -3.88, 38.962, 'Miguelturra', 'hace 2 días', 1], ['Michi', 'cat', 'gris', 'safe', -3.987, 38.932, 'Poblete', 'hace 1 semana'],
  ['Nala', 'cat', 'naranja', 'safe', -3.884, 39.066, 'Fernán Caballero', 'hace 4 días', 1], ['Rocco', 'dog', 'canela', 'lost', -3.815, 39.021, 'Carrión de Calatrava', 'hoy'],
  ['Pipa', 'cat', 'gris', 'lost', -3.752, 39.016, 'Torralba de Calatrava', 'hace 5 días', 1], ['Bruno', 'dog', 'beagle', 'lost', -3.858, 39.17, 'Malagón', 'hace 2 días'],
  ['Coco', 'dog', 'canela', 'safe', -3.709, 38.889, 'Almagro', 'hace 6 días'], ['Simba', 'cat', 'naranja', 'lost', -3.616, 39.071, 'Daimiel', 'ayer'],
  ['Lola', 'dog', 'negro', 'safe', -4.105, 38.689, 'Puertollano', 'hace 2 semanas', 1], ['Max', 'dog', 'beagle', 'safe', -4.075, 38.73, 'Argamasilla de Calatrava', 'hace 3 días'],
  ['Thor', 'dog', 'negro', 'lost', -3.66, 40.44, 'Madrid', 'hoy'], ['Mia', 'cat', 'gris', 'safe', 2.15, 41.4, 'Barcelona', 'hace 4 días', 1],
  ['Zeus', 'dog', 'canela', 'safe', -0.4, 39.48, 'Valencia', 'ayer'], ['Canela', 'dog', 'canela', 'lost', -5.97, 37.4, 'Sevilla', 'hace 3 días', 1],
  ['Oreo', 'cat', 'negro', 'lost', -2.92, 43.25, 'Bilbao', 'hace 1 semana'], ['Duna', 'dog', 'beagle', 'safe', -0.89, 41.64, 'Zaragoza', 'hace 2 días', 1],
  ['Bimba', 'cat', 'naranja', 'lost', -4.43, 36.73, 'Málaga', 'ayer', 1], ['Rufo', 'dog', 'beagle', 'lost', -8.4, 43.35, 'A Coruña', 'hace 5 días'],
  ['Kiwi', 'cat', 'gris', 'safe', -1.13, 37.99, 'Murcia', 'hace 2 semanas'], ['Lucas', 'dog', 'canela', 'safe', -4.72, 41.65, 'Valladolid', 'hace 3 días'],
  ['Moka', 'cat', 'negro', 'safe', -3.6, 37.18, 'Granada', 'hace 1 semana', 1], ['Chispa', 'dog', 'negro', 'lost', -6.97, 38.88, 'Badajoz', 'hace 4 días', 1],
  ['Pelusa', 'cat', 'gris', 'lost', -2.13, 40.07, 'Cuenca', 'hoy', 1], ['Tango', 'dog', 'beagle', 'safe', 2.66, 39.58, 'Palma', 'hace 6 días'],
  ['Nube', 'cat', 'gris', 'safe', -16.27, 28.46, 'Santa Cruz de Tenerife', 'hace 1 semana', 1],
];
// lo que "ve" la IA en las fotos de ejemplo (caja en % de la foto: izquierda, arriba, ancho, alto)
const PT_SAMPLES = {
  'cat:gris': { sp: 'cat', tag: 'gato · 97 %', box: [26, 8, 66, 89], chips: ['🐱 Gato', 'Gris atigrado', 'Adulto', 'Pelo corto'] },
  'dog:beagle': { sp: 'dog', tag: 'perro · 95 %', box: [21, 12, 65, 85], chips: ['🐶 Perro', 'Tricolor', 'Tipo beagle', 'Lleva chapa'] },
  'cat:naranja': { sp: 'cat', tag: 'gato · 98 %', box: [26, 8, 66, 89], chips: ['🐱 Gato', 'Naranja', 'Joven', 'Pelo corto'] },
};
const PT_HOME = [-3.927, 38.986];
// proyección: grados → unidades del mapa (100 por grado de latitud). Canarias va en su recuadro
const ptProj = ([lon, lat]) => (lon < -12.5 ? [22 + (lon + 18.4) * 44, 790 + (29.5 - lat) * 46] : [(lon + 10.2) * 77.16, (44.4 - lat) * 100]);
const ptPath = (pts, close = true) => pts.map((p, i) => { const [x, y] = ptProj(p); return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`; }).join('') + (close ? 'Z' : '');
const ptBlob = (lon, lat, km, seed) => {
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = km * (0.78 + 0.32 * Math.abs(Math.sin(seed * 7.3 + i * 2.1)));
    pts.push([lon + (Math.cos(a) * r) / 86.3, lat + (Math.sin(a) * r) / 111]);
  }
  return ptPath(pts);
};
const ptKm = ([lo1, la1], [lo2, la2]) => {
  const r = Math.PI / 180;
  const a = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};
// el color dominante de una foto (lo único "de verdad" que analiza la demo)
function ptColorName(r, g, b) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max !== min) {
    const [R, G, B] = [r / 255, g / 255, b / 255];
    h = max === R ? ((G - B) / (max - min)) % 6 : max === G ? (B - R) / (max - min) + 2 : (R - G) / (max - min) + 4;
    h = (h * 60 + 360) % 360;
  }
  if (l < 0.2) return 'negro';
  if (l > 0.82) return 'blanco';
  if (s < 0.14) return l < 0.5 ? 'gris oscuro' : 'gris';
  if (h < 48) return l < 0.42 ? 'marrón' : 'canela';
  if (h < 70) return 'crema';
  return 'de varios colores';
}

function petraker(root) {
  const hr = new Date().getHours();
  const hello = hr >= 6 && hr < 14 ? 'Buenos días' : hr >= 14 && hr < 21 ? 'Buenas tardes' : 'Buenas noches';
  const KM = [5, 10, 20, 50, 0];
  const roads = PT_GEO.roads.map((p) => ptPath(p, false)).join('');
  root.innerHTML = `
    <div class="pt">
      <header class="pt-top">
        <span class="pt-logo">${PT_LOGO}<b>pet<em>raker</em></b></span>
        <span class="pt-sp"></span>
        <span class="pt-user"><i class="pt-ava">${PT_PAW}</i><b>huellas</b></span>
        <span class="pt-ok">✔ Cuenta verificada · Veterinario</span>
        <button type="button" class="pt-out">Cerrar sesión</button>
      </header>
      <div class="pt-body">
        <div class="pt-col">
          <section class="pt-card pt-hi"><div><b class="pt-h1">${hello}, huellas</b><p>Panel de gestión de reportes</p></div><span class="pt-chip ok">Verificado</span></section>
          <section class="pt-card pt-reg">
            <b class="pt-h">Registrar mascota</b>
            <label class="pt-drop"><input type="file" accept="image/*" hidden><span class="pt-empty">${PT_UP}<span>Arrastra o haz clic para seleccionar imagen</span></span><span class="pt-shot"></span></label>
            <div class="pt-slot"></div>
            <button type="button" class="pt-go">Analizar con IA y registrar</button>
            <p class="pt-msg" aria-live="polite"></p>
          </section>
        </div>
        <section class="pt-card pt-mapc">
          <div class="pt-maph"><b class="pt-h">Mapa de casos asociados</b><span class="pt-chip pro">Vista profesional</span></div>
          <div class="pt-map z0">
            <svg class="pt-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
              <rect class="sea" x="-4000" y="-4000" width="9000" height="9000"/>
              <path class="land other" d="${PT_GEO.others.map((p) => ptPath(p)).join('')}"/>
              <rect class="inset" x="10" y="770" width="250" height="122" rx="4"/>
              <path class="land es" d="${ptPath(PT_GEO.spain)}${PT_GEO.islands.map((p) => ptPath(p)).join('')}"/>
              <path class="border" d="${PT_GEO.borders.map((p) => ptPath(p, false)).join('')}"/>
              <g class="det">
                <path class="river" d="${ptPath(PT_GEO.river, false)}"/>
                <path class="urban" d="${PT_TOWNS.map(([, lo, la, km], i) => ptBlob(lo, la, km, i + 1)).join('')}"/>
                <path class="park" d="${ptPath(PT_GEO.park)}"/>
                <path class="road-c" d="${roads}"/>
                <path class="road" d="${roads}"/>
                <path class="ring-c" d="${ptPath(PT_GEO.ronda)}"/>
                <path class="ring" d="${ptPath(PT_GEO.ronda)}"/>
              </g>
              <circle class="radius" r="0"/>
            </svg>
            <div class="pt-layer"></div>
            <div class="pt-zoom"><button type="button" data-z="1" aria-label="Acercar">+</button><button type="button" data-z="-1" aria-label="Alejar">−</button></div>
            <small class="pt-attr">mapa simplificado para la demo · la app usa OpenStreetMap</small>
          </div>
          <div class="pt-filters">
            <div class="pt-f" data-f="km"><span>Distancia</span>${KM.map((k) => `<button type="button" data-v="${k}" class="${k ? '' : 'on'}">${k ? `${k} km` : 'Todo'}</button>`).join('')}</div>
            <div class="pt-f" data-f="sp"><span>Especie</span><button type="button" data-v="all" class="on">Todos</button><button type="button" data-v="dog" aria-label="Perros">🐶</button><button type="button" data-v="cat" aria-label="Gatos">🐱</button></div>
          </div>
          <div class="pt-legend"><span><i class="g"></i>Mascotas protegidas</span><span><i class="o"></i>Mascotas perdidas</span><span><i class="b"></i>Tu protectora</span></div>
        </section>
      </div>
      <div class="pt-toast" role="status"></div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const app = $('.pt');
  const map = $('.pt-map');
  const svg = $('.pt-svg');
  const layer = $('.pt-layer');
  const ring = svg.querySelector('.radius');
  let alive = true;
  const timers = [];
  const urls = [];
  const sleep = (ms) => new Promise((res) => timers.push(setTimeout(res, ms)));
  let toastT = 0;
  const toast = (t) => {
    const el = $('.pt-toast');
    el.textContent = t;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('on'), 2600);
    timers.push(toastT);
  };

  // ── Mapa: vista (centro en unidades del mapa y píxeles por unidad), capas y marcadores ──
  const ALL = [10, 30, 1150, 896];
  const view = { cx: 580, cy: 463, s: 0.3 };
  let W = 1;
  let H = 1;
  let minS = 0.3;
  const MAXS = 40;
  let fKm = 0;
  let fSp = 'all';
  let anim = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const px = ([x, y]) => [(x - view.cx) * view.s + W / 2, (y - view.cy) * view.s + H / 2];
  const place = (el, [x, y]) => (el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);
  const labels = PT_LABELS.map((l) => {
    const el = document.createElement('span');
    el.className = `pt-lbl ${l.k}`;
    el.textContent = l.t;
    layer.append(el);
    return { ...l, el, p: ptProj(l.at) };
  });
  const homeP = ptProj(PT_HOME);
  const home = document.createElement('i');
  home.className = 'pt-home';
  home.title = 'Tu protectora';
  home.innerHTML = PT_PIN;
  const word = (c, m, f) => (c.f ? f : m);
  const cases = [];
  function addMarker(c) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `pt-mk ${c.st}`;
    b.innerHTML = `<span>${c.sp === 'cat' ? '🐱' : '🐶'}</span>`;
    b.setAttribute('aria-label', `${c.n}: ${c.st === 'lost' ? word(c, 'perdido', 'perdida') : word(c, 'protegido', 'protegida')} en ${c.where}`);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openPop(c);
    });
    layer.append(b);
    c.el = b;
    c.p = ptProj(c.at);
    c.km = ptKm(c.at, PT_HOME);
    cases.push(c);
  }
  PT_CASES.forEach(([n, sp, coat, st, lon, lat, where, when, f]) => addMarker({ n, sp, coat, st, at: [lon, lat], where, when, f: !!f }));
  layer.append(home);
  const pool = [];
  const cluster = () => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pt-cl';
    b.innerHTML = '<b></b>';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      fitCases(b.members);
    });
    layer.append(b);
    pool.push(b);
    return b;
  };
  const pop = { el: null, c: null };

  function render() {
    svg.setAttribute('viewBox', `${view.cx - W / 2 / view.s} ${view.cy - H / 2 / view.s} ${W / view.s} ${H / view.s}`);
    map.classList.toggle('z0', view.s < 1);
    map.classList.toggle('z2', view.s > 6);
    for (const l of labels) {
      const on = view.s >= (l.min ?? 0) && view.s < (l.max ?? 1e9);
      l.el.hidden = !on;
      if (on) place(l.el, px(l.p));
    }
    place(home, px(homeP));
    // los visibles según los filtros; si se pisan en pantalla, se agrupan en una burbuja
    const vis = cases.filter((c) => !c.gone && (fSp === 'all' || c.sp === fSp) && (!fKm || c.km <= fKm)).map((c) => ({ c, q: px(c.p) }));
    const used = new Set();
    const groups = [];
    for (const a of vis) {
      if (used.has(a)) continue;
      used.add(a);
      const g = [a];
      for (const b of vis) if (!used.has(b) && Math.hypot(a.q[0] - b.q[0], a.q[1] - b.q[1]) < 24) { used.add(b); g.push(b); }
      groups.push(g);
    }
    for (const c of cases) c.el.hidden = true;
    let k = 0;
    for (const g of groups) {
      if (g.length === 1) {
        g[0].c.el.hidden = false;
        place(g[0].c.el, g[0].q);
        continue;
      }
      const el = pool[k] ?? cluster();
      k++;
      el.hidden = false;
      el.members = g.map((x) => x.c);
      el.style.setProperty('--lost', `${(g.filter((x) => x.c.st === 'lost').length / g.length) * 100}%`);
      el.firstChild.textContent = g.length;
      el.setAttribute('aria-label', `${g.length} casos: acercar`);
      place(el, [g.reduce((s, x) => s + x.q[0], 0) / g.length, g.reduce((s, x) => s + x.q[1], 0) / g.length]);
    }
    for (let i = k; i < pool.length; i++) pool[i].hidden = true;
    if (pop.c) {
      if (pop.c.el.hidden) closePop();
      else {
        const [x, y] = px(pop.c.p);
        place(pop.el, [x, y - pop.el.offsetHeight - 19]);
      }
    }
  }
  function flyTo(cx, cy, s, ms = 650) {
    cancelAnimationFrame(anim);
    s = clamp(s, minS, MAXS);
    const a = { ...view };
    const t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
    return new Promise((res) => {
      const step = (now) => {
        if (!alive) return res();
        const e = Math.min(1, (now - t0) / ms);
        const q = e < 0.5 ? 4 * e * e * e : 1 - (-2 * e + 2) ** 3 / 2;
        view.s = Math.exp(Math.log(a.s) + (Math.log(s) - Math.log(a.s)) * q);
        view.cx = a.cx + (cx - a.cx) * q;
        view.cy = a.cy + (cy - a.cy) * q;
        render();
        if (e < 1) anim = requestAnimationFrame(step);
        else res();
      };
      anim = requestAnimationFrame(step);
    });
  }
  const fitBox = (x0, y0, x1, y1, ms) => flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.min(W / Math.max(1, x1 - x0), H / Math.max(1, y1 - y0)), ms);
  const fitAll = (ms) => fitBox(...ALL, ms);
  const fitKm = (km, ms) => {
    const r = km * 0.9 * 1.22;
    return fitBox(homeP[0] - r, homeP[1] - r, homeP[0] + r, homeP[1] + r, ms);
  };
  function fitCases(list) {
    const xs = list.map((c) => c.p[0]);
    const ys = list.map((c) => c.p[1]);
    const pad = Math.max(4, (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)) * 0.18);
    fitBox(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad);
  }
  function zoomAt(mx, my, f) {
    const s = clamp(view.s * f, minS, MAXS);
    const k = view.s / s;
    flyTo(mx + (view.cx - mx) * k, my + (view.cy - my) * k, s, 260);
  }

  // ventanita de cada caso (como los popups de Leaflet)
  function openPop(c) {
    closePop();
    const el = document.createElement('div');
    el.className = 'pt-pop';
    const st = c.st === 'lost' ? word(c, 'Perdido', 'Perdida') : word(c, 'Protegido', 'Protegida');
    const sp = c.sp === 'cat' ? word(c, 'Gato', 'Gata') : word(c, 'Perro', 'Perra');
    const coat = (c.sp === 'cat' ? CAT_COATS : DOG_COATS)[c.coat]?.name ?? '';
    el.innerHTML = `
      <button type="button" class="pt-pop-x" aria-label="Cerrar">×</button>
      <div class="pt-pop-in">
        <span class="pt-pop-img">${c.photo ? `<img alt="" src="${c.photo}">` : petSVG(c.sp, c.coat)}</span>
        <div><b>${esc(c.n)}</b> <em class="pt-st ${c.st}">${st}</em><p>${sp}${coat ? ` · ${coat}` : ''}</p><p>${esc(c.where)} · ${c.when}</p></div>
      </div>
      <p class="pt-pop-d">${c.fresh ? 'Registrado ahora por huellas' : `A ${c.km < 1 ? 'menos de 1' : Math.round(c.km)} km de tu protectora`}</p>
      <button type="button" class="pt-pop-a ${c.st}">${c.st === 'lost' ? `La tengo yo: ${word(c, 'protegido', 'protegida')}` : `${word(c, 'Entregado', 'Entregada')} a su familia`}</button>`;
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('.pt-pop-x').addEventListener('click', closePop);
    el.querySelector('.pt-pop-a').addEventListener('click', () => {
      if (c.st === 'lost') {
        c.st = 'safe';
        c.el.className = 'pt-mk safe';
        toast(`${c.n} ya está a salvo en tu protectora 💚`);
        openPop(c);
      } else {
        c.gone = true;
        closePop();
        toast(`${c.n} ha vuelto a casa 🏡`);
      }
      render();
    });
    layer.append(el);
    pop.el = el;
    pop.c = c;
    render();
    // si no cabe, el mapa se aparta un poco
    const [x, y] = px(c.p);
    const top = y - el.offsetHeight - 19;
    const half = el.offsetWidth / 2;
    const dy = top < 6 ? 6 - top : 0;
    const dx = x - half < 6 ? 6 - (x - half) : x + half > W - 6 ? W - 6 - (x + half) : 0;
    if (dx || dy) flyTo(view.cx - dx / view.s, view.cy - dy / view.s, view.s, 260);
  }
  function closePop() {
    pop.el?.remove();
    pop.el = null;
    pop.c = null;
  }

  // arrastrar para moverse, doble clic para acercar, + y − como en Leaflet
  let drag = null;
  const onMap = (e) => !e.target.closest('.pt-mk, .pt-cl, .pt-pop, .pt-zoom');
  map.addEventListener('pointerdown', (e) => {
    if (!onMap(e) || e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, moved: false };
    map.setPointerCapture(e.pointerId);
  });
  map.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    map.classList.add('drag');
    cancelAnimationFrame(anim);
    view.cx = clamp(drag.cx - dx / view.s, ALL[0], ALL[2]);
    view.cy = clamp(drag.cy - dy / view.s, ALL[1], ALL[3]);
    render();
  });
  const endDrag = () => {
    if (!drag) return;
    if (!drag.moved) closePop();
    drag = null;
    map.classList.remove('drag');
  };
  map.addEventListener('pointerup', endDrag);
  map.addEventListener('pointercancel', endDrag);
  map.addEventListener('dblclick', (e) => {
    if (!onMap(e)) return;
    const r = map.getBoundingClientRect();
    zoomAt(view.cx + (e.clientX - r.left - W / 2) / view.s, view.cy + (e.clientY - r.top - H / 2) / view.s, 2);
  });
  $('.pt-zoom').addEventListener('click', (e) => {
    const z = e.target.closest('button')?.dataset.z;
    if (z) zoomAt(view.cx, view.cy, z > 0 ? 2 : 0.5);
  });

  // filtros
  const setChip = (f, v) => root.querySelectorAll(`.pt-f[data-f="${f}"] button`).forEach((b) => b.classList.toggle('on', b.dataset.v === String(v)));
  function setKm(km) {
    fKm = km;
    setChip('km', km);
    ring.setAttribute('cx', homeP[0]);
    ring.setAttribute('cy', homeP[1]);
    ring.setAttribute('r', km * 0.9009);
    ring.classList.toggle('on', !!km);
    closePop();
    return km ? fitKm(km) : fitAll();
  }
  function setSp(sp) {
    fSp = sp;
    setChip('sp', sp);
    render();
  }
  $('.pt-filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.parentElement.dataset.f === 'km') setKm(+b.dataset.v);
    else setSp(b.dataset.v);
  });

  // ── Registrar mascota: foto (tuya o de ejemplo) → "IA" → nuevo caso en el mapa ──
  const drop = $('.pt-drop');
  const input = drop.querySelector('input');
  const shot = drop.querySelector('.pt-shot');
  const slot = $('.pt-slot');
  const go = $('.pt-go');
  const msgEl = $('.pt-msg');
  const msg = (t, cls = '') => {
    msgEl.textContent = t;
    msgEl.className = `pt-msg ${cls}`;
  };
  let photo = null;
  let busy = false;
  let reportNo = 214;
  const samples = () => {
    slot.innerHTML = `<div class="pt-samples"><span>o prueba con</span>${Object.keys(PT_SAMPLES).map((k) => {
      const [sp, coat] = k.split(':');
      return `<button type="button" data-s="${k}" class="${photo?.key === k ? 'on' : ''}" aria-label="Foto de ejemplo: ${sp === 'cat' ? 'gato' : 'perro'} ${coat}">${petSVG(sp, coat)}</button>`;
    }).join('')}</div>`;
  };
  function setPhoto(p) {
    if (busy) return;
    photo = p;
    drop.classList.add('has');
    shot.innerHTML = p.url ? `<img alt="Tu foto" src="${p.url}">` : petSVG(p.sp, p.coat);
    samples();
    msg('');
  }
  slot.addEventListener('click', (e) => {
    const k = e.target.closest('[data-s]')?.dataset.s;
    if (!k) return;
    const [sp, coat] = k.split(':');
    setPhoto({ key: k, sp, coat });
  });
  const useFile = (f) => {
    if (!f || !f.type.startsWith('image/')) return msg('Eso no parece una imagen.', 'err');
    const url = URL.createObjectURL(f);
    urls.push(url);
    setPhoto({ url });
  };
  input.addEventListener('change', () => {
    useFile(input.files[0]);
    input.value = '';
  });
  drop.addEventListener('click', (e) => busy && e.preventDefault());
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    if (!busy) useFile(e.dataTransfer.files[0]);
  });
  async function look() {
    // de una foto subida sólo se mira de verdad el color; la especie la dices tú
    const img = shot.querySelector('img');
    let color = '¿?';
    try {
      await img.decode();
      const cv = document.createElement('canvas');
      cv.width = cv.height = 16;
      const cx = cv.getContext('2d');
      cx.drawImage(img, 0, 0, 16, 16);
      const d = cx.getImageData(4, 4, 8, 8).data;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let i = 0; i < d.length; i += 4) {
        r += d[i];
        g += d[i + 1];
        b += d[i + 2];
      }
      color = ptColorName(r / 64, g / 64, b / 64);
    } catch {
      // si no se puede leer la imagen, el color se queda en ¿?
    }
    return { sp: null, tag: 'mascota · ¿?', box: [14, 10, 72, 80], chips: [`Color: ${color}`] };
  }
  const askSpecies = () => new Promise((res) => {
    const div = document.createElement('div');
    div.className = 'pt-ask';
    div.innerHTML = '<span>¿Qué es? <small>(la IA de la demo no es de verdad)</small></span><button type="button" data-a="dog">🐶 Perro</button><button type="button" data-a="cat">🐱 Gato</button>';
    slot.append(div);
    div.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      div.remove();
      res(a);
    });
  });
  go.addEventListener('click', async () => {
    if (busy) return;
    if (!photo) {
      msg('Primero elige una foto (vale una de ejemplo).', 'err');
      drop.classList.remove('shake');
      void drop.offsetWidth;
      drop.classList.add('shake');
      return;
    }
    busy = true;
    go.disabled = true;
    go.textContent = 'Analizando…';
    msg('La IA está mirando la foto…');
    shot.querySelectorAll('.pt-box, .pt-scan').forEach((x) => x.remove());
    const scan = document.createElement('i');
    scan.className = 'pt-scan';
    shot.append(scan);
    await sleep(1500);
    if (!alive) return;
    scan.remove();
    const res = photo.url ? await look() : PT_SAMPLES[photo.key];
    const box = document.createElement('i');
    box.className = 'pt-box';
    const [l, t, w, h] = res.box;
    Object.assign(box.style, { left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` });
    box.innerHTML = `<b>${res.tag}</b>`;
    shot.append(box);
    slot.innerHTML = `<div class="pt-ai">${res.chips.map((c, i) => `<i style="animation-delay:${i * 0.12}s">${c}</i>`).join('')}</div>`;
    let sp = res.sp;
    if (!sp) {
      msg('¿Perro o gato?');
      sp = await askSpecies();
      if (!alive) return;
      box.firstChild.textContent = sp === 'cat' ? 'gato' : 'perro';
      slot.querySelector('.pt-ai').insertAdjacentHTML('afterbegin', `<i>${sp === 'cat' ? '🐱 Gato' : '🐶 Perro'}</i>`);
    }
    await sleep(450);
    if (!alive) return;
    // nuevo caso junto a la protectora
    const a = Math.random() * Math.PI * 2;
    const d = 0.8 + Math.random() * 1.6;
    const c = { n: `Reporte #${++reportNo}`, sp, coat: photo.coat ?? (sp === 'cat' ? 'gris' : 'beagle'), st: 'safe', at: [PT_HOME[0] + (d * Math.cos(a)) / 86.3, PT_HOME[1] + (d * Math.sin(a)) / 111], where: 'Ciudad Real', when: 'ahora mismo', fresh: true, photo: photo.url ?? null };
    addMarker(c);
    layer.append(home);
    if (fSp !== 'all' && fSp !== sp) setSp('all');
    closePop();
    await fitKm(5, 700);
    if (!alive) return;
    c.el.classList.add('drop');
    render();
    msg('Reporte registrado ✅', 'ok');
    go.textContent = 'Analizar con IA y registrar';
    go.disabled = false;
    busy = false;
    await sleep(650);
    if (alive && !c.el.hidden) openPop(c);
  });
  samples();

  // "Cerrar sesión" lleva a la pantalla de entrada (en la demo no hay cuentas)
  $('.pt-out').addEventListener('click', () => {
    const ov = document.createElement('div');
    ov.className = 'pt-login';
    ov.innerHTML = `<div class="pt-login-card"><span class="pt-logo">${PT_LOGO}<b>pet<em>raker</em></b></span><p>Inicia sesión para gestionar tus reportes</p><span class="pt-in"><small>Usuario</small>huellas</span><span class="pt-in"><small>Contraseña</small>••••••••</span><button type="button" class="pt-go">Entrar</button><small class="pt-note">En la demo no hay cuentas de verdad.</small></div>`;
    app.append(ov);
    ov.querySelector('button').addEventListener('click', () => ov.remove());
  });

  // tamaño: al abrir (y si cambia) se encaja España entera
  let first = true;
  const ro = new ResizeObserver(() => {
    W = Math.max(1, map.clientWidth);
    H = Math.max(1, map.clientHeight);
    minS = Math.min(W / (ALL[2] - ALL[0]), H / (ALL[3] - ALL[1])) * 0.98;
    if (first) {
      first = false;
      view.s = minS;
      view.cx = (ALL[0] + ALL[2]) / 2;
      view.cy = (ALL[1] + ALL[3]) / 2;
    }
    view.s = clamp(view.s, minS, MAXS);
    render();
  });
  ro.observe(map);
  return () => {
    alive = false;
    cancelAnimationFrame(anim);
    ro.disconnect();
    timers.forEach(clearTimeout);
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}

export const DEMOS = { ipokemon, tpv, petraker };
