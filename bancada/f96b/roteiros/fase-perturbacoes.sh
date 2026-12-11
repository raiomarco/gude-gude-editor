#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
fase=$1
limite=$2
while systemctl --user is-active --quiet gude-f96b-perturbacoes-piloto.service; do sleep 8; done

rodar() {
  local tratamento=$1 worker=$2 nome dados feitas faltam q33 q35 q36 estado
  local enxugar=0 anteriores="" separador=""
  nome="$fase-$tratamento-w$worker"
  dados=$(python3 bancada/f96b/roteiros/resumir-perturbacoes.py "$p/log" |
    awk -F '\t' -v t="$tratamento" -v w="$worker" '$1==t && $2==w {print $3, $4, $5, $6}')
  read -r feitas q33 q35 q36 <<< "$dados"
  faltam=$((limite - ${feitas:-0}))
  if (( faltam <= 0 || (${q33:-0} > 0 && ${q35:-0} > 0 && ${q36:-0} > 0) )); then return; fi
  if [[ $fase == ampliada ]]; then
    enxugar=1
    for quadro in 33 35 36; do
      local contagem="q$quadro"
      if (( ${!contagem:-0} > 0 )); then
        anteriores+="$separador$quadro"
        separador=","
      fi
    done
  fi
  while true; do
    estado=0
    if awk '$1 <= 60 { sair=1 } END { exit !sair }' /proc/loadavg &&
      ! rg -q '^gude\t' "$HOME/liderancas/carga.tsv"; then
      F96B_SYSTEMD_WAIT=1 "$p/lancar.sh" "perturbacao-$nome" \
        env F96B_ENXUGAR="$enxugar" F96B_JA_CONFIRMADOS="$anteriores" \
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
