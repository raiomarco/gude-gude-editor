import {chromium} from '/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import {readFileSync} from 'node:fs';
const browser=await chromium.launch({executablePath:'/tmp/gude-rdt/chrome-linux64/chrome',headless:false,args:['--disable-gpu']});
try{
for(const v of ['a','b']){
 const p=await browser.newPage();
 const erros=[];
 p.on('pageerror',e=>erros.push(e.message));
 const carga=Promise.withResolvers();
 await p.route('**/*',async r=>{
   const u=new URL(r.request().url()),f=u.pathname.slice(1);
   if(u.hostname!=='localhost'||!/^[-a-z0-9.]+\.(js|html)$/.test(f))return r.abort();
   if(f.startsWith('rapier'))await carga.promise;
   return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':'text/html',body:readFileSync(v+'/'+f)});
 });
 await p.addInitScript(()=>{Math.random=()=>23456789.25/4194967295});
 await p.goto('http://localhost/index.html');
 await p.click('.ext-botoes button');
 await p.click('[data-tipo="comeco"]');
 await p.click('#ed-testar');
 await p.waitForFunction(()=>testeDoEditor.rodando);
 const estado=()=>p.evaluate(()=>({editor:!document.getElementById('editor').hidden,rodando:testeDoEditor.rodando,sim:!!testeDoEditor.sim,vez:testeDoEditor.vez,erro:!!testeDoEditor.erro}));
 const abertura=await estado();
 await p.click('#teste-voltar');
 carga.resolve();
 await p.waitForTimeout(500);
 const retorno=await estado();
 await p.click('#ed-testar');
 await p.waitForFunction(()=>!!testeDoEditor.sim);
 const segundo=await estado();
 await p.goBack();await p.waitForFunction(()=>!testeDoEditor.rodando);
 const voltar=await estado();
 console.log(JSON.stringify({v,abertura,retorno,segundo,voltar,erros}));
 await p.close();
}
}finally{await browser.close()}
