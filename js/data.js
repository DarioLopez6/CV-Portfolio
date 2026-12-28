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
  // (si cambia el correo, el teléfono o un enlace, hay una copia en el <noscript> de index.html)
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
      repo: 'https://github.com/JoseFelixBarbRoj/isi-PeTracker', // (en la cuenta de un compañero)
    },
  ],

  // ─── Más trabajos: encima de la vitrina, en el monitor y en el CV en texto ───
  // thing: su objeto · demo: lo que se puede tocar en su ficha (trabajos.js) · short: su placa
  // topic: el tema, que es lo que se busca (monitor y placa; plate: más corto, para la placa)
  // file: el nombre de su ventana
  // bar: la etiqueta de encima de la demo · rows: los apartados (un texto o una lista)
  // noRepo: por qué no hay enlace al código · live: dónde se puede probar entera
  // code: el nombre es un identificador y va en letra normal (en la de píxel, la C parece una O)
  works: [
    {
      id: 'cve', thing: 'server', demo: 'cve', color: '#ff6b5e', topic: 'Ciberseguridad', file: 'cve-2022-44877.log', bar: 'LABORATORIO',
      name: 'CVE-2022-44877', code: true, title: 'Explotar una vulnerabilidad real y cerrarla', year: 2026, course: 'Seguridad en Sistemas Informáticos', short: 'Laboratorio de ciberseguridad',
      tech: ['Kali Linux', 'Nmap', 'Metasploit', 'CentOS 7', 'VirtualBox', 'Bash'],
      what: 'Monté un servidor con una versión vulnerable de Control Web Panel, un panel de hosting, y lo ataqué desde Kali en una red virtual propia. El fallo deja ejecutar órdenes sin haber iniciado sesión y el panel corre como root, así que quien entra controla la máquina entera.',
      facts: [
        ['Gravedad', '9,8 sobre 10, crítica (CVSS 3.1)'],
        ['Tipo', 'Inyección de órdenes del sistema (CWE-78)'],
        ['Afecta a', 'Control Web Panel 7, antes de la 0.9.8.1147'],
        ['Uso real', 'Desde enero de 2023 está en la lista de vulnerabilidades explotadas de la CISA'],
      ],
      rows: [
        ['Lo que costó montarlo', [
          'La red: en modo puente la wifi aislaba las dos máquinas, y en solo-anfitrión no había internet. Funcionó con una red NAT propia.',
          'La versión: el instalador oficial ya trae el parche. Tuve que localizar la 0.9.8.1146 y ponerla encima.',
          'El reloj: los archivos de esa versión caducan y el panel daba error 500. Dejé el servidor parado en el 15 de octubre de 2022.',
        ]],
        ['Así se cierra', [
          'Actualizar a la 0.9.8.1147 o posterior.',
          'Dejar los puertos 2030 y 2031 solo para IPs autorizadas o detrás de una VPN.',
          'Que el panel no corra como root.',
          'Pasar de CentOS 7, sin soporte desde junio de 2024, a AlmaLinux o Rocky Linux.',
        ]],
      ],
      hint: 'Repite el ataque paso a paso, y luego cierra el agujero.',
      real: 'Las órdenes y las salidas son las de mi laboratorio, recortadas. Aquí no se ataca nada: es una repetición.',
      repo: null, noRepo: 'Práctica con memoria y vídeo, sin repositorio',
    },
    {
      id: 'aidea', thing: 'bubbles', demo: 'nli', color: '#ffc14d', topic: 'IA en Python', plate: 'Python', file: '0-aidea.ipynb', bar: 'JUEGO',
      name: '0-AiDea', title: '¿Estas dos frases se contradicen?', year: 2026, course: 'Machine Learning · equipo de seis', short: 'IA en Python, en equipo',
      tech: ['Python', 'BERTopic', 'scikit-learn', 'HDBSCAN', 'Jupyter'],
      what: 'Un modelo que lee dos frases y dice si la segunda se deduce de la primera, la contradice o no se puede saber. Es para una competición de Kaggle, con 12.120 parejas de frases en 15 idiomas.',
      rows: [
        ['Mi parte', 'El bloque de temas: agrupar los textos por tema con BERTopic (comparando HDBSCAN y K-means), pasárselos al clasificador del equipo como dato extra, con 11 pruebas, y comprobar si ayudaban.'],
        ['Qué salió', 'No ayudan: 0,676 de acierto con temas y 0,673 sin ellos, una diferencia que cabe en el azar. Lo defendí así, con los números. Sí sirvieron para ver dónde falla: según el tema, el error va del 18 % al 47 %.'],
      ],
      hint: 'Hazlo tú: ¿qué relación tienen las dos frases?',
      real: 'Las frases del juego son de ejemplo, escritas para esta web. El modelo de verdad no se ejecuta aquí.',
      repo: 'https://github.com/Aitor42/0-AiDea', // (en la cuenta de un compañero)
    },
    {
      id: 'rushhour', thing: 'jam', demo: 'rushhour', color: '#5aa9ff', topic: 'Algoritmos en Java', plate: 'Java', file: 'rushhour.jar', bar: 'DEMO WEB',
      name: 'Rush Hour', title: 'Un programa que saca el coche rojo del atasco', year: 2025, course: 'Sistemas Inteligentes', short: 'Algoritmos de búsqueda en Java',
      tech: ['Java', 'BFS', 'DFS', 'Coste uniforme'],
      what: 'El puzle de los coches, resuelto en Java. El programa comprueba que el tablero es válido, genera los movimientos posibles y busca la salida por anchura, por profundidad o por coste.',
      rows: [
        ['Mi parte', 'Todo el código: unas 900 líneas de Java sin librerías externas.'],
        ['Aprendí', 'Que la salida depende de lo que le pidas. Por anchura (BFS) da la de menos movimientos; por coste (UCS), la más barata, que prefiere mover un coche varias casillas de una vez.'],
      ],
      hint: 'Mueve los coches y saca el rojo por la derecha, o deja que lo resuelva el programa.',
      real: 'El programa de verdad se usa por consola. Las soluciones que ves aquí las ha calculado él; el tablero está hecho para la web.',
      repo: null, noRepo: 'Repositorio privado de la asignatura',
    },
    {
      id: 'amigo', thing: 'gift', demo: 'chat', color: '#ff7fb0', topic: 'Node.js y SQL', file: 'amigo_invisible.js', bar: 'DEMO WEB',
      name: 'Amigo invisible', title: 'Sorteo con chat anónimo', year: 2026, course: 'Proyecto personal', short: 'App web con Node.js y SQL',
      tech: ['JavaScript', 'Node.js', 'Express', 'PostgreSQL', 'HTML/CSS'],
      what: 'Una app web para el amigo invisible. Cada persona entra con su enlace, sin contraseña, y puede escribir en secreto a quien quiera: el otro solo ve un animal, sorteado para esa conversación. Se instala en el móvil y manda avisos.',
      rows: [
        ['Mi parte', 'Todo: la app, el servidor, la base de datos y su publicación en Render. Tiene 48 pruebas automáticas.'],
        ['Lo delicado', 'Que no se pueda averiguar quién escribe ni a quién le ha tocado quién. De eso se encarga el servidor: ni mirando el código de la página se descubre.'],
      ],
      hint: 'Escribe a alguien y mira lo que ve en su móvil. Luego prueba con otra persona.',
      real: 'Una recreación pequeña del chat. Con el botón de abajo pruebas la app entera, con gente inventada.',
      live: 'https://dariolopez6.github.io/Amigo_Invisible_APP/',
      repo: null, noRepo: 'Repositorio privado',
    },
  ],

  // ─── Hoja de personaje (stack del CV) ─── level de 1 a 5 (3 = intermedio, 2 = básico)
  // used: dónde la he usado. 'project:id' y 'work:id' enlazan a su ficha; lo demás sale tal cual
  // (el grupo 'Base académica y entornos' no sale en las listas cortas de stack: monitor y CV de la mesa)
  skills: [
    { name: 'Java', level: 3, group: 'Lenguajes', used: ['work:rushhour'] },
    { name: 'C#', level: 3, group: 'Lenguajes', used: ['project:ipokemon', 'project:tpv'] },
    { name: 'JavaScript', level: 3, group: 'Lenguajes', used: ['project:petraker', 'work:amigo'] },
    { name: 'HTML5/CSS3', level: 3, group: 'Lenguajes', used: ['project:petraker', 'work:amigo'] },
    { name: 'Python', level: 2, group: 'Lenguajes', used: ['work:aidea'] },
    { name: 'Lua', level: 2, group: 'Lenguajes', used: ['puzles de Replicube'] },
    { name: 'SQL', level: 2, group: 'Herramientas', used: ['work:amigo'] },
    { name: 'Git y GitHub', level: 2, group: 'Herramientas', used: ['project:ipokemon', 'work:aidea'] },
    { name: 'Linux', level: 2, group: 'Herramientas', used: ['work:cve'] },
    { name: 'XAML / UWP', level: 2, group: 'Herramientas', used: ['project:ipokemon'] },
    { name: 'Prácticas de laboratorio con CVEs', level: 2, group: 'Base académica y entornos', used: ['work:cve'] },
    { name: 'Redes TCP/IP', level: 2, group: 'Base académica y entornos', used: ['work:cve'] },
    { name: 'Sistemas Distribuidos', level: 2, group: 'Base académica y entornos', used: ['asignatura de 3.º'] },
    { name: 'OpenStreetMap', level: 2, group: 'Base académica y entornos', used: ['project:petraker'] },
    { name: 'APIs de visión IA', level: 2, group: 'Base académica y entornos', used: ['project:petraker'] },
  ],
  stats: { nivel: 21, clase: 'Ingeniero en formación', xp: 0.88 }, // (de broma)

  // ─── Formación: de lo último a lo primero (en la pizarra, "path", va en orden) ───
  education: [
    { title: 'Grado en Ingeniería Informática', place: 'Escuela Superior de Informática (ESI) · Universidad de Castilla-La Mancha · Ciudad Real', dates: '2023 – hoy', note: 'En 4.º · mención en Tecnologías de la Información · 175 créditos superados', done: false },
    { title: 'Bachillerato de Ciencias y Tecnología', place: 'IES Hernán Pérez del Pulgar · Ciudad Real', dates: '2021 – 2023', done: true },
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
    // (short: donde no cabe el nivel entero, en la cabecera del monitor)
    { name: 'Español', level: 'Nativo', short: 'Nativo', bar: 5 },
    { name: 'Inglés', level: 'B2 acreditado (UCLM)', short: 'B2', bar: 4 },
    { name: 'Francés', level: 'Básico (A1)', short: 'A1', bar: 1 },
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
    { icon: 'book', name: 'Grimorio de CVEs', subject: 'Laboratorios de ciberseguridad (2024 – 2026)', rarity: 'legendario', stat: '+3 Ciberseguridad', note: 'Reproduzco vulnerabilidades reales (CVE) en laboratorio, sobre Linux, para entender cómo se explotan y cómo se cierran.', open: 'work:cve', openLabel: 'Ver el laboratorio' },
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

  // ─── Aficiones en una línea (para el CV en texto) ───
  hobbies: 'Voleibol de competición con la UCLM, videojuegos, cubos de Rubik, música y Dragon Ball. En casa, una perra (Kira) y dos gatos (Misi y Sheldon).',

  // ─── Lo que me gusta (cada cosa tiene su objeto en la zona de la cama) ───
  // proof: trabajos que lo respaldan (salen en su ficha)
  likes: [
    { id: 'sports', name: 'Deporte', note: 'El voleibol por encima de todo: compito con el equipo de la UCLM. Y en cuanto puedo, baloncesto, patinaje, ping-pong, pádel o natación.', list: ['Voleibol (CEU UCLM)', 'Baloncesto y pádel', 'Patinaje, ping-pong y natación'] },
    { id: 'games', name: 'Videojuegos', note: 'Juego en PS4, en la Switch y con las gafas de realidad virtual.', list: ['osu!mania', 'Minecraft y Fortnite', 'Forager y Outpath'] },
    { id: 'tech', name: 'Ciberseguridad, IA y web', note: 'Lo que más me tira de la informática. Sigo de forma continua la actualidad en ciberseguridad e IA.', list: ['Ciberseguridad', 'Inteligencia artificial', 'Desarrollo web'], proof: [['Ciberseguridad', ['work:cve']], ['IA', ['work:aidea', 'project:petraker']], ['Web', ['project:petraker', 'work:amigo']]] },
    { id: 'music', name: 'Música', note: 'Casi siempre en inglés, y casi siempre de fondo mientras programo.', list: ['Sobre todo en inglés', 'Con cascos', 'De fondo al programar'] },
    { id: 'dragonball', name: 'Dragon Ball', note: 'La serie con la que crecí. Goku, en su versión Super Saiyan, vigila la cama.', list: ['Goku Super Saiyan'] },
    { id: 'cubes', name: 'Cubos de Rubik', note: 'Para despejarme: siempre hay alguno a mano.', list: ['3×3', 'Y alguno más raro'] },
    { id: 'pets', name: 'Kira, Misi y Sheldon', note: 'Kira es una caniche toy marrón; Misi (blanca y negra) y Sheldon (blanco, marrón y negro) son los gatos de la casa.', list: ['Kira · caniche toy', 'Misi · gata', 'Sheldon · gato'] },
  ],
};

// 'project:id' o 'work:id' → su proyecto o su trabajo
export function findWork(key, cv = CV) {
  const [type, id] = String(key).split(':');
  const list = type === 'project' ? cv.projects : type === 'work' ? cv.works : null;
  return list?.find((x) => x.id === id) ?? null;
}
// dónde he usado una habilidad: [{ name, key?, color? }] (sin key, es solo texto)
export const usedIn = (skill, cv = CV) => (skill.used ?? []).map((u) => {
  const w = findWork(u, cv);
  return w ? { key: u, name: w.name, color: w.color } : { name: u };
});
