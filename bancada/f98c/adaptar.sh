#!/usr/bin/bash
set -euo pipefail
t=$1
base=5299be87ce43086fd786c780f135676cb8c8be94
sed -i -e "s/b340a533a79563364de8735aaa85bf66395daf67/$base/g;s/b340a53/$base/g" \
 -e 's/ === "1" \&\& id === "candidata";/ === "1";/g' \
 -e 's/tomar("base", caso);/tomar("base", caso, worker);/g' \
 -e 's/dir === "d" \&\& (opcao.worker/(opcao.worker/' \
 -e 's/gude-r6c-/gude-f98c-/g' \
 "$t/navegador.sh" "$t/oficial/3d/medir.mjs" "$t/cortes/f85-exec/prova/f81/3d/medir-f85.mjs" \
 "$t/oficial/bancada/rodada-v2.9/pixels.mjs" "$t/checkpoints/scripts/browser-f94.mjs"
# Na repetição isolada, preserve também câmera e tamanho da abertura.
sed -i 's/estadoConferido:true, cortes:t.cortes/estadoConferido:true, abertura:t.config.abertura, cortes:t.cortes/' "$t/oficial/3d/medir.mjs"
