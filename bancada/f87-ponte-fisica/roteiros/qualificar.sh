#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?}
export F87_MODULOS=f79-qualificar
filtro='^(cima4-normal-dpr1-w[01]|tudo-caro-queda-dpr2-w[01])$'
rodar() {
  local nome=$1
  shift
  awk 'NR == 1 {exit($1 > 60)}' /proc/loadavg || { printf 'carga impede %s\n' "$nome"; return 61; }
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  local codigo=0
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  if (( codigo )); then status=1; fi
}
status=0
rodar otimizada-rtx-worker env F79_PARES=6 F79_WORKERS=1 bash "$raiz/roteiros/navegador.sh" otimizada-rtx-worker a b47d3df "$filtro"
rodar otimizada-software env F79_PARES=4 F79_WORKERS=0,1 bash "$raiz/roteiros/navegador.sh" otimizada-software b b47d3df "$filtro"
for perfil in a b; do
  rodar "v29-$perfil" env F79_PARES=4 F79_WORKERS=0 F79_BASE=a174470 \
    bash "$raiz/roteiros/navegador.sh" "v29-$perfil" "$perfil" 1df7bee "$filtro"
done
rodar ganho-node-v29 bash -c 'bash "$F87_TMP/roteiros/node-pares.sh" 25 6 finalista > "$F87_TMP/evidencias/ganho-node-v29.jsonl"'
exit "$status"
