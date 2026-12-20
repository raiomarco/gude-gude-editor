from pathlib import Path
import sys
t,a=map(Path,sys.argv[1:])
f=t/'visual/f'
(f/'captura.mjs').write_bytes((a/'captura.mjs').read_bytes())
def trocar(de,para):
 global s
 assert s.count(de)==1,de
 s=s.replace(de,para)
(f/'alinhada.mjs').write_bytes((a/'alinhada.mjs').read_bytes())
p=f/'provar.mjs'
s=p.read_text()
trocar('import { instalar, conectar }','import { alinhada } from "./alinhada.mjs";\nimport { instalar, conectar }')
trocar('  if (modo === "malha") {','''  if(process.env.F119_ALINHADA)emitir({tipo:"alinhada",resultados:await alinhada(browser,ler(alvos.cores,"desenho.js").toString(),dprs[0])});
  if (modo === "malha") {''')
trocar('.replace("if (nx === 1 && ny === 1)"','''.replace("if (w > 0 && h > 0) ctx.drawImage(c, u,",`window.copias119.at(-1).splice(5,2,c.width/w,c.height/h);
            $&`)
            .replace("if (nx === 1 && ny === 1)"''')
p.write_text(s)
