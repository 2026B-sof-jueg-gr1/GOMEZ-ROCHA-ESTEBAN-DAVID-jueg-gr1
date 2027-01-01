# El Último Chulla — Legalidad, licencias y privacidad

> Documento de la Misión 2. Es una **auditoría técnica y orientativa** elaborada a partir de los
> archivos del repositorio; no constituye asesoría jurídica ni una certificación oficial de
> clasificación de audiencia. Los datos que no pudieron verificarse se marcan como
> **«Pendiente de verificar»**.

---

## 1. Clasificación de audiencia (orientativa)

### 1.1 Propuesta

| Sistema | Clasificación sugerida | Edad recomendada |
|---|---|---|
| **ESRB** (Entertainment Software Rating Board) | **E — Everyone** | Todas las edades |
| **PEGI** (Pan European Game Information) | **PEGI 3** | A partir de 3 años |

> **Aviso:** son clasificaciones **orientativas propuestas por el equipo** a partir del contenido
> real del juego. No son certificaciones oficiales de ESRB ni de PEGI, y no se ha tramitado
> ninguna solicitud ante dichos organismos.

### 1.2 Justificación basada en el contenido real

El contenido del juego se revisó en `game/js/*.js` y en los archivos de audio:

- **No hay violencia**, armas, sangre, heridas, cadáveres ni mutilación. La «oscuridad» o
  «sombra» es una fuerza narrativa sin representación violenta; no existe combate, colisión ni
  muerte del personaje.
- **No hay lenguaje ofensivo.** Los textos de interfaz y los mensajes de combo son expresiones
  positivas y quiteñas («¡De una!», «¡Chulla!», «¡Qué bestia!», «¡Quito se ilumina!»).
- **No hay contenido sexual, desnudos ni sugerencias románticas.** La «serenata» es una
  referencia cultural al chulla quiteño.
- **No hay alcohol, tabaco, drogas ni juegos de apuesta.**
- **No hay compras integradas, anuncios ni interacción en línea** con otros jugadores.
- **No hay chat ni comunicación de usuarios.**
- La dificultad es de coordinación rítmica; el fallo no genera castigo violento ni muerte
  súbita: reduce la precisión, rompe el combo y apaga la luz de la ciudad, y el jugador puede
  reintentar.

### 1.3 Descriptores de contenido

| Sistema | Descriptores | Detalle |
|---|---|---|
| ESRB | **No Descriptors** (sin descriptores de contenido) | No aplica ninguno de los descriptores habituales (violencia, lenguaje, contenido sexual, drogas, apuestas, etc.). |
| PEGI | **Sin contenido potencialmente perjudicial** | No aplica ninguno de los iconos de contenido de PEGI. |

### 1.4 Explicación creativa para la landing page

> **Clasificación orientativa: ESRB E · PEGI 3 — Para toda la familia.**
> Un viaje de ritmo, luz y música quiteña. Sin violencia, sin lenguaje ofensivo y sin
> interacción en línea: solo canciones, tambor y una ciudad que vuelve a encenderse.
> *Clasificación propuesta por el equipo; no es una certificación oficial de ESRB o PEGI.*

---

## 2. Auditoría de propiedad intelectual

### 2.1 Metodología

Se inspeccionaron todos los archivos versionados del repositorio: HTML, CSS, JavaScript,
archivos de audio MP3, herramientas Python y documentación. Se comprobó que:

- **No hay imágenes, sprites, texturas ni fuentes externas** en el juego: el arte se dibuja por
  código con Phaser (formas, gráficos, partículas) y SVG generado en `js/paisaje.js`; la landing
  usa SVG original y CSS.
- **No hay fuentes tipográficas empaquetadas**: se usan fuentes del sistema operativo
  (`Trebuchet MS`, `Segoe UI`, `Courier New`, `sans-serif`).
- **No hay bibliotecas de terceros empaquetadas** salvo Phaser 3.80.1, que se carga desde CDN
  en la versión original y se incluye localmente (misma versión, licencia MIT) en la versión
  reorganizada.
- **Los MP3 no contienen metadatos ID3 de autoría o licencia** (se comprobaron con
  `tools/mp3info.py`: solo duración, frecuencia, bitrate, modo y tamaño). Los nombres de archivo
  incluyen identificadores que parecen provenir de descargas de plataformas de video
  (`_hzqT8Idu`, `_AVMUmdQx`), lo que **no acredita** autoría, permiso ni licencia.

### 2.2 Tabla de auditoría

