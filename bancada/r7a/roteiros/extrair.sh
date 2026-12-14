#!/bin/bash
# Execute dentro do repositório, com uma pasta temporária vazia como argumento.
set -eu
cd "$(git rev-parse --show-toplevel)"
t=${1:?pasta temporária}
mkdir -p "$t"/{tmp,bancada295,base,pr,codificar}
git archive d4de034 | tar -xC "$t/base"
git archive 6b8e269 | tar -xC "$t/bancada295"
for id in pr codificar; do
  cp -r "$t/base/." "$t/$id/"
  sha=342e314
  if [[ $id == codificar ]]; then sha=c80317e; fi
  # Só o restante. O prefixo da v2.96 e todos os demais módulos ficam intactos.
  sed '/^function ordemDosBlocos9(/,$d' "$t/base/codigo.js" > "$t/$id/codigo.js"
  git show "$sha:codigo.js" | sed -n '/^function ordemDosBlocos9(/,$p' >> "$t/$id/codigo.js"
done
for sha in f96512a 342e314 c80317e; do
  diff -u <(git show d4de034:codigo.js | sed '/^function ordemDosBlocos9(/,$d; /^[[:space:]]*\/\//d') \
          <(git show "$sha:codigo.js" | sed '/^function ordemDosBlocos9(/,$d; /^[[:space:]]*\/\//d')
done
for script in comum pistas codigos; do
  git show "83759ac:bancada/f108/roteiros/$script.mjs" > "$t/$script.mjs"
done
git show 0ce83cd:bancada/f107/roteiros/ligacao.mjs | sed 's/\["2.9","2.95"\]/["2.9","2.95","2.96"]/;s/const a=await abrir("base"), b=await abrir("codificar");/const a=await abrir("base"), b=await abrir(process.argv[3]);/' > "$t/ligacao.mjs"
