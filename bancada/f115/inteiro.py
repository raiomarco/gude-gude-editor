"""Após a fita original, repete o desenho completo na v2.97 sem injetar ladrilhos."""
from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
def trocar(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
trocar('sf.n++;\n              sf.passos.push(sim.passos);',r'''
              if (!sf.rep) {
                sf.n++;
                sf.passos.push(sim.passos);
                sf.cenas ??= {};
                if(sf.n>=69 && sf.n<=72){
                  const copia={...cam}, instante=performance.now(), passo=sim.passos;
                  const novo=(d)=>({...d,ladrilhos:new Map(d.ladrilhos),telasLivres:[...(d.telasLivres||[])],
                    telasSaindo:[...(d.telasSaindo||[])],turbosGuardados:new Map(d.turbosGuardados||[])});
                  const salvo=novo(d);
                  sf.cenas[sf.n]=anterior=>{
                    if(sim.passos!==passo) throw Error("Passo diferente");
                    const desenho=anterior||novo(salvo);
                    performance.now=()=>instante;
                    desenharQuadro(desenho,ctx,copia,w,h,dpr,sim,fracao,agora);
                    return desenho;
                  };
                }
              }''')
trocar('return {copiou:f.copiou,passos:f.passos,raster:f.raster,fontes};',r'''
      const tela=document.getElementById("teste-tela"), dpr=devicePixelRatio;
      const ctx=new OffscreenCanvas(tela.width,tela.height).getContext("2d",{willReadFrequently:true});
      ctx.globalCompositeOperation="copy";
      const salvos=new Set();
      const ler=async(g,c)=>{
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
      const controle=[],repeticoes=[],inicio=dpr===1?69:72;
      f.rep=true;
      for(let i=0;i<=NUMERO;i++){
        await window.compararPixels('f115-quadro-'+i);
        const d=f.cenas[inicio]();
        const hashes=[await ler(ctx,tela)];
        const tile=await ler(g,d.ladrilhos.get('-4|0|0').canvas);
        if(dpr===1 && (!i || hashes[0]!==controle[0].hashes[0])){
          for(const n of [70,71,72]){
            f.cenas[n](d);
            hashes.push(await ler(ctx,tela));
          }
        }
        (i?repeticoes:controle).push({i,tile,hashes});
      }
      return {copiou:f.copiou,passos:f.passos,raster:f.raster,fontes,controle,repeticoes,inteiro:true};'''.replace('NUMERO',str(int(sys.argv[2]))))
p.write_text(s)
js=p.with_name('controles.mjs')
js.write_text(js.read_text().replace('emitir({tipo:"controle",','''const unicos=new Set();
      for(const item of [...q.sonda.controle,...q.sonda.repeticoes]) {
        unicos.add(item.tile);
        for(const h of item.hashes) unicos.add(h);
      }
      for(const h of unicos) conferir(h,true);
      emitir({tipo:"controle",'''))

# Na busca adicional a barreira pós-fita termina o lote no primeiro acerto.
# As 76 barreiras da fita e a tomada original não usam o sinal de parada.
if len(sys.argv)>3 and sys.argv[3]=='1':
    trocar("await window.compararPixels('f115-quadro-'+i);", """const ant=repeticoes.at(-1)?.hashes ?? [];
        const achou=dpr===1 ? ant[0]?.startsWith('4cff04e3') && ant[3]?.startsWith('0af777b5') : ant[0]?.startsWith('6544104c');
        if(await window.compararPixels(achou?'f115-fim':'f115-continua')) break;""")
    p.write_text(s)
    gerador=p.with_name('controles.py')
    original=gerador.read_text()
    alvo='q.resolve(!iguais || gravar.has(hash) || hash!==inicial[i])'
    assert original.count(alvo)==1
    gerador.write_text(original.replace(alvo,'q.resolve(hash.startsWith("f115-") ? fila.some(x=>x.hash==="f115-fim") : (!iguais || gravar.has(hash) || hash!==inicial[i]))'))
