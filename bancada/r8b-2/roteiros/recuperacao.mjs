export async function recuperar(caso) {
  const $=id=>document.getElementById(id), t=window.testeDoEditor, {F,B,aoTestar}=window.f46;
  const verificar=(ok,msg)=>{if (!ok) throw Error(caso+" "+msg+" "+$("teste-situacao").textContent)};
  const dormir=ms=>new Promise(ok=>setTimeout(ok,ms));
  const aguardar=async f=>{for(let i=0;!f();i++){verificar(i<6000,"timeout");await dormir(5)}};
  const simulacoes=[], nativa=window.Worker;
  let w, falhar=caso==="abertura";
  window.Worker=class extends nativa {
    constructor(...a){super(...a);w=this}
    postMessage(m,...a){
      if(m.acao==="criar"){
        simulacoes.push(m.opcoes);
        if(falhar){falhar=false;throw Error("ensaio de abertura")}
      }
      return super.postMessage(m,...a);
    }
  };
  $("editor").hidden=true;
  $("teste-quantas").value=30;
  const def=structuredClone(B.PISTAS_OFICIAIS.cima1);
  const abrir=()=>verificar(!aoTestar(def,()=>{}),"pista recusada");
  const sair=()=>{
    $("teste-voltar").click();
    verificar(!t.sim&&!t.motor&&!t.desenho&&!t.pista&&!t.rodando&&!t.quadroPendente&&$("teste-externo").hidden,"saída");
  };
  const pronto=()=>aguardar(()=>t.sim&&!$("teste-largar").disabled);
  abrir();
  if(caso==="reinicio") {
    $("teste-recomecar").click();
    sair();
    abrir();
    $("teste-recomecar").click();
  }
  await pronto();
  verificar(!t.enquadrar&&!!t.motor===(caso!=="abertura"),"motor ou câmera");
  const cam={...t.cam};
  for(let i=0;i<4;i++)await window.f42Passo(18);
  $("teste-largar").click();
  await aguardar(()=>t.sim.largou);
  for(let i=0;i<8;i++)await window.f42Passo(18);
  verificar(!t.erro&&t.sim.passos>0,"avanço");
  const anterior=t.sim, passos=anterior.passos;
  const evidencias={caso,passos,cam};
  if(caso==="execucao"){
    w.dispatchEvent(new ErrorEvent("error",{message:"ensaio de execução",cancelable:true}));
    verificar(t.erro&&t.workerIndisponivel&&$("teste-situacao").textContent.includes("Recomeçar"),"aviso");
    $("teste-tela").dispatchEvent(new Event("contextrestored"));
    verificar(t.erro,"aviso sumiu");
    $("teste-situacao").querySelector("button").click(); await pronto();
    verificar(!t.erro&&t.sim!==anterior&&!t.motor&&t.sim.mundo,"recomeço local");
  } else if(caso==="tela"){
    const tela=$("teste-tela"), ctx=tela.getContext("2d");
    ctx.isContextLost=()=>true;
    await window.f42Passo(18);
    verificar(t.erro&&!$("teste-situacao").hidden&&t.sim.passos===passos,"perda");
    delete ctx.isContextLost;
    tela.dispatchEvent(new Event("contextrestored"));
    await window.f42Passo(18);
    verificar(!t.erro&&$("teste-situacao").hidden&&t.motor&&t.sim===anterior&&t.sim.passos>passos,"retorno");
    document.querySelector('[data-modo="3d"]').click();
    t.desenho=new Proxy({}, {get(){throw Error("ensaio de 3D")}});
    await window.f42Passo(18);
    verificar(!t.erro&&t.modo==="simples"&&!$("teste-aviso-3d").hidden,"aviso de 3D");
  } else if(caso==="reinicio"){
    $("teste-recomecar").click();
    await pronto();
    verificar(t.motor&&t.sim!==anterior&&!t.sim.largou&&JSON.stringify(cam)===JSON.stringify(t.cam),"recomeço");
    const frame=window.f42Passo(18);
    sair(); await frame;
    verificar(!t.rodando&&!t.sim&&!t.quadroPendente,"quadro órfão");
    return {...evidencias,aberturas:simulacoes.length};
  } else {
    const {default:R}=await import("./rapier2d-compat-0.14.0.es.js"); await R.init();
    const local=F.criarSimulacao(R,t.pista,simulacoes.at(-1));
    const partida=Math.round(t.sim.tempoDaLargada/F.PASSO);
    const comparar=()=>{
      verificar(F.assinatura(local)===F.assinatura(t.sim),"assinatura");
      for(const b of local.bolinhas)for(const k of ["x","y","ax","ay","g","ag","viva","chegou"])
        verificar(Object.is(b[k],t.sim.bolinhas[b.id][k]),"pose "+b.id+" "+k);
    };
    try{
      for(let i=0;i<passos;i++){if(i===partida)F.largar(local);F.passo(local)}
      if(caso==="batalha"){
        const controlador=()=>({n:0,empurrar(b,v){this.n++;b.corpo.applyImpulse({x:b.massa*.03,y:0},true)},depois(){}});
        const batalha=t.sim.batalha=controlador(); local.batalha=controlador();
        t.pausado=true;await window.f42Passo(0);
        verificar(t.sim===anterior&&!t.motor&&t.sim.batalha===batalha&&t.sim.passos===passos,"migração");
        t.pausado=false;
      }
      comparar();
      for(let i=0;i<30;i++){
        await window.f42Passo(17);while(local.passos<t.sim.passos)F.passo(local);comparar();
      }
      if(caso==="batalha")verificar(local.batalha.n>0&&local.batalha.n===t.sim.batalha.n,"controlador");
      Object.assign(evidencias,{partida,assinatura:F.assinatura(local),passosFinais:t.sim.passos,impulsos:local.batalha?.n});
    } finally {F.liberar(local)}
  }
  sair();return evidencias;
}
