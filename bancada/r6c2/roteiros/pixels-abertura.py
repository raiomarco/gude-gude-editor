"""Compara os PNGs com as duas assinaturas históricas da abertura."""
from hashlib import sha256
from pathlib import Path
import json
from PIL import Image, ImageChops

raiz=Path(__file__).resolve().parents[1]/'evidencias/desvios'
a,b=[Image.open(raiz/n).convert('RGBA') for n in ('base-f983f813.png','ordem-1709cc59.png')]
assert a.size==b.size==(3840,2160)
base,alvo=(sha256(i.tobytes()).hexdigest() for i in (a,b))
assert base=='f983f813a5bbfa52a854681c0839c07d2c1bef25883d466941920ee476e12bb0'
assert alvo=='1709cc591bc798618b006f49b2d605bdbe725fd122756c96534ba6cd0f15f288'
dif=ImageChops.difference(a,b)
r,g,b,alfa=dif.split()
maximo=ImageChops.lighter(ImageChops.lighter(r,g),b)
assert alfa.getextrema()==(0,0)
print(json.dumps(dict(base=base,alvo=alvo,tamanho=a.size,pixels=a.width*a.height-maximo.histogram()[0],
                      limitesExclusivos=maximo.getbbox(),deltaMaximoRGBA=[c[1] for c in dif.getextrema()]),indent=2))
