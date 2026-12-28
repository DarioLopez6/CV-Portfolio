# CV-Portfolio · El cuarto de Darío

CV y portfolio interactivo de **Darío López Martínez**, estudiante de 4.º de Ingeniería Informática (mención en Tecnologías de la Información) en la Escuela Superior de Informática de Ciudad Real (UCLM).

**[Entrar en el cuarto](https://dariolopez6.github.io/CV-Portfolio/)** · [CV en PDF](assets/cv-dario-lopez.pdf) · [GitHub](https://github.com/DarioLopez6) · [LinkedIn](https://www.linkedin.com/in/dario-lopez-martinez)

![El escritorio del cuarto de noche: el monitor con mi perfil, el PC, el flexo y las figuras de las IAs](assets/og.jpg)

En lugar de una página con secciones, mi portfolio es mi cuarto de noche en 3D. Estás sentado en mi silla: no se camina, solo se gira, y cada cosa del cuarto cuenta algo de mí. Si prefieres ir al grano, el botón **Ver CV en texto** (arriba a la derecha) abre el CV completo en texto: formación, proyectos, tecnologías, idiomas y aficiones. No necesita el 3D y tiene [su propio enlace](https://dariolopez6.github.io/CV-Portfolio/#cv). El CV profesional, a una cara, está en PDF.

## Las cuatro paredes

| Pared | Qué hay |
|---|---|
| **Escritorio** (al entrar) | El monitor con el resumen: quién soy, contacto, idiomas, proyectos, logros y mi stack, con el proyecto donde he usado cada tecnología. Al lado, pregunta.exe, un chat que contestan las figuras de las IAs. En la mesa, además, el PC, el flexo, el móvil con mi contacto y el CV impreso. |
| **Proyectos** (derecha) | Una vitrina con un objeto por proyecto: IPOkemon, TPV Orders e isi-petracker. Cada uno abre una recreación de la app que se puede usar. Encima, cuatro trabajos más: un laboratorio de ciberseguridad (CVE-2022-44877), 0-AiDea (Python), Rush Hour (Java) y Amigo invisible (Node.js y SQL), que se puede [probar entera con gente inventada](https://dariolopez6.github.io/Amigo_Invisible_APP/). Al lado, mi actividad de GitHub. |
| **Cama** (detrás) | Sobre mí: la pista de vóley, mis mascotas (Kira, Misi y Sheldon), la tele con un osu!mania que se puede jugar, las consolas, los cubos de Rubik, los cascos y la balda de logros. |
| **Formación** (izquierda) | La pizarra con mi recorrido, la hoja de personaje con mis habilidades y dónde he usado cada una, el menú de opciones de un juego con mis idiomas, la mochila con las asignaturas de la carrera y la cómoda con lo conseguido en cada etapa. |

## Qué se puede hacer

- **Abrir cualquier cosa.** Lo que se puede pinchar tiene un halo suave, y lo que aún no has visto lleva un destello. La cámara se acerca y se abre su ficha al lado.
- **Preguntar a las IAs.** Las figuras de la mesa son Claude, Gemini, ChatGPT, DeepSeek y Perplexity. Contestan por turnos preguntas sobre mí, cada una con su propia animación. Si pinchas una, se presenta y la siguiente pregunta la contesta ella. De vez en cuando llega al monitor y al móvil la pregunta de un visitante. El interruptor rojo que tienen al lado apaga esas animaciones: siguen contestando, pero sin moverse del soporte.
- **Probar los proyectos.** Las demos de IPOkemon y TPV Orders imitan la interfaz original, e isi-petracker es una versión simplificada para probar la idea. Son recreaciones: los proyectos reales son más completos. En los otros trabajos hay un juego de frases que se contradicen, el puzle de los coches con las soluciones que dio mi programa y un chat anónimo de ejemplo.
- **Repetir un laboratorio de ciberseguridad.** Paso a paso, con las órdenes y las salidas de mi práctica: encontrar el servidor, comprobar el fallo, entrar y, al final, cerrarlo. Es una repetición, aquí no se ataca nada.
- **Jugar.** En la pista de vóley se dan toques para que el balón no caiga, y en la tele se juega al osu!mania con las teclas D, F, J y K (o tocando la pantalla en el móvil). Los dos guardan tu mejor marca.
- **Descubrir.** Una barra indica cuánto del cuarto has visto, y el trofeo de al lado guarda diez logros. Desde la lista de logros, cada uno te lleva a donde se consigue.
- **Escuchar música.** *Flowers*, de The Deli, suena de fondo muy bajita en un reproductor con una cinta de casete que gira de verdad. Empieza al entrar o, si el navegador no lo permite, con el primer clic. Tiene una barra para moverte por la canción y otra para el volumen, se puede minimizar sin que deje de sonar y se pausa al cambiar de pestaña.
- **Ajustarlo a tu gusto.** La rueda de arriba a la derecha abre los ajustes: la música y su volumen (los mismos que los del reproductor), la calidad de los gráficos y la pantalla completa. La calidad puede ser automática, que se adapta sola a cada equipo, o fija: alta, media, baja o mínima (que solo se ve nítida al quedarte quieto). Debajo se ve a cuántos fps va el cuarto y con qué gráfica.
- **Fijarse en los detalles.** Los relojes marcan la hora real, en la ciudad se encienden y apagan ventanas, las nubes pasan por delante de la luna y, de vez en cuando, el icono de la pestaña (una placa de gato roja) guiña un ojo.

## Controles

| Tecla o gesto | Qué hace |
|---|---|
| Flechas, botones laterales o arrastrar | Girar en la silla |
| Clic | Acercarse a algo y abrir su ficha |
| Esc o «volver» | Volver a la vista anterior |
| D, F, J y K | Jugar al osu!mania con la tele abierta |
| M | Poner o quitar la música |
| Rueda de arriba a la derecha | Ajustes: música, volumen, calidad y pantalla completa |

## Cómo está hecho

- **HTML, CSS y JavaScript, sin compilación.** La escena usa [Three.js](https://threejs.org/) (versión r170), cargado desde jsDelivr, y la web se publica tal cual en GitHub Pages.
- **Modelado con código.** Los muebles, las figuras, las mascotas y los objetos se generan en JavaScript, y las pantallas y texturas (el monitor, la pizarra, la hoja de personaje…) se dibujan en canvas con los datos del CV. Las únicas imágenes son mi foto, la ilustración de Computerror, la hoja del CV de la mesa, la vista previa para redes y el icono de la pestaña.
- **Acabado cuidado.** Sombreado ambiental, haces de luz de la luna y del flexo, brillo en las luces y un desenfoque que enfoca lo que miras.
- **Rendimiento.** Al entrar se mide cómo va cada equipo, sea un ordenador o un móvil, y la calidad se ajusta sola para que el cuarto vaya fluido (y se recuerda para la próxima visita). Si va justo, primero se quitan los efectos y después se pintan menos fotogramas; la nitidez es lo último que se toca y, aun así, la imagen vuelve a verse entera en cuanto te quedas quieto. También se puede fijar a mano en los ajustes, o con `?calidad=alta`, `media`, `baja` o `minima` en la dirección.
- **Los datos en un solo sitio.** Los datos del CV, tanto en el cuarto como en texto, salen de [`js/data.js`](js/data.js).
- **Para todo el mundo.** En el móvil la cámara se adapta y las fichas salen desde abajo. Con el movimiento reducido activado se quitan las animaciones, y sin WebGL, o si el cuarto no llega a cargar, se abre el CV en texto.

## Estructura

```
index.html             página, HUD, fichas, reproductor y pantalla de carga
css/style.css          estilos del sistema operativo del monitor, las fichas y las demos
js/main.js             cámara, vistas, clics, descubrimientos, logros y render
js/data.js             todo el contenido
js/room.js             la habitación, la ventana con la ciudad y las luces
js/desk.js             la mesa: monitor, PC, flexo, móvil, interruptor y CV impreso
js/figures.js          las figuras de las IAs y sus animaciones
js/walls.js            la vitrina de proyectos, la pared de la cama y la de formación
js/cama.js             la tele con el osu!mania, las consolas, los cubos, el rascador y las mascotas
js/volley.js           la pista de vóley
js/monitor.js          el monitor (perfil y chat) y las preguntas
js/panels.js           las fichas de cada cosa
js/demos.js            las demos de los proyectos
js/trabajos.js         las demos de los otros trabajos: el laboratorio, las frases, los coches y el chat
js/peanas.js           los objetos de encima de la vitrina
js/cvtext.js           el CV en texto, que funciona sin el 3D
js/music.js            la música y su reproductor
js/ajustes.js          la rueda de ajustes: sonido, calidad y pantalla completa
js/device.js           cómo es cada equipo (gráfica, pantalla, hercios) y el ritmo de los fotogramas
js/pipeline.js         la cadena de imagen: suavizado, sombreado ambiental, brillo y desenfoque
js/merge.js            junta las piezas que no se mueven para dibujarlas de una vez
js/look.js             sombreado, color final y desenfoque
js/atmos.js            los haces de luz y el polvo
js/sparkles.js         los destellos de lo que aún no has visto
js/halos.js            el halo de lo que se puede pinchar
js/blob.js             formas redondeadas para las mascotas
js/pets.js             las mascotas de la demo de isi-petracker
js/icons.js, loot.js   iconos de píxel
js/github-activity.js  la actividad de GitHub
js/lib.js              utilidades: geometría, materiales, texturas y animación
assets/                foto, Computerror, CV en PDF y su imagen, vista previa, música e iconos
```

## Ejecutarlo en local

Hace falta un servidor, porque los módulos de JavaScript no cargan abriendo `index.html` con doble clic. Desde la carpeta del proyecto:

```powershell
python -m http.server 8123
```

Y después, abrir <http://localhost:8123/>.

## Cambiar el contenido

Los datos están en [`js/data.js`](js/data.js), comentados campo a campo: perfil, foto, contacto, disponibilidad, proyectos, otros trabajos, habilidades, formación, idiomas, logros, aficiones, asignaturas y la canción de fondo. Un enlace con `'#'` no se muestra.

El CV en PDF (`assets/cv-dario-lopez.pdf`) es un documento aparte, en A4 y a una cara. Si cambia, hay que actualizar también `assets/cv-hoja.jpg`, que es la misma página en imagen para la hoja de la mesa. La actividad de GitHub es una copia del calendario público a 5 de diciembre de 2026.

## Publicación

Se publica con GitHub Pages desde la rama `main` (carpeta raíz); el archivo `.nojekyll` hace que se sirva tal cual. La dirección `https://dariolopez6.github.io/CV-Portfolio/` aparece en las etiquetas de vista previa de `index.html` y en el QR del CV: si el repositorio cambia de nombre, hay que actualizarla en los dos sitios.

## Créditos

- [Three.js](https://github.com/mrdoob/three.js), con licencia MIT.
- Fuentes Pixelify Sans, IBM Plex Sans, IBM Plex Mono y Patrick Hand (SIL Open Font License), servidas desde [Fontsource](https://fontsource.org/). El CV en PDF usa Roboto (licencia Apache 2.0).
- *Flowers*, de The Deli (disco *Vibes 3*): se incluye solo como música de fondo y sus derechos son de su autor.
- Computerror es un diseño propio para [IPOkemon](https://github.com/DarioLopez6/IPOkemon1).

## Autor

**Darío López Martínez** · [GitHub](https://github.com/DarioLopez6) · [LinkedIn](https://www.linkedin.com/in/dario-lopez-martinez) · dariolmar05@gmail.com

El código está a la vista para quien quiera ver cómo está hecho. Los textos, los datos personales y las imágenes son míos: no los reutilices sin preguntar.
