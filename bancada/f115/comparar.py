"""Compara a leitura após a mesma ordem de operações na base e na publicada."""
import gzip,json,sys
from pathlib import Path
from collections import defaultdict, Counter

def carregar(lote):
    pontos=defaultdict(Counter)
    operacoes={}
    for arq in lote.glob('*.jsonl*'):
        with (gzip.open(arq) if arq.suffix=='.gz' else arq.open()) as f:
            for linha in f:
                x=json.loads(linha)
                if x['tipo']!='controle': continue
                s=x['sonda']
                dpr=x['caso']['dpr']
                seq=s['operacoes']
                assert operacoes.setdefault(dpr,seq)==seq
                for r in s['repeticoes']:
                    pos=(300+206*s['ordem'] if 'ordem' in s else 0)+r['i']
                    if pos<=len(seq): pontos[(dpr,pos)][r['tile']]+=1
    return pontos,operacoes

raiz=Path(sys.argv[1])
print('dpr','ordem','canvas','operação','composição','base','publicada','interseção',sep='\t')
for sufixo in sys.argv[2:]:
    a,op=carregar(raiz/('barbase'+sufixo))
    b,opb=carregar(raiz/('baropt'+sufixo))
    for dpr in opb:
        assert op[dpr]==opb[dpr],(dpr,len(op[dpr]),len(opb[dpr]))
    for dpr,i in sorted(set(a)&set(b)):
        x,y=a[dpr,i],b[dpr,i]
        def mostrar(c):return ','.join(h+':'+str(n) for h,n in sorted(c.items()))
        print(dpr,i,*op[dpr][i-1],mostrar(x),mostrar(y),len(x.keys() & y.keys()),sep='\t')
