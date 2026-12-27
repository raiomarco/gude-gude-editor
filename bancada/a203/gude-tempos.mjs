import assert from 'node:assert/strict';
import {setTimeout as esperar} from 'node:timers/promises';
import {existsSync,readFileSync} from 'node:fs';
import {montar,ponto,def,carga,salvar} from './gude-comum.mjs';
import {lugaresNoCheckpoint as A} from '../../.gude-a203/pura/fisica.js';
import {lugaresNoCheckpoint as B} from '../../.gude-a203/checkpoint/fisica.js';
import {lugaresNoCheckpoint as antiga} from '../../.gude-a203/antiga/fisica.js';
const [modo,...selecionadas]=process.argv.slice(2);
const pistas=selecionadas.length?selecionadas:['cima1','cima3','cima4','tudo-caro'];
const ordem=['pura','checkpoint','checkpoint','pura'];
const arquivo='bancada/a203/dados/'+modo+'.jsonl';
const prontas=existsSync(arquivo)?readFileSync(arquivo,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
const aguardar=async()=>{while(carga()>=12)await esperar(10000)};
async function serie(id,medir){
  let bloco=prontas.filter(r=>r.id===id).length/4;
  assert(Number.isInteger(bloco));
  while(bloco<7){
    await aguardar();
    const amostras=[];
    for(const lado of ordem){
      const load1=carga(),cargas=[load1];
      if(load1>=12)break;
      const relogio=setInterval(()=>cargas.push(carga()),1000);
      let dados;
      try{dados=await medir(lado)}finally{clearInterval(relogio)}
      const fim=carga(),max=Math.max(...cargas,fim);
      amostras.push({id,bloco,lado,load1,fim,max,...dados});
      if(max>=12)break;
    }
    if(amostras.length!==4||amostras.some(a=>a.max>=12)){
      salvar('descartes',{modo,id,bloco,amostras});
      continue;
    }
    for(const r of amostras)salvar(modo,r);
    console.log(modo,id,bloco,amostras.map(r=>Math.round(r.ms)));
    bloco++;
  }
}

async function bandeira(page,versao,d,pt,foto){
  const xy=await page.evaluate(async({d,pt})=>{
    const {t,tela,carregarRapier,aoTestar,escolherModoDoTeste,naTelaDoTeste,bandeiraNoTeste}=ex;
    await carregarRapier(t.vez);
    escolherModoDoTeste('simples');
    const erro=aoTestar(d,()=>{});
    if(erro||!t.sim||t.erro)throw Error(erro||'montagem');
    t.checkpoints=[pt];t.pausado=true;
    Object.assign(t.cam,{x:pt[0],y:pt[1],zoom:.4});
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    const [x,y]=naTelaDoTeste(...pt);
    if(bandeiraNoTeste(x+10,y-35)!==0||t.comeco!==-1)throw Error('bandeira');
    window.resultado=new Promise(resolve=>{
      tela.addEventListener('pointerup',e=>{
        const inicio=performance.now();
        requestAnimationFrame(()=>resolve({ms:performance.now()-inicio,lugares:t.sim.bolinhas.length,
          selecionada:t.comeco,confiavel:e.isTrusted,erro:t.erro}));
      },{capture:true,once:true});
    });
    return [x+10,y-35];
  },{d,pt});
  await page.mouse.click(...xy);
  const r=await page.evaluate(()=>window.resultado);
  assert(r.confiavel&&!r.erro&&r.selecionada===0&&r.lugares===500,JSON.stringify(r));
  if(foto)return page.evaluate(async()=>{
    const {t,tela,desenharQuadroDoTeste}=ex;
    const imagens=[];
    for(const tempo of [1000,1250,1500]){
      desenharQuadroDoTeste(tempo);
      const rgba=tela.getContext('2d').getImageData(0,0,tela.width,tela.height).data;
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))).map(v=>v.toString(16).padStart(2,'0')).join('');
      imagens.push([t.cam.x,t.cam.y,t.cam.zoom,t.sim.passos,t.sim.bolinhas.length,hash]);
    }
    return imagens;
  });
  return {versao,...r};
}
if(modo==='node'){
  for(const id of pistas){
    await aguardar();
    const p=montar(id),pt=ponto(p),n=p.blocos.length>100?1:3;
    const antes=antiga(p,pt,500).length;
    for(const fn of [A,B])assert.equal(fn(p,pt,500).length,500);
    await serie(id,lado=>{
      const fn=lado==='pura'?A:B, inicio=performance.now();
      let lugares;
      for(let i=0;i<n;i++)lugares=fn(p,pt,500);
      const ms=(performance.now()-inicio)/n;
      assert.equal(lugares.length,500);
      return {ms,n,pt,antes,lugares:lugares.length,versao:process.version};
    });
  }
}else{
  if(modo==='chromium')await aguardar();
  const {comChromium}=await import('./gude-chromium.mjs');
  await comChromium(async tomar=>{
    for(const id of pistas){
      const d=def(id),pt=ponto(montar(id));
      const medir=(lado,dpr=1)=>tomar(lado,(page,v)=>bandeira(page,v,d,pt,modo==='imagem'),dpr);
      if(modo==='chromium')await serie(id,medir);
      else for(const dpr of [1,2]){
        const a=await medir('pura',dpr),a2=await medir('pura',dpr),b=await medir('checkpoint',dpr);
        salvar(process.env.GUDE_GPU==='1'?'imagem-rtx':'imagem',{id,dpr,a,a2,b});assert.deepEqual(a2,a);assert.deepEqual(b,a);
        console.log(id,dpr,'iguais');
      }
    }
  });
}
