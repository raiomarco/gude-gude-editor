#!/usr/bin/bash
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$RAIZ"
LOAD1="$(cut -d' ' -f1 /proc/loadavg)"
python3 - "$LOAD1" <<'PY'
import sys
load = float(sys.argv[1])
if load > 60:
    raise SystemExit(f"load1 {load} acima de 60: não começo unidade nova")
PY
UNIDADE="gude-k210-${1:-medir}"
shift || true
mkdir -p bancada/k210/dados
LOG="bancada/k210/dados/${UNIDADE}.log"
registrar() {
  flock -x /home/raiomarco/liderancas/carga.tsv.lock -c "printf 'gude\t${UNIDADE}\t%s\tK210 modo leve\t%s\n' \"\$(date -Iseconds)\" '$$' >> /home/raiomarco/liderancas/carga.tsv"
}
baixar() {
  flock -x /home/raiomarco/liderancas/carga.tsv.lock -c "grep -v '${UNIDADE}' /home/raiomarco/liderancas/carga.tsv > /tmp/gude-k210-carga.$$ || true; mv /tmp/gude-k210-carga.$$ /home/raiomarco/liderancas/carga.tsv"
}
registrar
trap baixar EXIT
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  xvfb-run -a -s '-screen 0 1600x1000x24 -nolisten tcp' \
  node bancada/k210/gude-medir.mjs "$@" | tee -a "$LOG"
