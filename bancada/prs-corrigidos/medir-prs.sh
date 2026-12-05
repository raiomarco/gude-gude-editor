#!/usr/bin/bash
set -euo pipefail
: "${F45_TEMP:?Informe uma pasta de saída}"
aqui=$(cd "$(dirname "$0")" && pwd)
export F44_FRENTE=f45
medir() {
  local serie=$1 taxa=$2 replays=$3 plano=$4
  shift 4
  F44_TEMP="$F45_TEMP/$serie" F44_TAXA="$taxa" F44_REPLAYS="$replays" F44_PLANO="$aqui/$plano.json" \
    "$aqui/../imagem-gpu/executar.sh" extra-tempo "$F45_TEMP/$serie.jsonl" "$@"
}
if [[ ${1:-} != restante ]]; then
  medir prs-1 1 2 prs a-1
fi
medir prs-2 1 2 prs-perfis a-2
medir prs-4 4 1 prs-perfis a-1 b-1
