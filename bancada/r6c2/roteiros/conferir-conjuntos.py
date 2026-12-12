"""Reavalia apenas as faltas registradas na matriz contra as tomadas extras da base."""
from collections import Counter
import csv
import gzip
import json
from pathlib import Path

raiz=Path(__file__).resolve().parents[1]/'evidencias'
matriz=raiz/'matriz'
base='b340a533a79563364de8735aaa85bf66395daf67'
cand='5299be87ce43086fd786c780f135676cb8c8be94'

def dados(path):
    with gzip.open(path,'rt') as f:
        return [json.loads(l) for l in f if l.startswith('{')]

linhas=[]
def registrar(perfil,quadro,alvo,freq,iguais):
    assert sum(freq.values())>=300
    assert bool(iguais)==bool(freq[alvo])
    for sha in sorted(set(freq)|{alvo}):
        linhas.append([perfil,quadro,alvo,sha,freq[sha],sum(freq.values()),iguais,
                      'OK' if freq[alvo] else 'REPROVADO'])

for caso,perfil,j in [('abertura','f73-a-w0-2',0),('porteira','f73-a-w1-9',1)]:
    historico=dados(matriz/'f73'/(perfil+'.jsonl.gz'))
    erro,=(r for r in historico if r['tipo']=='tomada' and r['falta'])
    assert erro['falta']==[j]
    v,=(v for v in erro['variantes'] if v['quadro']==j)
    freq=Counter(v['frequencias'])
    alvo=v['candidata']
    assert not freq[alvo]
    iguais=0
    vistas=[]
    for p in sorted((raiz/'desvios').glob('diag-'+caso+'-*.jsonl.gz')):
        rs=dados(p)
        pl,=(r for r in rs if r['tipo']=='referencia-local')
        if 'v27' not in pl['ids']:continue
        assert pl['caso']==erro['caso'] and pl['indice']==j and pl['alvo']==alvo
        assert rs[0]['base']==base and rs[0]['candidata']==cand
        ts=[r for r in rs if r['tipo']=='busca' and r['id']=='v27']
        assert len(ts)==pl['total']>=30
        for t in ts:
            assert t['caso']==erro['caso'] and t['sha']==base
            vistas.append(t['vista'])
            assert vistas[0]==t['vista']
            assert t['estadosConferidos']==len(t['hashes'])-1
            freq[t['hashes'][j]]+=1
            if t['hashes'][j]==alvo:
                assert t['cortes']==erro['cortes'] and t['estadosConferidos']==erro['quadros']
                iguais+=t['hashes']==erro['candidata']
    registrar(perfil,j,alvo,freq,iguais)

cp=dados(matriz/'checkpoints/checkpoints-a.jsonl.gz')
erro,=(r for r in cp if r['tipo']=='pixels' and r['falta'])
assert erro['falta']==[30]
v,=erro['variantes']
assert v['quadro']==31
freq=Counter(v['frequencias'])
iguais=0
for grupo in ('controle','carga'):
    rs=dados(raiz/'cp31'/('cp31-'+grupo+'.jsonl.gz'))
    pl,=(r for r in rs if r['tipo']=='plano')
    assert all(erro[k]==valor for k,valor in pl['op'].items())
    assert pl['ref']==[q['rgba'] for q in erro['a']['dados']]
    ts=[r for r in rs if r['tipo']=='tomada' and r['dir']=='c']
    assert len(ts)==pl['total']>=30
    for t in ts:
        assert t['estadosConferidos']==erro['quadros']==len(t['hashes'])
        freq[t['hashes'][30]]+=1
        iguais+=t['hashes']==[q['rgba'] for q in erro['b']['dados']]
registrar('checkpoints-a',31,v['candidata'],freq,iguais)
with (raiz/'conjuntos.tsv').open('w') as f:
    out=csv.writer(f,delimiter='\t',lineterminator='\n')
    out.writerow(['perfil','quadro','candidata','hash-base','frequencia','tomadas-base','fitas-identicas-a-candidata','resultado'])
    out.writerows(linhas)
for linha in linhas:
    if linha[2]==linha[3]:print(linha[0],linha[1],linha[2][:8],*linha[4:])
if any(linha[-1]!='OK' for linha in linhas):raise SystemExit(1)
