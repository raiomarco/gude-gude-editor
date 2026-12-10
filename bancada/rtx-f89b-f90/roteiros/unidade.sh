#!/usr/bin/bash
set -euo pipefail
etapa=${1:?Informe a etapa}
shift
roteiros=$(cd "$(dirname "$0")" && pwd)
export GUDE_UNIDADE=gude-rtx-$etapa-$$
export TMPDIR=/tmp/gude-rtx-f89b-f90/tmp-$etapa
mkdir -p "$TMPDIR"
cat /proc/loadavg
python3 -I "$roteiros/carga.py" abrir "$GUDE_UNIDADE" "GUDE RTX $etapa" "$$"
trap 'python3 -I "$roteiros/carga.py" fechar "$GUDE_UNIDADE" "GUDE RTX $etapa" "$$"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
"$@"
