# El Último Chulla: El Resplandor de Quito

> **Logline:** Encarna al último Chulla, guardián del compás quiteño, y toca el ritmo de
> canciones ecuatorianas para encender, nota a nota, la luz de Quito frente al apagón.

**El Último Chulla: El Resplandor de Quito** es un juego de ritmo arcade para el navegador,
inspirado en los apagones de Quito y en la música ecuatoriana. Cuando la ciudad se apaga, el
último Chulla —guardián de la memoria y del compás— recorre la Plaza Grande y los Andes
siguiendo el ritmo de «El Chulla Quiteño» y «Jilguerito» (Yarina). Cada acierto enciende
ventanas, faroles y paisajes; cada nivel completado devuelve un fragmento de luz.

- **Jugar en línea (GitHub Pages):** <https://2026b-sof-jueg-gr1.github.io/GOMEZ-ROCHA-ESTEBAN-DAVID-jueg-gr1/>
- **Itch.io:** <https://guaynaa1508.itch.io/el-ultimo-chulla>
- **Repositorio:** <https://github.com/2026B-sof-jueg-gr1/GOMEZ-ROCHA-ESTEBAN-DAVID-jueg-gr1>

---

## Descripción

El juego propone una experiencia breve (alrededor de tres minutos por partida completa) en
formato vertical 400 × 600 adaptado al espacio disponible. El jugador elige un nivel en el mapa
de Quito, escucha la canción y pulsa cuatro carriles al ritmo de las notas que descienden.
Cada nota está anclada a un golpe de batería real de la grabación, y la barra de **LUZ** resume
el desempeño: precisión, combos y avance. Terminar con al menos **40 % de precisión** y **40 %
de luz** entrega un fragmento de luz; completar el primer nivel desbloquea el segundo.

La historia es una **ficción inspirada en los apagones que ha vivido Quito**; no es un relato
documental. La oscuridad es una fuerza narrativa: no hay combate, enemigos con IA ni muerte del
personaje.

## Características

- **Dos niveles musicales** con paisajes, paleta y patrones propios:
  - **Plaza Grande — «El Chulla Quiteño»**: 72 s, 134.2 BPM, 139 notas.
  - **Quito Andino — «Jilguerito» (Yarina)**: 90 s, 110 BPM, 120 notas (99 pulsaciones y 21
    notas sostenidas).
- **Ritmo medido del audio real**: patrones generados por análisis espectral y anclados a los
  golpes de batería (bombo, caja, hi-hat) con ventanas de precisión por nota.
- **Cuatro carriles** (`D F J K`) con notas simples y sostenidas, en teclado o pantalla táctil.
- **Juicios de precisión**: PERFECTO, BIEN, OK y fallo; combos con multiplicador ×1 → ×4.
- **Puntaje, récords y rangos**: cinco rangos, de DESAFINADO a GUARDIÁN DE LA LUZ.
- **Ciudad reactiva**: la barra de LUZ, las ventanas, los faroles, el paisaje y las partículas
  responden al desempeño.
- **Arte procedural**: escenarios, héroe y efectos dibujados por código con Phaser y SVG; sin
  imágenes externas.
- **Progreso local**: desbloqueos, mejores marcas y ajustes se guardan en `localStorage`.
- **Accesibilidad y ajustes**: pausa, reinicio, silencio, volumen de música y calidad de efectos.
- **Sin cuentas, sin anuncios, sin analítica, sin peticiones externas** en tiempo de ejecución
  (Phaser se incluye localmente).

## Tecnologías

| Capa | Tecnología |
|---|---|
| Motor | Phaser 3.80.1 (copia local en `game/vendor/`, licencia MIT) |
| Lenguaje | JavaScript (ES5/ES6 en navegador), HTML5, CSS3 |
| Audio | Web Audio API (efectos sintetizados) + elemento `<audio>` para las pistas |
| Arte | Gráficos procedurales de Phaser + SVG generado por código |
| Herramientas de datos | Python (`numpy`, `miniaudio`) en `game/tools/`, solo para análisis de audio y generación de patrones |
| Landing | HTML + CSS + JavaScript nativo, sin frameworks |
| CI/CD | GitHub Actions, GitHub Pages, Butler (CLI oficial de itch.io) |

No requiere `npm`, bundler ni compilación para jugar.

## Controles

