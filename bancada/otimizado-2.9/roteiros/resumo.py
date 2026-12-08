import collections
import json
import statistics
from pathlib import Path
import sys

pasta=Path(sys.argv[1])
def ler(arq):
    if arq.exists():
        for linha in arq.read_text().splitlines():
            if linha.startswith('{'):
                yield json.loads(linha)

for arq in sorted(pasta.glob('f73-*.jsonl')):
    registros=list(ler(arq))
    tomadas=[d for d in registros if d['tipo']=='tomada']
    for d in registros:
        if d['tipo']=='erro': print(arq.name, d['caso'], d['erro'].splitlines()[0])
    if not tomadas:
        continue
    erros=[(d['caso']['nome'],[d['caso']['w'],d['caso']['h']], lado,
            v.get('rgba'),v.get('estados'),v.get('aberturaIgual'))
        for d in tomadas for lado,v in (('base',d['base']),('candidata',d['candidata']), *[('aa',a) for a in d['aa']])
        if v['rgba'] or v['estados'] or not v['aberturaIgual']]
    print(arq.name,len(tomadas),sum(d['quadros'] for d in tomadas),f'{len(erros)} divergências')
    for x in erros[:10]: print(x)

for arq in sorted(pasta.glob('r5-*.jsonl')):
    resultados=list(ler(arq))
    provas=[d for d in resultados if d['tipo']=='prova']
    erros=[d for d in resultados if d['tipo']=='erro']
    falhas=[d for d in provas if not d['controle'] or d['rgba'] or d['estados']]
    print(arq.name,len(provas),sum(d['quadros'] for d in provas),f'{len(falhas)} divergências, {len(erros)} erros')
    for d in falhas: print(d['caso'],d['worker'],d['controle'],d['rgba'],d['estados'])
    for d in erros: print(d['caso'],d['erro'].splitlines()[0])

for arq in sorted(pasta.glob('iframes-*.jsonl')):
    rows=list(ler(arq))
    grupos=collections.defaultdict(list)
    for d in rows: grupos[d['dpr'],d['seguir']].append(d)
    for k, ds in grupos.items():
        q=[q for d in ds for q in d['tomadas']]
        print(arq.name,k,len(ds), len(q),sum(bool(t['pixels']) or not t['poseIgual'] for t in q))

def resumir(a, b, c, maior):
    media=(a+c)/2
    ganho=(b-media)/media if maior else (media-b)/media
    variacao=abs(a-c)/media
    return a,b,c,ganho,variacao

for arq in sorted(pasta.glob('medida-*.jsonl')):
    grupos=collections.defaultdict(dict)
    for d in ler(arq):
        if d['tipo']=='tomada':
            grupos[d['caso']['nome'],d['par']][d['id']]=d
        elif d['tipo']=='tempo':
            grupos[d['nome'],d['par']]=d['resultados']
        elif 'erro' in d['tipo']:
            print(arq.name,d.get('nome'),d.get('par'),d.get('erro'))
    metricas=collections.defaultdict(list)
    for (nome,par), ds in grupos.items():
        if set(ds)=={'base','candidata','aa'}:
            for d in ds.values():
                d['ritmo'] = d['passos']/(d['ms']*0.06)*100
                fins = [q['fim'] for q in d['quadros']]
                d['maior_intervalo'] = max(b-a for a,b in zip(fins,fins[1:]))
            for medida in ['fps','p95','ritmo','maior_intervalo']:
                metricas[nome,medida].append(resumir(*(ds[k][medida] for k in ['base','candidata','aa']),medida in ['fps','ritmo']))
        if set(ds)=={'A','B','A2'}:
            med='ms' if 'ms' in ds['A'] else 'amostras'
            valores=[ds[k][med] for k in ['A','B','A2']]
            metricas[nome,med].append(resumir(*(statistics.median(v) if isinstance(v,list) else v for v in valores),False))
    for (nome,med), rs in metricas.items():
        median=statistics.median
        base=median((a+c)/2 for a,b,c,g,v in rs)
        cand=median(r[1] for r in rs)
        ganho=median(r[3] for r in rs)
        aa=median(r[4] for r in rs)
        bons=sum(g>v for _,_,_,g,v in rs)
        print(arq.name,nome,med,len(rs),f'{base:.2f} → {cand:.2f}, {ganho:+.1%}, A/A {aa:.1%}, {bons}/{len(rs)}')
