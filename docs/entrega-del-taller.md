# Entrega del taller — «El Alma, el Escaparate y la Fábrica Automática»

**Proyecto:** El Último Chulla: El Resplandor de Quito
**Repositorio:** <https://github.com/2026B-sof-jueg-gr1/GOMEZ-ROCHA-ESTEBAN-DAVID-jueg-gr1>
**Rama de trabajo:** `main` · **Último commit existente antes del taller:** `27b4d80 correcion itch io`

> **Estado general:** las cinco misiones están implementadas en el árbol de trabajo local y
> validadas con pruebas automatizadas. **No se ha hecho `git commit`, `git push` ni ninguna
> publicación**, porque el taller exige autorización explícita del equipo para esos pasos. Los
> workflows de CI/CD están creados y validados sintácticamente, pero **no se declaran funcionales
> hasta que exista una ejecución real en verde en GitHub Actions**.

---

## 1. Checklist de misiones

### Misión 1 — El Alma

Documento: [`docs/narrativa-y-diseno.md`](./narrativa-y-diseno.md)

- [x] **Nombre comercial conservado:** «El Último Chulla: El Resplandor de Quito» (no se inventó
      una marca nueva).
- [x] **Logline** y sinopsis breve.
- [x] **Lore:** Quito se apaga; el último Chulla, guardián de la memoria y del compás, recorre la
      Plaza Grande y los Andes. Dos fragmentos de luz: *Plaza Grande — «El Chulla Quiteño»* y
      *Quito Andino — «Jilguerito» (Yarina)*.
- [x] **Identidad visual:** paleta, tipografías, arte procedural y personalidad de la interfaz.
- [x] **Resonancia ludonarrativa** (apartados a–e): por qué la mecánica de ritmo, la barra de LUZ,
      los combos y el desbloqueo de niveles cuentan la historia.
- [x] **Justificación académica** y tabla de síntesis.
- [x] La historia se declara **ficción inspirada en los apagones de Quito**, no un relato
      documental; sin combate, enemigos con IA ni muerte del personaje.

### Misión 2 — Legalidad

Documento: [`docs/legalidad-y-licencias.md`](./legalidad-y-licencias.md)

- [x] **Clasificación orientativa** (no oficial): **ESRB E (Everyone)** y **PEGI 3**, con
      justificación, descriptores y texto para la ficha.
- [x] **Auditoría de propiedad intelectual** en tabla, con «Pendiente de verificar» en todo lo
      que no se pudo comprobar:
  - «El Chulla Quiteño» — dominio popular ecuatoriano; **grabación incluida: pendiente de verificar**.
  - «Jilguerito» — atribuida a **Yarina**; composición y **grabación: pendientes de verificar**.
  - Stems de batería (`audio [drums] - *.mp3`) y `recall.mp3` (prototipo): **pendientes de verificar**.
  - **Phaser 3.80.1 — MIT** (Phaser Studio Inc.), licencia copiada a `game/vendor/PHASER-LICENSE.txt`.
  - Arte procedural, código, diseño y documentación: equipo del proyecto; **sin archivo `LICENSE`**
    todavía (por defecto, todos los derechos reservados).
- [x] **Advertencia:** que una canción sea tradicional no libera automáticamente una grabación
      concreta; la atribución no sustituye una licencia.
- [x] **Muro de Honor** con la tabla de créditos y su estado de verificación (usada también en la
      landing).
- [x] **Privacidad:** solo `localStorage` (clave `elultimochulla.v1`), sin cuentas, anuncios,
      analítica ni peticiones externas en ejecución; Phaser se sirve localmente.

### Misión 3 — El Escaparate

- [x] **Reorganización del repositorio:**
  - `mi-primer-juego/` → `game/` (con `git mv`, conservando historial).
  - `game/` contiene `index.html`, `js/` (11 módulos), `audio/`, `tools/`, `vendor/` y los tres
    archivos del prototipo anterior (`game.js`, `nivel-chulla.js`, `nivel-pasillo.js`) intactos.
  - `game/index.html` carga **Phaser local** (`vendor/phaser.min.js`) en lugar del CDN jsDelivr.
  - Nuevo `game/favicon.svg` y metadatos (`description`, icono) en la entrada del juego.
