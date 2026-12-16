# No ciclo da pista Longa, a sonda original já tem um retorno depois do
# primeiro 3D. Usá-lo nos trios extras se todo o trecho investigado termina ali.
from pathlib import Path
import sys
p=Path(sys.argv[1])/'r5/provar.mjs'
s=p.read_text()
a='prefixo: caso.cena==="f52" && caso.modo==="3d" ?'
assert s.count(a)==1
s=s.replace(a,'''prefixo: caso.cena==="ciclo"
          ? async fim=>(await tomar("base",caso,fim<=11?11:null)).slice(0,fim+1).map(q=>({hash:imagem(q),estado:estado(q)}))
          : caso.cena==="f52" && caso.modo==="3d" ?''')
p.write_text(s)
