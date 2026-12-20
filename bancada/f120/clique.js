const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
if(!/SwiftShader/i.test(gpu.auxAttributes.glRenderer)||gpu.featureStatus["2d_canvas"]!=="disabled_software")throw Error("perfil");
const maquina=()=>({hora:new Date().toISOString(),load1:loadavg()[0],MHz:readFileSync("/proc/cpuinfo","utf8").match(/^cpu MHz.*$/gm).slice(24,28).map(s=>Number(s.split(":")[1]))});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const origem="http://127.0.0.1:"+server.address().port;
await page.route("**/*",r=>new URL(r.request().url()).origin===origem?r.continue():r.abort());
await page.goto(origem+"/index.html");
await page.evaluate(async()=>{
  await document.fonts.ready;
  window.abrir120(await (await fetch("/pista.json")).json());
  document.querySelector('[data-modo="3d"]').click();
  document.getElementById("teste-quantas").value=200;
  Math.random=()=>(123456789-100000000+.25)/4194967295;
  await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
});
const cdp=await page.context().newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate",{rate:Number(cpuTaxa)});
const inicio=maquina();
const dados=await page.evaluate(()=>new Promise((ok,erro)=>{
  const marcas={},ini=performance.now();
  window.marca120=k=>marcas[k]=performance.now()-ini;
  window.fim120=(teste,ctx)=>{
    if(teste.modo!=="3d" || !teste.desenho)return erro(Error("3D"));
    marca120("fim3d");
    ctx.getImageData(0,0,1,1);
    marca120("lido");
    teste.rodando=false;
    requestAnimationFrame(()=>{marca120("rafSeguinte");ok({marcas,cam:teste.cam,bolinhas:teste.sim.bolinhas.length});});
  };
  document.getElementById("ed-testar").click();
  if(!window.testeDoEditor.rodando)erro(Error("recusa"));
  setTimeout(()=>erro(Error("tempo")),180000);
}));
console.log(JSON.stringify({repo,id,cpuTaxa,versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,inicio,...dados,fim:maquina()}));
await browser.close();server.close();
