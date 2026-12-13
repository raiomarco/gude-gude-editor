"""Produz as tabelas em Markdown a partir do resumo recalculado."""
from pathlib import Path
import json,sys
def fmt(n, sinal=False):
    return format(n,'+.2f' if sinal else '.2f').replace('.',',')
def tabela(arquivo):
    dados=[json.loads(l) for l in Path(arquivo).read_text().splitlines()]
    for pista in dict.fromkeys(d['pista'] for d in dados):
        print('###',pista.capitalize())
        m={d['medida']:d for d in dados if d['pista']==pista}
        print()
        print('| Rodada | Medida | A | B | A2 | B − média | A/A da rodada |')
        print('|---:|---|---:|---:|---:|---:|---:|')
        for i in range(len(m['mhz']['a'])):
            for k,rotulo in [('mhz','MHz'),('ateQuadro','Cru (ms)'),('normalizado','A 3 GHz (ms)')]:
                d=m[k]
                print('|',' | '.join([str(i+1),rotulo,*(fmt(d[j][i]) for j in ('a','b','a2')),fmt(d['deltas'][i],True),fmt(abs(d['a'][i]-d['a2'][i]))]),'|')
        print()
        print('| Medida | Mediana das bases pareadas | Mediana de B | Δ mediano | Δ médio | Maior A/A |')
        print('|---|---:|---:|---:|---:|---:|')
        for k,rotulo in [('ateQuadro','Cru (ms)'),('normalizado','A 3 GHz (ms)'),('heap','Heap (MiB)'),('pss','PSS fora (MiB)'),('devolvido','PSS devolvido (MiB)'),('canvas','Canvas (Mpx)'),('sombras','Sombras (Mpx)')]:
            print('|',' | '.join([rotulo,*(fmt(m[k][j],j in ('delta','mediaDelta')) for j in ('base','candidata','delta','mediaDelta','aaMax'))]),'|')
        print()
for arq in sys.argv[1:]: tabela(arq)
