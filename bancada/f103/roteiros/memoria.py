import sys, json, statistics as st, itertools
from pathlib import Path
e=Path(sys.argv[1])
def ler(n):
    return [json.loads(l) for l in (e/(n+'.log')).read_text().splitlines()]
if sys.argv[2]=='fria':
    dados=ler('fria')
    assert len(dados)==12
    for m in dados:
        a=m['lado']!=2
        saiu=m['depois']
        fim=m['final']
        assert fim['preparos']==(2 if a and m.get('reentrar') else 0 if m.get('falhar') else 1)
        assert fim['initRapier']==fim['inicializacoes']==int(not m.get('falhar'))
        if m['etapa']=='sair-durante-instanciacao':
            assert (saiu['initRapier'],saiu['preparos'])==(1,0)
        else:
            assert not m['erros']
            if m['falhar']:
                assert saiu['initRapier']==saiu['preparos']==0
                assert m['diagnostico']['hidden']==(not a)
            else:
                assert m['pedidos']==1
                assert saiu['initRapier']==saiu['inicializacoes']==int(a or m['reentrar'])
                assert saiu['preparos']==(1+int(a) if m['reentrar'] else 0)
    sys.exit()
mib=1024**2
partes=['atePista','montarPista','entre','criarSimulacao','ateRAF','primeiroQuadro']
feitas = dict(l.split('\t')[1:] for l in (e/'etapas.tsv').read_text().splitlines())
for pista in ('maratona','longa'):
    medidas=[[],[]]
    for i in (1,2,3):
        nome='memoria-'+pista+'-'+str(i)
        if sys.argv[2]=='parcial' and feitas.get(nome)!='0': continue
        assert feitas[nome]=='0'
        assert float((e/(nome+'.err')).read_text().split()[0])<10
        linhas=ler(nome)
        assert [m['lado'] for m in linhas if m['etapa']=='ambiente']==([1,0] if i==2 else [0,1])
        for lado in (0,1):
            dados=[m for m in linhas if m['lado']==lado]
            assert len(dados)==41, len(dados)
            assert all(m['pista']==pista for m in dados)
            assert dados[-1]['depois']['maxNoMesmoQuadro']==2-lado
            dentro,fora=[next(m for m in dados if m['etapa']==etapa and m['ciclo']==30) for etapa in ('dentro','fora')]
            assert fora['pss']>0 and fora['js']>0 and not fora['sim']
            assert fora['avisos30s']==1-lado and fora['desenho']==(not lado)
            assert (fora['pixelsSombras']==0 if lado else fora['pixelsSombras']>0)
            ciclos=[m for m in dados if m['etapa']=='ciclo' and m['ciclo']>1]
            tempos=[m['ateQuadro'] for m in ciclos]
            assert len(tempos)==29 and min(tempos)>0
            for m in ciclos:
                assert min(m[k] for k in partes)>=0
                assert abs(sum(m[k] for k in partes)-m['ateQuadro'])<0.001
            etapas={k:st.median(m[k] for m in ciclos) for k in partes}
            etapas['percentualSim']=st.median(100*m['criarSimulacao']/m['ateQuadro'] for m in ciclos)
            medidas[lado].append(dict(heap=fora['js']/mib,pss=fora['pss']/mib,pssDentro=dentro['pss']/mib,
                devolvido=(dentro['pss']-fora['pss'])/mib,canvas=fora['pixelsCanvas'],sombras=fora['pixelsSombras'],
                reentrada=st.median(tempos)/1000,**etapas))
    if not medidas[0]: continue
    for chave in medidas[0][0]:
        a,b=[[m[chave] for m in lado] for lado in medidas]
        aa=[abs(x-y) for x,y in itertools.combinations(a,2)]
        print(json.dumps(dict(pista=pista,medida=chave,a=a,b=b,base=st.median(a),candidata=st.median(b),
            delta=[y-x for x,y in zip(a,b)],aa=st.median(aa) if aa else None,
            aaMax=max(aa,default=None),bbMax=max(b)-min(b))))
