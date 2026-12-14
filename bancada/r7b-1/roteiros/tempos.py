import json,sys,statistics
from pathlib import Path
med=statistics.median
e=Path(sys.argv[1])
print('perfil pista metrica alvo base novo percentual aa_pct acima n kHz_med load_max'.replace(' ','\t'))
for p in ['rtx','software']:
    r=[json.loads(l) for l in (e/f'ganho-{p}.jsonl').read_text().splitlines()]
    a=[x for x in r if x.get('valida')]
    assert len(a)==51
    for x in a:
        assert all(t['carga']<10 and len(t['kHz'])==8 for t in x['cpu'])
        if x['cena']=='tempo-checkpoint':
            assert len(x['dados'])==2 and x['dados'][1]['i']==1
            assert all(y['bolinhas']==30 for y in x['dados'])
            assert len({y['assinatura'] for z in a if z['gesto']==x['gesto'] for y in z['dados']})==1
    for pista in ['cima4','tudo-caro','A' if p=='rtx' else 'B']:
        checkpoint=pista in ['cima4','tudo-caro']
        linhas=[x for x in a if x['gesto']==pista]
        cpu=[t for x in linhas for t in x['cpu']]
        for metrica in (['ms'] if checkpoint else ['fps','passo_ms','passosPorSegundo']):
            def valor(d):
                if checkpoint:return d[1]['ms']
                if metrica=='passo_ms':return statistics.mean(d['amostras'])
                return d[metrica]
            for alvo in (['8','9','89','897'] if checkpoint else ['7','89','897']):
                pares=[]
                for par in range(1,4):
                    m={x['id']:valor(x['dados']) for x in linhas if x['par']==par}
                    b=(m['base']+m['A2'])/2
                    aa=abs(m['base']-m['A2'])/b*100
                    novo=m[alvo]
                    delta=(novo/b-1)*100
                    pares.append([b,novo,delta,aa,int((delta if metrica in ['fps','passosPorSegundo'] else -delta)>aa)])
                print(p,pista,metrica,alvo,*[round(med(c),3) for c in list(zip(*pares))[:4]],sum(y[4] for y in pares),len(pares),
                    int(med(k for t in cpu for k in t['kHz'])),max(t['carga'] for t in cpu),sep='\t')
