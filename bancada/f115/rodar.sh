#!/usr/bin/bash
set -euo pipefail
t=$1 lote=$2 w=$3 total=$4 sha=$5
f=$t/bancada/f114
registro() {
  date -Is
  cat /proc/loadavg
  awk -F': *' '/^processor/ {p=$2} /^cpu MHz/ && p>=8 && p<=15 {s+=$2; n++} END {printf "mhz8-15 %.0f\n", s/n}' /proc/cpuinfo
}
registro
if [[ ! -e $t/pronto ]]; then
  git archive 687614e bancada/f114 | tar -xC "$t"
  sed 's/gude-f114/gude-f115/g' "$f/preparar.sh" > "$t/montar.sh"
  bash "$t/montar.sh" "$t"
  for k in 1 2; do
    s=f73-rtx-$k-2-w0
    git show "86ca243:bancada/f113/dados/imagens/$s.jsonl.gz" | gzip -dc > "$t/visual/e/$s.jsonl"
  done
  touch "$t/pronto"
fi
echo "$lote $sha w$w $total"
echo "$sha" > "$t/visual/opt.sha"
echo "$sha" > "$t/visual/opt.worker"
export LADO=opt FORMATO=trio
python3 -I "$f/f114b-preparar.py" "$t" "$lote" 3
if [[ ${SONDA:-0} = 1 ]]; then python3 -I "$t/$lote-scripts/sonda.py" "$t/$lote/controles.py"; fi
if [[ ${REPETIR:-0} != 0 ]]; then python3 -I "$t/$lote-scripts/repetir.py" "$t/$lote/sonda.mjs" "$REPETIR"; fi
if [[ ${BARREIRA:-0} != 0 ]]; then python3 -I "$t/$lote-scripts/barreira.py" "$t/$lote/sonda.mjs" "$BARREIRA"; fi
if [[ ${TROCAR:-0} = 1 ]]; then python3 -I "$t/$lote-scripts/trocar.py" "$t/$lote/sonda.mjs"; fi
if [[ ${VIZINHO:-0} = 1 ]]; then python3 -I "$t/$lote-scripts/vizinho.py" "$t/$lote/sonda.mjs"; fi
if [[ ${INTEIRO:-0} != 0 ]]; then python3 -I "$t/$lote-scripts/inteiro.py" "$t/$lote/sonda.mjs" "$INTEIRO" "${PARAR:-0}"; fi
for k in ${DPRS:-1 2}; do
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
  registro
  python3 -I "$t/$lote/controles.py" "$t/visual" "f73-rtx-$k-2-w$w" "tudo-caro-normal-$k-911x697" 72 "$total" 0
  registro
done
