#!/usr/bin/bash
set -euo pipefail
rodada=$1
descricao=$2
shift 2
linha="gude-f97-$rodada-$$"
registro="$HOME/liderancas/carga.tsv"
exec 9>"$HOME/liderancas/carga.tsv.lock"
flock -x 9
cat /proc/loadavg
awk 'NR == 1 { exit ($1 > 60 ? 75 : 0) }' /proc/loadavg
if awk -F '\t' '$1 == "gude" { print; ocupado=1 } END { exit !ocupado }' "$registro"; then exit 75; fi
printf 'gude\t%s\t%s\t%s\t%s\n' "$linha" "$(date -Is)" "$descricao" "$$" >> "$registro"
limpar() {
  flock -x 9
  python3 - "$registro" "$linha" <<'PY'
import sys
with open(sys.argv[1], 'r+b') as registro:
    linhas = registro.readlines()
    registro.seek(0)
    for linha in linhas:
        campos = linha.split(b'\t', 2)
        if len(campos) < 2 or campos[0] != b'gude' or campos[1] != sys.argv[2].encode():
            registro.write(linha)
    registro.truncate()
PY
  flock -u 9
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
flock -u 9
"$@"