| Recurso | Archivo | Autor | Licencia | Fuente |
|---|---|---|---|---|
| Canción «El Chulla Quiteño» (composición) | — | Identificada por el proyecto como **dominio popular ecuatoriano**; autor/compositor **pendiente de verificar** | **Pendiente de verificar** (dominio popular no equivale a licencia libre de la grabación) | Cultura popular ecuatoriana; sin documentación en el repositorio |
| Grabación «El Chulla Quiteño» | `game/audio/chulla-quiteno-letra_hzqT8Idu.mp3` (72.07 s, 320 kbps, 2.88 MB) | **Pendiente de verificar** (intérprete/grabación no acreditados en el archivo) | **Pendiente de verificar** | Archivo local; el nombre sugiere descarga externa, origen no documentado |
| Canción «Jilguerito» (composición) | — | Atribuida por el proyecto a **Yarina** (agrupación); autoría de la composición **pendiente de verificar** | **Pendiente de verificar** | Atribución tomada de `game/js/escenas.js` (créditos del juego); sin contrato ni licencia en el repositorio |
| Grabación «Jilguerito» | `game/audio/jilguerito_AVMUmdQx.mp3` (90.05 s, 320 kbps, 3.60 MB) | **Pendiente de verificar** (Yarina como intérprete según el proyecto; productor/sello no acreditados) | **Pendiente de verificar** | Archivo local; el nombre sugiere descarga externa, origen no documentado |
| Stem de batería — «El Chulla Quiteño» | `game/audio/audio [drums] - chulla.mp3` (72.07 s, 64 kbps, 2.63 MB) | **Pendiente de verificar**; aparentemente derivado de la grabación anterior (separación de pistas) | **Pendiente de verificar** (obra derivada de la grabación) | Generado/obtenido por el equipo; sin documentación |
| Stem de batería — «Jilguerito» | `game/audio/audio [drums] - jilgero.mp3` (90.07 s, 64 kbps, 2.90 MB) | **Pendiente de verificar**; aparentemente derivado de la grabación anterior | **Pendiente de verificar** (obra derivada de la grabación) | Generado/obtenido por el equipo; sin documentación |
| Pista «recall» (demo) | `game/audio/recall.mp3` (30.07 s, 320 kbps, 1.20 MB) | **Pendiente de verificar** | **Pendiente de verificar** | Archivo local; usada solo por el prototipo antiguo `game/game.js` (modo DEMO), **no** por la versión actual del juego |
| Arte procedural del juego (escenarios, héroe, partículas, paisaje SVG) | `game/js/arte.js`, `heroe.js`, `paisaje.js`, `escenas.js`, `juego.js` | Equipo del proyecto (código original en el repositorio) | **Pendiente de definir** (el repositorio no incluye archivo `LICENSE`) | Creación propia; verificado por inspección del código |
| Arte e ilustraciones de la landing (SVG, CSS, composiciones pixel art) | `index.html`, `presentacion.css`, `assets/*` | Equipo del proyecto (recursos originales creados para este taller) | **Pendiente de definir** | Creación propia |
| Código fuente del juego y de la landing | `game/js/*.js`, `index.html`, `presentacion.css` | Equipo del proyecto; autor del repositorio según Git: **Esteban David Gómez Rocha** (`estebanda2k1`) | **Pendiente de definir** | Repositorio GitHub del proyecto |
| Patrones de notas y datos de batería | `game/js/niveles.js`, `game/js/drums.js` | Equipo del proyecto (generados por `game/tools/*.py` a partir de las grabaciones) | **Pendiente de definir**; su uso depende de los derechos de las grabaciones | Análisis de audio propio |
| Herramientas de análisis de audio | `game/tools/*.py`, `*.json` | Equipo del proyecto | **Pendiente de definir** | Scripts propios; usan `numpy` y `miniaudio` (dependencias de desarrollo, no se distribuyen en `dist/`) |
| Motor Phaser | `game/vendor/phaser.min.js` (copia local) y carga original desde `cdn.jsdelivr.net/npm/phaser@3.80.1` | **Phaser Studio Inc.** (antes Photon Storm Ltd.) | **MIT** | <https://phaser.io> · <https://github.com/phaserjs/phaser> · licencia MIT |
| Fuentes tipográficas | — (fuentes del sistema) | Microsoft / sistema operativo del usuario | Licencias del sistema operativo; no se redistribuyen archivos | `Trebuchet MS`, `Segoe UI`, `Courier New`, `sans-serif` |
| Web Audio API, Canvas, HTML5 | — | Estándares W3C / implementaciones del navegador | Estándares abiertos; no se distribuye código de terceros | Navegador del usuario |
| GitHub Actions (`actions/checkout`, `configure-pages`, `upload-pages-artifact`, `deploy-pages`) | `.github/workflows/pages.yml` | GitHub, Inc. | Términos de GitHub; acciones oficiales | <https://github.com/actions> |
| Butler (CLI de itch.io) | `.github/workflows/itch-deploy.yml` | itch.io / Leafo | Herramienta oficial de itch.io, descargada en tiempo de ejecución | <https://itch.io/docs/butler/> |

