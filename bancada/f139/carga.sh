#!/bin/bash
set -eu
arquivo=${CARGA_TSV:-~/liderancas/carga.tsv}
oque=${1:?informe o identificador curto}
desc=${2:?informe a descricao}
shift 2
id="gude-f139b-${oque}-$$"
if [ -e /proc/loadavg ]; then
  while awk '$1>60{exit 0} {exit 1}' /proc/loadavg; do sleep 15; done
fi
registrar() {
  flock -x "$arquivo.lock" flock -x "$arquivo" python3 -I - "$arquivo" "$id" "$desc" "$1" "$$" <<'PY'
import sys, datetime
_, arquivo, ident, desc, acao, pid = sys.argv
with open(arquivo, "r+", encoding="utf-8") as f:
    f.seek(0)
    linhas = [l for l in f if not l.startswith("gude\t" + ident + "\t")]
    if acao == "inicio":
        iso = datetime.datetime.now().astimezone().isoformat()
        linhas.append("\t".join(["gude", ident, iso, desc, pid]) + "\n")
    f.seek(0)
    f.writelines(linhas)
    f.truncate()
PY
}
trap 'registrar fim' EXIT
registrar inicio
nice -n 10 "$@"
