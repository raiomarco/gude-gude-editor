"""Compara sem tolerância o RGBA preservado da candidata com a moda da base inicial."""
from pathlib import Path
from collections import Counter
import gzip,hashlib,json,sys
from runpy import run_path
import numpy as np
ler=run_path(str(Path(__file__).with_name("conferir.py")))['ler']
def abrir(h):
    f,=Path('imagens').glob(h+'.*.rgba.gz')
    w,alt=map(int,f.name.split('.')[1].split('x'))
    b=gzip.decompress(f.read_bytes())
    assert hashlib.sha256(b).hexdigest()==h
    return np.frombuffer(b,dtype=np.uint8).reshape((alt,w,4))
print('serie\tcaso\tjanela\tquadro\tbase\tcandidata\tpixels\tx1\ty1\tx2\ty2\tmaxR\tmaxG\tmaxB\tmaxA')
for p in sorted(Path('dados').glob('f73-*.jsonl.gz')):
    serie=p.name.split('.')[0]
    for d in ler(serie):
        if not d.get('falta'): continue
        c=d['caso']
        for v in d['variantes']:
            if v['quadro'] not in d['falta']: continue
            a=Counter(v['frequencias']).most_common(1)[0][0]
            b=v['candidata']
            delta=np.abs(abrir(a).astype(np.int16)-abrir(b))
            y,x=np.where(np.any(delta,axis=2))
            print(serie,c['nome'],f"{c['w']}x{c['h']}",v['quadro'],a,b,len(x),x.min(),y.min(),x.max(),y.max(),*delta.max(axis=(0,1)),sep='\t')
