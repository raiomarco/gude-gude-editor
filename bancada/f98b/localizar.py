"""Quantifica as diferenças e cruza as máscaras com a geometria da pista."""
from pathlib import Path
from PIL import Image
from collections import Counter
import json,subprocess,numpy as np
geo=list(map(json.loads,subprocess.check_output(['node','geometria.mjs']).splitlines()))
funis=[d for d in geo if d['tipo']=='funil']
anterior=None
for d in map(json.loads,open('imagens/indice.jsonl')):
    if '/alvo-' not in d['diretorio']: continue
    p=Path(d['diretorio'])
    a,b=[np.array(Image.open(p/(f+'.png')).convert('RGBA'),dtype=np.int16) for f in ('base','comparada')]
    delta=b-a
    mascara=np.max(abs(delta),axis=2)
    assert np.array_equal(mascara>0,np.array(Image.open(p/'diferenca.png'))>0)
    y,x=np.nonzero(mascara)
    print(d['alvo'][:11],len(x),d['caixa'],'alfa',int(np.max(abs(delta[:,:,3]))),
          'histograma máximo absoluto por pixel',sorted(Counter(mascara[y,x].tolist()).items()))
    if d['caso']=='5482f003':
        if anterior is not None: assert np.array_equal(delta,anterior)
        anterior=delta
        distancias=np.stack([np.hypot(x+0.5-f['x'],y+0.5-f['y']) for f in funis])
        for i,n in sorted(Counter(distancias.argmin(axis=0).tolist()).items()):
            f=funis[i]
            print('funil',f['bloco'],'centro',round(f['x'],2),round(f['y'],2),'pixels',n,
                  'distância máxima',round(distancias[i,distancias.argmin(axis=0)==i].max(),2))
