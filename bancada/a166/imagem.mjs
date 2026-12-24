// Prova de imagem: hash SHA-256 do RGBA da tela inteira em cada quadro, relógio na mão do roteiro (1 quadro = 1/60 s), semente fixa, Chrome novo por tomada.
// uso: node imagem.mjs <saida.jsonl> <placa|software> <casos,…> <braços,…> [quadros=300]
// casos: 2d-longe 3d-longe 3d-perto (e 3d-perto2, com zoom 1,6). X = V com 1 pixel plantado no quadro 100: tem de ser acusado.
// Adaptado de origin/aud/janela-2412-dados:bancada/f143b/navegador/imagem.mjs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync,existsSync,readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {homedir} from 'node:os';
import {extname} from 'node:path';
import {braco,BASE,trocar} from './bracos.mjs';
import {jogo,telaCheia} from './maquina.mjs';
const home=homedir(), {chromium}=await import(home+'/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs');
const executablePath=home+'/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const [saida,motor,casos,bracos,quadros='300']=process.argv.slice(2);
const CASOS={'2d-longe':['simples',0],'3d-longe':['3d',0],'3d-perto':['3d',.8],'3d-perto2':['3d',1.6]};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const base=new Map();
for(const n of execFileSync('git',['ls-tree','-r','--full-tree','--name-only',BASE]).toString().split('\n'))
  if(mime[extname(n)]&&!n.startsWith('bancada/')) base.set('/'+n,execFileSync('git',['show',BASE+':'+n],{maxBuffer:1<<26}));
const arq=new Map(base);
arq.set('/editor.js',trocar(base.get('/editor.js').toString(),'const outroErro = analise.erros.find','analise.erros=analise.erros.filter(e=>!e.campo); const outroErro = analise.erros.find')+'\nwindow.abrirNaBancada=abrirDefinicao;');
const srv=createServer((q,r)=>{const p=new URL(q.url,'http://x').pathname;if(!arq.has(p))return r.writeHead(404).end();
  r.writeHead(200,{'Content-Type':mime[extname(p)],'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cache-Control':'no-store'}).end(arq.get(p))});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
