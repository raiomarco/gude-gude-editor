#!/usr/bin/bash
set -euo pipefail
sha=${1:?Informe a revisão do produto}
pasta=/tmp/gude-f89b-provas
roteiros=$(cd "$(dirname "$0")" && pwd)
mkdir "$pasta"
git archive origin/aud/f85-seis-cortes bancada/f85-seis-cortes/roteiros | tar -x -C "$pasta"
git archive origin/aud/f89-pr17-limpo bancada/f89-pr17-limpo/roteiros | tar -x -C "$pasta"
origem="$pasta/bancada/f89-pr17-limpo/roteiros"
bash "$pasta/bancada/f85-seis-cortes/roteiros/preparar.sh" "$pasta"
for arq in pixels.mjs pagina.mjs; do
  rel=bancada/rodada-v2.9/$arq
  git show "origin/bancada-2.9:$rel" > "$pasta/prova/f81/$rel"
done
cp "$origem/"*.sh "$origem/"*.mjs "$origem/"*.py "$pasta/"
patch -d "$pasta/prova/f81" -p0 < "$origem/adaptacoes.patch"
patch -d "$pasta" -p0 < "$roteiros/adaptacoes-a4.patch"
cp "$roteiros/"{dirigido.mjs,resumir.mjs} "$pasta/"
mkdir "$pasta/fisica"
git archive "$sha" | tar -x -C "$pasta/fisica"
