# ReStory CV · el cuarto de Darío

CV y porfolio interactivo de **Darío López Martínez**, estudiante de 4.º de Ingeniería Informática (mención en Tecnologías de la Información) en la ESI de Ciudad Real, UCLM.

**[Entrar en el cuarto →](https://dariolopez6.github.io/CV-Portfolio/)** · [CV en PDF](assets/cv-dario-lopez.pdf) · [GitHub](https://github.com/DarioLopez6) · [LinkedIn](https://www.linkedin.com/in/dario-lopez-martinez)

![El escritorio del cuarto, de noche: el monitor con el perfil, el PC, el flexo y las figuras de las IAs](assets/og.jpg)

En vez de una página con secciones, el CV es mi cuarto de noche en 3D. Estás sentado en mi silla: no se camina, solo se gira, y cada cosa del cuarto es una parte del CV. Si solo quieres los datos, **Ver CV en texto** (arriba a la derecha) los enseña todos de golpe, y el CV profesional, a una cara, está en PDF (es también la hoja impresa que hay en la mesa).

## Las cuatro paredes

| Dónde miras | Qué hay |
|---|---|
| **Escritorio** (al entrar) | El monitor con el resumen: quién soy, contacto, CV, stack y proyectos. Al lado, el chat `pregunta.exe`, que contestan las IAs de la mesa. |
| **Proyectos** (derecha) | Una vitrina con un objeto por proyecto: IPOkemon, TPV Orders e isi-petracker. Al pincharlo se abre una recreación de la app que se puede usar. Al lado, mi actividad real de GitHub. |
| **Cama** (detrás) | Sobre mí: la pista de vóley, Kira, Misi y Sheldon, el Goku de peluche, la tele con un osu!mania que se puede jugar, las consolas, los cubos de Rubik, los cascos y la balda de logros. |
| **Formación** (izquierda) | La pizarra con el mapa de niveles, la hoja de personaje (habilidades), el menú de opciones de un juego (idiomas), la mochila con las asignaturas como objetos de RPG y la cómoda con lo conseguido en cada nivel. |

## Qué se puede hacer

- **Abrir cualquier cosa.** Lo que se puede pinchar tiene un halo suave, y lo que aún no has abierto brilla ✦. La cámara se acerca y se abre su ficha al lado. Al ampliar el monitor, el nombre, la barra de descubrimiento y los logros se apartan para que se lea bien, y vuelven al salir.
- **Preguntar a las IAs.** Las figuras de la mesa son Claude, Gemini, ChatGPT, DeepSeek y Perplexity. Contestan por turnos sobre mí, y cada una va a por la respuesta a su manera (Claude cruza el monitor hecho píxeles, la ballena de DeepSeek se tira a la mesa como si fuera agua…). De vez en cuando llega una visita y deja su pregunta en el monitor y en el móvil. Si prefieres que no se muevan, el interruptor rojo de regleta que tienen al lado (se enciende en ON y se apaga en OFF, y un pósit lo dice a boli) hace que contesten sin salir del soporte; el cuarto se acuerda en la siguiente visita.
- **Probar los proyectos.** IPOkemon (Pokédex, visor y combate con Computerror) y TPV Orders imitan la interfaz original; isi-petracker es una versión simplificada para probar la idea. Cada demo avisa de que es una recreación: los proyectos de verdad son más completos.
- **Jugar.** En la pista de vóley se dan toques al balón para que no caiga. En la tele, el osu!mania se juega con **D F J K** (o tocando el carril en el móvil). Los dos guardan tu récord en el navegador.
- **Descubrir.** Una barra dice qué porcentaje del cuarto has abierto, y el trofeo de al lado guarda nueve logros: dar la vuelta completa, encender el flexo, preguntar a las IAs, abrir los tres proyectos, conocer a las mascotas, 10 toques seguidos, combo ×30, abrir el contacto y verlo todo. Si alguno no lo encuentras, en la lista de logros cada uno tiene un **ir ›** que te lleva a donde se consigue.
- **Música de fondo.** *Flowers*, de The Deli, en bucle y muy flojita, en una ventanita de dario-os con su cinta de casete: las bobinas giran y pasan la cinta de una a otra (y corren hacia delante o hacia atrás si mueves la canción), y el ecualizador se mueve con lo que suena. Empieza sola al entrar si el navegador lo deja y, si no, con el primer clic, toque o tecla. Tiene dos barras, una para moverte por la canción y otra para el volumen (que se recuerda). Con **–** se minimiza y sigue sonando (vuelve con el botón **música**); con **✕** o la tecla **M** se quita. Si cambias de pestaña, se pausa.
- **Detalles vivos.** El reloj de la pared y el del móvil marcan la hora real, en la ciudad se encienden y apagan ventanas, las nubes pasan por delante de la luna y la luz que entra por la ventana se ve en el aire, con polvo flotando. Hasta el icono de la pestaña, una placa de gato de collar en rojo, guiña un ojo de vez en cuando.

## Controles

| | |
|---|---|
| **◀ ▶**, flechas o arrastrar | Girar en la silla |
| **Clic** | Acercarse a algo y abrir su ficha |
| **Esc** o **← volver** | Volver a la vista anterior |
| **D F J K** | Jugar al osu!mania con la tele abierta |
| **M** | Poner o quitar la música |

## Cómo está hecho

- **HTML, CSS y JavaScript sin paso de compilación**, con [Three.js](https://threejs.org/) r170 cargado desde jsDelivr mediante un *import map*. Se sirve tal cual desde GitHub Pages.
- **Todo hecho con código.** Los muebles, las figuras, las mascotas y los objetos son geometría generada en JavaScript, y las texturas (pantallas, pósters, la hoja de personaje, el CV de la mesa…) se dibujan en canvas con los datos del CV. Las únicas imágenes son la ilustración de Computerror y la vista previa para redes (`og.jpg`).
- **Acabado de tráiler.** Oclusión ambiental (GTAO), luz volumétrica para el haz de luna y el cono del flexo, bloom, profundidad de campo que enfoca lo que miras y un etalonaje final.
- **Calidad adaptable.** Si el equipo va justo, primero se quita la oclusión ambiental y luego baja la resolución.
- **Un solo origen para los datos.** Todo el texto de la web sale de [`js/data.js`](js/data.js): el monitor, las fichas, las texturas del cuarto y las respuestas de las IAs. El CV en PDF va aparte (ver más abajo).
- **Para todo el mundo.** En el móvil la cámara se adapta y las fichas salen desde abajo. Con *movimiento reducido* activado se quitan las animaciones de cámara y el interruptor de las IAs empieza en OFF. Sin WebGL, la página enseña cómo contactarme.
- **La música** es un MP3 que no se descarga hasta que suena. Los navegadores no dejan sonar nada hasta que tocas la página, así que, si no deja al entrar, arranca con el primer clic, toque o tecla; desde ese momento pasa por Web Audio, que hace los fundidos y el volumen (el ecualizador lee la canción de verdad). La cinta de casete se dibuja en canvas. En el móvil la ventanita se esconde mientras una ficha la taparía, pero la canción sigue. Para moverse por la canción, el servidor tiene que aceptar peticiones por trozos (*Range*): GitHub Pages lo hace, y `python -m http.server` no.

```
index.html             HUD, ficha, reproductor de música y pantalla de carga
css/style.css          el "sistema operativo", las fichas y las demos
js/main.js             cámara, vistas, clics, descubrimientos, logros y render
js/data.js             todo el contenido del CV
js/room.js             la habitación, la ventana con la ciudad y las luces
js/desk.js             la mesa: monitor, PC, flexo, móvil y CV impreso
js/figures.js          las figuras de las IAs y sus animaciones
js/walls.js            la vitrina de proyectos, la pared de la cama y la de formación
js/cama.js             la tele (con el osu!mania), las consolas, los cubos, el rascador, las mascotas y Goku
js/volley.js           la pista de vóley
js/monitor.js          el monitor (perfil y chat) y el banco de preguntas
js/panels.js           las fichas de cada cosa
js/demos.js            las mini apps de los proyectos
js/music.js            la música de fondo y su reproductor de casete
js/look.js             el acabado: sombreado, etalonaje y profundidad de campo
js/atmos.js            el haz de luna, el cono del flexo y el polvo
js/sparkles.js         los destellos de lo que aún no has abierto
js/halos.js            el brillo de lo que se puede pinchar
js/blob.js             formas orgánicas (metabolas) para las mascotas
js/pets.js             las mascotas dibujadas de la demo de isi-petracker
js/icons.js, loot.js   iconos de píxel
js/github-activity.js  la actividad de GitHub (copiada del calendario público)
js/lib.js              utilidades: geometrías, materiales, texturas y animación
assets/                mi foto, Computerror, la vista previa (og.jpg), el CV en PDF y su hoja en imagen, la canción y el icono
```

## Ejecutarlo en local

Los módulos de JavaScript no funcionan abriendo `index.html` con doble clic: hace falta un servidor. Desde la carpeta del proyecto:

```powershell
python -m http.server 8123
```

Y después, <http://localhost:8123/>.

## Cambiar el contenido

Todo está en [`js/data.js`](js/data.js), comentado campo a campo: perfil, foto (`photo`: la de cara para el monitor y la de medio cuerpo para el CV), contacto, disponibilidad, proyectos, habilidades, formación, idiomas, logros, aficiones, la mochila de asignaturas, el cajón y la canción de fondo (`song`: el MP3 y el segundo en el que vuelve a empezar, porque el archivo acaba con unos segundos de silencio). Un enlace con `'#'` no se muestra.

El CV en PDF (`assets/cv-dario-lopez.pdf`) es el CV profesional, en A4 y a una cara, y no sale de `data.js`: si algo cambia, hay que rehacerlo (y volver a sacar `assets/cv-hoja.jpg`, que es esa misma página en imagen para la hoja de la mesa). La actividad de GitHub es una copia del calendario público a 5 de diciembre de 2026.

## Despliegue

GitHub Pages, desde la rama `main` y la carpeta raíz (el archivo `.nojekyll` evita que Pages procese el sitio). La dirección `https://dariolopez6.github.io/CV-Portfolio/` está escrita en las etiquetas de vista previa de `index.html` y en el QR del PDF: si el repositorio cambia de nombre, hay que cambiarla en los dos sitios.

## Créditos

- [Three.js](https://github.com/mrdoob/three.js), licencia MIT.
- Fuentes Pixelify Sans, IBM Plex Sans, IBM Plex Mono y Patrick Hand (SIL Open Font License), servidas con [Fontsource](https://fontsource.org/).
- *Flowers*, de The Deli (del disco *Vibes 3*): el MP3 está en `assets/` solo para que suene de fondo, y sus derechos son de su autor.
- Computerror es un diseño propio para [IPOkemon](https://github.com/DarioLopez6/IPOkemon1).

## Autor

**Darío López Martínez** · [github.com/DarioLopez6](https://github.com/DarioLopez6) · dariolmar05@gmail.com

El código está a la vista para quien quiera ver cómo está hecho. Los textos, los datos personales y las imágenes son míos: no los reutilices sin preguntar.
