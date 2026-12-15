import json,runpy,sys
from collections import Counter
from pathlib import Path
ler_lote=runpy.run_path(str(Path(__file__).with_name('reunir.py')))['ler_lote']
e=Path(sys.argv[1])
print('serie','caso','quadro','sha256','na_base','total_da_base','candidatas',sep='\t')
for arquivo in sorted(e.glob('*-w[01].jsonl')):
    if arquivo.name.split('-')[0] not in ['r5','f73','cortes']:continue
    linhas=ler_lote(arquivo)
    grupos={}
    for x in linhas:
        if x['tipo'] in ('prova','controle','controle-abertura'):
            nome=x['caso'] if isinstance(x['caso'],str) else x['caso']['nome']
            grupos.setdefault(nome,[]).append(x)
    for nome,grupo in grupos.items():
        tomadas=[q['hashes'] if q['tipo']=='controle' else [q['hash']] for q in grupo if q['tipo']!='prova']
        candidatas={q['nome']:q['quadrosB'] for q in grupo if q['tipo']=='prova'}
        for i in range(max(map(len,tomadas))):
            a=Counter(t[i] for t in tomadas if len(t)>i)
            b={c:t[i] for c,t in candidatas.items()}
            hashes=set(a)|set(b.values())
            if len(hashes)<2:continue
            for h in sorted(hashes):
                print(arquivo.stem,nome,i,h,a[h],sum(a.values()),','.join(k for k in b if b[k]==h) or '-',sep='\t')
