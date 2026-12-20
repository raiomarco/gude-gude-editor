from pathlib import Path
import sys
t,a=map(Path,sys.argv[1:])
f=t/'visual/f'
(f/'captura.mjs').write_bytes((a/'captura.mjs').read_bytes())
def trocar(de,para):
 global s
 assert s.count(de)==1,de
 s=s.replace(de,para)
p=f/'provar.mjs'
s=p.read_text()
trocar('import { instalar }','import { instalar, conectar }')
trocar('await new Promise(ok => servidor.listen', 'conectar(servidor);\nawait new Promise(ok => servidor.listen')
trocar(' : 103);',' : 28);')
trocar(' ? 4 : 0 : 6);',' ? 4 : 0 : 1);')
trocar('cpuNode: 15','cpuNode: 23')
trocar('const ponto="if (!(disparo < 8)) return;";','''corpo=corpo.toString().replace("const sb = d.sombrasDoPiso;",`$&
            (window.copias119??=[]).push([sb.canvas.width,sb.canvas.height,ctx.getTransform().a,ctx.imageSmoothingEnabled,ctx.imageSmoothingQuality,1,1]);`)
            .replace("if (nx === 1 && ny === 1)",`window.copias119.at(-1).splice(5,2,nx,ny);
            $&`);
          const ponto="if (!(disparo < 8)) return;";''')
trocar('canhoes:r.canhoes, alvo:r.alvo,','copias:r.copias,canhoes:r.canhoes, alvo:r.alvo,')
p.write_text(s)
p=f/'pagina-f85.mjs'
s=p.read_text()
trocar('for (const segue of [true, false])', 'for (const segue of [true])')
trocar('for (let i = 0; i < 3; i++) {\n      f69.camera', 'for (let i = 0; i < 1; i++) {\n      f69.camera')
trocar('cortes.length !== 6 || new Set(cortes.map(t => t.id)).size !== 6','cortes.length !== 1 || new Set(cortes.map(t => t.id)).size !== 1')
trocar('    const sim = teste.sim, assinatura =','''    (f69.copias119??=[]).push(window.copias119??[]);
    window.copias119=[];
    const sim = teste.sim, assinatura =''')
trocar('canhoes:teste.pista.canhoes.length','copias:f69.copias119,canhoes:teste.pista.canhoes.length')
p.write_text(s)
p=f/'comparar-imagem.mjs'
s=p.read_text()
trocar('novaCena(ids.length, inicial);','novaCena(ids.length, inicial, emitir);')
trocar('if (alvos.some(fita => faltam(fita).length))','if (process.env.F119_EXTRAS && alvos.some(fita => faltam(fita).length))')
p.write_text(s)