- [x] **Landing page en la raíz** (`index.html` + `presentacion.css` + `assets/landing.js`):
  - Estilo retro arcade / pixel art / Ecuador / música-electricidad, en HTML, CSS y JS nativos.
  - Secciones **A–H**: Hero con «▶ JUGAR AHORA» → `./game/index.html`; Sobre el juego; Cómo jugar
    con los **controles reales** y un pad de demostración interactivo; Características;
    Clasificación (ESRB E / PEGI 3); Muro de Honor; Créditos del proyecto; Footer.
  - Responsive (breakpoints 1080/900/720/480), menú hamburguesa en móvil, navegación por teclado,
    foco visible, contrastes, animaciones moderadas y respeto a `prefers-reduced-motion`.
  - SEO y Open Graph/Twitter con `assets/og-cover.png` (1200 × 630).
- [x] **GitHub Pages:** `.github/workflows/pages.yml` (push a `main` + `workflow_dispatch`;
      valida archivos, `configure-pages@v5`, `upload-pages-artifact@v3`, `deploy-pages@v4`).
- [x] **Rutas relativas** en todo el sitio (compatible con subcarpeta de proyecto de Pages).
- [x] `docs/GDD.md` actualizado: referencias `mi-primer-juego` → `game`.

### Misión 4 — Itch.io

Documento: [`docs/itch/publicacion-itch.md`](./itch/publicacion-itch.md)

- [x] **Nombre comercial**, descripción comercial, descripción corta y **etiquetas**.
- [x] **Clasificación** para la ficha (ESRB E / PEGI 3 orientativos).
- [x] **Recursos gráficos:**
  - Portada 630 × 500: `docs/itch/portada-630x500.png`.
  - Cuatro capturas reales 1280 × 720 en `docs/itch/capturas/` (inicio, menú, mapa, jugabilidad).
- [x] **Paquete HTML5 `dist/`** generado con `scripts/build-itch.sh`:
  - `dist/index.html` ejecuta **directamente el juego** (no la landing).
  - Solo lo necesario en tiempo de ejecución: `index.html`, `favicon.svg`, `js/`, `vendor/` y las
    dos pistas usadas. **16 archivos, ~7,6 MB.**
  - Sin documentación interna, workflows, herramientas ni stems de batería.
  - Probado dentro de un `<iframe>`: Phaser arranca, se crea el canvas y **no hay peticiones
    externas**.
- [x] **No se crearon cuentas ni se publicó nada.** Los pasos de configuración están documentados.

### Misión Legendaria — CI/CD con Butler

Workflow: [`.github/workflows/itch-deploy.yml`](../.github/workflows/itch-deploy.yml)
(sustituye al antiguo `deploy-itchio.yml`, eliminado con `git rm`)

- [x] Disparadores: `push` a `main` que afecte a `game/**`, `scripts/build-itch.sh` o al workflow,
      y `workflow_dispatch`.
- [x] Pasos: `actions/checkout@v4` → `bash scripts/build-itch.sh` → validación de `dist/`
      (existe `index.html`, sin `.md/.py/.yml`) → instalación de Butler desde
      `https://broth.itch.zone/butler/linux-amd64/LATEST/archive/default` → `butler version` →
      `butler push dist "${ITCH_TARGET}:${ITCH_CHANNEL}" --userversion "${GITHUB_RUN_NUMBER}"` →
      `butler status` → informe de fallo si algo se rompe.
- [x] **Permisos mínimos:** `contents: read`. La API Key se toma de `secrets.BUTLER_API_KEY` y el
      destino de `vars.ITCH_TARGET`; el workflow falla con un mensaje claro si faltan.
- [x] **No se inventaron** usuario ni identificador de itch.io: los valores de referencia
      (`guaynaa1508/el-ultimo-chulla`, ya enlazados por el proyecto) están marcados como
      **pendientes de confirmar** por el equipo.
- [ ] **Ejecución real en verde en GitHub Actions:** pendiente (requiere secretos/variables y
      autorización para `push` o ejecución manual). Hasta entonces **no se declara funcional**.

---

## 2. Pruebas ejecutadas

