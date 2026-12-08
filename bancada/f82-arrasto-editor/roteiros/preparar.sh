#!/usr/bin/bash
set -euo pipefail
roteiros=$(cd "$(dirname "$0")" && pwd)
pasta=${1:?Informe a pasta de trabalho em /tmp}
mkdir -p "$pasta/f81"
git show origin/aud/f81-abrir-testar:bancada/f81-abrir-testar/roteiros.tar.gz |
  tar -xz -C "$pasta/f81"
bash "$pasta/f81/preparar-f81.sh" "$pasta/f81"
cp "$roteiros"/{editor-f82.mjs,gestos.mjs,unidade-f82.sh} "$pasta/f81/"
cp "$roteiros"/{lancar.sh,oficial.sh,resumir-f82.mjs,conferir-provas.mjs,triagem.sh,retestar.sh,repetir-aberturas.sh,sondar-abertura.sh,diagnostico.sh,preparar-sem-raster.mjs,sondar-sem-raster.sh,preparar-captura.mjs,capturar-aberturas.sh,diff-capturas.mjs,rodar-adiar.sh,continuar-adiar.sh} "$pasta/"
gzip -dc "$roteiros/f81.patch.gz" | patch --batch --quiet -d "$pasta/f81" -p0
chmod +x "$pasta/lancar.sh" "$pasta/f81/unidade-f82.sh"
