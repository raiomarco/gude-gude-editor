#!/usr/bin/bash
set -euo pipefail
cd /tmp/gude-f91c-prova
etapa=$1
shift
carga="$HOME/liderancas/carga.tsv"
nome="gude-f91c-$etapa-$$"
limpar_carga() {
  flock -x 9
  python3 -I - "$carga" "$nome" <<'PY'
from pathlib import Path
from tempfile import NamedTemporaryFile
import os
import sys
arquivo, nome = Path(sys.argv[1]), sys.argv[2]
linhas = arquivo.read_bytes().splitlines(keepends=True)
linha = b'gude\t' + nome.encode() + b'\t'
with NamedTemporaryFile(dir=arquivo.parent, prefix='carga.tsv.gude-f91c-', delete=False) as novo:
    os.fchmod(novo.fileno(), arquivo.stat().st_mode & 0o777)
    novo.writelines(a for a in linhas if not a.startswith(linha))
os.replace(novo.name, arquivo)
PY
  flock -u 9
}
exec 9>>"$carga.lock"
flock -x 9
cat /proc/loadavg
awk '$1 > 60 {exit 1}' /proc/loadavg
awk -F '\t' '$1=="gude" {print; ocupado=1} END {exit ocupado}' "$carga"
printf 'gude\t%s\t%s\t%s\t%s\n' "$nome" "$(date -Iseconds)" "F91c $etapa RTX" "$$" >>"$carga"
trap limpar_carga EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
flock -u 9
nvidia-smi --query-gpu=name,driver_version --format=csv,noheader
export TMPDIR=/tmp/gude-f91c-prova
export GDK_BACKEND=x11 GTK_USE_PORTAL=0 GSETTINGS_BACKEND=memory
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$@"
