#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
while systemctl --user is-active --quiet gude-f96b-isolada.service; do sleep 15; done

rodar() {
  local etapa=$1 rotulo=$2 candidata=$3 base=$4 extra=${5:-}
  local nome="$etapa-$rotulo" custos='2 9' status=0
  if [[ $etapa == f73 ]]; then custos=alternado; fi

  while true; do
    status=0
    if awk '$1 <= 60 { sair=1 } END { exit !sair }' /proc/loadavg &&
      ! rg -q '^gude\t' "$HOME/liderancas/carga.tsv"; then
      F96B_SYSTEMD_WAIT=1 "$p/lancar.sh" "$nome" env \
        F93_CUSTOS="$custos" F96_ROTULO="-$rotulo" F73_COMPARAR="$extra" F96B_R5_EXTRA="$extra" \
        bash "$p/rodar-imagem.sh" "$etapa" "$candidata" "$base" || status=$?
      if [[ $status != 75 ]]; then break; fi
    fi
    sleep 15
  done
  printf '%s\t%s\t%s\n' "$nome" "$status" "$(date -Is)" >> "$p/log/matriz.tsv"
}

rodar f73 preload-otim 3096e50 ad3970f
rodar r5 preload-otim 3096e50 ad3970f
rodar cortes preload-otim 3096e50 ad3970f
rodar r5 v29 2112c42 a174470 c8f44ae
rodar cortes v29 2112c42 a174470 c8f44ae
rodar r5 grade-fina 83939d1 63ac6c3
rodar cortes grade-fina 83939d1 63ac6c3
