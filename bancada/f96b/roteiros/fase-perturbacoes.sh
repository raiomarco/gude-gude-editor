#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
fase=$1
limite=$2
while systemctl --user is-active --quiet gude-f96b-perturbacoes-piloto.service; do sleep 8; done

rodar() {
  local tratamento=$1 worker=$2 nome feitas faltam estado
  nome="$fase-$tratamento-w$worker"
  feitas=$(python3 bancada/f96b/roteiros/resumir-perturbacoes.py "$p/log" |
    awk -F '\t' -v t="$tratamento" -v w="$worker" '$1==t && $2==w {print $3}')
  faltam=$((limite - ${feitas:-0}))
  if (( faltam <= 0 )); then return; fi
  while true; do
    estado=0
    if awk '$1 <= 60 { sair=1 } END { exit !sair }' /proc/loadavg &&
      ! rg -q '^gude\t' "$HOME/liderancas/carga.tsv"; then
      F96B_SYSTEMD_WAIT=1 "$p/lancar.sh" "perturbacao-$nome" \
        bash "$p/rodar-perturbacao.sh" "$tratamento" "$worker" "$nome" "$faltam" 2 || estado=$?
      if [[ $estado != 75 ]]; then break; fi
    fi
    sleep 15
  done
  printf '%s\t%s\t%s\n' "$nome" "$estado" "$(date -Is)" >> "$p/log/perturbacoes-unidades.tsv"
}

rodar preload 1
rodar preload 0
rodar cpu 0
rodar cpu 1
rodar rede40 0
rodar rede40 1
rodar rede80 0
rodar rede80 1