Todas las pruebas se hicieron sobre el proyecto reorganizado, servido en local con
`python -m http.server 8000 --bind 127.0.0.1`, usando Playwright con Chrome headless.

| # | Prueba | Resultado |
|---|---|---|
| 1 | Línea base antes de tocar nada (landing → juego) | El canvas cargaba; único error: 404 de `/favicon.ico` |
| 2 | Landing tras el rediseño (escritorio y móvil 390 × 844) | Título y `h1` correctos, 8 secciones presentes, 5 enlaces a `./game/index.html`, `overflowX: 0`, sin errores de consola |
| 3 | Interacción de la landing | Menú hamburguesa abre en móvil; el pad de demostración responde a la tecla `D` (Web Audio) |
| 4 | Partida completa Nivel 1 — Plaza Grande (autoplay, velocidad ×2) | Boot → Intro → Menú → Mapa → Juego; 139 notas acertadas, 0 fallos, precisión 1,0, LUZ 100, puntaje 43 245, rango **GUARDIÁN DE LA LUZ**, `won: true`; se desbloquea `jilguerito` |
| 5 | Partida completa Nivel 2 — Quito Andino (autoplay, estado previo sembrado) | 120 notas (21 sostenidas), 120 acertadas, 0 fallos, LUZ 100, puntaje 38 333, `won: true`; `fragments: 2`, ambos niveles completados; el botón FINAL lleva a la escena `Final` |
| 6 | Paquete `dist/` en iframe | 1 canvas, `isBooted: true`, Phaser 3.80.1, escena activa `Boot`, **0 recursos externos**, 0 errores |
| 7 | Validación de `scripts/build-itch.sh` | `bash -n` sin errores; ejecución real: 16 archivos, ~7,6 MB, todas las comprobaciones en verde |
| 8 | Validación YAML de ambos workflows | Correcta con PyYAML (en YAML 1.1 la clave `on` se lee como `True`, comportamiento esperado) |
| 9 | Búsqueda de secretos/credenciales en el repo | Sin contraseñas, tokens ni API keys; solo referencias a `secrets.BUTLER_API_KEY` |
| 10 | Enlaces y recursos locales de la landing | Todos resuelven; sin rutas `../` en `dist/` |

> **Nota:** los autoplay introducen las pulsaciones en el instante exacto de cada nota, por lo que
> precisión 1,0 y LUZ 100 son el resultado esperado de una prueba de mecánicas, no una medida de
> dificultad para una persona. Las capturas de `docs/itch/capturas/` provienen de partidas reales
> en Chrome.

### Errores encontrados y corregidos durante el taller

| Error | Causa | Corrección |
|---|---|---|
| 404 de `/favicon.ico` en landing y juego | No había icono | Se añadieron `assets/favicon.svg` y `game/favicon.svg` con `<link rel="icon">`; re-prueba sin errores |
| El párrafo `.note` de la sección «Sobre el juego» aparecía desplazado | Colisión con la regla CSS `.note` de las notas del carril | Selector acotado a `.lane .note` (también en `prefers-reduced-motion`) |
| Texto del pie desbordaba la portada 630 × 500 | Ancho y tipografía demasiado grandes | `.art` a 308 px, pie a 10 px con `nowrap`; portada regenerada |
| `itch-deploy.yml` con un fallback enrevesado para `--userversion` | Borrador inicial | Simplificado a `butler push ... --userversion "${GITHUB_RUN_NUMBER}"` |
| Licencia de Phaser: 404 en la ruta de *tags* | Ruta incorrecta en GitHub | Descargada de `raw.githubusercontent.com/phaserjs/phaser/v3.80.1/LICENSE.md` |

---

## 3. Archivos creados, modificados y movidos

**Creados**

- `index.html`, `presentacion.css` (reescritos como landing), `assets/landing.js`,
  `assets/favicon.svg`, `assets/hero-art.png`, `assets/cover.html`, `assets/cover-itch.html`,
  `assets/og-cover.png`
- `game/favicon.svg`, `game/vendor/phaser.min.js`, `game/vendor/PHASER-LICENSE.txt`
- `docs/narrativa-y-diseno.md`, `docs/legalidad-y-licencias.md`, `docs/entrega-del-taller.md`
- `docs/itch/publicacion-itch.md`, `docs/itch/portada-630x500.png`, `docs/itch/capturas/*.png`
- `scripts/build-itch.sh`, `dist/` (generado)
- `.github/workflows/pages.yml`, `.github/workflows/itch-deploy.yml`

