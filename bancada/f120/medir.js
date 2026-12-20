    lap("camera");
    const proto=CanvasRenderingContext2D.prototype, orig=proto.drawImage;
    const um=document.createElement("canvas"); um.width=um.height=1;
    const aux=um.getContext("2d"), forcar=c=>orig.call(aux,c,0,0,1,1,0,0,1,1);
    const camadas=[], operacoes=[], copias=[];
    for (const nome of ["stroke","fill","clip"]) {
      const f=proto[nome];
      proto[nome]=function(...args){
        if(this.canvas.width*this.canvas.height<8.9e6 || camadas.length>2) return f.apply(this,args);
        if(!camadas.includes(this.canvas))camadas.push(this.canvas);
        const i=camadas.indexOf(this.canvas);
        const ini=performance.now();
        f.apply(this,args);
        const chamada=performance.now();
        if(modo==="operacoes")forcar(this.canvas);
        operacoes.push([i,nome,this.filter,chamada-ini,performance.now()-chamada]);
      };
    }
    proto.drawImage=function(c,...args){
      const i=camadas.indexOf(c);
      if(i<0)return orig.call(this,c,...args);
      const ini=performance.now();
      orig.call(this,c,...args);
      copias.push([i,performance.now()-ini,this.canvas.width,this.canvas.height]);
    };
    const d=D.criarDesenho(pista,{...D.VISUAL_PADRAO,tema:pista.tema});
    d.numerosDosBotoes=true; lap("criarDesenho");
    const quadro=()=>{
      lap("intervalo");
      D.desenharQuadro(d,ctx,camToda,1280,720,1,sim,.5,1000);
      lap("desenho");ctx.getImageData(0,0,1,1);lap("leitura");
      return {t,camToda,dimensoes:camadas.map(c=>[c.width,c.height]),operacoes,copias};
    };
    if(modo==="anterior")window.terminar=quadro;
    else {const r=quadro();window.terminar=()=>r;}
