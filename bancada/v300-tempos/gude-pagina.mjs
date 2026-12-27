import {setTimeout as esperar} from "node:timers/promises";
import assert from "node:assert/strict";
// Esta função é serializada pelo Playwright e executada na própria página.
export async function medir({pr,def,lado,longo}){
  const {ed,ext,des,testeDoEditor:t}=window;
  const r={}, inicio=()=>performance.now(), garantir=(ok,msg)=>{if(!ok)throw Error(msg)};
  const quadro=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const ate=async pred=>{const fim=inicio()+30000;while(!pred()){garantir(!t.erro&&inicio()<fim,"tempo de espera "+document.querySelector("#teste-situacao").textContent);await quadro()}};
  const tempo=(fn,n=1)=>{const a=inicio();for(let i=0;i<n;i++)fn(i);return (inicio()-a)/n};
  const el=id=>document.getElementById(id);
  if(pr==="miniatura-cache"||pr==="montagem-guardada"){
    ed.abrirDefinicao(def);el("ed-atalhos").hidden=true;
    await quadro();await quadro();
    if(pr==="miniatura-cache"){
      r.abrir=tempo(ed.abrirTemas);
      r.telas=[...el("ed-temas").querySelectorAll("canvas")].filter(c=>c.width>0&&c.clientWidth>0).length;
      garantir(r.telas>1,"temas");return r;
    }
    ed.selecionar();
    const acao=async(fn)=>{await quadro();const a=inicio();fn();await quadro();return inicio()-a};
    r.girar=await acao(()=>ed.girarSelecao(15));
    garantir(ed.historico>0,"giro");
    r.desfazer=await acao(()=>ed.desfazer());
    garantir(ed.refeitos>0,"desfazer");
    r.refazer=await acao(()=>ed.refazer());
    ed.abrirTemas();await quadro();
    const botao=[...el("ed-temas").querySelectorAll("button")].find(b=>!b.disabled&&b.dataset.tema!==def.tema);
    r.tema=await acao(()=>botao.click());
    garantir(ed.p.tema===botao.dataset.tema,"tema");
    return r;
  }
  const worker=pr==="worker-testar",cache=pr==="desenho-cache";
  const n=worker||cache&&def.nome==="Circuito Espacial"?1000:200;
  el("teste-quantas").value=String(n);
  if(cache)def.tema="floresta";
  ext.escolherModoDoTeste(cache?"3d":"simples");
  const abrir=()=>{const erro=ext.aoTestar(def,()=>{});garantir(!erro,erro)};
  abrir();
  await ate(()=>t.sim);
  garantir(t.sim.bolinhas.length===n,"bolinhas");
  if(worker){
    garantir(!!t.motor===(lado==="worker-testar"),"motor");
    el("teste-largar").click();await ate(()=>t.sim.largou);
    for(const v of longo?[8]:[1,8]){
      ext.velocidadeNoTeste(v);
      const aquecer=inicio();while(inicio()-aquecer<300)await quadro();
      const a=inicio(), p=t.sim.passos;
      let quadros=0;
      // Contar os desenhos concluídos, inclusive quando o Worker espera passos.
      window.pintados=0;
      while(inicio()-a<(longo?8000:2000)){await quadro();quadros++}
      const s=(inicio()-a)/1000;
      garantir(!t.erro&&!t.pausado&&t.sim.passos>p&&window.pintados>0,"corrida");
      r["fps"+v]=window.pintados/s;r["passos"+v]=(t.sim.passos-p)/s;
      r["raf"+v]=quadros/s;
    }
    garantir(!!t.motor===(lado==="worker-testar"),"motor final");
    return r;
  }
  // Primeiro desenho controlado, sem avanço da simulação. A abertura anterior
  // já carregou o Rapier. A pista recebe uma montagem nova a cada entrada.
  if(cache)await ate(()=>t.desenho);
  ext.escolherModoDoTeste("3d");
  ext.sairDoTeste();
  const segunda=inicio();
  abrir();garantir(t.sim&&!t.desenho,"abertura síncrona");
  t.pausado=true;
  const desenhar=()=>ext.desenharQuadroDoTeste(1000);
  const antes=inicio();
  desenhar();
  const fim=inicio();
  garantir(t.modo==="3d"&&t.desenho,"3D");
  if(cache){
    r.reabrir=fim-segunda;
    r.desenhar=fim-antes;
    const p=t.pista;
    const c=document.createElement("canvas");c.width=480;c.height=260;
    const g=c.getContext("2d");
    const mini=()=>des.desenharPistaPequena(g,p,c.width,c.height,10,p);
    mini();r.mini=tempo(mini,4);
    const b=t.sim.bolinhas[0];t.cam.x=b.x;t.cam.y=b.y;
    const zoom=i=>{t.cam.zoom=i%2?1.5:1;desenhar()};
    zoom(0);zoom(1);r.zoom=tempo(zoom,6);
    ext.sairDoTeste();r.bytes=des.bytes();
  }else{
    r.primeiro=fim-antes;
    r.canhoes=t.pista.canhoes?.length||0;
    if(pr==="cores-canhao")r.quadro=tempo(desenhar,8);
  }
  return r;
}