### 2.3 Advertencia específica sobre las canciones ecuatorianas

1. **«El Chulla Quiteño»** es una pieza de la cultura popular ecuatoriana. Que la **composición**
   se considere de dominio popular **no significa automáticamente** que una **grabación**
   concreta esté libre de derechos: la grabación, la interpretación, el arreglo y la
   masterización pueden tener derechos propios (intérpretes, productor fonográfico, arreglista).
   El archivo incluido no tiene metadatos que acrediten autor, intérprete, sello ni licencia.
2. **«Jilguerito»** se atribuye a **Yarina** en el propio juego. La atribución **no equivale a
   autorización**: no consta en el repositorio un permiso escrito, contrato, licencia o
   declaración de uso para la grabación incluida.
3. **Stems de batería:** los archivos `audio [drums] - chulla.mp3` y `audio [drums] - jilgero.mp3`
   parecen derivados de las grabaciones. Al ser obras derivadas, su distribución arrastra los
   mismos derechos de la grabación de origen.
4. **`recall.mp3`** no se usa en la versión actual, pero está versionado en el repositorio; su
   autoría y licencia también están pendientes de verificar.

### 2.4 Acciones recomendadas antes de publicar comercialmente

- [ ] Confirmar autoría, intérprete y sello de cada grabación (escuchar créditos, buscar registro
      en la Sociedad de Autores y Compositores del Ecuador o en la entidad de gestión que
      corresponda, y conservar evidencia).
- [ ] Obtener autorización escrita de los titulares de derechos de las grabaciones de
      «El Chulla Quiteño» y «Jilguerito» (o sustituirlas por grabaciones propias, de dominio
      público documentado o con licencia compatible).
- [ ] Confirmar que los stems de batería derivados pueden distribuirse en los mismos términos.
- [ ] Decidir y añadir un archivo `LICENSE` para el código y el arte original del equipo.
- [ ] Si se mantiene `recall.mp3` en el repositorio, verificar sus derechos o retirarlo de las
      versiones publicadas.
- [ ] Revisar que la landing no afirme licencias no verificadas (esta auditoría ya lo evita).

> **Estado de publicación:** el juego puede usarse con fines académicos y de portafolio dentro
> del repositorio, pero **la redistribución pública en itch.io o GitHub Pages debe considerarse
> condicionada a la verificación de los derechos de audio**. La atribución en el Muro de Honor
> es un reconocimiento cultural, no una licencia.

---

## 3. Muro de Honor (créditos para la landing page)

La landing page incluye esta sección como «Muro de Honor». Cuando un dato no es verificable se
muestra «Pendiente de verificar»; no se inventan autores, licencias ni fuentes.

| Recurso | Autor / creador | Fuente original | Licencia / estado | Enlace de atribución |
|---|---|---|---|---|
| «El Chulla Quiteño» (canción) | Dominio popular ecuatoriano; autoría pendiente de verificar | Tradición musical quiteña | Dominio popular declarado por el proyecto; grabación pendiente de verificar | — |
| Grabación «El Chulla Quiteño» | Intérprete/grabación: pendiente de verificar | Archivo local del proyecto | **Pendiente de verificar** | — |
| «Jilguerito» (canción) | Yarina (atribución del proyecto); composición pendiente de verificar | Agrupación Yarina | **Pendiente de verificar** | — |
| Grabación «Jilguerito» | Yarina (intérprete según el proyecto); grabación pendiente de verificar | Archivo local del proyecto | **Pendiente de verificar** | — |
| Stems de batería de ambos niveles | Pendiente de verificar (derivados de las grabaciones) | Archivo local del proyecto | **Pendiente de verificar** | — |
| Pista «recall» (prototipo) | Pendiente de verificar | Archivo local del proyecto | **Pendiente de verificar** | — |
| Motor **Phaser 3.80.1** | Phaser Studio Inc. (antes Photon Storm Ltd.) | <https://phaser.io> | **MIT** | <https://github.com/phaserjs/phaser/blob/master/license.txt> |
| Arte procedural, escenarios y héroe | Equipo del proyecto | Creación propia en código | Pendiente de definir (sin `LICENSE`) | Repositorio del proyecto |
| Código, diseño y documentación | Equipo del proyecto (autor del repositorio según Git: Esteban David Gómez Rocha) | Repositorio GitHub | Pendiente de definir (sin `LICENSE`) | Repositorio del proyecto |
| Análisis musical y herramientas | Equipo del proyecto | `game/tools/` | Pendiente de definir | Repositorio del proyecto |
| Tipografías | Fuentes del sistema operativo | Sistema del usuario | Licencias del sistema; no se redistribuyen | — |

