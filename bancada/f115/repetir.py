"""Sonda pós-fita, separada das tomadas de prova. Recria só o ladrilho -4|0|0."""
from pathlib import Path
import sys
p=Path(sys.argv[1])
prog=p.read_text()
def trocar(a,b):
    global prog
    assert prog.count(a)==1,a
    prog=prog.replace(a,b)

trocar("sf.passos.push(sim.passos);", "if(!sf.rep) sf.passos.push(sim.passos);")
trocar('sf.n++;',r'''
              if (!sf.rep) {
                sf.n++;
                sf.cenas ??= {};
                if(sf.n===69 || sf.n===72){
                  const copia={...cam}, tiles=[];
                  sf.cenas[sf.n]={tiles,pintar:()=>desenharQuadro(d,ctx,copia,w,h,dpr,sim,fracao,agora),
                    novo:()=>pintarLadrilho(d,-4,0,0,dpr)};
                }
              }''')
trocar('if (window.f115?.n === 69 || window.f115?.n === 72) {',r'''if (!window.f115?.rep && (window.f115?.n === 69 || window.f115?.n === 72)) {
                window.f115.cenas[window.f115.n].tiles.push(t);''')
trocar("              ctx.drawImage(t.canvas, BORDA - e`);",r'''              ctx.drawImage(t.canvas, BORDA - e`)
              .replace('function desenharLadrilhos(d, ctx, z, dpr, vis) {', `$&
                if(window.f115?.rep) {
                  const f=window.f115;
                  for(const t of f.cenas[f.rep].tiles) {
                    const trocar=t.i===0&&t.j===0&&t.S===1/16;
                    copiarLadrilho(ctx,trocar ? f.novo:t,z,dpr);
                  }
                  return;
                }`);''')
trocar('return {copiou:f.copiou,passos:f.passos,raster:f.raster,fontes};',r'''
      const tela=document.getElementById("teste-tela"), dpr=devicePixelRatio;
      const ctx=new OffscreenCanvas(tela.width,tela.height).getContext("2d",{willReadFrequently:true});
      ctx.globalCompositeOperation="copy";
      const indicesAlvo=dpr===1?[69,72]:[72], controle=[], repeticoes=[], salvos=new Set();
      const ler=async (g,c)=>{
        g.drawImage(c,0,0);
        const bytes=g.getImageData(0,0,c.width,c.height).data;
        const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes.buffer)).toHex();
        if(!salvos.has(hash)){
          salvos.add(hash);
          const fluxo=new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
          await window.receberRGBA(hash,c.width,c.height,new Uint8Array(await new Response(fluxo).arrayBuffer()).toBase64());
        }
        return hash;
      };
      for(let i=0;i<=NUMERO;i++){
        await window.compararPixels('f115-repetir-'+i);
        const cena=f.cenas[indicesAlvo[0]];
        f.rep=indicesAlvo[0];
        f.novo=i===0?cena.tiles.find(t=>t.i===0&&t.j===0&&t.S===1/16):cena.novo();
        const tile=await ler(g,f.novo.canvas);
        if(!i || !repeticoes.some(v=>v.tile===tile)) {
          const hashes=[];
          for(const n of indicesAlvo){
            f.rep=n;
            f.cenas[n].pintar();
            hashes.push(await ler(ctx,tela));
          }
          (i?repeticoes:controle).push({i,tile,hashes});
        } else repeticoes.push({i,tile});
        if(i) f.novo.canvas.width=0;
      }
      return {copiou:f.copiou,passos:f.passos,raster:f.raster,fontes,controle,repeticoes};'''.replace('NUMERO',str(int(sys.argv[2]))))
p.write_text(prog)
js=p.with_name('controles.mjs')
js.write_text(js.read_text().replace('emitir({tipo:"controle",','''for(const item of [...q.sonda.controle,...q.sonda.repeticoes]) if(item.hashes) {
        conferir(item.tile,true);
        for(const h of item.hashes) conferir(h,true);
      }
      emitir({tipo:"controle",'''))
