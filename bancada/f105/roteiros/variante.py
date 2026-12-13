"""Preparar a cópia dos roteiros para a variante que só solta referências."""
from pathlib import Path
import sys
r=Path(sys.argv[1])
for p in r.iterdir():
    if p.name not in {'adaptar.py','falhas.py','fixture.py','memoria.py','navegador.sh','preparar.sh','verificar.mjs'}: continue
    s=p.read_text().replace("7e6eb1d631825cf89ab789932f28385012135a49","a630813fd0bbae1a86d480048b8c5066ac509a1d").replace("7e6eb1d","a630813")
    if p.name=='memoria.py':
        s=s.replace("and fora['desenho']\n","and fora['desenho']==(not lado)\n")
        s=s.replace("assert fora['pixelsSombras']>0","assert (fora['pixelsSombras']==0 if lado else fora['pixelsSombras']>0)")
    p.write_text(s)
