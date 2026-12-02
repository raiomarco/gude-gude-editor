// Bancada A2. Não altera o jogo: a exportação adicional existe apenas na resposta HTTP local.
// Executar: taskset -c 28,29 node bancada/auditoria/medir-desenho.mjs
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const { chromium } = require('playwright');
const root = process.cwd();
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname);
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + '/')) throw Error('fora do repo');
    let data = await fs.readFile(file);
    if (name === '/externo.js') data = Buffer.from(data.toString() + '\nexport { desenharSimples };\n');
    const ext = path.extname(file);
    res.setHeader('Content-Type', ({'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[ext] || 'application/octet-stream');
    res.end(data);
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
let browser;
try {
  browser = await chromium.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-background-networking']});
  const bc = await browser.newBrowserCDPSession();
  const gpu = await bc.send('SystemInfo.getInfo');
  console.log(JSON.stringify({tipo:'gpu', devices:gpu.gpu.devices, status:gpu.gpu.featureStatus, renderer:gpu.gpu.auxAttributes.glRenderer}));
  const context = await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:2});
  const page = await context.newPage();
  await page.route('**/*', route => { const u = new URL(route.request().url()); return u.hostname === '127.0.0.1' ? route.continue() : route.abort(); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const cdp = await context.newCDPSession(page);
  await page.evaluate(async () => {
    const [B,F,D,E] = await Promise.all([import('/blocos.js'),import('/fisica.js'),import('/desenho.js'),import('/externo.js')]);
    const R = (await import('/rapier2d-compat-0.14.0.es.js')).default; await R.init();
    const tela = document.getElementById('teste-tela');
    const caixa = document.getElementById('teste-externo'); caixa.hidden=false;
    tela.width=2560; tela.height=1440; tela.style.cssText='position:fixed;inset:0;width:1280px;height:720px;z-index:99999';
    window.a2={B,F,D,E,R,tela,ctx:tela.getContext('2d')};
  });
  if (process.env.A2_EFEITOS) {
    await page.evaluate(() => {
      const {B,F,D,R}=window.a2, p=B.montarPista(B.PISTAS_OFICIAIS.cima4,{quantas:1000}).pista;
      const sim=F.criarSimulacao(R,p,{quantas:1000,semente:123456789});
      sim.bolinhas.forEach((b,i)=>{b.skin=1+i%5;b.viva=false}); sim.passos=105;
      const c=p.caixa,cam={x:(c.x1+c.x2)/2,y:(c.y1+c.y2)/2,zoom:Math.min(1280/(c.x2-c.x1+200),720/(c.y2-c.y1+200))};
      const desenho=D.criarDesenho(p,{...D.VISUAL_PADRAO,tema:p.tema});
      window.a2.efeitos={p,sim,cam,desenho};
    });
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:1000}); await cdp.send('Profiler.start');
    const efeitos = await page.evaluate(() => {
      const {D,ctx,tela,efeitos:{sim,cam,desenho}}=window.a2;
      const pintar=()=>D.desenharQuadro(desenho,ctx,cam,tela.width,tela.height,2,sim,0.5,0);
      for(let i=0;i<30;i++)pintar();
      const out=[];
      for(const tipo of ['nenhum','queda','morte','chegada']) for(const n of (tipo==='nenhum'?[0]:[200,1000])){
        sim.quedas=[];sim.mortes=[];sim.chegaram=[];
        for(let i=0;i<n;i++){
          const b=sim.bolinhas[i];
          if(tipo==='queda')sim.quedas.push({id:i,passo:100,frente:false,ax:b.x,ay:b.y,vx:0,vy:0});
          if(tipo==='morte')sim.mortes.push({id:i,passo:100,x:b.x,y:b.y,g:b.g});
          if(tipo==='chegada'){b.chegada={passo:100,vx:0,vy:0};sim.chegaram.push(b)}
        }
        for(let i=0;i<3;i++)pintar();const ts=[];
        for(let i=0;i<20;i++){const a=performance.now();pintar();ts.push(performance.now()-a)}
        ts.sort((a,b)=>a-b);out.push({tipo,n,media:ts.reduce((a,b)=>a+b,0)/ts.length,p95:ts[19]});
      }
      return out;
    });
    const {profile}=await cdp.send('Profiler.stop');
    const nodes=new Map(profile.nodes.map(n=>[n.id,n])); const count=new Map();
    profile.samples.forEach((id,i)=>count.set(id,(count.get(id)||0)+(profile.timeDeltas[i]||0)));
    const total=[...count.values()].reduce((a,b)=>a+b,0);
    const top=[...count].map(([id,t])=>({fn:nodes.get(id).callFrame.functionName,url:nodes.get(id).callFrame.url.split('/').pop(),linha:nodes.get(id).callFrame.lineNumber+1,pct:100*t/total})).sort((a,b)=>b.pct-a.pct).slice(0,15);
    console.log(JSON.stringify({tipo:'efeitos',cenarios:efeitos,profiler_ms:total/1000,top}));
  } else if (process.env.A2_EXTRA) {
    const extra = await page.evaluate(() => {
      const {B,D}=window.a2, p=B.montarPista(B.PISTAS_OFICIAIS.cima4,{quantas:1000}).pista, tempos=[];
      for (const tema of ['classico','floresta','floresta','gelo','praia']) {
        const a=performance.now(); D.criarDesenho(p,{...D.VISUAL_PADRAO,tema});
        tempos.push({tema,ms:performance.now()-a});
      }
      const c=document.createElement('canvas');c.width=400;c.height=240; const g=c.getContext('2d');
      const mini=[];for(let i=0;i<10;i++){const a=performance.now();D.desenharPistaPequena(g,p,400,240,10);mini.push(performance.now()-a)}
      return {tipo:'extras',preparos:tempos,miniaturas_ms:mini};
    });
    console.log(JSON.stringify(extra));
  } else {
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:1000}); await cdp.send('Profiler.start');
  await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,cc,gpu',transferMode:'ReturnAsStream'});
  for (const n of [200,1000]) for (const modo of ['simples','3d']) for (const camera of ['toda','perto']) {
    const result = await page.evaluate(async ({n,modo,camera}) => {
      const {B,F,D,E,R,tela,ctx}=window.a2;
      const pista=B.montarPista(B.PISTAS_OFICIAIS.cima4,{quantas:1000}).pista;
      const sim=F.criarSimulacao(R,pista,{quantas:n,semente:123456789});
      sim.bolinhas.forEach((b,i)=>b.skin=1+i%5);
      const caixa=pista.caixa;
      const cam=camera==='toda' ? {x:(caixa.x1+caixa.x2)/2,y:(caixa.y1+caixa.y2)/2,zoom:Math.min(1280/(caixa.x2-caixa.x1+200),720/(caixa.y2-caixa.y1+200))} : {x:sim.bolinhas[0].x,y:sim.bolinhas[0].y,zoom:0.8};
      Object.assign(window.testeDoEditor,{pista,cam});
      const t0=performance.now(); const desenho=modo==='3d'?D.criarDesenho(pista,{...D.VISUAL_PADRAO,tema:pista.tema}):null; const preparo=performance.now()-t0;
      const amostras=[],intervalos=[]; let anterior=0;
      for(let k=0;k<50;k++) await new Promise(resolve=>requestAnimationFrame(agora=>{
        const a=performance.now();
        if(modo==='3d') D.desenharQuadro(desenho,ctx,cam,tela.width,tela.height,2,sim,0.5,agora);
        else E.desenharSimples(sim,0.5,2,agora);
        if(k>=15){amostras.push(performance.now()-a);if(anterior)intervalos.push(agora-anterior)}
        anterior=agora; resolve();
      }));
      const stat=a=>{a.sort((x,y)=>x-y);return {media:a.reduce((x,y)=>x+y,0)/a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],max:a.at(-1)}};
      const out={tipo:'cenario',pista:'cima4',n,modo,camera,zoom:cam.zoom,dpr:2,preparo,draw:stat(amostras),raf:stat(intervalos),cacheLadrilhos:desenho?.ladrilhos.size,atlas:!!desenho?.atlas};
      F.liberar(sim); return out;
    },{n,modo,camera});
    console.log(JSON.stringify(result));
  }
  const {profile}=await cdp.send('Profiler.stop');
  const nodes=new Map(profile.nodes.map(n=>[n.id,n])); const count=new Map();
  profile.samples.forEach((id,i)=>count.set(id,(count.get(id)||0)+(profile.timeDeltas[i]||0)));
  const total=[...count.values()].reduce((a,b)=>a+b,0);
  const top=[...count].map(([id,t])=>({fn:nodes.get(id).callFrame.functionName,url:nodes.get(id).callFrame.url.split('/').pop(),linha:nodes.get(id).callFrame.lineNumber+1,pct:100*t/total})).sort((a,b)=>b.pct-a.pct).slice(0,30);
  console.log(JSON.stringify({tipo:'profiler',total_ms:total/1000,top}));
  const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve)); await cdp.send('Tracing.end'); const {stream}=await done;
  let raw=''; for(;;){const part=await cdp.send('IO.read',{handle:stream});raw+=part.data;if(part.eof)break;} await cdp.send('IO.close',{handle:stream});
  const trace=JSON.parse(raw); const sums={}; for(const e of trace.traceEvents){if(e.ph==='X' && /RasterTask|Paint|DrawFrame|CompositeLayers|GPUTask/.test(e.name)){const s=sums[e.name] ||= {n:0,ms:0};s.n++;s.ms+=(e.dur||0)/1000;}}
  console.log(JSON.stringify({tipo:'tracing',sums}));
  }
} finally { if(browser) await browser.close(); await new Promise(r=>server.close(r)); }
