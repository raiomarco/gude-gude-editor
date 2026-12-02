// A3: servidor local efêmero e medições no Chromium. Não altera os arquivos do jogo.
// Execute: taskset -c 30,31 node bancada/auditoria/medir-a3.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
const root = process.cwd();
const server = http.createServer((req, res) => {
  const p = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!p.startsWith(root + '/') || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404).end(); return; }
  const ext = path.extname(p); res.setHeader('Content-Type', ({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'})[ext] || 'application/octet-stream');
  if (process.env.A3_INSTRUMENTA_WASM && p.endsWith('/rapier2d-compat-0.14.0.es.js')) { const source=fs.readFileSync(p,'utf8').replace(/Gg\.toByteArray\("(AGFzb[A-Za-z0-9+/=]+)"\)/, '((t)=>{const a=Gg.toByteArray("$1");window.__decode=performance.now()-t;return a})(performance.now())'); res.end(source); return; }
  fs.createReadStream(p).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--expose-gc']});
const results = [];
function log(x) { results.push(x); console.log(JSON.stringify(x)); }
try {
  for (const scenario of [{id:'desktop',rate:1,mobile:false}, {id:'mobile4',rate:4,mobile:true}, {id:'mobile6',rate:6,mobile:true}, {id:'4g',rate:4,mobile:true,network:true}].filter(s=>!process.env.A3_CASOS || process.env.A3_CASOS.split(',').includes(s.id))) {
    const context = await browser.newContext(scenario.mobile ? {viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true} : {viewport:{width:1280,height:800},deviceScaleFactor:1});
    await context.addInitScript(() => { window.__long = []; new PerformanceObserver(l => window.__long.push(...l.getEntries().map(e=>({start:e.startTime,ms:e.duration})))).observe({type:'longtask',buffered:true}); window.__wasm=[]; for (const k of ['compile','instantiate','compileStreaming','instantiateStreaming']) { const old=WebAssembly[k]; if(old) WebAssembly[k]=function(...args){const t=performance.now(); return old.apply(this,args).finally(()=>window.__wasm.push({kind:k,ms:performance.now()-t}));}; } });
    if(process.env.A3_TIMERS) await context.addInitScript(()=>{window.__timers=new Set();const start=window.setTimeout,clear=window.clearTimeout;window.setTimeout=function(fn,delay,...args){let id;const wrapped=typeof fn==='function'?function(...a){window.__timers.delete(id);return fn(...a)}:fn;id=start(wrapped,delay,...args);window.__timers.add(id);return id};window.clearTimeout=function(id){window.__timers.delete(id);return clear(id)};});
    const page = await context.newPage(); const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:scenario.rate});
    if(scenario.network) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8,connectionType:'cellular4g'}); }
    await page.goto(url,{waitUntil:'load'}); await page.waitForSelector('.ext-botoes button');
    log({scenario:scenario.id,load:await page.evaluate(()=>({navigation:performance.getEntriesByType('navigation').map(n=>({dom:n.domContentLoadedEventEnd,load:n.loadEventEnd,transfer:n.transferSize})),resources:performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').pop(),duration:r.duration,transfer:r.transferSize,encoded:r.encodedBodySize})),long:window.__long}))});
    await page.locator('.ext-botoes button').click();
    await page.waitForFunction(()=>window.editorDeCima?.rascunho);
    if(!scenario.network && !process.env.A3_SEM_EDITOR) {
      const measures=await page.evaluate(async()=>{
        const B=await import('./blocos.js'), C=await import('./codigo.js');
        const ed=window.editorDeCima, sample=(fn,n=7)=>{let a=[]; for(let i=0;i<n;i++){let t=performance.now(); fn(); a.push(performance.now()-t);} return a.sort((x,y)=>x-y);};
        const out=[];
        for(const n of [50,200,500]) {
          const blocks=Array.from({length:n},(_,i)=>B.blocoNovo(i===0?'comeco':i===n-1?'final':'reta',i+1,i===0?-20000:i===n-1?20000:(i%20)*1400-14000,i===0||i===n-1?-20000:Math.floor(i/20)*1400,0));
          const pista={nome:'Bancada',tema:'classico',blocos:blocks};
          ed.rascunho.blocos=blocks;
          const full=sample(()=>B.montarPista(pista,{quantas:1000}),5),fast=sample(()=>B.montarPista(pista,{quantas:1000,lados:false}),5);
          const reanalisar=sample(()=>ed.reanalisar(),5),ima=sample(()=>ed.imaPara(new Set([1])),5);
          let code=null,decode=null,read=null,bytes=0;
          if(n<=200){let s; code=sample(()=>{s=C.codificar(pista,'Bancada')},5);bytes=s.length; decode=sample(()=>C.decodificar(s),5);read=sample(()=>C.lerPista(s),5);}
          out.push({n,full,fast,reanalisar,ima,code,decode,read,bytes});
        } return out;
      }); log({scenario:scenario.id,editor:measures,long:await page.evaluate(()=>window.__long)});
      const actions=await page.evaluate(async()=>{
        const B=await import('./blocos.js'), ed=window.editorDeCima;
        ed.rascunho.blocos=Array.from({length:200},(_,i)=>B.blocoNovo(i===0?'comeco':i===199?'final':'reta',i+1,i===0?-20000:i===199?20000:(i%20)*1400-14000,i===0||i===199?-20000:Math.floor(i/20)*1400,0)); ed.reanalisar();
        const run=f=>{const t=performance.now();f();return performance.now()-t;}, key=(k,ctrl=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,ctrlKey:ctrl,bubbles:true}));
        const choice=run(()=>key('a',true)), rotate=run(()=>key('e')), undo=run(()=>key('z',true)), redo=run(()=>key('y',true));
        const theme=run(()=>document.querySelector('#ed-tema').click());
        const tabs=[...document.querySelectorAll('.ed-aba')].map(e=>({tab:e.textContent,ms:run(()=>e.click())}));
        const canvas=document.querySelector('#ed-tela'), rect=canvas.getBoundingClientRect();
        const move=Array.from({length:30},(_,i)=>run(()=>canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:rect.left+100+i,clientY:rect.top+100,pointerId:1,pointerType:'mouse',bubbles:true})))).sort((a,b)=>a-b);
        const selected=ed.marcados.size; ed.rascunho.blocos.pop(); ed.reanalisar(); [...document.querySelectorAll('.ed-aba')].find(e=>e.textContent==='Pista').click(); const peca=document.querySelector('.ed-peca-h[data-tipo="reta"]'); const pr=peca.getBoundingClientRect(), x=pr.left+pr.width/2,y=pr.top+pr.height/2;
        peca.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,button:0,pointerId:1,pointerType:'mouse',bubbles:true}));
        const drag=Array.from({length:5},(_,i)=>run(()=>window.dispatchEvent(new PointerEvent('pointermove',{clientX:x+20+i*5,clientY:y-150,pointerId:1,pointerType:'mouse',bubbles:true})))).sort((a,b)=>a-b);
        const libraryDragBlocks=ed.rascunho.blocos.length;
        window.dispatchEvent(new PointerEvent('pointerup',{clientX:x+45,clientY:y-150,pointerId:1,pointerType:'mouse',bubbles:true}));
        return {choice,rotate,undo,redo,theme,tabs,hoverMedian:move[15],hoverMax:move.at(-1),selected,libraryDragBlocks,libraryDragMedian:drag[2],libraryDragMax:drag.at(-1)};
      }); log({scenario:scenario.id,actions});
    }
    if(process.env.A3_SO_EDITOR) { await context.close(); continue; }
    if(scenario.mobile && !scenario.network){
      const validity=await page.evaluate(async()=>{const B=await import('./blocos.js'); const ed=window.editorDeCima; ed.rascunho.blocos=B.encadear(B.PISTAS_OFICIAIS.cima1.blocos); ed.reanalisar(); return {ok:ed.analise.ok, erros:ed.analise.erros};}); log({scenario:scenario.id,validity});
      const testStart=Date.now(); await page.locator('#ed-testar').click(); await page.waitForFunction(()=>window.testeDoEditor.sim,null,{timeout:120000});
      log({scenario:scenario.id,firstTestMs:Date.now()-testStart,wasm:await page.evaluate(()=>({decode:window.__decode,calls:window.__wasm,rapier:performance.getEntriesByType('resource').filter(r=>r.name.includes('rapier')).map(r=>({duration:r.duration,encoded:r.encodedBodySize}))}))});
      for(const n of (process.env.A3_SO_MEMORIA ? [] : [200,1000])) for(const mode of ['simples','3d']) {
        await page.locator('#teste-quantas').fill(String(n)); await page.evaluate(()=>{window.__oldsim=testeDoEditor.sim; document.querySelector('#teste-recomecar').click()});
        await page.waitForFunction(n=>window.testeDoEditor.sim!==window.__oldsim && window.testeDoEditor.sim?.bolinhas.length===n,n,{timeout:120000});
        await page.locator(`[data-modo="${mode}"]`).click(); await page.locator('#teste-largar').click();
        const m=await page.evaluate(()=>new Promise(resolve=>{const start=performance.now(), passo=window.testeDoEditor.sim.passos, tempos=[]; function f(t){tempos.push(t); if(t-start<4000) requestAnimationFrame(f); else resolve({wall:(t-start)/1000,frames:tempos.length,passos:window.testeDoEditor.sim.passos-passo,simseg:(window.testeDoEditor.sim.passos-passo)/60,canvas:[document.querySelector('#teste-tela').width,document.querySelector('#teste-tela').height],long:window.__long.slice(-10)});} requestAnimationFrame(f);}));
        log({scenario:scenario.id,n,mode,...m});
      }
      if(scenario.rate===4) {
        if(process.env.A3_SO_MEMORIA) { await page.locator('[data-modo="3d"]').click(); await page.waitForFunction(()=>!!testeDoEditor.desenho,null,{timeout:15000}); }
        await page.locator('#teste-quantas').fill('200'); await page.evaluate(()=>{window.__oldsim=testeDoEditor.sim; document.querySelector('#teste-recomecar').click()}); await page.waitForFunction(()=>window.testeDoEditor.sim!==window.__oldsim && window.testeDoEditor.sim?.bolinhas.length===200,null,{timeout:15000});
        async function memory(label){await cdp.send('HeapProfiler.collectGarbage'); const heap=await cdp.send('Runtime.getHeapUsage'); const metrics=await page.evaluate(()=>({sim:!!testeDoEditor.sim,desenho:!!testeDoEditor.desenho,canvas:document.querySelectorAll('canvas').length,timers:window.__timers?.size??null})); const listeners={}; for(const expression of ['window','document','document.querySelector("#ed-tela")','document.querySelector("#teste-tela")']){const obj=await cdp.send('Runtime.evaluate',{expression}); const found=await cdp.send('DOMDebugger.getEventListeners',{objectId:obj.result.objectId}); listeners[expression]=found.listeners.length; await cdp.send('Runtime.releaseObject',{objectId:obj.result.objectId});} let chunks=[]; const receive=e=>chunks.push(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk',receive); await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false}); cdp.off('HeapProfiler.addHeapSnapshotChunk',receive); const snapshot=JSON.parse(chunks.join('')); const f=snapshot.snapshot.meta.node_fields, stride=f.length, typeIndex=f.indexOf('type'), sizeIndex=f.indexOf('self_size'), nameIndex=f.indexOf('name'), types=snapshot.snapshot.meta.node_types[typeIndex], summary={}; for(let i=0;i<snapshot.nodes.length;i+=stride){const type=types[snapshot.nodes[i+typeIndex]], name=snapshot.strings[snapshot.nodes[i+nameIndex]]; if(type==='native'||name==='ArrayBuffer'||name.includes('Detached')){const k=type+':'+name; summary[k]??={count:0,bytes:0}; summary[k].count++; summary[k].bytes+=snapshot.nodes[i+sizeIndex];}} log({scenario:'memory',label,heap,metrics,listeners,snapshotNodes:snapshot.snapshot.node_count,snapshot:summary});}
        await page.locator('#teste-voltar').click(); await page.evaluate(()=>window.__oldsim=null); await memory('antes');
        for(let i=0;i<20;i++){await page.locator('#ed-testar').click({timeout:15000}); await page.waitForFunction(()=>!!testeDoEditor.sim,null,{timeout:15000}); await page.evaluate(()=>{window.__oldsim=testeDoEditor.sim; document.querySelector('#teste-recomecar').click()}); await page.waitForFunction(()=>!!testeDoEditor.sim && testeDoEditor.sim!==window.__oldsim,null,{timeout:15000}); await page.evaluate(()=>window.__oldsim=null); await page.locator('#teste-voltar').click({timeout:15000}); log({scenario:'cycle',n:i+1});}
        await memory('depois20');
      }
    }
    await context.close();
  }
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