const origem='http://127.0.0.1:'+srv.address().port;
const sonda=()=>{
  const real=setTimeout.bind(window); let relogio=5000,n=1,rafs=[],tempos=[];
  Math.random=()=>(123456789-100000000+.25)/4194967295;
  performance.now=()=>relogio; Date.now=()=>1700000000000+Math.round(relogio);
  window.requestAnimationFrame=f=>{rafs.push([++n,f]);return n}; window.cancelAnimationFrame=id=>{rafs=rafs.filter(x=>x[0]!==id)};
  window.setTimeout=(f,ms=0,...a)=>{tempos.push({id:++n,em:relogio+ms,f:()=>f(...a)});return n}; window.clearTimeout=id=>{tempos=tempos.filter(x=>x.id!==id)};
  const quadro=()=>{relogio+=1000/60;const r=rafs;rafs=[];for(const [,f] of r)f(relogio);const t=tempos.filter(x=>x.em<=relogio);tempos=tempos.filter(x=>x.em>relogio);for(const x of t)x.f()};
  const hex=async d=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',d))].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
  window.rodar=async({total,zoom,planta,modo})=>{
    const teste=window.testeDoEditor,tela=document.getElementById('teste-tela'),copia=document.createElement('canvas'),g=copia.getContext('2d',{willReadFrequently:true});
    document.getElementById('ed-testar').click();
    for(let k=0;!teste.sim;k++){if(k>4000)throw Error('sem física');await new Promise(ok=>real(ok,5))}
    document.getElementById('teste-centralizar').click(); document.getElementById('teste-largar').click();
    const h=[],est=[];
    for(let q=1;q<=total;q++){
      if(zoom){const a=teste.sim.bolinhas.find(b=>b.viva&&!b.tubo)||teste.sim.bolinhas[0];teste.cam.x=a.x;teste.cam.y=a.y;teste.cam.zoom=zoom}
      quadro();
      if(planta&&q===100){const c=tela.getContext('2d');c.setTransform(1,0,0,1,0,0);const p=c.getImageData(640,360,1,1).data;c.fillStyle=`rgb(${p[0]},${p[1]},${p[2]^1})`;c.fillRect(640,360,1,1)}
      copia.width=tela.width;copia.height=tela.height;g.drawImage(tela,0,0);
      const d=g.getImageData(0,0,copia.width,copia.height).data;
      if(q===total){const s=new Set();for(let i=0;i<d.length;i+=4004)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);if(s.size<3)throw Error('tela vazia')}
      h.push(await hex(d)); est.push(teste.sim.passos);
    }
    if(teste.erro||teste.modo!==modo)throw Error('modo '+teste.modo+' erro '+teste.erro);
    const estado=await hex(new Float64Array(teste.sim.bolinhas.flatMap(b=>[+b.viva,b.x,b.y,b.g])));
    return {h,passos:est.at(-1),estado,bolinhas:teste.sim.bolinhas.length,tela:[tela.width,tela.height]};
  };
};
async function tomada(caso,lado){
  const [modo,zoom]=CASOS[caso];
  for(const n of ['desenho.js','bolinhas.js','externo.js']) arq.set('/'+n,braco(lado==='X'?'V':lado,n,base.get('/'+n).toString()));
  const b=await chromium.launch({headless:true,executablePath,args:['--mute-audio',...(motor==='placa'?['--enable-gpu','--use-gl=angle','--use-angle=metal']:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-gpu-rasterization'])]});
  try{
    const {gpu}=await (await b.newBrowserCDPSession()).send('SystemInfo.getInfo'),renderer=gpu.auxAttributes?.glRenderer||'',canvas=gpu.featureStatus['2d_canvas'];
    assert(motor==='placa'?/Metal/.test(renderer)&&!/SwiftShader/.test(renderer)&&/^enabled/.test(canvas):/^disabled|^unavailable/.test(canvas),renderer+' '+canvas);
    const p=await b.newPage({viewport:{width:1280,height:720}}),erros=[];
    await p.route('**/*',r=>r.request().url().startsWith(origem+'/')?r.continue():r.abort());
    p.on('pageerror',e=>erros.push(e.message));
    await p.addInitScript(sonda); await p.goto(origem+'/index.html');
    await p.evaluate(async modo=>{await document.fonts.ready;window.abrirNaBancada((await import('./blocos.js')).PISTAS_OFICIAIS.cima4);
      document.querySelector(`[data-modo="${modo}"]`).click();document.getElementById('teste-quantas').value=1000},modo);
    const r=await p.evaluate(x=>window.rodar(x),{total:+quadros,zoom,modo,planta:lado==='X'});
    assert(!erros.length,erros.join(';')); assert.equal(r.bolinhas,1000);
    return {caso,motor,lado,quadros:+quadros,renderer,canvas,...r};
  }finally{await b.close()}
}
const antigas=existsSync(saida)?readFileSync(saida,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
try{for(const caso of casos.split(',')){
  const l=antigas.filter(t=>t.caso===caso&&t.motor===motor&&t.quadros===+quadros);
  for(const lado of bracos.split(',')){
    if(jogo()||telaCheia()){console.log('jogo ou tela cheia');process.exitCode=5;break}
    const t0=Date.now(),t=await tomada(caso,lado); appendFileSync(saida,JSON.stringify(t)+'\n'); l.push(t);
    const vs=l.filter(x=>x.lado==='V');
    const fora=vs.length?t.h.filter((h,i)=>!vs.some(v=>v!==t&&v.h[i]===h)).length:null;
    console.log(caso,motor,lado,'quadros sem par em V:',vs.length===1&&lado==='V'?'(primeira)':fora,'estado igual:',vs.every(v=>v.estado===t.estado),((Date.now()-t0)/1000).toFixed(1)+' s');
  }
}}finally{srv.close();srv.closeAllConnections()}
