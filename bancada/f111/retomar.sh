#!/usr/bin/bash
# Usar na raiz de uma cópia da auditoria vinculada ao Git do fork.
set -euo pipefail
d="$PWD/bancada/f111"
t=${1:?pasta absoluta vazia}
[[ $t == /* && -d $t && -z "$(ls -A "$t")" ]]
for nome in f73-software-1-2-w1 f73-software-2-9-w1; do test -s "$d/pausa/$nome.jsonl"; done
bash "$d/preparar.sh" "$t"
cmp "$t/e/mesclas.txt" "$d/dados/mesclas.txt"
cmp "$t/e/controle-worker.txt" "$d/dados/controle-worker.txt"
cp -r "$d/dados/." "$t/e/"
for f in "$t/e/"*.jsonl.gz; do gzip -d "$f"; done
python3 -I "$d/conferir.py" "$t/e" --parcial --frequencias 2>"$t/frequencias-iniciais.tsv"
cmp "$t/frequencias-iniciais.tsv" "$d/dados/frequencias.tsv"
for nome in f73-software-1-2-w1 f73-software-2-9-w1; do
python3 -I - "$d/pausa/$nome.jsonl" "$t/e/$nome.jsonl" <<'PY'
from pathlib import Path
import json,sys
origem=Path(sys.argv[1])
dpr,custo=map(int,origem.stem.split('-')[2:4])
linhas=origem.read_bytes().splitlines(keepends=True)
x=list(map(json.loads,linhas))
assert x[0]['arvores']=={'trio':'c9a050466793d6ae8b7baf68c9cab038635286f9'}
assert x[0]['base']=='be8a6d674fe742b32fe2d548893b4b334568caf2'
assert 'SwiftShader' in x[0]['renderer'] and x[0]['canvas']==x[0]['raster']=='disabled_software'
assert x[0]['tipo']=='ambiente' and x[0]['memory']=='4294967296'
# Na segunda parada só a base terminou o quarto caso. Repetir o caso inteiro.
inicio_erros=19 if dpr==1 else 23
assert len(x)==inicio_erros+17
assert all(z['tipo']=='erro' and 'browser has been closed' in z['erro'] for z in x[inicio_erros:])
if dpr==2:
    assert [z['tipo'] for z in x[19:23]]==['fita','controle']*2
    assert all(z['caso']['nome']=='tudo-caro-queda-2-1280x720' for z in x[19:23])
for j,(caso,n) in enumerate([('cima4-normal',76),('cima4-queda',91),('tudo-caro-normal',76)]):
    g=x[1+6*j:7+6*j]
    a,b,c=g[1::2]
    assert [(z['tipo'],z['id']) for z in g[::2]]==[('fita','base'),('fita','base'),('fita','trio')]
    assert [a['tipo'],b['tipo'],c['tipo']]==['controle','controle','prova']
    assert all(z['caso']['nome']==f'{caso}-{dpr}-1280x720' and z['caso']['dpr']==dpr and z['worker'] and z['custo']==custo for z in g)
    assert a['estadoSHA256']==b['estadoSHA256']==c['estadoSHA256']
    assert c['nome']=='trio' and c['quadros']==len(c['quadrosB'])==n and c['estados']==c['rgba']==[]
    assert a['hashes']==b['hashes']==c['quadrosB']
destino=Path(sys.argv[2])
prefixo=b''.join(linhas[:19])
if destino.exists():
    assert destino.read_bytes().startswith(prefixo)
else:
    destino.write_bytes(prefixo)
print(origem.stem,'prefixo validado, 3 casos e 243 quadros')
PY
done
if [[ ${2:-} == --so-preparar ]]; then exit 0; fi
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
systemd-run --user --unit=gude-f111-fila --collect --working-directory="$t" \
  /usr/bin/bash "$d/fila.sh" "$t" serie controles
