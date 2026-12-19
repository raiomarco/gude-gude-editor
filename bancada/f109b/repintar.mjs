// Adapta o roteiro da R8c na pasta temporária. Captura as chamadas dos
// 12 quadros pausados e permite repeti-las por inteiro, como na F115.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const v=process.argv[2];
let s=readFileSync(v+"/f/provar.mjs","utf8");
function trocar(de,para){
  assert.equal(s.split(de).length,2,de);
  s=s.replace(de,()=>para);
}
function capturar(d,ctx,cam,w,h,dpr,sim,fracao,agora,pintar,criar,liberar){
  const f=window.repintura??={n:0,entradas:{},cenas:{}};
  if(f.repetindo)return;
  const n=++f.n;
  if(n<64&&n>3)return;
  const camera={...cam}, instante=performance.now(), passo=sim.passos;
  const novo=d=>({...d,ladrilhos:new Map(d.ladrilhos),telasLivres:[...(d.telasLivres||[])],
    telasSaindo:[...(d.telasSaindo||[])],turbosGuardados:new Map(d.turbosGuardados||[])});
  const salvo=novo(d);
  if(n===1)f.refazer=()=>{
    const desenho=criar(d.pista,d.visual);
    desenho.numerosDosBotoes=d.numerosDosBotoes;
    desenho.queda=d.queda;
    liberar(window.testeDoEditor.desenho);
    return desenho;
  };
  f.entradas[n]={camera,instante,passo,fracao,agora,w,h,dpr};
  f.cenas[n]=anterior=>{
    if(sim.passos!==passo)throw Error("Mudou o passo durante a repintura");
    const desenho=anterior||novo(salvo);
    performance.now=()=>instante;
    pintar(desenho,ctx,camera,w,h,dpr,sim,fracao,agora);
    return desenho;
  };
}
// Com a simulação ainda parada na porteira, repete a chamada inteira do
// terceiro quadro. Continua a fita com o desenho que a própria base gerou.
async function porteira(alvo){
  const teste=window.testeDoEditor, f=window.repintura;
  if(!teste.pausado||f.n!==3||teste.sim.largou)throw Error("Fora da porteira");
  const tela=document.getElementById("teste-tela"), relogio=performance.now;
  const ctx=new OffscreenCanvas(tela.width,tela.height).getContext("2d",{willReadFrequently:true});
  ctx.globalCompositeOperation="copy";
  f.anteriores=[];
  f.repetindo=true;
  for(let j=0;j<1200;j++){
    if(await window.barreira("p"+j,f.anteriores.at(-1)===alvo))break;
    const desenho=f.cenas[3]();
    ctx.drawImage(tela,0,0);
    const dados=ctx.getImageData(0,0,tela.width,tela.height).data;
    f.anteriores.push(new Uint8Array(await crypto.subtle.digest("SHA-256",dados.buffer)).toHex());
    teste.desenho=desenho;
  }
  performance.now=relogio;
  f.repetindo=false;
}
async function repetir({alvo,indice,inicio,repeticoes,imediata,cadencia,largada,preparar,dupla}){
  const f=window.repintura, tela=document.getElementById("teste-tela");
  const relogio=performance.now;
  if(!window.testeDoEditor.pausado||indice<=f.n-12||inicio<=f.n-12||indice>f.n)throw Error("Fora do trecho pausado");
  const ctx=new OffscreenCanvas(tela.width,tela.height).getContext("2d",{willReadFrequently:true});
  ctx.globalCompositeOperation="copy";
  const hashes=[];
  if(dupla)f.anteriores=[];
  if(largada&&(!imediata||f.n!==1||window.testeDoEditor.sim.largou))throw Error("Porteira fora de ordem");
  f.repetindo=true;
  for(let j=0;j<repeticoes;j++){
    if(await window.barreira(j,hashes.at(-1)===alvo))break;
    if(cadencia)await new Promise(ok=>setTimeout(ok,(j*7+window.ordemDaPagina*13)%23));
    let desenho=preparar?f.refazer():undefined;
    for(let i=inicio;i<=indice;i++){
      desenho=f.cenas[i](desenho);
      if(dupla&&i<indice){
        ctx.drawImage(tela,0,0);
        const bytes=ctx.getImageData(0,0,tela.width,tela.height).data;
        f.anteriores.push(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes.buffer)).toHex());
        await window.barreira("anterior"+j,false);
      }
    }
    if(largada)window.testeDoEditor.desenho=desenho;
    ctx.drawImage(tela,0,0);
    const bytes=ctx.getImageData(0,0,tela.width,tela.height).data;
    const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes.buffer)).toHex();
    hashes.push(hash);
    if(hash===alvo||(imediata&&j===0)){
      const fluxo=new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
      await window.receberRGBA(hash,tela.width,tela.height,new Uint8Array(await new Response(fluxo).arrayBuffer()).toBase64());
    }
  }
  performance.now=relogio;
  f.repetindo=false;
  return {entradas:f.entradas,hashes,anteriores:f.anteriores};
}
trocar('import { compararImagem } from "./comparar-imagem.mjs";',`
import {novaCena,finalizarTrio,conferir} from "./captura.mjs";
import {createHash} from "node:crypto";
const cfg=JSON.parse(process.env.F109_REPETIR);
let ordemDaPagina=0;
const filas=new Map();
function barreira(j,achou){
  const lote=filas.get(j)??[];
  filas.set(j,lote);
  return new Promise(resolve=>{
    lote.push({resolve,achou});
    if(lote.length===3){
      const parar=lote.some(q=>q.achou);
      for(const q of lote)q.resolve(parar);
      filas.delete(j);
    }
  });
}
async function compararImagem({tomar,emitir}){
  novaCena(3);
  const fitas=await Promise.all(["base","base","base"].map(id=>tomar(id)));
  finalizarTrio();
  for(const fita of fitas){
    const estadoSHA256=createHash("sha256").update(JSON.stringify(fita.map(q=>q.estado))).digest("hex");
    assert.equal(estadoSHA256,cfg.estado);
    const {entradas,hashes,anteriores}=fita.sonda;
    for(let i=cfg.previa?3:cfg.inicio;i<=cfg.indice;i=cfg.previa&&i===3?cfg.inicio:i+1){
      const {camera,passo,fracao,agora}=entradas[i];
      const q=JSON.parse(fita[i].estado);
      assert.deepEqual([camera.x,camera.y,camera.zoom],q.cameraPintada);
      assert.deepEqual([passo,fracao,agora],[q.passo,q.fracao,q.agora]);
    }
    const original=fita[cfg.indice].hash;
    if(hashes.includes(cfg.alvo)||original===cfg.alvo)conferir(cfg.alvo,true);
    if(cfg.imediata)conferir(hashes[0],true);
    if(cfg.largada)for(let i=1;i<=3;i++){
      const {camera,passo,fracao,agora}=entradas[i], q=JSON.parse(fita[i].estado);
      assert.deepEqual([camera.x,camera.y,camera.zoom,passo,fracao,agora],[...q.cameraPintada,q.passo,q.fracao,q.agora]);
      if(cfg.largada[i]===fita[i].hash)conferir(fita[i].hash,true);
    }
    emitir({tipo:"repintura",cfg,estadoSHA256,original,entradas,hashes,anteriores,
      porteira:cfg.largada?fita.slice(0,4).map(q=>q.hash):undefined});
  }
}`);
trocar('          if (usarWorker && modo === "prova"', `          if(arquivo==="desenho.js") {
            corpo=corpo.replace(/export function desenharQuadro\\(.*?\\) \\{/, "$&\\n (" + (${capturar}).toString() + ")(d,ctx,cam,w,h,dpr,sim,fracao,agora,desenharQuadro,criarDesenho,liberarDesenho);");
          }
          if (usarWorker && modo === "prova"`);
