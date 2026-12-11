#!/bin/bash
set -euo pipefail
cd /tmp/gude-f95-checkpoint
export TMPDIR=/tmp/gude-f95-checkpoint
modo=$1
pid=$$
id="gude-f95-$modo-$pid"
carga="$HOME/liderancas/carga.tsv"
exec > "$modo.log" 2>&1
limpar_carga() {
  flock -x "$carga.lock" python3 - "$carga" "$id" <<'PY'
import sys
from pathlib import Path
p, id = Path(sys.argv[1]), sys.argv[2]
rows = p.read_text().splitlines(keepends=True)
p.write_text(''.join(row for row in rows if row.split('\t')[:2] != ['gude', id]))
PY
}
(
  flock -x 9
  cat /proc/loadavg
  awk '$1 > 60 {exit 1}' /proc/loadavg
  if awk -F '\t' '$1=="gude" { print; found=1 } END { exit !found }' "$carga"; then exit 1; fi
  printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F95 checkpoint $modo" "$pid" >> "$carga"
) 9>"$carga.lock"
trap limpar_carga EXIT
if [[ "$modo" == fisica ]]; then
  bash fisica.sh
  exit
fi
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node browser.mjs "$modo"
