"""Todos os deltas usam pixels físicos. Origem à esquerda e no alto."""
from pathlib import Path
from collections import Counter
import csv,gzip,hashlib,json,subprocess,sys
import numpy as np
from PIL import Image

t=Path(sys.argv[1])
p=t/'bancada/r8b-2/resultados'
imgs={f.name[:64]:f for f in (p/'rgba').iterdir()}
def abrir(h):
    f=imgs[h]
    raw=Image.open(f).convert('RGBA').tobytes() if f.suffix=='.png' else gzip.decompress(f.read_bytes())
    assert hashlib.sha256(raw).hexdigest()==h
    return np.frombuffer(raw,np.uint8).reshape(-1,4)
assert len(imgs)==120
for h in imgs: abrir(h)
def rgba(h):
    return abrir(h).reshape(720,1280,4).astype(np.int16)
g=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('geometria.mjs')),str(t)]))
assert (g['tema'],len(g['paredes']),len(g['funis']),len(g['rotores']))==('classico',13986,14,21)
fita=[d for d in map(json.loads,(p/'r5-rtx-1-2-w1.jsonl').open()) if d.get('pista')=='maratona' and d['tipo']=='fluxo']
q=next(d['quadros'] for d in fita if d['id']=='13')
raro=[d for d in map(json.loads,(p/'r5-rtx-1-2-w1.jsonl').open()) if d.get('caso')=='ciclo/2/maratona' and d['tipo']=='controle' and d['tomada']==266][0]
linhas=list(csv.DictReader((p/'pixels.tsv').open(),delimiter='\t'))
def contar(v):
    return int(np.count_nonzero(v))
def limites(x,y):
    return f'{x.min()},{y.min()}–{x.max()},{y.max()}'
def lista(a):
    return '/'.join(map(str,a))
def mascara_paredes(c):
    # Distância do centro do pixel ao segmento, incluindo as pontas.
    z=c['zoom']
    perto=np.zeros((720,1280),bool)
    for a,b,u,v in g['paredes']:
        x0=640+(a-c['x'])*z
        y0=360+(b-c['y'])*z
        dx=(u-a)*z
        dy=(v-b)*z
        x1=max(0,int(min(x0,x0+dx)-3))
        x2=min(1280,int(max(x0,x0+dx)+3))
        y1=max(0,int(min(y0,y0+dy)-3))
        y2=min(720,int(max(y0,y0+dy)+3))
        if x2<=x1 or y2<=y1: continue
        y,x=np.ogrid[y1:y2,x1:x2]
        X=x+.5-x0
        Y=y+.5-y0
        k=np.clip((X*dx+Y*dy)/max(1e-16,dx*dx+dy*dy),0,1)
        perto[y1:y2,x1:x2]|=(X-k*dx)**2+(Y-k*dy)**2<=4
    return perto
def perto_de(x,y,c,grupo,campo):
    m=np.zeros(len(x),bool)
    for item in g[grupo]:
        a,b=item['centro']
        m|=np.hypot(x+.5-640-(a-c['x'])*c['zoom'],y+.5-360-(b-c['y'])*c['zoom'])<=item[campo]*c['zoom']+2
    return m
def quadro(i):
    c=q[i]['camera']
    z=c['zoom']
    parede=mascara_paredes(c)
    alvos=[a for a in linhas if int(a['quadro'])==i]
    modal=max(alvos,key=lambda a:int(a['tomadas_base']))
    proxima=min(alvos,key=lambda a:int(a['pixels_distintos']))
    assert proxima['base']==raro['hashes'][i] and q[i]['passo']==0
    A=rgba(q[i]['rgba'])
    for ref,a in [('modal',modal),('266',proxima)]:
        assert a['alvo']==q[i]['rgba']
        B=rgba(a['base'])
        D=A-B
        m=np.abs(D).max(axis=2)
        y,x=np.nonzero(m)
        d=D[y,x]
        assert len(x)==int(a['pixels_distintos']) and m.max()==int(a['delta_maximo'])
        assert A[:,:,3].min()==B[:,:,3].min()==255
        # Ladrilho -6|-1|0. copiarLadrilho estende 1 px de cada lado.
        X=640-c['x']*z
        Y=360-c['y']*z
        L=32768*z
        fora=(x+1<X-L-1)|(x>X+1)|(y+1<Y-1)|(y>Y+L+1)
        funil=perto_de(x,y,c,'funis','raio')
        rotor=perto_de(x,y,c,'rotores','braco')
        j=m[y,x].argmax()
        hist=Counter(m[y,x].tolist())
        print(i,ref,a['alvo'],a['base'],len(x),limites(x,y),lista(d.min(axis=0)),lista(d.max(axis=0)),
              lista(abs(d).max(axis=0)),contar((d>0).any(axis=1)),contar(m>10),f'{x[j]},{y[j]}',
              lista(B[y[j],x[j]]),lista(A[y[j],x[j]]),contar(fora),contar(parede[y,x]),contar(funil),contar(rotor),
              json.dumps(dict(sorted(hist.items())),separators=(',',':')),sep='\t')
print('quadro ref alvo base pixels caixa minRGBA maxRGBA absRGBA clareiam acima10 pico de para fora_ladrilho parede2 funil2 rotor2 histograma'.replace(' ','\t'))
for i in range(4,12):quadro(i)
