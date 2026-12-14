import gzip,hashlib,json
from pathlib import Path
import numpy as np
def quadro(h):
    p,=Path('imagens').glob(h+'.*.rgba.gz')
    w,a=map(int,p.name.split('.')[1].split('x'))
    b=gzip.open(p,'rb').read()
    assert hashlib.sha256(b).hexdigest()==h
    return np.frombuffer(b,np.uint8).reshape(a,w,4)
pares=set()
print('base','variante','pixels','x1','y1','x2','y2','deltaR','deltaG','deltaB','deltaA',sep='\t')
for p in sorted(Path('dados').glob('*.jsonl.gz')):
    if p.name.startswith('extras-'):continue
    for row in gzip.open(p,'rt'):
        d=json.loads(row)
        for v in d.get('variantes',[]):
            a,*outros=v['frequencias']
            for b in outros+[v['candidata']]:
                if a==b or (a,b) in pares:continue
                pares.add((a,b))
                delta=np.abs(np.subtract(quadro(a),quadro(b),dtype=np.int16))
                y,x=np.nonzero(np.any(delta,axis=2))
                print(a,b,len(x),x.min(),y.min(),x.max(),y.max(),*delta.max(axis=(0,1)),sep='\t',flush=True)