export async function teclas(page,def){
  const cdp=await page.context().newCDPSession(page);
  const inicial=await page.evaluate(async d=>{
    ed.abrirDefinicao(d);
    document.getElementById("ed-atalhos").hidden=true;
    const id=ed.selecionar();
    window.xAtual=()=>ed.blocos.find(b=>b.id===id).x;
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    return xAtual();
  },def);
  const r={};
  for(const [nome,key] of [["seta","ArrowRight"],["desfazer","z"],["refazer","y"]]){
    const pressionar=(type,autoRepeat=false)=>cdp.send("Input.dispatchKeyEvent",{type,key,code:key.length===1?"Key"+key.toUpperCase():key,modifiers:key.length===1?2:0,autoRepeat});
    const promessas=[],a=performance.now();
    for(let i=0;i<20;i++){
      await esperar(Math.max(0,a+i*100-performance.now()));
      promessas.push(pressionar("rawKeyDown",i>0));
    }
    await esperar(Math.max(0,a+2000-performance.now()));
    const solta=performance.now();
    promessas.push(pressionar("keyUp"));
    await Promise.all(promessas);
    const x=await page.evaluate(async()=>{await new Promise(requestAnimationFrame);return xAtual()});
    r[nome]=performance.now()-solta;
    assert(Math.abs(x-inicial-(nome==="desfazer"?0:200))<1e-5,JSON.stringify({nome,x,inicial}));
  }
  return r;
}

// F149. Depois do primeiro toque, 500 ms de espera e 60 repetições em 2 s.
// O timestamp do keyup é o do envio, mesmo que a página o trate mais tarde.
export async function teclas30(page,def){
  const cdp=await page.context().newCDPSession(page);
  const inicial=await page.evaluate(async d=>{
    ed.abrirDefinicao(d);
    document.getElementById("ed-atalhos").hidden=true;
    const id=ed.selecionar();
    const posicao=()=>ed.blocos.find(b=>b.id===id).x;
    window.fila={posicao};
    window.addEventListener("keyup",e=>fila.solta=e.timeStamp,true);
    window.addEventListener("keydown",e=>{if(e.isTrusted&&e.repeat)fila.total++},true);
    const observar=()=>{
      const x=posicao();
      if(fila.x!==x){fila.x=x;fila.mudou=performance.now()}
      requestAnimationFrame(observar);
    };
    requestAnimationFrame(observar);
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    return posicao();
  },def);
  const r={};
  for(const [nome,key] of [["seta","ArrowRight"],["desfazer","z"],["refazer","y"]]){
    await page.evaluate(()=>{fila.total=0;fila.mudou=0;fila.solta=null});
    const envios=[],pendentes=[];
    const mandar=(type,autoRepeat=false)=>{
      const vk=key==="ArrowRight"?39:key.toUpperCase().charCodeAt(0);
      envios.push(performance.now());
      pendentes.push(cdp.send("Input.dispatchKeyEvent",{type,key,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,
        code:key.length===1?"Key"+key.toUpperCase():key,modifiers:key.length===1?2:0,autoRepeat}));
    };
    const inicio=performance.now();
    mandar("rawKeyDown");
    for(let i=0;i<60;i++){
      await esperar(Math.max(0,inicio+500+i*1000/30-performance.now()));
      mandar("rawKeyDown",true);
    }
    await esperar(Math.max(0,inicio+2500-performance.now()));
    mandar("keyUp");
    await Promise.all(pendentes);
    const f=await page.evaluate(async()=>{
      await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
      return {x:fila.x,total:fila.total,solta:fila.solta,mudou:fila.mudou};
    });
    assert.equal(f.total,60);assert(f.solta>0&&f.mudou>0);
    assert(Math.abs(f.x-inicial-(nome==="desfazer"?0:610))<1e-5,JSON.stringify({nome,f,inicial}));
    const vaos=envios.slice(2,-1).map((t,i)=>t-envios[i+1]).sort((a,b)=>a-b);
    r[nome]=Math.max(0,f.mudou-f.solta);
    r["intervalo95_"+nome]=vaos[Math.floor(.95*vaos.length)];
  }
  return r;
}
