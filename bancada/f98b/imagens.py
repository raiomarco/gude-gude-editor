"""Valida o RGBA decodificado e separa retestes de eventuais recuperações."""
from pathlib import Path
import json,hashlib,shutil
from PIL import Image,ImageChops
import numpy as np
aux=Path('/tmp/gude-f98b-aux')
png=aux/'png'
raiz=Path('imagens')
raiz.mkdir(exist_ok=True)

def abrir(arq):
    im=Image.open(arq).convert('RGBA')
    assert hashlib.sha256(im.tobytes()).hexdigest()==arq.stem.split('-')[-1]
    return im

def comparar(a,b,destino):
    ia,ib=abrir(a),abrir(b)
    assert ia.size==ib.size
    delta=ImageChops.difference(ia,ib)
    dados=np.array(delta)
    mascara=dados.max(axis=2)
    y,x=np.nonzero(mascara)
    caixa=([int(x.min()),int(y.min()),int(x.max()),int(y.max())] if len(x) else [])
    destino.mkdir(exist_ok=True,parents=True)
    for arquivo,nome in [(a,'base'),(b,'comparada')]:
        shutil.copyfile(arquivo,destino/(nome+'.png'))
    Image.fromarray((mascara>0).astype('uint8')*255).save(destino/'diferenca.png')
    return dict(diretorio=str(destino),base=a.stem,comparada=b.stem,
                pixels=len(x),caixa=caixa,maximo=int(mascara.max()),tamanho=ia.size)

def gerar():
    for linha in (aux/'casos').read_text().splitlines():
        nome=linha.split()[0]
        hist=json.loads((aux/(nome+'.json')).read_text())
        for q,alvo in hist['alvos'].items():
            pastas=png/nome
            bases=sorted(pastas.glob('v27-'+q+'-*.png'))
            candidatas=sorted(pastas.glob('candidata-'+q+'-*.png'))
            comum=next((a for a in bases if a.with_name(a.name.replace('v27-','candidata-')).exists()),None)
            assert comum
            igual=comum.with_name(comum.name.replace('v27-','candidata-'))
            destino=raiz/alvo[:10]
            yield dict(alvo=alvo,caso=nome,q=int(q),**comparar(comum,igual,destino/'reteste'))
            for a in bases+candidatas:
                if a in (comum,igual): continue
                tipo='alvo' if a.stem.endswith(alvo) else 'outra'
                yield dict(alvo=alvo,caso=nome,q=int(q),**comparar(comum,a,destino/(tipo+'-'+a.stem[:18])))
with (raiz/'indice.jsonl').open('w') as arq:
    for d in gerar():print(json.dumps(d,ensure_ascii=False),file=arq)

# Evidência separada do controle sem queda. O caso oficial é com queda.
cruzado=png/'dfd4c640'
alvo=next(cruzado.glob('v27-2-64c88674*.png'),None)
if alvo:
    with (raiz/'cruzado.jsonl').open('w') as arq:
        for prefixo in ['f2a00225','6d519d19']:
            origem=next(cruzado.glob('v27-2-'+prefixo+'*.png'),None)
            if origem:
                d=comparar(origem,alvo,raiz/'cruzado'/prefixo)
                print(json.dumps(d),file=arq)
