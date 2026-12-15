from pathlib import Path
from sys import argv
from collections import Counter
import json
d=Path(argv[1])
def ler(nome):return list(map(json.loads,(d/(nome+'.jsonl')).read_text().splitlines()))
assert [v['toca'] for v in ler('vertice')]==[True,False,False,True,True]
for id in ('11b','11b22'):
    dados=ler(f'montagem-{id}')
    m=dados[-1]
    assert m['id']==id and m['chapados']==728
    assert len({(x['nome'],x['quantas'],x['encontros']) for x in dados if 'encontros' in x})==92
    assert m['montagens']==92 and m['lados']==537220 and m['botoes']==1820 and m['arrays']==192
    assert m['naoFinitos']==(139360 if id=='11b22' else 0)
print('perfil','ms','peças','cenas','11b','11b22',sep='\t')
for p in ('rtx','software'):
    for custo in (2,9):
        for n in (200,500):
            dados=ler(f'{p}-{custo}-{n}')
            assert ('ANGLE (NVIDIA, Vulkan' if p=='rtx' else 'SwiftShader') in dados[0]['renderer']
            assert dados[0]['base']=='d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b'
            gestos={'peca':24,'camera':20,'zoom':89,'selecionar':20}
            if n==200:gestos.update(gerar=5,colar=3)
            contagem=Counter()
            casos=set()
            for x in dados:
                assert x['tipo']!='erro' and x['perfil']==p and x['dpr']==1 and not x['worker'] and x['custo']==custo
                if x['tipo']!='prova':continue
                assert x['nome'] in ('11b','11b22')
                editor,gesto,ms=x['caso'].split('/')
                assert editor=='editor' and ms==str(custo)
                assert len(x['quadrosB'])==x['quadros']==gestos[gesto]
                assert not x['rgba'] and not x['estados']
                controles=[y['hashes'] for y in dados if y.get('caso')==x['caso'] and y['tipo']=='controle']
                assert len(controles)>=2
                assert all(any(z[i]==h for z in controles) for i,h in enumerate(x['quadrosB']))
                assert (x['nome'],x['caso']) not in casos
                casos.add((x['nome'],x['caso']))
                contagem[x['nome']]+=x['quadros']
            assert len(casos)==(12 if n==200 else 8)
            assert contagem['11b']==contagem['11b22']>0
            print(p,custo,n,len(casos)//2,contagem['11b'],contagem['11b22'],sep='\t')
