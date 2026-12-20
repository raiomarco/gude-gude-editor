const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
if(!(rtx?/RTX 4090/:/SwiftShader/).test(gpu.auxAttributes.glRenderer)||gpu.featureStatus["2d_canvas"]!==(rtx?"enabled":"disabled_software"))throw Error("perfil");
const maquina=()=>({hora:new Date().toISOString(),load1:loadavg()[0],MHz:readFileSync("/proc/cpuinfo","utf8").match(/^cpu MHz.*$/gm).slice(16,24).map(s=>Number(s.split(":")[1]))});
const page=await browser.newPage();
await page.goto("http://127.0.0.1:"+server.address().port+"/");
const inicio=maquina();
const dados=await page.evaluate(async id=>{
  const B=await import("/blocos.js"), D=await import("/desenho.js"), L=await import("/limite.js");
  const def=B.PISTAS_OFICIAIS[id]??await (await fetch("/pista.json")).json();
  const {pista}=B.montarPista(def,{quantas:1000});
  const tempos=[];
  function pintar(modulo,modo){
    const t=performance.now(), p=modo==="semPedras"?{...pista,obstaculos:[]}:pista;
    const d=modulo.criarDesenho(p,{tema:pista.tema}), c=d.sombrasDoPiso.canvas;
    const t1=performance.now(), dados=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    const t2=performance.now();
    tempos.push({modo,criar:t1-t,ler:t2-t1,width:c.width,height:c.height});
    modulo.liberarDesenho(d);
    return dados;
  }
  const base=pintar(D,"base"),aa=pintar(D,"segunda"),cand=pintar(L,"limite");
  function comparar(x,y){
    if(x.length!==y.length)throw Error("dimensoes");
    let pixels=0,k=-1;
    for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2]||x[i+3]!==y[i+3]){
      if(k<0)k=i;pixels++;
    }
    return {pixels,primeiro:k<0?null:[k/4%tempos[0].width,Math.floor(k/4/tempos[0].width),x[k+3],y[k+3]]};
  }
  const diferencas=[comparar(base,aa),comparar(base,cand),comparar(aa,cand)];
  if(pista.obstaculos.length) pintar(D,"semPedras");
  const hashes=await Promise.all([base,aa,cand].map(async b=>new Uint8Array(await crypto.subtle.digest("SHA-256",b)).toHex()));
  return {tempos,diferencas,hashes};
},id);
console.log(JSON.stringify({versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,canvas:gpu.featureStatus["2d_canvas"],perfil,id,inicio,...dados,fim:maquina()}));
await browser.close();server.close();
