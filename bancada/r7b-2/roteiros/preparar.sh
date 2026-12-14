#!/bin/bash
# Na raiz do repositório, com uma pasta temporária vazia.
set -euo pipefail
t=${1:?pasta absoluta}
mkdir -p "$t/tmp"
git archive d4de034 --prefix=base/ | tar -xC "$t"
git archive 5ae63d3 --prefix=pr/ | tar -xC "$t"
git archive c84cb44 --prefix=codificar/ | tar -xC "$t"
git archive 992da96 bancada | tar -xC "$t"
for script in comum pistas codigos; do
  git show "83759ac:bancada/f108/roteiros/$script.mjs" | sed 's|/bancada295/bancada/|/bancada/|g' > "$t/$script.mjs"
done
# Reutilizar o gerador das 132 pistas, sem executar a bateria antiga ao importar.
sed -n '/^let seed=/,/^const quantas=/{ /^const quantas=/!p; }' "$t/codigos.mjs" > "$t/gerar.mjs"
sed -i '1i import {B,defs} from "./comum.mjs";' "$t/gerar.mjs"
git show 0ce83cd:bancada/f107/roteiros/ligacao.mjs | sed 's/\["2.9","2.95"\]/["2.9","2.95","2.96"]/;s/const a=await abrir("base"), b=await abrir("codificar");/const a=await abrir("base"), b=await abrir(process.argv[3]);/' > "$t/ligacao.mjs"
