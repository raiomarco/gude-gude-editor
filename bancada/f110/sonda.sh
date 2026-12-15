set -euo pipefail
t=$1
cd "$t/aud"
a=$(git merge-tree --write-tree 1fe4434 dba0472)
b=$(git merge-tree --write-tree c74bdf8 dba0472)
[[ $a = 28a65a7906dcbcd753ac924e3a4d6f75a0ca068e && $b = 3e78dd317bf870e73cf873edbf643b97d6eec41b ]]
export SONDA
SONDA=$(jq -cn --arg a "$a" --arg b "$b" '[["13",$a],["14",$b],["17","dba0472a80d7a46f3db8978858a7fe83d24099b2"]]')
cd "$t"
python3 -I aud/bancada/f110/sonda.py "$t"
node --check r5/sonda.mjs
export R8_CONTROLES='{"caso":"ciclo/2/maratona","fim":11}'
export REFERENCIA
REFERENCIA=$(jq -cs 'map(select(.caso=="ciclo/2/maratona" and .tipo=="controle"))[0].hashes' bancada/r8b-2/resultados/r5-rtx-1-2-w1.jsonl)
sed -e 's@r5/provar.mjs@r5/sonda.mjs@g' -e 's@/e/rgba@/e/fontes@g' perfil.sh > perfil-sonda.sh
bash perfil-sonda.sh "$t" r5 rtx 1 2 1 > e/sonda.jsonl
