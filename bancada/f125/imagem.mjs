// Usa a mesma abertura do tempo.mjs, com câmera, relógio e semente fixos.
// Captura antes de qualquer callback ocioso e depois da primeira integração.
import assert from "node:assert/strict";
import {appendFileSync} from "node:fs";
export async function imagem(browser,url,arquivo,versoes,def){
  const recusa=await browser.newPage();
  recusa.on("console",m=>{if(m.text().includes("Para testar:"))console.log(m.text())});
  await recusa.goto(url+"/base/index.html");
  const erro=await recusa.evaluate(async()=>{
    abrir125((await import("./blocos.js")).PISTAS_OFICIAIS.cima4,false);
    document.querySelector("#ed-testar").click();
    return document.body.innerText.split("\n").find(s=>s.includes("Para testar:"));
  });
  console.log({erro});
  await recusa.close();
  for(const pista of ["cima1","tudo-caro"]) for(const modo of ["simples","3d"]) {
    let ref;
    for(const v of ["base",...versoes]){
      const page=await browser.newPage({viewport:{width:1280,height:720}});
      await page.goto(url+"/"+v+"/index.html");
      const par=await page.evaluate(async({pista,modo,def})=>{
        Math.random=()=>0.375;
        abrir125(pista==="cima1"?(await import("./blocos.js")).PISTAS_OFICIAIS.cima1:def,true);
        document.querySelector('[data-modo="'+modo+'"]').click();
        document.querySelector("#ed-testar").click();
        return await Promise.race([window.capturas,new Promise((_,falha)=>setTimeout(()=>falha(Error("captura pendente")),60000))]);
      },{pista,modo,def});
      appendFileSync(arquivo,JSON.stringify({v,pista,modo,...par})+"\n");
      ref??=par;
      assert.deepEqual(par,ref);
      console.log(pista,modo,v,"OK");
      await page.close();
    }
  }
}
export const gancho=`
  let concluir;
  window.capturas=new Promise(ok=>concluir=ok);
  function capturar125(){
    async function hash(){
      const rgba=ctx.getImageData(0,0,tela.width,tela.height).data;
      const bytes=await crypto.subtle.digest("SHA-256",rgba);
      return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
    }
    cancelAnimationFrame(teste.quadro);
    Object.defineProperty(performance,"now",{value:()=>1000+teste.sim.passos*${process.env.LENTO==="1"?30:0}});
    const sim=teste.sim;
    const modo=teste.modo;
    teste.ultimo=1000;
    desenharQuadroDoTeste(1000);
    const antes=hash(), cam={...teste.cam};
    $("teste-largar").click();
    desenharQuadroDoTeste(1017);
    if(sim.passos!==1||teste.modo!==modo||teste.erro)throw Error("quadro inválido");
    Promise.all([antes,hash()]).then(([inicio,passo])=>concluir({cam,inicio,passo}));
  }
`;
