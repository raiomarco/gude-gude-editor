"""Calcula frequências por quadro no checkpoint e arquiva apenas séries completas."""
from collections import Counter
from pathlib import Path
import csv
import gzip
import json
import shutil
import sys

raiz=Path(sys.argv[1])/'dados'
d=Path('bancada/r6c2/evidencias/cp31')
shutil.copyfile(raiz/'grupos31.tsv',d/'grupos31.tsv')
with (d/'frequencias.tsv').open('w') as tabela, (d/'variantes.tsv').open('w') as freq:
    resumo, hashq = (csv.writer(f,delimiter='\t',lineterminator='\n') for f in (tabela,freq))
    resumo.writerow(['grupo','lado','tomadas','8c93400a','4293f1c0','demais-q31','fitas-iguais','outros-quadros-diferentes'])
    hashq.writerow(['grupo','lado','quadro','sha-rgba','n'])
    for f in sorted(raiz.glob('cp31-*.jsonl')):
        log=f.with_suffix('.err')
        if 'Finished with result: success' not in log.read_text():
            continue
        registros=list(map(json.loads,f.open()))
        plano,=(r for r in registros if r['tipo']=='plano')
        assert plano['op']==dict(dpr=2,custo=2,modo='3d',worker=True,fimDaPista=False)
        for r in registros:
            if r['tipo']=='renderer-tomada':
                assert r['renderer'].startswith('ANGLE (NVIDIA, Vulkan ') and r['worker']==(r['dir']=='d')
        for id in plano['ids']:
            lado='base' if id=='c' else 'candidata'
            ts=[r for r in registros if r['tipo']=='tomada' and r['dir']==id]
            assert [r['n'] for r in ts]==list(range(1,plano['total']+1))
            assert all(r['estadosConferidos']==len(r['hashes'])==43 for r in ts)
            for i,hs in enumerate(zip(*(r['hashes'] for r in ts)),1):
                counts=Counter(hs)
                if i==31 or len(counts)>1 or plano['ref'][i-1] not in counts:
                    for sha,n in sorted(counts.items()):
                        hashq.writerow([plano['grupo'],lado,i,sha,n])
                if i==31:
                    a,b=counts[plano['ref'][30]],counts[plano['alvo']]
            resumo.writerow([plano['grupo'],lado,len(ts),a,b,len(ts)-a-b,sum(not r['difs'] for r in ts),
                sum(i!=31 for r in ts for i in r['difs'])])
        shutil.copyfile(log,d/log.name)
        (d/(f.name+'.gz')).write_bytes(gzip.compress(f.read_bytes(),mtime=0))
