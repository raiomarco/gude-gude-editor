"""Recalcula o controle dos trios aceitos, conferindo carga, frequência e ordem."""
from pathlib import Path
import json, statistics as st, sys

p = Path(sys.argv[1])
parcial = 'parcial' in sys.argv[2:]
etapas = [l.split('\t') for l in (p/'etapas.tsv').read_text().splitlines()]
janelas = [l.split('\t') for l in (p/'janelas.tsv').read_text().splitlines()]
def resumo(id, pista, rep):
    log = [json.loads(l) for l in (p/(id+'.log')).read_text().splitlines()]
    antes = [r for r in janelas if r[1]==id][-1]
    assert float(antes[2])<10 and antes[3]=='0'
    assert float((p/(id+'.err')).read_text().split()[0])==float(antes[2])
    bruto = [list(map(float,l.split())) for l in (p/(id+'.tsv')).read_text().splitlines()]
    assert bruto[0][1]<10 and max(a[1] for a in bruto)<=15
    assert max(b[0]-a[0] for a,b in zip(bruto,bruto[1:]))<5000
    ciclos = [list(map(float,l.split())) for l in (p/(id+'.ciclos')).read_text().splitlines()]
    assert len(ciclos)==90
    assert [m['lado'] for m in log if m['etapa']=='ambiente']==[(rep+j-1)%3 for j in range(3)]
    assert len(log)==123 and all(r['pista']==pista for r in log)
    lados=[]
    for lado in range(3):
        dados=[m for m in log if m['lado']==lado]
        assert len(dados)==41 and dados[-1]['depois']['maxNoMesmoQuadro']==(1 if lado==1 else 2)
        assert 'ANGLE (NVIDIA, Vulkan' in dados[0]['gpu']
        dentro,fora=[next(m for m in dados if m['etapa']==etapa and m['ciclo']==30) for etapa in ('dentro','fora')]
        assert fora['pss']>0 and fora['js']>0 and not fora['sim']
        assert fora['desenho']==(lado!=1) and (fora['pixelsSombras']>0)==(lado!=1) and fora['avisos30s']==int(lado!=1)
        tempos=[m for m in dados if m['etapa']=='ciclo']
        assert [m['ciclo'] for m in tempos]==list(range(1,31))
        for m in tempos:
            inicio=m['inicioMs']
            am=[a for a in bruto if a[2]==lado and inicio<=a[0]<inicio+m['ateQuadro']]
            assert am and all(a[3] in range(4,12) and min(a[4:])>0 for a in am)
            [freq]=[a for a in ciclos if a[:2]==[lado,m['ciclo']]]
            assert freq[2:]==[am[0][1],max(a[1] for a in am),len(am),st.mean(a[4] for a in am),st.mean(a[5] for a in am)]
            m['mhz']=freq[5]
            m['normalizado']=m['ateQuadro']*freq[5]/3000
            m['normalizadoGrupo']=m['ateQuadro']*freq[6]/3000
            if m['ciclo']>1:
                partes=[m[k] for k in ('atePista','montarPista','entre','criarSimulacao','ateRAF','primeiroQuadro')]
                assert min(partes)>=0 and abs(sum(partes)-m['ateQuadro'])<0.001
        valores={k:st.median(m[k] for m in tempos[1:]) for k in
                 ('ateQuadro','normalizado','normalizadoGrupo','mhz','montarPista','criarSimulacao','primeiroQuadro')}
        valores.update(heap=fora['js']/2**20,pss=fora['pss']/2**20,devolvido=(dentro['pss']-fora['pss'])/2**20,
                       canvas=fora['pixelsCanvas']/1e6,sombras=fora['pixelsSombras']/1e6)
        lados.append(valores)
    return lados

for pista in (('longa',) if p.name=='confirmacao' else ('maratona','longa')):
    trios=[]
    for rep in (1,2,3):
        nomes=[id for _,nome,id,rc in etapas if nome==f'memoria-{pista}-{rep}' and rc=='0']
        if not nomes and parcial: continue
        [id]=nomes
        trios.append(resumo(id,pista,rep))
    if not trios: continue
    for k in trios[0][0]:
        a,b,aa=([trio[lado][k] for trio in trios] for lado in range(3))
        base=[(x+y)/2 for x,y in zip(a,aa)]
        delta=[y-x for x,y in zip(base,b)]
        limite=max(abs(x-y) for x,y in zip(a,aa))
        print(json.dumps(dict(pista=pista,medida=k,a=a,b=b,a2=aa,medias=base,deltas=delta,
                base=st.median(base),candidata=st.median(b),delta=st.median(delta),aaMax=limite,
                mediaDelta=st.mean(delta),acima=[i+1 for i,v in enumerate(delta) if v>limite])))
