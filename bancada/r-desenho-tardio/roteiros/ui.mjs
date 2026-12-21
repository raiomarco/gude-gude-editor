import {chromium} from '/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import {readFileSync} from 'node:fs';
import {codificar} from './b/codigo.js';
import {PISTAS_OFICIAIS} from './b/blocos.js';
const codigo=codificar(PISTAS_OFICIAIS.cima1,'Teste');
const browser=await chromium.launch({executablePath:'/tmp/gude-rdt/chrome-linux64/chrome',headless:false,args:['--disable-gpu']});
try {
for(const v of ['a','b']) for(const caso of ['duplo','alternado','falha','teste']){
 if(v==='a' && caso==='falha') continue;
 const p=await browser.newPage();
 const erros=[]; let pedidos=0, falha=caso==='falha';
 p.on('pageerror',e=>{erros.push(e.message);console.error(v,caso,e.message)});
 const {promise,resolve}=Promise.withResolvers();
 await p.addInitScript(()=>{
  window.ordem=[]; window.sorteios=[]; window.ciclos={};
  Math.random=()=>{sorteios.push(new Error().stack.split('\n')[2].trim()); return 23456789.25/4194967295};
  const raf=requestAnimationFrame;
  window.requestAnimationFrame=f=>raf(t=>{
   if(f.name==='quadro' && !document.getElementById('ed-construcao').hidden && !document.getElementById('editor').hidden) ciclos[t]=(ciclos[t]||0)+1;
   return f(t);
  });
 });
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url()), f=u.pathname.slice(1);
  if(u.hostname!=='localhost'||!/^[-a-z0-9.]+\.(js|html)$/.test(f))return r.abort();
  if(f==='desenho.js'){pedidos++;if(v==='b')await promise;if(falha)return r.abort('failed')}
  const js=f.endsWith('.js');
  const marca=js&&!f.startsWith('rapier')?'window.ordem.push('+JSON.stringify(f)+');\n':'';
  await r.fulfill({contentType:js?'text/javascript':'text/html',body:marca+readFileSync(v+'/'+f,'utf8')});
 });
 await p.goto('http://localhost/index.html?pista='+codigo+'#'+codigo);
 await p.waitForSelector('.ext-botoes button');
 const inicio=await p.evaluate(()=>({ordem:[...ordem],sorteios:[...sorteios],lista:!document.getElementById('ed-lista').hidden}));
 await p.evaluate(()=>document.getElementById('teste-tela').dispatchEvent(new Event('contextrestored')));
 const restauracao=erros.splice(0);
 await p.fill('.ext-campo',codigo);
 const nova='.ext-botoes button', abrir='.ext-abrir button';
 await p.click(caso==='teste'?abrir:nova);
 if(v==='b' && ['alternado','duplo'].includes(caso))await p.click(caso==='duplo'?nova:abrir);
 const atalho=()=>p.evaluate(()=>!window.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,cancelable:true})));
 const ctrlDurante=await atalho();
 resolve();
 if(falha){
  await p.waitForTimeout(500);falha=false;await p.click(abrir);await p.click(nova);await p.waitForTimeout(500);
 }else{
  await p.waitForFunction(()=>!document.getElementById('ed-construcao').hidden);
  await p.waitForTimeout(350);
 }
 const estado=await p.evaluate(()=>({lista:!document.getElementById('ed-lista').hidden,nome:document.getElementById('ed-nome').value,erro:document.querySelector('.ext-erro')?.textContent,ordem,sorteios,raf:Object.values(ciclos).slice(-5)}));
 const teste=[];
 if(caso==='teste'){
   await atalho();await p.click('#nomes-voltar');
   for(const sair of ['#teste-voltar','Escape']){
    await p.click('#ed-testar');
    if(sair==='Escape')await p.waitForFunction(()=>!!testeDoEditor.sim);
    if(sair==='Escape')await p.keyboard.press(sair);else await p.click(sair);
    await p.waitForTimeout(350);
    teste.push(await p.evaluate(()=>({editor:!document.getElementById('editor').hidden,rodando:testeDoEditor.rodando,sim:!!testeDoEditor.sim,sorteios})));
   }
 }
 console.log(JSON.stringify({v,caso,inicio,restauracao,ctrlDurante,pedidos,estado,teste,erros}));
 await p.close();
}
}finally{await browser.close()}
