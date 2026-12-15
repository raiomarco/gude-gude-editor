from PIL import Image
import csv,gzip,hashlib,sys
from pathlib import Path
import numpy as np

p=Path(sys.argv[1])
linhas=list(csv.DictReader((p/'frequencias.tsv').open(),delimiter='\t'))
imagens={f.name[:64]:f for f in (p/'rgba').iterdir()}
assert {x['sha256'] for x in linhas}<=imagens.keys()
def abrir(sha):
    raw=Image.open(imagens[sha]).convert('RGBA').tobytes() if imagens[sha].suffix=='.png' else gzip.decompress(imagens[sha].read_bytes())
    assert hashlib.sha256(raw).hexdigest()==sha
    return np.frombuffer(raw,dtype=np.uint8).reshape(-1,4)
for h in imagens:abrir(h)
print('serie','caso','quadro','alvo','base','tomadas_base','pixels_distintos','delta_maximo',sep='\t')
for x in linhas:
    if int(x['na_base']):continue
    alvo=abrir(x['sha256']).astype(np.int16)
    for y in linhas:
        if not int(y['na_base']) or any(x[k]!=y[k] for k in ['serie','caso','quadro']):continue
        delta=np.abs(alvo-abrir(y['sha256']))
        print(x['serie'],x['caso'],x['quadro'],x['sha256'],y['sha256'],y['na_base'],np.count_nonzero(delta.any(axis=1)),delta.max(),sep='\t')
