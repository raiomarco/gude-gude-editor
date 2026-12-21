#!/bin/bash
set -euo pipefail
arquivo=$HOME/liderancas/carga.tsv
nome=gude-f140-$1-$$
shift
while ! awk '$1 <= 60 {ok=1} END{exit !ok}' /proc/loadavg; do sleep 15; done
registrar() {
  flock -x "$arquivo.lock" flock -x "$arquivo" python3 - "$arquivo" "$nome" "$$" "$1" <<'PY'
import sys,datetime
_, ar, nome, pid, acao = sys.argv
with open(ar, 'r+') as f:
    linhas = f.readlines()
    if acao == 'inicio':
        print('gude',nome,datetime.datetime.now().astimezone().isoformat(),'F140 '+nome,pid,sep='\t',file=f)
    else:
        f.seek(0)
        f.writelines(l for l in linhas if not l.startswith('gude\t'+nome+'\t'))
        f.truncate()
PY
}
trap 'registrar fim' EXIT
registrar inicio
echo "$nome load1=$(cut -d' ' -f1 /proc/loadavg)" >&2
"$@"
