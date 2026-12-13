#!/usr/bin/bash
set -euo pipefail
t=$1
R=$(cd "$(dirname "$0")" && pwd)
case "$t" in /tmp/gude-f100-*) ;; *) exit 2;; esac
mkdir -p "$t"/{bancada295,base,desenho-cache,diagnostico-testar,worker-testar-a4,refs,f85}
git archive 6b8e269 bancada | tar -xf - -C "$t/bancada295"
git archive b340a53 | tar -xf - -C "$t/base"
git archive v295/diagnostico-testar-2 | tar -xf - -C "$t/diagnostico-testar"
for nome in desenho-cache worker-testar-a4; do
  git archive origin/"v295/$nome" | tar -xf - -C "$t/$nome"
done
git archive 3219795 bancada/r6a/README.md | tar -xf - -C "$t/refs"
git archive 5a25273d5c31c7b8c173668b3f23854629f1218c bancada/r6b1/roteiros | tar -xf - -C "$t/refs"
git archive 8f2ebea bancada/r6b2/roteiros | tar -xf - -C "$t/refs"
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar -xf - -C "$t/f85"
bash "$t/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$t/f85"
python3 -I "$t/refs/bancada/r6b2/roteiros/preparar-imagem.py" "$t"
python3 -I "$R/preparar-imagem.py" "$t"
node --no-warnings "$R/gerar-pista-v295.mjs" "$t"
conflito=$(git merge-tree --write-tree v295/diagnostico-testar-2 origin/v295/worker-testar-a4) || [[ $? = 1 ]]
arvore=${conflito%%$'\n'*}
git show "$arvore:externo.js" > "$t/unido-externo.js"
python3 -I "$R/unir-diagnostico.py" "$t/unido-externo.js"
node --check "$t/unido-externo.js"
export GIT_INDEX_FILE="$t/index-combinado"
git read-tree "$arvore"
git update-index --cacheinfo "100644,$(git hash-object -w "$t/unido-externo.js"),externo.js"
git write-tree > "$t/arvore-diagnostico-worker"
python3 -I "$R/parear.py" "$t"
