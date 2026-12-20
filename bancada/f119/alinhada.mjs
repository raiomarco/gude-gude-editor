// Controle positivo com textura de alto contraste, alfa variável e translações
// dos ladrilhos reais. A matriz de pistas pode nunca satisfazer a guarda 1:1.
export async function alinhada(browser,fonte,dpr){
  const pagina=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:dpr});
  try{
    const trecho=fonte.slice(fonte.indexOf("function copiarSombraDoPiso("),fonte.indexOf("function desenharPlataforma("));
    if(!trecho.startsWith("function copiarSombraDoPiso("))throw Error("Sem guarda");
    await pagina.addScriptTag({content:"const LADRILHO=512,BORDA=4;"+trecho});
    return await pagina.evaluate(()=>{
      function tela(w,h){
        const c=document.createElement("canvas"); c.width=w;c.height=h;
        return c.getContext("2d");
      }
      const src=tela(3000,3000), dados=src.createImageData(3000,3000);
      for(let i=0;i<dados.data.length;i+=4){
        dados.data[i]=(i>>2)%256;dados.data[i+1]=(i>>5)%256;
        dados.data[i+2]=(i>>13)%256;dados.data[i+3]=(i>>4)%256;
      }
      src.putImageData(dados,0,0);
      const leitura=new OffscreenCanvas(520,520).getContext("2d",{willReadFrequently:true});
      leitura.globalCompositeOperation="copy";
      function bytes(g){
        leitura.drawImage(g.canvas,0,0);
        return leitura.getImageData(0,0,520,520).data;
      }
      const s=.5, resultados=[];
      for(const [i,j] of [[-3,-3],[-1,0],[0,0],[1,1],[2,2],[3,0]]){
        const a=tela(520,520), b=tela(520,520);
        const janela={x1:(512*i-4)/s,y1:(512*j-4)/s,x2:(512*i+516)/s,y2:(512*j+516)/s};
        const sb={canvas:src.canvas,x0:-3000,y0:-3000,w:6000,h:6000};
        for(const g of [a,b]){
          g.fillStyle="rgb(39,120,71)";g.fillRect(0,0,520,520);
          g.setTransform(s,0,0,s,4-i*512,4-j*512);
        }
        let args=[];
        const draw=b.drawImage.bind(b);
        b.drawImage=(c,...r)=>{args=r;draw(c,...r);};
        a.drawImage(sb.canvas,sb.x0,sb.y0,sb.w,sb.h);
        copiarSombraDoPiso(b,sb,janela);
        const x=bytes(a),y=bytes(b),k=x.findIndex((v,n)=>v!==y[n]);
        if(k!==-1||args.length!==(i===3?0:8))throw Error(JSON.stringify({i,j,k,a:x[k],b:y[k],args}));
        resultados.push({i,j,args,bytes:x.length});
      }
      return resultados;
    });
  }finally{await pagina.close();}
}