### 3.1 Texto de créditos del juego (ya implementado)

La escena `Creditos` de `game/js/escenas.js` muestra:

- «El Chulla Quiteño» — dominio popular ecuatoriano.
- «Jilguerito» — Yarina.
- Diseño, código y arte procedural: escenarios, héroe y efectos dibujados por código con
  Phaser 3 (sin imágenes externas).
- Análisis musical: tempo y ataques detectados por flujo espectral sobre las grabaciones
  originales.
- «Hecho con cariño por y para Quito.»

La landing replica y amplía esta información en el Muro de Honor, añadiendo el estado real de
verificación de licencias.

---

## 4. Privacidad y datos

### 4.1 ¿El juego almacena información localmente?

**Sí, únicamente en el navegador del jugador**, mediante `localStorage` con la clave
`elultimochulla.v1` (`game/js/progreso.js`). Guarda:

| Dato | Finalidad |
|---|---|
| `unlocked` (niveles desbloqueados) | Recordar que el nivel 2 se abrió |
| `best`, `bestLight`, `completed`, `fragments` | Mejores puntajes, mejor porcentaje de luz, niveles completados y fragmentos de luz |
| `seenIntro` | No repetir la introducción tras verla |
| `muted`, `musicVol`, `quality` | Preferencias de sonido y calidad de efectos visuales |

Estos datos **no salen del dispositivo**, no se envían a ningún servidor y no identifican a la
persona. El jugador puede borrarlos desde **Configuración → Reiniciar progreso** o limpiando los
datos del sitio en su navegador.

El prototipo antiguo `game/game.js` (no cargado por la versión actual) usa además las claves
`pt_best_*` para récords de sus modos de demostración; tampoco se envían a ningún servidor.

### 4.2 ¿Recopila datos personales?

**No.** El proyecto no implementa:

- cuentas de usuario ni inicio de sesión;
- formularios de contacto ni registro;
- analítica web (Google Analytics, Plausible, etc.);
- cookies propias ni de terceros;
- píxeles de seguimiento o publicidad;
- chat, perfiles públicos ni marcadores en línea.

### 4.3 ¿Utiliza servicios externos?

| Momento | Servicio externo | Finalidad | Observación |
|---|---|---|---|
| Versión original del juego | `cdn.jsdelivr.net` (Phaser 3.80.1) | Descargar el motor Phaser | Dependencia de red; en la versión reorganizada se sustituye por una copia local (`game/vendor/phaser.min.js`) para eliminar esta petición |
| Landing page | Ninguno | — | No carga fuentes, imágenes, scripts ni analítica externos |
| Enlaces del footer / itch | `github.com`, `guaynaa1508.itch.io` | Enlaces de navegación | Solo se contactan si el jugador hace clic |
| GitHub Actions | GitHub, itch.io (Butler) | Despliegue CI/CD | Ocurre en el servidor de CI, no en el navegador del jugador |

Con la copia local de Phaser, **el juego y la landing no realizan peticiones de red a terceros
durante su uso normal**.

### 4.4 Principio aplicado

No se añadió ningún sistema de recopilación de datos, analítica, cookies ni cuentas. La landing
no incorpora rastreadores ni recursos externos. Cualquier analítica futura debería ser opcional,
informada y compatible con la normativa de protección de datos aplicable (en Ecuador, la Ley
Orgánica de Protección de Datos Personales).

---

## 5. Licencia del proyecto

El repositorio **no incluye un archivo `LICENSE`**. Por tanto, el código y el arte original del
equipo están, por defecto, sujetos a los derechos de autor de sus creadores («todos los derechos
reservados»), salvo la licencia MIT de Phaser y las licencias de las herramientas de CI.

Antes de elegir una licencia abierta (MIT, Apache-2.0, CC BY-NC-SA, etc.) hay que decidir qué
permisos se quieren conceder y **resolver la situación de los audios**, que no quedan cubiertos
por una licencia de software. La landing y el README indican explícitamente esta situación.

---

## 6. Referencias

- `game/js/progreso.js` — datos guardados en `localStorage` y clave `elultimochulla.v1`.
- `game/js/escenas.js` — escena de créditos y textos de atribución.
- `game/js/audio.js` — efectos sintetizados con Web Audio (sin archivos externos).
- `game/audio/` — los cinco archivos MP3 auditados.
- `game/tools/mp3info.py` — comprobación de metadatos de audio.
- Documentación de Phaser: <https://phaser.io> · licencia MIT.
- Documentación de Butler: <https://itch.io/docs/butler/>.
