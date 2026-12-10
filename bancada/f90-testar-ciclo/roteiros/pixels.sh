#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
source "$pasta/ambiente.sh"
for dpr in ${F90_DPRS:-1 2}; do
  export R5_SCOPE="gude-f90-r5-$dpr-$BASHPID"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 21     node "$pasta/r5/bancada/rodada-v2.9/pixels-f90.mjs" software "$dpr" "${F90_FILTRO:-}"       > "$pasta/log/${F90_NOME:-r5}-$dpr.jsonl"
done
