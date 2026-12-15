from pathlib import Path
from sys import argv
from collections import Counter
import json
d=Path(argv[1])
def ler(nome):return list(map(json.loads,(d/(nome+'.jsonl')).read_text().splitlines()))
assert [v['toca'] for v in ler('vertice')]==[True,False,False,True,True]
for id in ('11b','11b22'):
    m=ler(f'montagem-{id}')[-1]
    assert m['montagens']==92 and m['lados']==537220 and m['botoes']==1820 and m['arrays']==192
    assert m['naoFinitos']==(139360 if id=='11b22' else 0)
print('perfil','ms','peças','cenas','11b','11b22',sep='\t')
for p in ('rtx','software'):
    for custo in (2,9):
        for n in (200,500):
            dados=ler(f'{p}-{custo}-{n}')
            assert ('ANGLE (NVIDIA, Vulkan' if p=='rtx' else 'SwiftShader') in dados[0]['renderer']
            contagem=Counter()
            casos=set()
            for x in dados:
                assert x['tipo']!='erro' and x['dpr']==1 and not x['worker'] and x['custo']==custo
                if x['tipo']!='prova':continue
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
