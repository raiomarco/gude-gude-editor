import {chromium} from '/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';
import {readFileSync,readdirSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {codificar} from './b/codigo.js';
import {PISTAS_OFICIAIS} from './b/blocos.js';
const codigo=codificar(PISTAS_OFICIAIS.cima1,'Teste');
const ler=f=>readFileSync('ref/bancada/'+f,'utf8');
const ponte=`
function req(url,corpo=null){const r=new XMLHttpRequest();r.open(corpo===null?'GET':'POST',url,false);r.send(corpo);if(r.status!==200)throw Error(url);return r.responseText}
function isDeepStrictEqual(a,b){
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&isDeepStrictEqual(a[k],b[k]));
}
function assert(c,m){if(!c)throw Error(m||'assert')}
assert.equal=(a,b,m)=>assert(Object.is(a,b),m);
assert.notEqual=(a,b,m)=>assert(!Object.is(a,b),m);
assert.deepEqual=(a,b,m)=>assert(isDeepStrictEqual(a,b),m);
const readFileSync=url=>req(url);
const createHash=alg=>({update:s=>({digest:fmt=>{assert(alg==='sha256'&&fmt==='hex');return req('/hash',s)}})});
`;
function adaptar(f){
 let s=ler(f).replace(/^import .*"node:.*$/gm,'');
 if(f==='conferir.mjs')s=s.replace(/const \[modo, repoArg[\s\S]*?const ref = .*?;\n/,`
 const modo='comparar',opcoes=[],args=[],imp=f=>import('/'+f),ref=JSON.parse(req('/bancada/'+window.arq));
 `).replace('await RAPIER.init();','if(!window.testeDoEditor.sim)throw Error("Rapier não iniciado");')
 .replace(/if \(ref\) \{ console.log\(falhas[\s\S]*/, 'window.saida=saida;window.falhas=falhas;');
 return ponte+s;
}
const browser=await chromium.launch({executablePath:'/tmp/gude-rdt/chrome-linux64/chrome',headless:false,args:['--disable-gpu']});
try{
 const refs=readdirSync('ref/bancada').filter(x=>/^referencia-d0b95ec.*json$/.test(x)&&!process.argv.slice(2).includes(x));
 await Promise.all(["a","b"].map(async v=>{for(const arq of refs){
 const p=await browser.newPage();
 p.on('console',msg=>{if(/^(IGUAL|DIFERENTE)/.test(msg.text()))appendFileSync('pagina-'+v+'.log',arq+' '+msg.text()+'\n')});
 await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=u.pathname.slice(1);
   if(u.hostname!=='localhost')return r.abort();
   if(f==='hash')return r.fulfill({body:createHash('sha256').update(r.request().postDataBuffer()).digest('hex')});
   if(f.startsWith('bancada/'))return r.fulfill({body:f.endsWith('.mjs')?adaptar(f.slice(8)):ler(f.slice(8)),contentType:f.endsWith('.mjs')?'text/javascript':'application/json'});
   if(!/^[-a-z0-9.]+\.(js|html)$/.test(f))return r.abort();
   return r.fulfill({contentType:f.endsWith('.js')?'text/javascript':'text/html',body:readFileSync(v+'/'+f)});
 });
 await p.addInitScript(()=>{Math.random=()=>23456789.25/4194967295});
 await p.goto('http://localhost/index.html');
 await p.fill('.ext-campo',codigo);await p.click('.ext-abrir button');await p.click('#ed-testar');
 await p.waitForFunction(()=>!!testeDoEditor.sim);
 await p.evaluate(async arq=>{window.arq=arq;testeDoEditor.pausado=true;await import('/bancada/conferir.mjs')},arq);
 const dados=await p.evaluate(()=>({saida:window.saida,falhas:window.falhas}));
 if(!dados.saida)throw Error("saída ausente");
 appendFileSync("pagina-"+v+".jsonl",JSON.stringify({arq,...dados})+"\n");
 await p.close();
 }}));
}finally{await browser.close()}
