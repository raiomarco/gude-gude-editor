import sys,json
from pathlib import Path
from collections import Counter
e=Path(sys.argv[1])
print('serie\talvo\tcasos\tquadros\tdiferencas_estado\tfora_AA\tvariantes_no_AA\tcontroles_base')
for arquivo in sorted(e.glob('*.jsonl')):
    if arquivo.name.split('-')[0] not in ['r5','f73','cortes']:continue
    linhas=[json.loads(l) for l in arquivo.read_text().splitlines()]
    for nome in ['13','14','17','trio']:
        provas=[x for x in linhas if x['tipo']=='prova' and x['nome']==nome]
        controles=[x for x in linhas if x['tipo']=='controle']
        if not provas:continue
        print(arquivo.stem,nome,len(provas),sum(x['quadros'] for x in provas),sum(len(x['estados']) for x in provas),sum(len(x['rgba']) for x in provas),sum(len(x['variantes']) for x in provas),len(controles),sep='\t')
