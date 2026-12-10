#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f89-provas
bancada=$pasta/prova/f81/bancada
repo=$pasta/fisica
sha=${1:?Informe a revisão}
for arq in desenho.js externo.js teste-no-worker.js teste-worker.js; do
  cmp "$repo/$arq" <(git show "$sha:$arq")
done
for arq in conferir.mjs referencia-a174470{,-extra,-estresse,-queda,-botao-e-porta}.json; do
  cmp "$bancada/$arq" <(git show "origin/bancada-2.9:bancada/$arq")
done
python3 -I "$pasta/preparar-fisica-worker.py"
declare -A pids=()
cpu=12
for suf in '' -extra -estresse -queda -botao-e-porta; do
  ref="$bancada/referencia-a174470$suf.json"
  if [[ -z $suf && -f $pasta/fisica.log ]] && rg -q '^OK: tudo idêntico' "$pasta/fisica.log"; then
    sed -n '2,/^OK: tudo idêntico/p' "$pasta/fisica.log" > "$pasta/fisica-w0.log"
  else
    taskset -c "$cpu" node "$bancada/conferir.mjs" comparar "$repo" "$ref" > "$pasta/fisica-w0$suf.log" 2>&1 &
    pids[$!]="w0$suf"
  fi
  cpu=$((cpu + 1))
  taskset -c "$cpu" node "$pasta/fisica-worker.mjs" "$repo" "$bancada/conferir-f89-worker.mjs" "$ref" > "$pasta/fisica-w1$suf.log" 2>&1 &
  pids[$!]="w1$suf"
  cpu=$((cpu + 1))
done
status=0
for pid in "${!pids[@]}"; do
  if wait "$pid"; then
    printf 'OK %s\n' "${pids[$pid]}"
  else
    printf 'FALHOU %s\n' "${pids[$pid]}"
    status=1
  fi
done
exit "$status"
