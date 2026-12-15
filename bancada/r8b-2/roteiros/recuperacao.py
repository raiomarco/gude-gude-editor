from pathlib import Path
import sys
t=Path(sys.argv[1]);p=t/'r5/provar.mjs'
s='import {recuperar} from "./recuperacao.mjs";\n'+p.read_text()
s=s.replace('if (etapa === "pixel" && comWorker &&','if (!process.env.RECUPERAR && etapa === "pixel" && comWorker &&')
s=s.replace('    if (cena === "arena")', '''    if (cena === "recuperacao") {
      const dados=await pagina.evaluate(recuperar,gesto);
      assert.deepEqual(erros,[]); return dados;
    }
    if (cena === "arena")''')
s=s.replace('  if (process.env.R8_CONTROLES) {','''  if (process.env.RECUPERAR) {
    for(const id of editor)for(const gesto of ["abertura","execucao","tela","reinicio","batalha"]){
      const dados=await tomar(id,{cena:"recuperacao",gesto,custo:2});anotar({tipo:"recuperacao",id,...dados});
    }
  }
  if (process.env.R8_CONTROLES) {''')
p.write_text(s)
(t/'r5/recuperacao.mjs').write_text((t/'r/recuperacao.mjs').read_text())
