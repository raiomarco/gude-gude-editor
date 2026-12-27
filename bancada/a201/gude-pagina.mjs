// Executada pelo Playwright na página, sem quadros concorrentes.
export async function medir({modo,def,id,lado,pt,salvar}){
  const {ex,ed}=window,{t,tela}=ex, el=id=>document.getElementById(id);
  const ok=(v,msg)=>{if(!v)throw Error(msg||"estado inesperado")};
  const real=performance.now.bind(performance), r={botao:window.botao};
  const medir=(nome,fn,n=1)=>{
    window.conta={};
    const inicio=real();
    for(let i=0;i<n;i++)fn(i);
    r[nome]={ms:(real()-inicio)/n,n,...conta};
    window.conta=null;
  };
  const abrir=()=>{
    const erro=ex.aoTestar(def,()=>{});
    ok(!erro,erro);ok(t.sim&&!t.erro,"sem simulação");
    t.pausado=true;
  };
  const desenhar=(agora=2000)=>{ex.desenharQuadroDoTeste(agora);ok(!t.erro)};
  const novo=lado!=="antiga";
  if(modo==="dupla"){
    def.blocos=Array.from({length:197},(_,i)=>({tipo:"bumper",id:i+1,x:i*150-14000,y:0,params:{raio:30,forca:10,giro:0}}));
    def.blocos.push({tipo:"botao",x:0,y:1000,id:198,params:{numero:1,giro:0}},{tipo:"porta",x:300,y:1000,id:199,params:{numero:1,giro:0}});
    ed.abrirDefinicao(def);el("ed-atalhos").hidden=true;
    const antes=ed.def.blocos.length;ed.dupla();
    return {antes,depois:ed.def.blocos.length,pares:ed.def.blocos.slice(-4)};
  }
  await ex.carregarRapier(t.vez);
  const imagens=[];
  let relogio=1000;
  const foto=async(editor=false)=>{
    if(!editor)desenhar(relogio);
    const canvas=editor?el("ed-tela"):tela,cam=editor?ed.cam:t.cam;
    const pixels=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
    ok(pixels.length>100000&&pixels[3]===255,"canvas vazio");
    const hash=async()=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",pixels))).map(x=>x.toString(16).padStart(2,"0")).join("");
    const h=await hash();
    if(salvar&&imagens.length===10)window.amostra=pixels;
    if(!imagens.length)for(const pos of [0,pixels.length/2,pixels.length-1]){
      pixels[pos]^=1;ok(h!==await hash());pixels[pos]^=1;
    }
    imagens.push([editor?0:t.sim.passos,editor?"editor":t.modo,cam.x,cam.y,cam.zoom,h]);
    relogio+=33;
  };
  if(modo==="imagem"){
    performance.now=()=>relogio;
    ed.abrirDefinicao(def);el("ed-atalhos").hidden=true;ed.quadro();await foto(true);
    ed.cam.zoom=.7;ed.quadro();await foto(true);
    arrastar(1,false);await foto(true);
    el("editor").hidden=true;
  }
  if(modo==="acoes"||modo==="curto"||modo==="editor"){
    medir("abrir",()=>{ed.abrirDefinicao(def);el("ed-atalhos").hidden=true;ed.quadro()});
    const normalizada=structuredClone(ed.def);
    if(novo){
      medir("bloqueio",()=>ed.gerarCodigo());ok(!el("falta-testar").hidden,"sem aviso");
      el("falta-testar-voltar").click();
      ex.liberar(normalizada);
      medir("assinatura",()=>ok(!ex.trava(normalizada)),200);
    }
    medir("pedir",()=>ed.gerarCodigo());ok(!el("nomes-externo").hidden,"sem nome");
    medir("codigo",()=>{const msg=ex.gerarCodigo(normalizada,"Bancada");ok(!msg,msg)},3);
    r.letras=el("codigo-texto").value.length;
    el("codigo-externo").hidden=el("nomes-externo").hidden=true;
    if(modo==="editor"){
      medir("movimentos",()=>{r.arrasto=arrastar(1,false)});
      return r;
    }
    r.arrasto=arrastar(1,false);
    el("editor").hidden=true;
  }
  el("teste-quantas").value=modo==="completo"?"300":"1000";
  ex.escolherModoDoTeste("simples");
  medir("testar2d",()=>{abrir();desenhar()});
  if(modo==="completo"){
    ok(t.sim.bolinhas.length===300);ok(ex.trava(def));el("falta-testar-voltar").click();
    ex.largar(t.sim);t.pausado=false;ex.vel(8);
    const inicio=real();
    let quadros=0;
    while(!t.acabou&&quadros<2000){
      desenhar(t.ultimo+1000/60);quadros++;
      ok(!t.pausado);
    }
    r.ms=real()-inicio;r.quadros=quadros;r.passos=t.sim.passos;
    r.chegaram=t.sim.chegaram.length;r.sairam=t.sim.sairam.length;
    r.liberou=!ex.trava(def);ok(t.acabou&&r.liberou,"teste completo");
    medir("gerar",()=>{const msg=ex.gerarCodigo(def,"Bancada");ok(!msg,msg)});
    ok(ex.trava({...def,blocos:def.blocos.slice(1)}));return r;
  }
  ok(t.sim.bolinhas.length===1000,"quantas "+t.sim.bolinhas.length);
  if(modo==="ritmo"){
    const quadro=async()=>desenhar(await new Promise(rafReal));
    for(const v of [1,8]){
      if(v===8)await ex.recomecar();
      ex.largar(t.sim);ex.vel(v);t.ultimo=real();t.acumulado=0;t.pausado=false;
      const aquecer=real();
      while(real()-aquecer<350)await quadro();
      const antes=t.sim.passos,inicio=real();
      let n=0;
      while(real()-inicio<2000){await quadro();n++}
      const segundos=(real()-inicio)/1000;
      ok(!t.pausado&&t.sim.passos>antes&&t.modo==="simples");
      r["fps"+v]=n/segundos;
      r["real"+v]=(t.sim.passos-antes)/(60*segundos);
    }
    return r;
  }
  if(modo==="contornos"){
    const g=tela.getContext("2d");
    const ler=()=>g.getImageData(0,0,1,1);
    for(let i=0;i<12;i++)desenhar();
    ler();
    medir("quadro2d",i=>desenhar(2000+i*17),36);
    ler();
    medir("raster2d",i=>{desenhar(3000+i*17);ler()},24);
    return r;
  }
  if(modo==="checkpoint"){
    t.comeco=0;t.checkpoints=[pt];
    const testar=()=>{ex.recomecar();ok(t.sim&&!t.erro);t.pausado=true;desenhar()};
    testar();
    medir("bandeira",testar,id==="tudo-caro"?1:5);
    r.lugares=t.sim.bolinhas.length;
    return r;
  }
  if(id==="arena"){
    const p=t.pista,n=360,raio=3000;
    const anel=Array.from({length:n},(_,i)=>[raio*Math.cos(i*Math.PI*2/n),raio*Math.sin(i*Math.PI*2/n)]);
    p.borda={id:1,paredes:anel.map((a,i)=>[...a,...anel[(i+1)%n]])};
    p.contornos=new Map([[1,[anel]]]);p.riscos=Array.from({length:9},(_,i)=>({raio:(i+1)*300,largura:4,forca:.3}));
    p.pisos=[anel];p.paredes=[];p.turbos=[];p.postes=[];
    t.cam={x:0,y:0,zoom:.1};
  }
  if(modo==="teto"||modo==="limite"){
    tela.width=5120;tela.height=2880;t.cam={x:0,y:0,zoom:.251};
    ex.escolherModoDoTeste("3d");
    medir("encher",()=>desenhar(),100);
    if(modo==="limite"){
      medir("encherMais",i=>{if(i===50)t.cam.x+=3000;desenhar()},100);
      r.antes=t.desenho.ladrilhos.size;
    }
    medir("estavel",()=>desenhar(),15);
    r.teto=t.desenho.maximoDeLadrilhos||96;r.retidos=t.desenho.ladrilhos.size;
    return r;
  }
  if(modo==="imagem"){
    await foto();ex.largar(t.sim);
    for(let i=0;i<300;i++)ex.passo(t.sim);
    await foto();ex.escolherModoDoTeste("3d");await foto();ok(t.modo==="3d");
    t.cam.x=t.sim.bolinhas[0].x;t.cam.y=t.sim.bolinhas[0].y;
    for(const z of [.3,.6,1,.4]){t.cam.zoom=z;await foto()}
    t.comeco=0;t.checkpoints=[pt];await ex.recomecar();t.pausado=true;
    await foto();ex.escolherModoDoTeste("simples");await foto();
    return imagens;
  }
  medir("quadro2d",()=>desenhar(),12);
  if(id!=="arena"){
    medir("recomecar",()=>{ex.recomecar();ok(t.sim);t.pausado=true;desenhar()});
    ex.sairDoTeste();ex.escolherModoDoTeste("3d");
    medir("testar3d",()=>{abrir();desenhar()});
  }else{ex.escolherModoDoTeste("3d");desenhar()}
  ok(t.modo==="3d"&&t.desenho,"falha 3D");
  medir("quadro3d",()=>desenhar(),12);
  if(id==="arena")return r;
  const q=t.pista.turbos[0]||t.pista.freios?.[0];
  if(q){
    t.cam.x=q.origem[0];t.cam.y=q.origem[1];
    medir("zoom",i=>{t.cam.zoom=.125*2**(i/5);desenhar(2000+17*i)},18);
    r.teto=t.desenho.maximoDeLadrilhos||96;r.retidos=t.desenho.ladrilhos.size;
  }
  if(modo==="perfil"){
    ex.largar(t.sim);
    for(let i=0;i<300;i++)ex.passo(t.sim);
    t.cam.zoom=.55;t.cam.x=t.sim.bolinhas[0].x;t.cam.y=t.sim.bolinhas[0].y;
    r.piche=t.sim.bolinhas.filter(b=>b.noFreio).length;
    desenhar();
    medir("corrida3d",i=>desenhar(3000+17*i),36);
    ex.escolherModoDoTeste("simples");
    t.pausado=false;
    for(const x of novo?[1,8]:[1]){
      if(novo)ex.vel(x);
      const antes=t.sim.passos;
      medir("vezes"+x,()=>desenhar(t.ultimo+1000/60),45);
      r["passos"+x]=t.sim.passos-antes;ok(!t.pausado&&t.sim.passos>antes);
    }
    if(novo){
      t.comeco=0;t.checkpoints=[pt];
      medir("bandeira",()=>{ex.recomecar();ok(t.sim&&!t.erro);t.pausado=true;desenhar()});
      r.lugares=t.sim.bolinhas.length;
    }
  }
  return r;
}
