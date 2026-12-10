#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
source "$pasta/ambiente.sh"
rodada=${1:?}
shift
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 21   node "$pasta/spike/bancada/testar-ciclo/medir-f90.mjs" "$@" > "$pasta/log/$rodada.jsonl"
