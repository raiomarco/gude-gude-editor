import sys,json,statistics as st
from pathlib import Path
p=Path(sys.argv[1])
nomes=['ateQuadro','montarPista','criarSimulacao','primeiroQuadro','heap','pss','devolvido','canvas','sombras']
medidas={k:[[],[],[]] for k in nomes}
for i in range(3):
    f=p/f'memoria-controle-{i+1}.log'
    assert float(f.with_suffix('.err').read_text().split()[0])<10
    linhas=[json.loads(l) for l in f.read_text().splitlines()]
    amb=[m for m in linhas if m['etapa']=='ambiente']
    assert [m['lado'] for m in amb]==[(i+j)%3 for j in range(3)]
    assert all('ANGLE (NVIDIA, Vulkan' in m['gpu'] for m in amb)
    for lado in range(3):
        dados=[m for m in linhas if m['lado']==lado]
        assert len(dados)==41 and dados[-1]['depois']['maxNoMesmoQuadro']==(1 if lado==1 else 2)
        dentro,fora=[next(m for m in dados if m['etapa']==etapa and m['ciclo']==30) for etapa in ('dentro','fora')]
        assert fora['desenho'] and fora['pixelsSombras']>0 and fora['avisos30s']==int(lado!=1)
        ciclos=[m for m in dados if m['etapa']=='ciclo' and m['ciclo']>1]
        assert len(ciclos)==29 and all(m['pista']=='maratona' for m in dados)
        valores={k:st.median(m[k] for m in ciclos) for k in nomes[:4]}
        valores.update(heap=fora['js']/2**20,pss=fora['pss']/2**20,devolvido=(dentro['pss']-fora['pss'])/2**20,
                       canvas=fora['pixelsCanvas'],sombras=fora['pixelsSombras'])
        for k,v in valores.items(): medidas[k][lado].append(v)
for k,(a,b,aa) in medidas.items():
    print(json.dumps(dict(medida=k,a=a,b=b,a2=aa,base=st.median(a+aa),candidata=st.median(b),
            amplitude=max(a+aa)-min(a+aa),aaPar=max(abs(x-y) for x,y in zip(a,aa)),
            delta=st.median(b)-st.median(a+aa))))