**Modificados**

- `game/index.html` (Phaser local, metadatos, favicon), `docs/GDD.md` (rutas), `README.md`
  (reescrito con enlaces, estructura, publicación, licencias y estado CI/CD)

**Movidos / eliminados (con Git, sin commit)**

- `mi-primer-juego/**` → `game/**` (`git mv`)
- `.github/workflows/deploy-itchio.yml` eliminado (`git rm`), reemplazado por `itch-deploy.yml`

**No modificados:** toda la lógica del juego (`game/js/*.js`), los datos de niveles, los audios,
las herramientas Python de `game/tools/` y los archivos del prototipo anterior.

---

## 4. Funcionalidades conservadas

- Las mismas canciones, niveles, patrones y tiempos (Chulla Quiteño: 134,2 BPM, 139 notas;
  Jilguerito: 110 BPM, 120 notas con 21 sostenidas).
- Los mismos controles (`D F J K`, táctil, `P`, `Esc`, `R`, `M`, `Espacio`/`Enter`).
- Las mismas reglas: ventanas de precisión, juicios, combos ×1–×4, barra de LUZ, umbral de 40 %
  de precisión y 40 % de luz, rangos, desbloqueo del segundo nivel y progreso en `localStorage`.
- El mismo motor **Phaser 3.80.1** (ahora local, sin CDN).
- El mismo arte procedural, audio sintetizado y escenas narrativas.
- Se conservó el prototipo anterior (`game/game.js`, `nivel-chulla.js`, `nivel-pasillo.js`) sin
  tocarlo, aunque la versión actual no lo carga.

---

## 5. Acciones que requieren autorización del equipo

Ninguna de estas acciones se ejecutó; todas necesitan que el equipo las autorice o las haga:

1. **Revisar y confirmar los cambios** en el árbol de trabajo (`git status`, `git diff`).
2. **Crear el commit** y **hacer `git push` a `main`** (requisito para que se disparen Pages y el
   workflow de itch.io).
3. **GitHub → Settings → Pages → Build and deployment → Source: GitHub Actions** (una sola vez).
4. **Configurar en GitHub:**
   - Secret `BUTLER_API_KEY` (API Key de itch.io; nunca en archivos).
   - Variable `ITCH_TARGET` = `guaynaa1508/el-ultimo-chulla` (ajustar si el proyecto real cambia).
5. **Confirmar la cuenta/proyecto de itch.io** (`guaynaa1508` / `el-ultimo-chulla`) y crear el
   proyecto de tipo HTML si aún no existe.
6. **Verificar los derechos de los audios** (grabaciones de «El Chulla Quiteño» y «Jilguerito»,
   stems de batería) antes de distribuir públicamente el juego. La publicación queda condicionada
   a esa verificación.
7. **Decidir la licencia** del código y el arte propios (hoy no hay archivo `LICENSE`).
8. **Ejecutar los workflows** (push o *Run workflow*) y comprobar que ambos terminan en verde;
   solo entonces se podrá marcar el CI/CD como funcional y actualizar el estado en `README.md`
   y `docs/itch/publicacion-itch.md`.

---

## 6. Resumen de cumplimiento

| Misión | Entregable principal | Estado |
|---|---|---|
| 1 — El Alma | `docs/narrativa-y-diseno.md` | Completada |
| 2 — Legalidad | `docs/legalidad-y-licencias.md` | Completada (con puntos «pendientes de verificar») |
| 3 — El Escaparate | `index.html`, `game/`, `assets/`, `.github/workflows/pages.yml` | Completada y probada en local |
| 4 — Itch.io | `docs/itch/publicacion-itch.md`, portada, capturas, `dist/`, `scripts/build-itch.sh` | Completada (sin publicar) |
| Legendaria — CI/CD | `.github/workflows/itch-deploy.yml` | Creada y validada; ejecución real pendiente |
| Cierre | `README.md`, `docs/entrega-del-taller.md` | Completados |
