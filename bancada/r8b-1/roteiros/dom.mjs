import { homedir } from 'node:os';
import assert from 'node:assert/strict';
import {guardarJanela} from './captura.mjs';
const {default:{PNG}}=await import(homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js');
export async function compor(pagina, largura, dpr, worker) {
  const fotos=[];
  const cdp=await pagina.context().newCDPSession(pagina);
  assert.deepEqual(await pagina.evaluate(()=>[devicePixelRatio,innerWidth,innerHeight]),[dpr,largura,720]);
  async function foto(nome,marca=null,hover=false) {
    const dados=await pagina.evaluate(async ({nome,marca,hover})=>{
      await window.f42Passo();
      await document.fonts.ready;
      const teste=window.testeDoEditor,ed=window.editorDeCima;
      const info={nome};
      if(marca) {
        const faixa=document.getElementById(marca+'-marca'), r=faixa.getBoundingClientRect();
        const links=[...faixa.querySelectorAll('a')];
        if(r.height!==(innerWidth<=760?22:20)||r.bottom!==innerHeight||!faixa.innerText.includes('2.97')||links.length!==2)throw Error(nome+' faixa inválida '+faixa.innerText+' '+JSON.stringify(r));
        info.faixa=[r.x,r.y,r.width,r.height,faixa.innerText,getComputedStyle(faixa).getPropertyValue('--faixa')];
        info.alvos=links.map(a=>{const b=a.getBoundingClientRect();return [a.textContent.trim(),b.x,b.y,b.width,b.height,a.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),a.matches(':hover')]});
        if(hover&&!links[1].matches(':hover'))throw Error('Sem hover do feedback');
        info.camera=marca==='teste'?window.f46.camera:ed.cam;
        if(marca==='teste') {
          if(teste.erro||!teste.sim||!info.camera)throw Error('Testar sem quadro');
          info.passos=teste.sim.passos;
          info.modo=teste.modo;
          info.bolinhas=teste.sim.bolinhas.length;
        }
      }
      return info;
    },{nome,marca,hover});
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:dpr===2,...(dpr===2?{clip:{x:0,y:0,width:largura,height:720,scale:dpr}}:{}),optimizeForSpeed:true});
    const png=Buffer.from(data,'base64'),img=PNG.sync.read(png);
    assert.equal(img.width,largura*dpr);
    assert.equal(img.height,720*dpr);
    fotos.push({...dados,hash:guardarJanela(png,img)});
  }
  await pagina.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}'});
  await foto("início");
  await pagina.evaluate(async()=>{
    const def=await fetch("r5-porta.json").then(r=>r.json());
    def.jogo="2.97";
    window.f42Ed.abrirDefinicao(def);
    window.pistaDOM=def;
  });
  await foto("construção","ed");
  const link=fotos.at(-1).alvos[1];
  await pagina.mouse.move(link[1]+link[3]/2,link[2]+link[4]/2);
  await foto("feedback","ed",true);
  await pagina.mouse.move(0,0);
  await pagina.evaluate(()=>{
    const erro=window.f46.codigoDOM(window.pistaDOM,"Bancada");
    if(erro)throw Error(erro);
    document.activeElement.blur();
  });
  await foto("código");
  await pagina.evaluate(()=>{
    const $=id=>document.getElementById(id);
    $("codigo-fechar").click();
    $("editor").hidden=true;
    const def={...window.pistaDOM,checkpoints:[[1580,0]]};
    const erro=window.f46.aoTestar(def,()=>{$("editor").hidden=false});
    if(erro)throw Error(erro);
    window.testeDoEditor.pausado=true;
    document.querySelector('[data-modo="simples"]').click();
  });
  const pronto=async()=>pagina.evaluate(async worker=>{
    const t=window.testeDoEditor;
    const fim=Date.now()+30000;
    while (!t.sim||t.sim===window.anteriorDOM) {
      if(t.erro||Date.now()>fim)throw Error('Sem física na composição');
      await new Promise(ok=>setTimeout(ok,5));
    }
    if(!!t.motor!==worker||t.comeco!==0||t.sim.bolinhas.length!==30)throw Error('Motor ou bandeira incorreta');
  },worker);
  await pronto();
  await foto("Simples","teste");
  await pagina.evaluate(()=>document.querySelector('[data-modo="3d"]').click());
  await foto("3D","teste");
  assert.equal(fotos.at(-1).modo,"3d");
  await pagina.evaluate(()=>{
    window.anteriorDOM=window.testeDoEditor.sim;
    document.getElementById("teste-recomecar").click();
  });
  await pronto();
  await foto("Recomeçar","teste");
  await pagina.evaluate(()=>document.getElementById('teste-voltar').click());
  await foto("retorno","ed");
  return fotos;
}
