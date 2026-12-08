#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=$1
sed -e '/    res.setHeader("Content-Type"/i\    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");\n    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");' \
    -e '/    const gestos = await pagina.evaluate/i\    assert(await pagina.evaluate(() => crossOriginIsolated));' \
    -e 's/{ tipo: "ambiente", renderer/{ tipo: "ambiente", relogioIsolado: true, renderer/' \
    "$pasta/editor-f82.mjs" > "$pasta/zoom-f83.mjs"
sed 's@"$pasta/editor-f82.mjs"@"$pasta/zoom-f83.mjs"@' \
  "$pasta/rodar-f81.sh" > "$pasta/rodar-zoom-f83.sh"
node --check "$pasta/zoom-f83.mjs"
F82_QUADROS=720 F82_SAIDA=diagnostico-zoom-a \
  bash "$pasta/rodar-zoom-f83.sh" ganho-f82 "$sha" a '^zoom-'
