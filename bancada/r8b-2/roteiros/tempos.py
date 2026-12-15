from pathlib import Path
import json,statistics,sys
med=statistics.median
e=Path(sys.argv[1])
print('perfil gesto metrica alvo base novo variacao_pct aa_pct ganho_acima piora_acima pares kHz_med load_max'.replace(' ','\t'))
for p in ['rtx','software']:
    f=e/f'ganho-{p}.jsonl'
    if not f.exists():continue
    linhas=[json.loads(l) for l in f.read_text().splitlines()]
    dados=[x for x in linhas if x.get('valida')]
    assert all(t['carga']<10 and len(t['kHz'])==8 and min(t['kHz'])>0 for x in dados for t in x['cpu'])
    assert len({(x['cena'],x['gesto'],x['par'],x['id']) for x in dados}) == len(dados)
    for cena,gesto in sorted({(x['cena'],x['gesto']) for x in dados}):
        grupo=[x for x in dados if (x['cena'],x['gesto'])==(cena,gesto)]
        if len(grupo)!=9:continue
        cpu=[t for x in grupo for t in x['cpu']]
        alvo={'miniaturas':'13','tempo-montagem':'14','tempo-maratona':'17'}[cena]
        for metrica in (['fps','passosPorSegundo'] if alvo=='17' else ['ms']):
            def valor(x):
                d=x['dados']
                if alvo=='17':
                    assert d['worker']==(x['id']=='17') and d['perfil']==gesto
                    return d[metrica]
                assert len(d)==(9 if alvo=='13' else 6)
                return med(y['ms'] for y in d[1:])
            pares=[]
            for par in (1,2,3):
                v={x['id']:valor(x) for x in grupo if x['par']==par}
                b=(v['base']+v['A2'])/2
                pares.append((b,v[alvo],100*(v[alvo]/b-1),100*abs(v['base']-v['A2'])/b))
            b,n,var,aa=map(med,zip(*pares))
            ganho=var if alvo=='17' else -var
            print(p,gesto if alvo!='17' else 'maratona',metrica,alvo,*[round(y,3) for y in [b,n,var,aa]],ganho>aa,ganho<-aa,len(pares),med(k for t in cpu for k in t['kHz']),max(t['carga'] for t in cpu),sep='\t')
