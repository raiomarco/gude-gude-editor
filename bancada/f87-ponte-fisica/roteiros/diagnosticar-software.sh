#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?}
status=0
for fase in reteste-software trace-software isolar-software; do
  awk 'NR == 1 {exit($1 > 60)}' /proc/loadavg
  printf 'início %s %s\n' "$fase" "$(date -Is)"
  codigo=0
  bash "$raiz/roteiros/$fase.sh" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$fase" "$(date -Is)" "$codigo"
  if (( codigo )); then status=1; fi
done
exit "$status"
