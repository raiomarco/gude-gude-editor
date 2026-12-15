// O editor distribuído não vem com arena.js. Dois anéis e o centro
// com a geometria da pista em setores para o Rapier e contornos para o 3D.
export async function arena(worker) {
  const $=id=>document.getElementById(id), t=window.testeDoEditor, {F,B}=window.f46;
  const D=await import("./desenho.js"), skins=await import("./bolinhas.js");
  const exigir=(a,b)=>{if(!a)throw Error(b)};
  const quadros=[], hora=new Map(), tela=$("teste-tela");
  const c={x1:-960,y1:-960,x2:960,y2:960}, contornos=new Map(),pisos=[],blocoDoPiso=[];
  const disco=r=>Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32)*r,Math.sin(i*Math.PI/32)*r]);
  const [a,b,d]=[940,635,325].map(disco);
  contornos.set(1,[a,[...b].reverse()]);contornos.set(2,[b,[...d].reverse()]);contornos.set(3,[d]);
  for (const [id,u,v] of [[1,a,b],[2,b,d]])for(let i=0;i<64;i++) {
    const j=(i+1)%64;
    pisos.push([u[i],u[j],v[j],v[i]]);blocoDoPiso.push(id);
  }
  pisos.push(d);blocoDoPiso.push(3);
  const locais=[800,480,175].flatMap(r=>disco(r).filter((_,i)=>i%4===0));
  const pista={nome:"Arena",jogo:"2.97",tema:"vulcanico",pisos,blocoDoPiso,contornos,caixa:c,limites:c,
    faixa:0,paredes:[],blocoDaParede:[],obstaculos:[],postes:[],zonas:[],turbos:[],rotores:[],caixas:[],bumpers:[],botoes:[],portas:[],
    blocos:[],funis:[],canhoes:[],portais:[],saidasDePortal:[],largada:c,porteira:null,chegada:null,tamanhoDaBolinha:2,
    riscos:[325,635].map(raio=>({raio,largura:7,forca:.4})),faixas:[{de:0,ate:325,tom:-.4},{de:325,ate:635,tom:.15},{de:635,ate:940,tom:-.15}]};
  window.f46.arena=pista; window.f46.locais=locais;
  $("editor").hidden=true; t.pausado=true; $("teste-quantas").value=locais.length;
  const falha=window.f46.aoTestar(structuredClone(B.PISTAS_OFICIAIS.cima1),()=>{});
  exigir(!falha,falha);
  for(let i=0;!t.sim;i++){exigir(!t.erro&&i<6000,$("teste-situacao").innerText);await new Promise(ok=>setTimeout(ok,5))}
  exigir(!!t.motor===worker&&t.sim.bolinhas.length===48&&t.pista===pista,"motor da arena");
  const preparar=(z)=>{Object.assign(t.cam,{x:0,y:0,zoom:z})};
  let tremendo=[];
  window.f46.queda=sim=>({tremendo,hora,caidos:sim.blocosCaidos??new Set(),agora:sim.passos*F.PASSO});
  const tirar=async(fase,dt=17)=>{
    window.f46.camera=null;
    await window.f42Passo(dt);
    exigir(!t.erro&&window.f46.camera&&t.modo==="3d",fase+" "+$("teste-situacao").innerText+" "+$("teste-aviso-3d").innerText);
    const sim=t.sim;
    const poses=new Float64Array(sim.bolinhas.flatMap(b=>[b.x,b.y,b.g,b.ax,b.ay,b.ag,+b.viva,+b.chegou]));
    const fisica=new Uint8Array(await crypto.subtle.digest("SHA-256",poses)).toHex();
    quadros.push({fase,cam:window.f46.camera,passo:sim.passos,assinatura:worker?sim.prova:F.assinatura(sim),fisica,
      vivos:sim.bolinhas.filter(b=>b.viva).length,queda:[...sim.blocosCaidos??[]],tremendo,
      raio:t.desenho.raioMinimo,atlas:t.desenho.atlas?.s,adiantados:t.desenho.adiantados?.m.size,
      sombras:window.sombrasArena||0,rgba:await window.r5Hash(tela)});
  };
  const prazos=[], timer=window.setTimeout.bind(window);
  window.setTimeout=(fn,ms,...args)=>ms===1000&&fn.name==="refazer"?prazos.push(fn):timer(fn,ms,...args);
  const mini=document.createElement("canvas"), def=structuredClone(B.PISTAS_OFICIAIS.cima4);
  const pistaMini=B.montarPista(def,{quantas:300}).pista;
  mini.width=480;mini.height=260;
  const cartao=async fase=>{
    const g=mini.getContext("2d");
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,480,260);
    D.desenharPistaPequena(g,pistaMini,480,260,8,def);
    quadros.push({fase,rgba:await window.r5Hash(mini)});
  };
  const restaurar=async fase=>{
    await cartao(fase+"/fria");await cartao(fase+"/quente");
    if(D.estadoDosCaches) exigir(D.estadoDosCaches()[0]&&D.estadoDosCaches()[3]&&D.estadoDosCaches()[4],"não aqueceu");
    const anterior=t.desenho;
    tela.width=tela.width;
    tela.dispatchEvent(new Event("contextrestored"));
    exigir(!t.desenho&&prazos.length===1,"limpeza imediata");
    if (D.estadoDosCaches) exigir(D.estadoDosCaches().every(n=>!n),"cache antigo");
    await tirar(fase+"/retorno",0);
    exigir(t.desenho!==anterior&&t.desenho.texturaDoChao!==anterior.texturaDoChao,"textura reaproveitada");
    await cartao(fase+"/restaurada");
    await tirar(fase+"/999",999);
    prazos.shift()();
    exigir(!t.desenho,"limpeza tardia");
    await tirar(fase+"/1001",2);
  };
  document.querySelector('[data-modo="3d"]').click();
  for(const z of [.08,.32,.08,.32]){preparar(z);await tirar("atlas")}
  const atlas=t.desenho.atlas;
  skins.adesivosDeCor[1].width=skins.adesivosDeCor[1].width;
  skins.adesivosDeCor[1].dispatchEvent(new Event("contextrestored"));
  await tirar("fonte restaurada");
  if (D.estadoDosCaches) exigir(t.desenho.atlas!==atlas,"atlas não invalidado");
  await restaurar("antes");
  $("teste-largar").click();
  while(!t.sim.largou){exigir(!t.erro,"largada");await new Promise(ok=>setTimeout(ok,5))}
  t.pausado=false;
  for(const id of [1,2]) {
    preparar(.28);
    for(let i=0;i<12;i++) {
      tremendo=[{id,forca:(i+1)/12,h:.2}];
      await tirar("anel "+id+"/tremor",33.333);
    }
    exigir(t.desenho.adiantados?.m.size,"pré-pintura ausente");
    tremendo=[];
    if(worker)await t.motor.derrubarBlocos(new Set([id]));else F.derrubarBlocos(t.sim,new Set([id]));
    hora.set(id,t.sim.passos*F.PASSO);
    for(let i=0;i<5;i++)await tirar("anel "+id+"/queda",33.333);
    exigir(window.sombrasArena>=id,"degradê ausente");
    t.pausado=true; await restaurar("anel "+id);t.pausado=false;
  }
  exigir(quadros.at(-1).vivos===16,"queda dos dois anéis");
  $("teste-voltar").click();
  return quadros;
}
