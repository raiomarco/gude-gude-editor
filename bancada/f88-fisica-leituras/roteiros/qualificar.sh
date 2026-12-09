#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
modo=$1
read -r v29 otimizada pagina < "$p/evidencias/revisoes.tsv"
rodar() {
  local nome=$1
  shift
  awk 'NR == 1 {exit ($1 > 60)}' /proc/loadavg
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  local codigo=0
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  return "$codigo"
}
rodar fisica-v29 env F86_TMP="$p" bash "$p/fisica.sh" "$p/arvore-v29" worker > "$p/evidencias/fisica-v29-worker.log"
rodar fisica-otimizada bash "$p/prova/fisica-f84.sh" "$otimizada" > "$p/evidencias/fisica-otimizada.log"
rodar contagem-rapier bash -c 'taskset -c 18 node "$F88_TMP/roteiros/contar-leituras.mjs" base "$1" > "$F88_TMP/evidencias/chamadas-rapier.jsonl"' f88 "$modo"
rodar navegador bash "$p/roteiros/medir-navegador.sh" "$otimizada" "$v29"
