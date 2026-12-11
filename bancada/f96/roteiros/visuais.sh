#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
rodar() {
  local etapa=$1 nome=$2 candidata=$3 base=$4
  local -a filtros=("F96_ROTULO=-$nome")
  local unidade="$etapa-$nome"
  if [[ -n ${5:-} ]]; then filtros+=("F73_COMPARAR=$5"); fi
  if [[ $etapa == f73 ]]; then
    filtros=("F93_CUSTOS=alternado")
    unidade=f73
  fi
  "$p/lancar.sh" "$unidade" env "${filtros[@]}" bash "$p/rodar-imagem.sh" "$etapa" "$candidata" "$base"
  while systemctl --user is-active --quiet "gude-f96-$unidade.service"; do sleep 5; done
  "$p/coletar.sh" "$etapa" "$nome"
}
rodar cortes grade-otim-preload 609548d ad3970f 3096e50
rodar f73 grade-otim 609548d ad3970f
rodar r5 grade-otim 609548d ad3970f
rodar cortes grade-preload c8f44ae a174470 2112c42
rodar r5 grade c8f44ae a174470
rodar cortes grade-fina 83939d1 63ac6c3
rodar r5 grade-fina 83939d1 63ac6c3
