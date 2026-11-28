# El Último Chulla

**El Último Chulla: El Resplandor de Quito** es un juego de ritmo para navegador inspirado en los apagones de Quito. El jugador sigue cuatro carriles musicales para recuperar la luz de la ciudad.

## Jugar localmente

El proyecto no requiere un proceso de compilación ni dependencias de npm. Desde la carpeta raíz, inicia un servidor web local:

```powershell
py -m http.server 8000
```

Abre <http://localhost:8000/> para ver primero la página de presentación. Pulsa **Jugar** para abrir `mi-primer-juego/index.html`. También puedes usar la extensión Live Server de Visual Studio Code. No abras las páginas directamente como archivos: sirve el proyecto desde HTTP para evitar problemas del navegador al cargar audio.

El juego carga Phaser 3.80.1 desde jsDelivr, así que necesita conexión a internet para descargar esa biblioteca. Los archivos de audio del juego se cargan desde `mi-primer-juego/audio/`.

## Controles

| Acción | Computadora | Pantalla táctil |
|---|---|---|
| Pulsar un carril | `D`, `F`, `J`, `K` (de izquierda a derecha) | Toca el carril correspondiente |
| Pausar o continuar | `P` | Botón de pausa |
| Reiniciar nivel | `R` | Opción de reinicio en pausa/resultados |
| Silenciar | `M` | Botón de audio |
| Saltar la introducción | `Espacio` o `Enter` | Toca la pantalla |

El segundo nivel se desbloquea al completar el primero con el rendimiento mínimo requerido por el juego.

## Estructura

| Ruta | Contenido |
|---|---|
| `.github/workflows/deploy-itchio.yml` | Publicación automática a itch.io al actualizar el juego en `main` |
| `docs/` | Documentación del proyecto |
| `mi-primer-juego/index.html` | Entrada del juego que se sube a itch.io |
| `mi-primer-juego/js/` | Escenas, lógica de ritmo, audio, progreso, arte y patrones |
| `mi-primer-juego/audio/` | Pistas y stems del juego |
| `mi-primer-juego/tools/` | Scripts y datos de apoyo para analizar audio y generar patrones |
| `index.html`, `presentacion.css` | Página de presentación del repositorio |

## Publicación

### GitHub Pages

Publica la raíz del repositorio. `index.html` será la presentación; los botones **Jugar** llevan a `mi-primer-juego/index.html`. En GitHub, configura **Settings → Pages → Deploy from a branch → `main` → `/(root)`**.

### Publicar automáticamente en itch.io desde GitHub

El workflow `.github/workflows/deploy-itchio.yml` instala Butler, arma un paquete solo con el juego ejecutable y las dos pistas usadas, y lo publica en el canal `html5`. Se ejecuta al subir cambios de `mi-primer-juego/` a `main`, o manualmente desde la pestaña **Actions**.

1. **Prepara la página de itch.io.** Crea el proyecto (o reutiliza el existente) y confirma su URL. El destino actual indicado por la página del proyecto es `guayna1508/el-ultimo-chulla`; el formato requerido es `usuario/proyecto`, sin `https://` ni `.itch.io`.
2. **Crea una API key de Butler.** En itch.io abre la configuración de API keys de tu cuenta y genera una clave.
3. **Guarda la clave como secreto en GitHub.** Abre el repositorio → **Settings → Secrets and variables → Actions → New repository secret**. Nómbralo `BUTLER_API_KEY` y pega el valor. No lo escribas en archivos ni lo publiques en el repositorio.
4. **Configura el destino como variable del repositorio.** En **Settings → Secrets and variables → Actions → Variables → New repository variable**, crea `ITCH_TARGET` con el valor `guayna1508/el-ultimo-chulla`. Si tu proyecto tiene otra URL, usa los fragmentos que aparecen antes y después de `.itch.io/`.
5. **Sube el proyecto a `main`.** Desde la terminal del repositorio ejecuta `git add .`, `git commit -m "Prepara despliegue a itch.io"` y `git push origin main` (o confirma y sincroniza desde VS Code). El workflow se ejecutará automáticamente. También puedes abrir **Actions → Deploy to itch.io → Run workflow** para lanzarlo manualmente.
6. **Comprueba la publicación.** En GitHub, abre la ejecución del workflow y espera el indicador verde. En itch.io revisa la página del proyecto y su canal `html5`.
7. **Activa la reproducción en navegador.** En itch.io, edita el proyecto y selecciona el tipo **HTML**. Tras la primera publicación, marca el canal/build como **HTML5 / Playable in browser**, guarda los cambios e indica el tamaño del marco si itch.io lo solicita. Prueba el juego desde la página pública.

Para las siguientes versiones, basta con subir cambios dentro de `mi-primer-juego/` a `main`; Butler actualizará el mismo canal. El workflow no hace despliegues desde otras ramas.

El repositorio no incluye una licencia de software. Antes de escoger una, decide qué permisos quieres conceder sobre el código. Además, confirma que tienes autorización para distribuir cada grabación musical y stem incluido en `mi-primer-juego/audio/`; la atribución por sí sola no acredita permiso de redistribución.

## Créditos

- “El Chulla Quiteño”: canción ecuatoriana identificada en el juego como de dominio popular; la grabación incluida puede tener derechos propios.
- “Jilguerito”: Yarina; verifica los derechos de la grabación antes de redistribuirla.
- Motor: Phaser 3.80.1, cargado desde jsDelivr.

Documentación oficial: [publicar builds con Butler](https://itch.io/docs/butler/pushing.html) y [instalar Butler para automatización](https://itch.io/docs/butler/installing.html).
