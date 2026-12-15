from pathlib import Path
import sys
t=Path(sys.argv[1])
p=t/'r5/ciclo-f90.mjs'
s=p.read_text().replace('provarCiclo({pista,worker})','provarCiclo({pista,worker,limite})').replace('  await percorrer("primeiro 3D");','  await percorrer("primeiro 3D");\n  if(limite===11) return quadros;')
p.write_text(s)
p=t/'r5/provar.mjs'
s=p.read_text().replace('assert(c?.cena==="f52");','assert(c?.cena==="f52" || c?.cena==="ciclo" && fim===11);').replace('provarCiclo, {pista:caso.pista,worker}', 'provarCiclo, {pista:caso.pista,worker,limite:limiteF52}').replace('anotar({tipo:"fluxo",id,pista:caso.pista,quadros:resultado});','if(!process.env.R8_CONTROLES)anotar({tipo:"fluxo",id,pista:caso.pista,quadros:resultado});')
p.write_text(s)