trocar("    const r = await pagina.evaluate(medir,",`    await pagina.exposeFunction("barreira",barreira);
    if(cfg.cadencia)await pagina.evaluate(ordem=>{window.ordemDaPagina=ordem;},ordemDaPagina++);
    if(cfg.imediata)await pagina.addScriptTag({content:"window.repetirAgora=("+(${repetir}).toString()+").bind(null,"+JSON.stringify(cfg)+");window.quadroAlvo="+cfg.indice});
    if(cfg.previa)await pagina.addScriptTag({content:"window.repetirPorteira=("+(${porteira}).toString()+").bind(null,"+JSON.stringify(cfg.previa)+")"});
    const r = await pagina.evaluate(medir,`);
trocar("    if (r.captura)",`    r.sonda=cfg.imediata?await pagina.evaluate(()=>window.sondaImediata):await pagina.evaluate(${repetir},cfg);
    if (r.captura)`);
trocar("      return [{ hash: r.abertura,","      return Object.assign([{ hash: r.abertura,");
trocar("cortes: i<3 ? [] : r.cortes }) }))];","cortes: i<3 ? [] : r.cortes }) }))],{sonda:r.sonda});");
trocar('"./pagina-f85.mjs"','"./pagina-repintura.mjs"');
writeFileSync(v+"/f/repintar.mjs",s);
const pagina=readFileSync(v+"/f/pagina-f85.mjs","utf8");
writeFileSync(v+"/f/pagina-repintura.mjs",
  pagina.replace('if (porteira) return {quadros,cortes,','if(window.repetirPorteira)await window.repetirPorteira();\n  if (porteira) return {quadros,cortes,')
    .replace('if (normal) {\n  for (let i = 0; i < 3; i++) await quadro("porteira", 70);',
      'if (normal) {\n  for (let i = 0; i < 3; i++) { await quadro("porteira", 70); if(window.quadroAlvo===quadros.length)window.sondaImediata=await window.repetirAgora(); }')
    .replace('await quadro("turbo de perto", 17.125);', '$&\n      if(window.quadroAlvo===quadros.length)window.sondaImediata=await window.repetirAgora();'));
let perfil=readFileSync(v+"/r/perfil.sh","utf8").replace("programa=provar","programa=repintar").split("\n").filter(l=>!l.includes("oportunidade.sh")).join("\n");
writeFileSync(v+"/r/repintar.sh",perfil);
