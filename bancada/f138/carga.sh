#!/bin/bash
set -eu
arquivo=~/liderancas/carga.tsv
oque=$1
desc=$2
shift 2
id="gude-f138-$oque-$$"
while awk '$1>60{exit 0} {exit 1}' /proc/loadavg; do sleep 20; done
registrar() {
  flock -x "$arquivo.lock" flock -x "$arquivo" python3 - "$arquivo" "$id" "$1" "$desc" "$$" <<'PY'
import sys, datetime
_, arquivo, id, acao, desc, pid = sys.argv
with open(arquivo, "r+") as f:
    linhas = [l for l in f if not l.startswith("gude\t" + id + "\t")]
    if acao == "inicio":
        linhas.append("\t".join(["gude", id, datetime.datetime.now().astimezone().isoformat(), desc, pid]) + "\n")
    f.seek(0)
    f.writelines(linhas)
    f.truncate()
PY
}
trap 'registrar fim' EXIT
registrar inicio
"$@"
