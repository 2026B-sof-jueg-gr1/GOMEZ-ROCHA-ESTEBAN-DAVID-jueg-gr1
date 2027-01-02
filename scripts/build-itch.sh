#!/usr/bin/env bash
# ==========================================================================
# Construye dist/: versión HTML5 lista para subir a itch.io.
# Uso (desde cualquier directorio): bash scripts/build-itch.sh
#
# Solo incluye lo que el juego necesita en tiempo de ejecución:
#   index.html, favicon.svg, js/, vendor/phaser.min.js, audio/ (2 pistas)
# No incluye landing, documentación, herramientas ni archivos de desarrollo.
# ==========================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"

rm -rf "$DIST"
mkdir -p "$DIST/js" "$DIST/vendor" "$DIST/audio"

cp "$ROOT/game/index.html" "$DIST/index.html"
cp "$ROOT/game/favicon.svg" "$DIST/favicon.svg"
cp -R "$ROOT/game/js/." "$DIST/js/"
cp "$ROOT/game/vendor/phaser.min.js" "$DIST/vendor/phaser.min.js"
cp "$ROOT/game/vendor/PHASER-LICENSE.txt" "$DIST/vendor/PHASER-LICENSE.txt"

# Solo las pistas activas en tiempo de ejecución (nivel 1 vadim, nivel 2 chulla y nivel 3 jilguerito).
cp "$ROOT/game/audio/chulla-quiteno-letra_hzqT8Idu.mp3" "$DIST/audio/"
cp "$ROOT/game/audio/jilguerito_AVMUmdQx.mp3" "$DIST/audio/"
cp "$ROOT/game/audio/vadim-makes-sound-atlas-ecuador.mp3" "$DIST/audio/"

# ---------------------------- Validaciones ----------------------------
fail() { echo "ERROR: $*" >&2; exit 1; }

[[ -f "$DIST/index.html" ]] || fail "dist/index.html no existe"
[[ -f "$DIST/js/main.js" ]] || fail "dist/js/main.js no existe"
[[ -f "$DIST/vendor/phaser.min.js" ]] || fail "dist/vendor/phaser.min.js no existe"

# El índice de itch debe ejecutar directamente el juego, no la landing.
grep -q 'id="game"' "$DIST/index.html" || fail "dist/index.html no parece la entrada del juego"
grep -q 'vendor/phaser.min.js' "$DIST/index.html" || fail "dist/index.html no carga Phaser local"
grep -q 'js/main.js' "$DIST/index.html" || fail "dist/index.html no carga js/main.js"
if grep -q '\.\./' "$DIST/index.html"; then
  fail "dist/index.html contiene rutas relativas que salen de dist/"
fi

# Comprobar que cada src/href local del HTML existe dentro de dist.
while IFS= read -r ref; do
  [[ -z "$ref" ]] && continue
  case "$ref" in
    http://*|https://*|data:*|mailto:*|'#'*) continue ;;
  esac
  target="$DIST/${ref%%\?*}"
  [[ -f "$target" ]] || fail "Referencia local inexistente en dist/index.html: $ref"
done < <(grep -oE '(src|href)="[^"]+"' "$DIST/index.html" | sed -E 's/^(src|href)="//; s/"$//')

# Comprobar que los módulos de audio referenciados por escenas/niveles están en dist.
for audio in "chulla-quiteno-letra_hzqT8Idu.mp3" "jilguerito_AVMUmdQx.mp3" "vadim-makes-sound-atlas-ecuador.mp3"; do
  [[ -f "$DIST/audio/$audio" ]] || fail "Falta audio en dist: $audio"
  grep -rq "$audio" "$DIST/js/" || fail "js/ no referencia $audio"
done

# No deben colarse archivos internos.
for forbidden in "docs" "tools" "README.md" "GDD.md"; do
  if [[ -e "$DIST/$forbidden" ]]; then
    fail "Archivo interno inesperado en dist: $forbidden"
  fi
done

echo "dist/ listo para itch.io:"
find "$DIST" -type f | sort | sed "s|^$ROOT/||"
