import sys,json
from pathlib import Path
import runpy
ler_lote=runpy.run_path(str(Path(__file__).with_name('reunir.py')))['ler_lote']
e=Path(sys.argv[1])
print('serie\talvo\tcasos\tquadros\tdiferencas_estado\tfora_AA\tvariantes_no_AA\tcontroles_base')
for arquivo in sorted(e.glob('*.jsonl')):
    if arquivo.name.split('-')[0] not in ['r5','f73','cortes']:continue
    linhas=ler_lote(arquivo)
    for nome in ['13','14','17','trio']:
        provas=[x for x in linhas if x['tipo']=='prova' and x['nome']==nome]
        controles=[x for x in linhas if x['tipo']=='controle']
        if not provas:continue
        fora=0
        for x in provas:
            aa=[q for q in controles if q['caso']==x['caso']]
            aberturas={q['hash'] for q in linhas if q['tipo']=='controle-abertura' and q['caso']==x['caso']}
            for i,h in enumerate(x['quadrosB']):
                if (i!=0 or h not in aberturas) and not any(len(q['hashes'])>i and q['hashes'][i]==h for q in aa):fora+=1
        print(arquivo.stem,nome,len(provas),sum(x['quadros'] for x in provas),sum(len(x['estados']) for x in provas),fora,sum(len(x['variantes']) for x in provas),len(controles),sep='\t')
