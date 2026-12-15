import json,sys,statistics
from pathlib import Path
med=statistics.median
e=Path(sys.argv[1])
print('perfil pista metrica alvo base_ms novo_ms percentual aa_pct ganho_acima piora_acima pares kHz_med load_max'.replace(' ','\t'))
for p in ['rtx','software']:
    r=[json.loads(l) for l in (e/f'ganho-{p}.jsonl').read_text().splitlines()]
    a=[x for x in r if x.get('valida')]
    assert len(a)==111
    for x in a:
        assert all(t['carga']<10 and len(t['kHz'])==8 and min(t['kHz'])>0 for t in x['cpu'])
        if x['cena']=='tempo-checkpoint':
            assert len(x['dados'])==2 and x['dados'][1]['i']==1
            assert all(y['bolinhas']==30 for y in x['dados'])
            assert len({y['assinatura'] for z in a if z['gesto']==x['gesto'] and z['cena']==x['cena'] for y in z['dados']})==1
    for cena,pista in sorted({(x['cena'],x['gesto']) for x in a}):
        checkpoint=cena=='tempo-checkpoint'
        passo=cena=='tempo-passo'
        linhas=[x for x in a if x['gesto']==pista and x['cena']==cena]
        cpu=[t for x in linhas for t in x['cpu']]
        if passo:
            assert len(linhas)==15
            D=[x['dados'] for x in linhas]
            assert all((d['quantas'],d['semente'],d['aquecimento'],d['passos'],len(d['lotes']))==(1000,123456789,300,60,10) for d in D)
            assert len({d['inicial'] for d in D})==1
            assert len({tuple((x['passo'],x['assinatura'],x['vivas']) for x in d['lotes']) for d in D})==1
        for metrica in (['passo'] if passo else ['checkpoint'] if checkpoint else ['rapido','lados','completo']):
            def valor(d):
                if passo:return statistics.mean(x['ms'] for x in d['lotes'])
                if checkpoint:return d[1]['ms']
                return med(t['ms'] for t in d[metrica][1:])
            if not checkpoint and not passo:
                assert len({u['soma'] for x in linhas for u in x['dados'][metrica]})==1
            for alvo in (['8','9','89'] if passo else ['8','9','89','todos'] if checkpoint else ['11','22','todos']):
                pares=[]
                for par in range(1,4):
                    m={x['id']:valor(x['dados']) for x in linhas if x['par']==par}
                    base=(m['base']+m['A2'])/2
                    pares.append((base,m[alvo],100*(m[alvo]/base-1),100*abs(m['base']-m['A2'])/base))
                b,n,v,aa=map(med,zip(*pares))
                print(p,pista,metrica,alvo,*[round(x,3) for x in [b,n,v,aa]],-v>aa,v>aa,len(pares),med([k for x in cpu for k in x['kHz']]),max(x['carga'] for x in cpu),sep='\t')
