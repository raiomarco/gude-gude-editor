// Cenário controlado da F109, com desenho novo, zoom e quedas em curso.
import {createServer} from "node:http";
import {readFileSync, appendFileSync, existsSync} from "node:fs";
import {loadavg, homedir} from "node:os";
import assert from "node:assert/strict";
const [t,perfil] = process.argv.slice(2);
const {chromium} = await import(homedir()+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const arquivo = "dados/ganho-"+perfil+".jsonl";
const feitos = new Set(existsSync(arquivo) ? readFileSync(arquivo,"utf8").split("\n").filter(Boolean).map(JSON.parse).filter(q=>q.valido).map(q=>q.chave) : []);
const registrar = o => appendFileSync(arquivo, JSON.stringify({data:new Date(),perfil,...o})+"\n");
const carga = () => ({load:loadavg()[0], MHz:Array.from({length:8},(_,i)=>Number(readFileSync("/sys/devices/system/cpu/cpu"+(i+8)+"/cpufreq/scaling_cur_freq","utf8"))/1000)});
const alvos = ["recorte","canhao","pouso","quedas"];
const server = createServer((req,res)=>{
  if (req.url==="/") return res.setHeader("Content-Type","text/html").end('<!doctype html><body style="margin:0"><canvas width="1280" height="720"></canvas>');
  if (!/^\/(base|recorte|canhao|pouso|quedas)\/[\w.-]+\.js$/.test(req.url)) return res.writeHead(404).end();
  try { res.setHeader("Content-Type","text/javascript").end(readFileSync(t+req.url)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const rtx=perfil==="rtx";
const args=rtx?["--enable-gpu","--use-gl=angle","--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE","--disable-vulkan-surface"]:["--disable-gpu","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"];
let browser;
try {
  browser=await chromium.launch({headless:false,executablePath:t+"/visual/r5/navegador.sh",args:[...args,"--ozone-platform=x11","--window-size=1366,800"]});
  const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const renderer=gpu.auxAttributes.glRenderer, canvas=gpu.featureStatus["2d_canvas"], raster=gpu.featureStatus.rasterization;
  assert.match(renderer,rtx?/ANGLE \(NVIDIA, Vulkan/:/SwiftShader/i);
  assert.equal(canvas,rtx?"enabled":"disabled_software");
  assert.equal(canvas,raster);
  registrar({renderer,canvas,raster,taxa:4,versao:browser.version()});
  for(const pista of ["canhoes-198","tudo-caro"]) {
    const lista=Array.from({length:9},(_,j)=>alvos.map((_,k)=>({alvo:alvos[(j+k)%4],j}))).flat()
      .map(q=>({...q,chave:[pista,q.alvo,q.j].join("-")})).filter(q=>!feitos.has(q.chave));
    if(!lista.length) continue;
    if(carga().load>=10){process.exitCode=3;break;}
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    await page.goto("http://127.0.0.1:"+server.address().port);
    const def=JSON.parse(readFileSync(t+"/bancada/pistas-estresse/"+pista+".json"));
    const info=await page.evaluate(async({def,alvos})=>{
      const B=await import("/base/blocos.js");
      const {pista,ok,erros}=B.montarPista(def,{quantas:1000});
      if(!ok)throw Error(JSON.stringify(erros));
      const mods={};
      for(const nome of ["base",...alvos]) mods[nome]=await import("/"+nome+"/desenho.js");
      const [x,y]=pista.canhoes[0].de;
      const ctx=document.querySelector("canvas").getContext("2d");
      const bolinhas=Array.from({length:1000},(_,id)=>({id,x:x+id%20*20,y:y+Math.floor(id%100/20)*20,skin:id%5+1,g:0,ag:0,viva:id<100}));
      for(const b of bolinhas){b.ax=b.x;b.ay=b.y;}
      const sim={bolinhas,chegaram:[],sairam:[],pedacos:[],rotores:[],porteira:false,passos:1500,largou:true,tempo:25,
        quedas:bolinhas.slice(100).map(b=>({id:b.id,x:b.x,y:b.y,vx:20,vy:10,frente:false,passo:b.id<988?b.id:1500-(999-b.id)*4}))};
      let m,d;
      window.iniciar=nome=>{
        if(d)m.liberarDesenho(d);
        for(const c of pista.canhoes) delete c.ateAsParedes2;
        m=mods[nome];d=m.criarDesenho(pista,{tema:pista.tema});d.numerosDosBotoes=true;
      };
      window.desenhar=async n=>{
        const tempos=[];
        for(let i=0;i<n;i++){
          await new Promise(requestAnimationFrame);
          const cam={x,y,zoom:i%2?.42:.65};
          const inicio=performance.now();
          m.desenharQuadro(d,ctx,cam,1280,720,1,sim,.5,25000);
          tempos.push(performance.now()-inicio);
        }
        if(!pista.canhoes.every(c=>c.ateAsParedes2))throw Error("canhão sem consulta");
        return tempos;
      };
      return {canhoes:pista.canhoes.length,paredes:pista.paredes.length,pisos:pista.pisos.length,x,y};
    },{def,alvos});
    registrar({pista,...info});
    const cdp=await page.context().newCDPSession(page);
    const memoria=async()=>{await cdp.send("HeapProfiler.collectGarbage");return cdp.send("Runtime.getHeapUsage");};
    for(const nome of ["base",...alvos]) await page.evaluate(async nome=>{iniciar(nome);await desenhar(4);},nome);
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    for(const {alvo,chave,j} of lista) {
      const ordem=j%2?[2,1,0]:[0,1,2], medidas=[];
      for(const pos of ordem) {
        const antes=carga();
        if(antes.load>=10)break;
        await page.evaluate(nome=>iniciar(nome),pos===1?alvo:"base");
        const preparado=await memoria();
        const inicio=carga();
        if(inicio.load>=10)break;
        const [primeiro]=await page.evaluate(()=>desenhar(1));
        const meio=carga();
        if(meio.load>=10)break;
        const regime=await page.evaluate(()=>desenhar(14));
        const fim=carga();
        const quente=await memoria();
        const depois=carga();
        medidas[pos]={antes,inicio,primeiro,meio,regime:regime.slice(6),fim,preparado,quente,depois};
        if(Math.max(fim.load,depois.load)>=10)break;
      }
      const valido=medidas.filter(Boolean).length===3&&medidas.every(m=>[m.antes,m.inicio,m.meio,m.fim,m.depois].every(c=>c.load<10));
      registrar({pista,alvo,chave,j,ordem,medidas,valido});
      if(!valido){process.exitCode=3;break;}
    }
    await page.close();
    if(process.exitCode)break;
  }
} finally {await browser?.close();server.close();}