| Acción | Computadora | Pantalla táctil |
|---|---|---|
| Pulsar un carril | `D`, `F`, `J`, `K` (de izquierda a derecha) | Toca el carril correspondiente |
| Nota sostenida | Mantén pulsada la tecla del carril hasta el final de la cola | Mantén pulsado el carril |
| Pausar o continuar | `P` | Botón `| |` |
| Cerrar la pausa | `Esc` | Botón CONTINUAR |
| Reiniciar nivel | `R` | Botón REINICIAR en pausa o resultados |
| Silenciar | `M` | Botón `♪` |
| Avanzar o saltar la introducción | `Espacio` o `Enter` | Toca la pantalla o SALTAR |
| Entrar al mapa desde el menú | `Enter` | Botón JUGAR |
| Continuar tras resultados | `Espacio` | Botón CONTINUAR / SEGUIR |

El nivel **Plaza Grande** está disponible desde el inicio. Al completarlo con el umbral mínimo
se desbloquea **Quito Andino**.

## Estructura del proyecto

```text
GOMEZ-ROCHA-ESTEBAN-DAVID-jueg-gr1/
├── index.html                     # Landing page (GitHub Pages)
├── presentacion.css               # Estilos de la landing
├── assets/                        # Recursos originales de la landing (SVG, JS, portada OG)
├── game/                          # Juego Phaser (antes mi-primer-juego/)
│   ├── index.html                 # Entrada del juego
│   ├── favicon.svg
│   ├── js/                        # Escenas, ritmo, audio, progreso, arte, paisajes, patrones
│   ├── vendor/                    # Phaser 3.80.1 local + licencia MIT
│   ├── audio/                     # Pistas usadas y material de prototipo
│   ├── tools/                     # Scripts Python de análisis musical (desarrollo)
│   ├── game.js                    # Prototipo anterior (no cargado por la versión actual)
│   ├── nivel-chulla.js            # Datos del prototipo anterior (no cargado)
│   └── nivel-pasillo.js           # Datos del prototipo anterior (no cargado)
├── docs/
│   ├── narrativa-y-diseno.md      # Misión 1: identidad, lore y resonancia ludonarrativa
│   ├── legalidad-y-licencias.md   # Misión 2: clasificación, auditoría PI, privacidad
│   ├── entrega-del-taller.md      # Checklist de las misiones y validaciones
│   ├── GDD.md                     # Game Design Document
│   └── itch/
│       ├── publicacion-itch.md    # Misión 4: ficha, textos y pasos de publicación
│       ├── portada-630x500.png    # Portada para itch.io
│       └── capturas/              # Capturas reales del juego (1280 × 720)
├── scripts/
│   └── build-itch.sh              # Construye y valida dist/
├── dist/                          # Paquete HTML5 listo para itch.io (generado)
├── .github/workflows/
│   ├── pages.yml                  # Despliegue automático a GitHub Pages
│   └── itch-deploy.yml            # Publicación automática en itch.io con Butler
└── README.md
```

## Ejecutar localmente

No hay proceso de compilación ni dependencias de npm. Desde la raíz del repositorio inicia un
servidor web local:

```bash
python -m http.server 8000
# o, en Windows si usas el lanzador de Python:
py -m http.server 8000
```

Abre <http://localhost:8000/> para ver la landing page. El botón **JUGAR AHORA** abre
`./game/index.html`; también puedes entrar directamente a
<http://localhost:8000/game/index.html>.

No abras las páginas como `file://`: sirve el proyecto por HTTP para que el navegador cargue los
audios sin problemas. Phaser 3.80.1 está incluido en `game/vendor/`, así que **no necesitas
conexión a internet** para jugar.

### Construir la versión de itch.io

```bash
bash scripts/build-itch.sh
```

El script regenera `dist/` con `index.html` en la raíz, `js/`, `vendor/` y solo las dos pistas
necesarias, y valida que no falte ningún recurso ni se cuelen archivos internos.

### Probar la versión de itch.io localmente

```bash
cd dist && python -m http.server 8080
```

Abre <http://localhost:8080/>: debe ejecutar directamente el juego (no la landing).

## Publicación

### GitHub Pages

El workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) se activa con cada
`push` a `main` y también manualmente (`workflow_dispatch`). Valida los archivos esenciales,
configura Pages, sube el repositorio como artefacto y despliega con `actions/deploy-pages`.

- URL esperada: <https://2026b-sof-jueg-gr1.github.io/GOMEZ-ROCHA-ESTEBAN-DAVID-jueg-gr1/>
- En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
- **Estado:** workflow creado y validado localmente; el primer despliegue real está pendiente
  de que el equipo autorice el `push` a `main`.

