#!/usr/bin/bash
set -euo pipefail
nome=${1:?Informe a rodada}
desc=${2:?Informe a descrição}
shift 2
pasta=/tmp/gude-f89-provas
export R5B_UNIDADE=gude-f89-$nome-$$
export TMPDIR=$pasta/tmp-$nome
mkdir -p "$TMPDIR"
fila=~/liderancas/carga.tsv
lock=$fila.lock
linha=$(printf 'gude\t%s\t%s\t%s\t%s' "$R5B_UNIDADE" "$(date -Is)" "$desc" "$$")
exec {fd}>>"$lock"
flock -x "$fd"
cat /proc/loadavg
awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg
if awk -F '\t' '$1 == "gude" { achou=1 } END { exit !achou }' "$fila"; then
  echo 'Já há uma rodada do GUDE na fila.'
  exit 75
fi
printf '%s\n' "$linha" >> "$fila"
limpar() {
  flock -x "$fd"
  python3 - "$fila" "$R5B_UNIDADE" <<'PY'
from pathlib import Path
import sys
fila = Path(sys.argv[1])
rodada = sys.argv[2]
linhas = fila.read_text().splitlines(keepends=True)
fila.write_text(''.join(linha for linha in linhas if linha.split('\t')[1:2] != [rodada]))
PY
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
flock -u "$fd"
"$@"
