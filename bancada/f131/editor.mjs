// Executado na página da R5 com relógio, custo dos encontros e RAF fixos.
export async function provarEditor(def) {
  const ed=window.f42Ed, e=window.editorDeCima, tela=document.getElementById("ed-tela");
  const quadros=[];
  ed.abrirDefinicao(def);
  async function quadro(fase) {
    await window.f42Passo();
    const b=e.rascunho.blocos.find(b=>e.marcados.has(b.id));
    quadros.push({fase,cam:{...e.cam},selecionado:b&&[b.id,b.x,b.y],
      choques:e.analise.choques.length,rgba:await window.r5Hash(tela)});
  }
  await quadro("abrir");
  const ids=new Set(e.analise.choques.flatMap(q=>[q.a.bloco,q.b.bloco]));
  const alvo=e.rascunho.blocos.find(b=>ids.has(b.id));
  if(!alvo)throw Error("Pista sem choques");
  Object.assign(e.cam,{x:alvo.x,y:alvo.y,zoom:0.45});
  await quadro("aproximar");
  const r=tela.getBoundingClientRect();
  let ponto;
  for(let y=0;y<250&&!ponto;y+=6) for(let x=0;x<250&&!ponto;x+=6){
    const u=alvo.x+x-125,v=alvo.y+y-125;
    if(ed.blocoEm(u,v)===alvo.id&&ed.pontoArrastavel(...ed.paraTela(u,v)))ponto=ed.paraTela(u,v);
  }
  if(!ponto)throw Error("Sem ponto arrastável");
  function gesto(tipo,i=0){
    tela.dispatchEvent(new PointerEvent(tipo,{pointerId:1,pointerType:"mouse",button:0,
      buttons:tipo==="pointerup"?0:1,bubbles:true,clientX:r.left+ponto[0]+i*15,clientY:r.top+ponto[1]+i*7}));
  }
  const inicial=alvo.x;
  gesto("pointerdown");
  await quadro("escolher");
  if(!e.marcados.has(alvo.id)||ed.arraste()?.tipo!=="mover")throw Error("Seleção inválida");
  for(let i=1;i<=12;i++){gesto("pointermove",i);await quadro("arrastar")}
  gesto("pointerup",12);
  await quadro("soltar");
  if(!quadros.some(q=>q.fase==="arrastar"&&q.selecionado[1]!==inicial))throw Error("Peça imóvel");
  const zoom=e.cam.zoom;
  for(const deltaY of [-300,200]){
    tela.dispatchEvent(new WheelEvent("wheel",{clientX:r.left+ponto[0],clientY:r.top+ponto[1],deltaY,bubbles:true}));
    for(let i=0;i<15;i++)await quadro("zoom");
  }
  if(zoom===e.cam.zoom)throw Error("Zoom imóvel");
  return quadros;
}
