#!/usr/bin/bash
# Usar na raiz de uma cópia da auditoria vinculada ao Git do fork.
set -euo pipefail
d="$PWD/bancada/f111"
t=${1:?pasta absoluta vazia}
[[ $t == /* && -d $t && -z "$(ls -A "$t")" ]]
test -e "$d/pausa/f73-software-1-2-w1.jsonl"
bash "$d/preparar.sh" "$t"
cmp "$t/e/mesclas.txt" "$d/dados/mesclas.txt"
cmp "$t/e/controle-worker.txt" "$d/dados/controle-worker.txt"
cp -r "$d/dados/." "$t/e/"
for f in "$t/e/"*.jsonl.gz; do gzip -d "$f"; done
python3 -I "$d/conferir.py" "$t/e" --parcial --frequencias 2>"$t/frequencias-iniciais.tsv"
cmp "$t/frequencias-iniciais.tsv" "$d/dados/frequencias.tsv"
python3 -I - "$d/pausa/f73-software-1-2-w1.jsonl" "$t/e/f73-software-1-2-w1.jsonl" <<'PY'
from pathlib import Path
import json,sys
linhas=Path(sys.argv[1]).read_bytes().splitlines(keepends=True)
x=list(map(json.loads,linhas))
assert len(x)==36 and x[0]['arvores']=={'trio':'c9a050466793d6ae8b7baf68c9cab038635286f9'}
assert all(z['tipo']=='erro' and 'browser has been closed' in z['erro'] for z in x[19:])
assert all(z['tipo']!='erro' for z in x[:19])
for j,(caso,n) in enumerate([('cima4-normal',76),('cima4-queda',91),('tudo-caro-normal',76)]):
    g=x[1+6*j:7+6*j]
    a,b,c=g[1::2]
    assert [a['tipo'],b['tipo'],c['tipo']]==['controle','controle','prova']
    assert all(z['caso']['nome']==caso+'-1-1280x720' and z['worker'] and z['custo']==2 for z in g)
    assert a['estadoSHA256']==b['estadoSHA256']==c['estadoSHA256']
    assert c['nome']=='trio' and c['quadros']==len(c['quadrosB'])==n and c['estados']==c['rgba']==[]
    assert a['hashes']==b['hashes']==c['quadrosB']
destino=Path(sys.argv[2])
prefixo=b''.join(linhas[:19])
if destino.exists():
    assert destino.read_bytes().startswith(prefixo)
else:
    destino.write_bytes(prefixo)
print('F73 parcial validada, 3 casos e 243 quadros')
PY
if [[ ${2:-} == --so-preparar ]]; then exit 0; fi
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
systemd-run --user --unit=gude-f111-fila --collect --working-directory="$t" \
  /usr/bin/bash "$d/fila.sh" "$t" serie controles
