from pathlib import Path
from collections import defaultdict
from statistics import median
import json
dados=Path('dados')
print('perfil','alvo','pista','trios','base_ms','candidata_ms','ganho_ms','aa_ms','ganho_pct','aa_pct','acima','passa','load_max','kHz_min','kHz_max',sep='\t')
for nome in ('micro','janela-a','janela-b'):
    p=dados/(nome+'.jsonl')
    if not p.exists():continue
    trios=defaultdict(dict)
    for l in p.read_text().splitlines():
        r=json.loads(l)
        if not r.get('valido') or r['j']<0:continue
        if nome=='micro':
            tomadas=[r['antes'],r['depois']]
            valores=[x['ms'] for x in r['amostras']]
            freq=[x['kHz'] for x in tomadas]
        else:
            tomadas=[m[k] for m in r['medidas'] for k in ('antes','depois')]
            valores=[median(m['quadros']) for m in r['medidas']]
            freq=[f for x in tomadas for f in x['kHz']]
        a,b,aa=valores
        base=(a+aa)/2
        carga=max(m['load'] for m in tomadas)
        assert carga<10 and min(freq)>0
        grupo=trios[r['alvo'],r['pista']]
        assert r['j'] not in grupo
        grupo[r['j']]=(base,b,base-b,abs(a-aa),carga,min(freq),max(freq))
    for (alvo,pista),g in trios.items():
        assert len(g)==(11 if nome=='micro' else 9)
        v=list(g.values())
        media,b,ganho,aa=[median(q[i] for q in v) for i in range(4)]
        acertos=sum(q[2]>q[3] for q in v)
        passa=ganho>aa and acertos>len(v)/2
        print(nome,alvo,pista,len(v),*[f'{x:.8f}' for x in [media,b,ganho,aa]],round(100*ganho/media,3),round(100*aa/media,3),acertos,int(passa),max(q[4] for q in v),min(q[5] for q in v),max(q[6] for q in v),sep='\t')