### Itch.io

La ficha completa (descripción comercial, descripción corta, etiquetas, clasificación,
portada y capturas) está en [`docs/itch/publicacion-itch.md`](docs/itch/publicacion-itch.md).

El workflow [`.github/workflows/itch-deploy.yml`](.github/workflows/itch-deploy.yml) se activa
con `push` a `main` que afecte a `game/`, `scripts/build-itch.sh` o al propio workflow, y
también manualmente. Construye `dist/`, lo valida, instala Butler y publica en el canal `html5`
usando los secretos/variables de GitHub.

Valores que debe completar el equipo (no se inventan credenciales):

| Nombre | Tipo | Valor de referencia |
|---|---|---|
| `BUTLER_API_KEY` | **Secret** (Settings → Secrets and variables → Actions → Secrets) | API Key generada en itch.io |
| `ITCH_TARGET` | **Variable** (Actions → Variables) | `guaynaa1508/el-ultimo-chulla` (formato `usuario/proyecto`) |

El canal `html5` está definido en el workflow. La API Key **nunca** se escribe en archivos,
código, README ni commits.

- **Estado:** workflow creado y validado sintácticamente (`YAML`); instalación de Butler
  replicada de la documentación oficial. **No se declara funcional hasta que exista una
  ejecución real en verde en GitHub Actions**, que aún no se ha realizado.
- No se han creado cuentas, no se han hecho commits ni `git push`, y no se ha publicado nada.

## Documentación del taller

- [`docs/narrativa-y-diseno.md`](docs/narrativa-y-diseno.md) — nombre, logline, lore, identidad
  visual y resonancia ludonarrativa.
- [`docs/legalidad-y-licencias.md`](docs/legalidad-y-licencias.md) — clasificación orientativa
  ESRB E / PEGI 3, auditoría de propiedad intelectual, Muro de Honor y privacidad.
- [`docs/entrega-del-taller.md`](docs/entrega-del-taller.md) — checklist de las cuatro misiones
  y la misión legendaria, pruebas realizadas y acciones pendientes.
- [`docs/GDD.md`](docs/GDD.md) — Game Design Document.
- [`docs/itch/publicacion-itch.md`](docs/itch/publicacion-itch.md) — preparación de la
  publicación en itch.io.

## Licencias y créditos

El repositorio **no incluye un archivo `LICENSE`**: el código y el arte original del equipo
quedan, por defecto, con todos los derechos reservados hasta que se decida una licencia.

- **Phaser 3.80.1** — Phaser Studio Inc. (antes Photon Storm Ltd.) — **MIT**. Texto en
  `game/vendor/PHASER-LICENSE.txt`.
- **«El Chulla Quiteño»** — dominio popular ecuatoriano; autoría de la composición y derechos de
  la grabación incluida: **pendientes de verificar**.
- **«Jilguerito»** — atribuida a **Yarina**; composición y derechos de la grabación:
  **pendientes de verificar**.
- **Stems de batería** (`audio [drums] - *.mp3`) y pista **`recall.mp3`** (solo prototipo):
  autoría y licencia **pendientes de verificar**.
- **Arte procedural, código, diseño y documentación** — equipo del proyecto (autor del
  repositorio según Git: Esteban David Gómez Rocha).
- **Tipografías** — fuentes del sistema operativo; no se redistribuyen archivos.

> **Aviso:** que una canción sea tradicional o de dominio popular no libera automáticamente una
> grabación concreta. Antes de distribuir públicamente el juego hay que confirmar los permisos de
> los audios. La atribución no sustituye una licencia. Detalle completo en
> [`docs/legalidad-y-licencias.md`](docs/legalidad-y-licencias.md).

## Estado de automatización CI/CD

| Pipeline | Archivo | Validación local | Ejecución real en GitHub |
|---|---|---|---|
| GitHub Pages | `.github/workflows/pages.yml` | Sintaxis YAML y archivos verificados | Pendiente (requiere `push` a `main`) |
| Itch.io + Butler | `.github/workflows/itch-deploy.yml` | Sintaxis YAML, build `dist/` y prueba en iframe local | Pendiente (requiere secretos/variables y `push` o ejecución manual) |

Ambos workflows tienen permisos mínimos: `pages.yml` usa `pages: write` e `id-token: write`
para desplegar; `itch-deploy.yml` solo usa `contents: read` y toma la API Key de
`secrets.BUTLER_API_KEY`.
