#!/usr/bin/bash
set -euo pipefail

destino=${1:?Informe um diretório temporário existente}
harness=bancada/3d-perfil-2

# Reusa a câmera, a fita, o relógio fixo e os controles da F75.
git archive afd9089 "$harness"/{camera.mjs,chromium.sh,executar.sh,instrumentar.mjs,medir.mjs,pagina.mjs,resumir.py} |
  tar -x -C "$destino"
sed -i 's/gude-f75-/gude-f76-/; s/F75 %s/F76 %s/' "$destino/$harness/executar.sh"

# A referência da F73 contém as duas corridas da v2.7 por configuração e
# as aberturas extras na RTX. A F75 usou os mesmos hashes e a mesma cadência.
for raster in b rtx; do
  git show "9b17200:bancada/3d-atlas/evidencias/prova-$raster.jsonl.gz" |
    gzip -dc > "$destino/ref-$raster.jsonl"
done
