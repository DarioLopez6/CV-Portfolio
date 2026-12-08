// ─────────────────────────────────────────────────────────────
//  TODO el contenido de la web sale de aquí (datos del CV de Darío).
//  Lo marcado con (inventado) es de relleno o no está en el CV.
//  Un enlace con '#' o vacío no se muestra (así puedes dejar huecos).
// ─────────────────────────────────────────────────────────────

export const CV = {
  name: 'Darío López',
  fullName: 'Darío López Martínez',
  short: 'Darío',
  role: 'Estudiante de Ingeniería Informática',
  focus: 'Ciberseguridad, IA y desarrollo',
  uni: 'UCLM',
  center: 'ESI', // la escuela (Escuela Superior de Informática): sale junto a la UCLM en el monitor y arriba
  uniFull: 'Universidad de Castilla-La Mancha',
  school: 'Escuela Superior de Informática (ESI) de Ciudad Real',
  course: '4.º curso',
  mention: 'Tecnologías de la Información',
  city: 'Ciudad Real',
  // la foto: de cara (cuadrada) para el perfil del monitor, y de medio cuerpo para el CV en PDF, la hoja
  // impresa de la mesa y el CV en texto. Si se quita, vuelve el avatar de píxeles
  photo: { face: 'assets/foto-cara.jpg', portrait: 'assets/foto.jpg' },
  available: {
    open: true,
    short: 'Prácticas FORTE + TFG',
    pill: 'Disponible ya · prácticas FORTE + TFG · presencial o remoto',
    text: 'Disponible ya para las prácticas curriculares del programa FORTE, con el TFG en la empresa.',
    where: 'Presencial en Ciudad Real o en remoto.',
  },

  // ─── Contacto y redes ───
  email: 'dariolmar05@gmail.com',
  phone: '+34 693 86 17 36',
  github: 'https://github.com/DarioLopez6',
  linkedin: 'https://www.linkedin.com/in/dario-lopez-martinez',
  social: [
    // (añade las tuyas; con '#' no salen)
    { name: 'Instagram', url: '#' },
    { name: 'X', url: '#' },
    { name: 'Discord', url: '#' },
  ],
  // la música de fondo, en bucle: el MP3 (src) y el segundo en el que vuelve a empezar (loopEnd), que es
  // donde acaba de sonar; en Flowers, después de 3:05,5 solo quedan 2 s de silencio
  song: { title: 'Flowers', artist: 'The Deli', album: 'Vibes 3', src: 'assets/flowers.mp3', loopEnd: 185.6 },
  // el CV profesional en PDF (A4, una cara): va aparte de la web y no sale de estos datos, así que si algo
  // cambia hay que rehacerlo (su versión editable está fuera del repo, en CV/cv-editable). Si falta, el botón
  // enseña la ficha del CV. cvSheet es esa misma página en imagen: la hoja impresa que hay en la mesa
  cvPdf: 'assets/cv-dario-lopez.pdf',
  cvSheet: 'assets/cv-hoja.jpg',

  // el perfil profesional del CV, tal cual
  about: [
    'Estudiante de 4.º curso de Ingeniería Informática (mención en Tecnologías de la Información) en la ESI-UCLM, con marcado interés profesional en ciberseguridad, inteligencia artificial y desarrollo de software.',
    'Perfil práctico, resolutivo y acostumbrado a construir prototipos funcionales en equipo bajo plazos ajustados. Busco incorporarme mediante el programa FORTE, con posibilidad de desarrollar el TFG en la empresa.',
  ],

  // Cómo uso la IA (las cinco figuras de la mesa son estas)
  aiMethod: {
    tools: ['Claude', 'Gemini', 'ChatGPT', 'Perplexity', 'DeepSeek'],
    uses: ['prototipar rápido', 'depurar', 'comparar arquitecturas', 'documentar'],
  },

  // ─── Logros (salen en el monitor y en la balda de logros) ───
  achievements: [
    { icon: 'trophy', short: '1.ER PREMIO', title: '1.er premio · Hackathon COLOURS CoLab', brief: 'un asistente médico virtual con IA para la atención primaria en zonas rurales', detail: 'Hackathon internacional «Salud Rural»: un asistente médico virtual con IA para la atención primaria en zonas rurales. Defendimos el pitch ante el jurado.', year: 2026 },
    { icon: 'star', short: 'VOLEIBOL', title: 'Voleibol de competición · CEU UCLM', detail: 'Deportista universitario: Campeonato de España Universitario con el equipo de la UCLM.', year: null },
  ],

  // ─── Proyectos (los que enseño) ───
  // thing: objeto que lo representa en la vitrina · demo: mini app que se abre en la ficha
  // title: el título del proyecto en el CV · short: la versión corta (donde no cabe el título)
  projects: [
    {
      id: 'ipokemon', thing: 'computerror', demo: 'ipokemon', color: '#a259ff',
      name: 'IPOkemon', title: 'App de escritorio y animación vectorial', year: 2026, course: 'Interacción Persona-Ordenador', short: 'App UWP · C#',
      tech: ['C#', 'XAML', 'UWP', 'Git'],
      what: 'Pokédex, visor y combate en una app de Windows. Cada uno diseñó y animó su propio Pokémon en XAML: el mío es Computerror, un ordenador antiguo poseído por espíritus digitales.',
      mine: 'Computerror entero (más de 500 trazos vectoriales y 12 animaciones con Storyboards), la navegación, la Pokédex y el combate.',
      learned: 'Diseño de interfaces en XAML, animación con Storyboards y trabajo en equipo sobre un mismo repositorio.',
      hint: 'Pruébala: Pokédex, visor de Computerror y combate.',
      // (sale en la ficha, debajo de la demo: qué tiene el proyecto de verdad que la demo no)
      real: 'La app de verdad es una app de Windows (UWP) con los Pokémon de todo el equipo y las animaciones de Computerror hechas en XAML; aquí solo hay una parte, rehecha en HTML.',
      repo: 'https://github.com/DarioLopez6/IPOkemon1',
    },
    {
      id: 'tpv', thing: 'register', demo: 'tpv', color: '#ff7a2f',
      name: 'TPV Orders', title: 'Terminal punto de venta para hostelería', year: 2025, course: 'Laboratorio de IPO', short: 'Prototipo UX/UI · TPV',
      tech: ['C#', 'UX/UI', 'Prototipado'],
      what: 'Prototipo para un restaurante: pedidos, clientes, cobros y el tablero de cocina con lo que está en marcha.',
      mine: 'El prototipo UX/UI de las pantallas de pedidos, clientes, cobros y el tablero de cocina.',
      learned: 'Diseño centrado en el usuario: que un camarero cobre en pocos toques sin equivocarse.',
      hint: 'Pruébala: añade platos al pedido y cóbralo.',
      real: 'El prototipo original tiene más pantallas y más detalle; aquí está lo justo para ver cómo funciona.',
      repo: 'https://github.com/DarioLopez6/IPO1-lab',
    },
    {
      id: 'petraker', thing: 'petraker', demo: 'petraker', color: '#2fd1b5',
      name: 'isi-petracker', title: 'Plataforma web con IA y geolocalización', year: 2026, course: 'Proyecto en equipo', short: 'Web · IA + geolocalización',
      tech: ['JavaScript', 'HTML/CSS', 'OpenStreetMap', 'APIs de visión IA'],
      what: 'Para protectoras y veterinarios: registras una mascota con su foto, una IA la analiza y el caso aparece en un mapa con las mascotas perdidas y protegidas de la zona.',
      mine: 'El panel del veterinario, el alta con subida de imagen y análisis con IA, y los mapas con filtros por distancia y especie.',
      learned: 'A trabajar con mapas y geolocalización, a meter una IA en un flujo real y a pensar en dos tipos de usuario (dueños y profesionales).',
      hint: 'Pruébala: registra una mascota (con una foto tuya o de ejemplo) y juega con los filtros del mapa.',
      real: 'En la web de verdad hay cuentas de usuario, el mapa es real (OpenStreetMap) y una IA analiza la foto de verdad. Aquí el mapa está simplificado, la "IA" es de mentira y no se guarda nada.',
      repo: null, // repositorio privado
    },
  ],

  // ─── Hoja de personaje (stack del CV) ─── level de 1 a 5 (3 = intermedio, 2 = básico)
  // (el grupo 'Base académica y entornos' no sale en las listas cortas de stack: monitor y CV de la mesa)
  skills: [
    { name: 'Java', level: 3, group: 'Lenguajes' },
    { name: 'C#', level: 3, group: 'Lenguajes' },
    { name: 'JavaScript', level: 3, group: 'Lenguajes' },
    { name: 'HTML5/CSS3', level: 3, group: 'Lenguajes' },
    { name: 'Python', level: 2, group: 'Lenguajes' },
    { name: 'Lua', level: 2, group: 'Lenguajes' },
    { name: 'SQL', level: 2, group: 'Herramientas' },
    { name: 'Git y GitHub', level: 2, group: 'Herramientas' },
    { name: 'Linux', level: 2, group: 'Herramientas' },
    { name: 'XAML / UWP', level: 2, group: 'Herramientas' },
    { name: 'Prácticas de laboratorio con CVEs', level: 2, group: 'Base académica y entornos' },
    { name: 'Redes TCP/IP', level: 2, group: 'Base académica y entornos' },
    { name: 'Sistemas Distribuidos', level: 2, group: 'Base académica y entornos' },
    { name: 'OpenStreetMap', level: 2, group: 'Base académica y entornos' },
    { name: 'APIs de visión IA', level: 2, group: 'Base académica y entornos' },
  ],
  stats: { nivel: 21, clase: 'Ingeniero en formación', xp: 0.88 }, // (de broma)

  // ─── Formación: el "mapa de niveles" de la pared ───
  education: [
    { title: 'Bachillerato de Ciencias y Tecnología', place: 'IES Hernán Pérez del Pulgar · Ciudad Real', dates: '2021 – 2023', done: true },
    { title: 'Grado en Ingeniería Informática', place: 'Escuela Superior de Informática (ESI) · Universidad de Castilla-La Mancha · Ciudad Real', dates: '2023 – hoy', note: 'En 4.º · mención en Tecnologías de la Información · 175 créditos superados', done: false },
  ],
  // los niveles del mapa (done: superado · now: donde estoy)
  path: [
    { name: 'Bachillerato', done: true },
    { name: '1.º', done: true },
    { name: '2.º', done: true },
    { name: '3.º', done: true },
    { name: '4.º', now: true },
    { name: 'FORTE + TFG', goal: true },
  ],
  languages: [
    { name: 'Español', level: 'Nativo', bar: 5 },
    { name: 'Inglés', level: 'B2 acreditado (UCLM)', bar: 4 },
    { name: 'Francés', level: 'Básico (A1)', bar: 1 },
  ],

  // ─── La mochila: la carrera como inventario de RPG (cada asignatura es un objeto) ───
  // icon: sword, scroll, dice, chip, tree, barrel, key, lens, blueprint, orb, map, duck, coffee, book, phones, usb
  // course: el curso (sin course = equipo) · rarity: comun | raro | epico | legendario
  // open: la ficha que abre su botón (p. ej. el proyecto que hiciste en esa asignatura)
  bag: [
    { icon: 'sword', name: 'Espada de madera', subject: 'Fundamentos de Programación', course: 1, rarity: 'raro', stat: '+2 Java', note: 'El arma con la que empieza todo el mundo. Con ella cayó mi primer bug (y el segundo, y el tercero…).' },
    { icon: 'scroll', name: 'Pergamino de integrales', subject: 'Cálculo y Métodos Numéricos', course: 1, rarity: 'comun', stat: '+1 Paciencia', note: 'Pesa poco, pero se tarda mucho en leer.' },
    { icon: 'dice', name: 'Dado de seis caras', subject: 'Álgebra y Matemática Discreta', course: 1, rarity: 'comun', stat: '+1 Lógica', note: 'Discreta: contar de cuántas formas puede salir algo mal.' },
    { icon: 'chip', name: 'Chip de ensamblador', subject: 'Estructura de Computadores', course: 1, rarity: 'raro', stat: '+2 Bajo nivel', note: 'Desde que lo llevo encima sé qué pasa debajo de cada línea de código.' },
    { icon: 'tree', name: 'Árbol binario en maceta', subject: 'Estructuras de Datos', course: 2, rarity: 'epico', stat: '+3 Algoritmia', note: 'Hay que podarlo de vez en cuando para que no se desequilibre.' },
    { icon: 'barrel', name: 'Barril de datos', subject: 'Bases de Datos', course: 2, rarity: 'raro', stat: '+2 SQL', note: 'SELECT * FROM mochila WHERE util = TRUE;' },
    { icon: 'key', name: 'Llave de los procesos', subject: 'Sistemas Operativos', course: 2, rarity: 'raro', stat: '+2 Concurrencia', note: 'Abre cualquier recurso… si no la tiene ya otro hilo.' },
    { icon: 'lens', name: 'Lupa de usabilidad', subject: 'Interacción Persona-Ordenador', course: 2, rarity: 'legendario', stat: '+3 Diseño de interfaces', note: 'De aquí salieron IPOkemon y el TPV. Desde entonces veo botones mal puestos por todas partes.', open: 'project:ipokemon', openLabel: 'Ver IPOkemon' },
    { icon: 'blueprint', name: 'Plano UML', subject: 'Ingeniería del Software', course: 3, rarity: 'epico', stat: '+2 Testing', note: 'Primero se diseña y luego se programa. Casi siempre.' },
    { icon: 'orb', name: 'Orbe de los nodos', subject: 'Sistemas Distribuidos', course: 3, rarity: 'epico', stat: '+2 Redes', note: 'Funciona en todos los nodos menos en el que estás mirando.' },
    { icon: 'map', name: 'Mapa del tesoro', subject: 'Proyecto isi-petracker', course: 3, rarity: 'epico', stat: '+2 Mapas e IA', note: 'De aquí salió isi-petracker: un mapa de mascotas perdidas con una IA que mira las fotos.', open: 'project:petraker', openLabel: 'Ver isi-petracker' },
    { icon: 'book', name: 'Grimorio de CVEs', subject: 'Laboratorios de ciberseguridad (2024 – 2026)', rarity: 'legendario', stat: '+3 Ciberseguridad', note: 'Reproduzco vulnerabilidades reales (CVE) en laboratorio, sobre Linux, para entender cómo se explotan y cómo se cierran.' },
    { icon: 'usb', name: 'Cartucho de Lua', subject: 'Scripting en Lua (Replicube)', rarity: 'raro', stat: '+2 Scripting', note: 'Scripts en Lua para resolver los puzles de vóxeles de Replicube: cada cubo es un problema de lógica.' },
    { icon: 'duck', name: 'Patito de goma', subject: 'Equipo', rarity: 'legendario', stat: '+5 Depuración', note: 'Le explico el código en voz alta y el bug aparece solo.' },
    { icon: 'coffee', name: 'Taza de café', subject: 'Consumible', rarity: 'comun', stat: 'Recupera 20 PV', note: 'Efecto secundario: commits a las tres de la mañana.' },
    { icon: 'phones', name: 'Cascos', subject: 'Equipo', rarity: 'raro', stat: '+2 Concentración', note: 'Música mientras programo, casi siempre en inglés.', open: 'likes:music', openLabel: 'Qué escucho' },
  ],

  // ─── El cajón de la cómoda: lo que guardo de cada nivel (y el hueco de lo que falta) ───
  // kind: diploma | cert | badge | letter (lo que se ve dentro del cajón) · locked: todavía no
  rewards: [
    { kind: 'diploma', name: 'Título de Bachillerato', note: 'Ciencias y Tecnología, en el IES Hernán Pérez del Pulgar: la llave del Mundo 1.', year: 2023 },
    { kind: 'cert', name: 'Inglés B2 acreditado', note: 'Acreditación de la UCLM.' },
    { kind: 'badge', name: 'Acreditación de la COLOURS CoLab', note: 'La guardo desde la hackathon «Salud Rural», la del primer premio.', year: 2026 },
    { kind: 'diploma', name: 'Título de Graduado en Ingeniería Informática', note: 'Se desbloquea al terminar 4.º.', locked: true },
    { kind: 'letter', name: 'Carta de prácticas FORTE', note: 'Hueco reservado para la empresa donde haga las prácticas y el TFG.', locked: true },
  ],

  // ─── Lo que me gusta (cada cosa tiene su objeto en la zona de la cama) ───
  likes: [
    { id: 'sports', name: 'Deporte', note: 'El voleibol por encima de todo: compito con el equipo de la UCLM. Y en cuanto puedo, baloncesto, patinaje, ping-pong, pádel o natación.', list: ['Voleibol (CEU UCLM)', 'Baloncesto y pádel', 'Patinaje, ping-pong y natación'] },
    { id: 'games', name: 'Videojuegos', note: 'Juego en PS4, en la Switch y con las gafas de realidad virtual.', list: ['osu!mania', 'Minecraft y Fortnite', 'Forager y Outpath'] },
    { id: 'tech', name: 'Ciberseguridad, IA y web', note: 'Lo que más me tira de la informática. Sigo de forma continua la actualidad en ciberseguridad e IA.', list: ['Ciberseguridad', 'Inteligencia artificial', 'Desarrollo web'] },
    { id: 'music', name: 'Música', note: 'Casi siempre en inglés, y casi siempre de fondo mientras programo.', list: ['Sobre todo en inglés', 'Con cascos', 'De fondo al programar'] },
    { id: 'dragonball', name: 'Dragon Ball', note: 'La serie con la que crecí. Goku, en su versión Super Saiyan, vigila la cama.', list: ['Goku Super Saiyan'] },
    { id: 'cubes', name: 'Cubos de Rubik', note: 'Para despejarme: siempre hay alguno a mano.', list: ['3×3', 'Y alguno más raro'] },
    { id: 'pets', name: 'Kira, Misi y Sheldon', note: 'Kira es una caniche toy marrón; Misi (blanca y negra) y Sheldon (blanco, marrón y negro) son los gatos de la casa.', list: ['Kira · caniche toy', 'Misi · gata', 'Sheldon · gato'] },
  ],
};
