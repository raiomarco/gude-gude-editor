"""Controles históricos no MESMO caso, separados da decisão na matriz nova."""
import subprocess,json,gzip,csv
from collections import Counter
from pathlib import Path
from runpy import run_path
ler=run_path(str(Path(__file__).with_name('conferir.py')))['ler']
sha='f5d626db8e50b9a08ea5e84286e04f90f8ec0ddf'
print('serie\tcaso\tjanela\tquadro\tcandidata\tacertos_F98\tn_F98\tbase_F98')
for v in csv.DictReader(open('pixels.tsv'),delimiter='\t'):
    serie=v['serie']
    caso=v['caso']
    f=sha+':bancada/f98/dados/'+serie+'.jsonl.gz'
    ds=list(map(json.loads,gzip.decompress(subprocess.check_output(['git','show',f])).splitlines()))
    atual=ler(serie)
    for k in ('base','renderer','chromium','canvas','raster'):
        assert ds[0][k]==atual[0][k],k
    ds=[x for x in ds if x.get('caso',{}).get('nome')==caso and str(x['caso']['w'])==v['janela'].split('x')[0]]
    hist,=[d for d in ds if d['tipo']=='referencia']
    at,=[d for d in atual if d.get('caso')==hist['caso'] and d['tipo']=='referencia']
    assert hist['estados']==at['estados'] and hist['cortes']==at['cortes']
    i=int(v['quadro'])
    h=v['candidata']
    nums=[hist['ref'],hist['controle']]+[d['hashes'] for d in ds if d['tipo']=='base-extra' and len(d['hashes'])>i]
    frequencias=Counter(r[i] for r in nums)
    print(serie,caso,v['janela'],i,h,frequencias[h],len(nums),json.dumps(frequencias,sort_keys=True),sep='\t')
