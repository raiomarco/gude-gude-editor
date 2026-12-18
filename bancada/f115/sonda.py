"""Acrescenta diagnóstico de ladrilhos à cópia temporária do gerador da F114b."""
from pathlib import Path
import sys

p = Path(sys.argv[1])
js = p.with_suffix('.mjs')


def trocar(s, antes, depois):
    assert s.count(antes)==1, antes
    return s.replace(antes, depois)


# A página só lê as fontes após encerrar a fita. Guarda a transformação e a
# ordem de cópia, sem forçar a conclusão do raster no meio de um quadro.
instrumentar = r'''
          if (arquivo === "desenho.js") {
            corpo=corpo.replace(/export function desenharQuadro\(.*?\) \{/, `$&
              const sf = window.f115 ??= {n:0, pintou:new WeakMap(), copiou:[], passos:[], raster:d.rasterDeCobertura??null};
              sf.n++;
              sf.passos.push(sim.passos);`)
              .replace('return { canvas: c, S, W, i, j', `if(window.f115) window.f115.pintou.set(c, window.f115.n);
              return { canvas: c, S, W, i, j`)
              .replace('ctx.drawImage(t.canvas, BORDA - e', `
              if (window.f115?.n === 69 || window.f115?.n === 72) {
                const f=window.f115, m=ctx.getTransform();
                f.copiou.push({n:f.n,k:Math.log2(t.S),i:t.i,j:t.j,nasceu:f.pintou.get(t.canvas),
                 m:[m.a,m.b,m.c,m.d,m.e,m.f],e,canvas:t.canvas});
              }
              ctx.drawImage(t.canvas, BORDA - e`);
          }
'''
final = r'''
    if (medir === provar) r.sonda = await pagina.evaluate(async () => {
      const f=window.f115, fontes=[], indices=new Map();
      if (!f || f.n!==75 || !f.copiou.length) throw Error("Fita incompleta na sonda");
      const g=new OffscreenCanvas(520,520).getContext("2d",{willReadFrequently:true});
      g.globalCompositeOperation="copy";
      for(const q of f.copiou) {
        const c=q.canvas;
        delete q.canvas;
        if (c.width!==520 || f.pintou.get(c)!==q.nasceu) { q.fonte=-1; continue; }
        if(!indices.has(c)) {
          g.drawImage(c,0,0);
          const dados=g.getImageData(0,0,520,520).data;
          const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",dados.buffer)).toHex();
          indices.set(c,fontes.length);
          fontes.push(hash);
          if(q.i===0 && q.j===0) {
            const bytes=new Blob([dados]).stream().pipeThrough(new CompressionStream("gzip"));
            await window.receberRGBA(hash,520,520,new Uint8Array(await new Response(bytes).arrayBuffer()).toBase64());
          }
        }
        q.fonte=indices.get(c);
      }
      return {copiou:f.copiou,passos:f.passos,raster:f.raster,fontes};
    });
'''
# O programa processa as três páginas em Promise.all. Anexar a sonda ao
# resultado, para obter a ordem de tomada, independente da ordem de término.
prog = (p.parent.parent/'visual/f/provar.mjs').read_text()
prog = trocar(prog,'          if (usarWorker && modo === "prova"',instrumentar+'          if (usarWorker && modo === "prova"')
prog = trocar(prog,'    if (r.captura)',final+'    if (r.captura)')
prog = trocar(prog,'      return [{ hash: r.abertura,','      return Object.assign([{ hash: r.abertura,')
prog = trocar(prog,'cortes: r.cortes }) }))];','cortes: r.cortes }) }))], {sonda:r.sonda});')
(p.parent/'sonda.mjs').write_text(prog)
p.write_text(trocar(p.read_text(),"(d/'provar.mjs').read_text()", "Path(__file__).with_name('sonda.mjs').read_text()"))
s=trocar(js.read_text(),'emitir({tipo:"controle",','''for(const t of q.sonda.copiou) if(t.i===0 && t.j===0 && t.fonte>=0) conferir(q.sonda.fontes[t.fonte],true);
      emitir({tipo:"controle",sonda:q.sonda,''')
js.write_text(s)
