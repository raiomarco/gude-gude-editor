import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync,readFileSync,existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {homedir} from 'node:os';
import {extname} from 'node:path';
import {setTimeout as esperar} from 'node:timers/promises';
import {medidor,alheiaAgora,jogo,telaCheia} from './maquina.mjs';
import {braco,BASE} from './bracos.mjs';
import {rastrear} from './rastro.mjs';
const home=homedir(), {chromium}=await import(home+'/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs');
const executablePath=home+'/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const inicio=Date.now(), [plano,arquivo]=process.argv.slice(2);
// plano: "1000/1/4:3:V,S,B,K,T,V2;..." = célula n/dpr/cpu[/perto] : rodadas : braços (rodada par espelha)
const dados=existsSync(arquivo)?readFileSync(arquivo,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
function trocar(s,de,para){
  assert.equal(s.split(de).length,2,de);
  return s.replace(de,()=>para);
}
function externo(s,n,perto){
  if(n===5000){
    s=trocar(s,'montarPista(def, { quantas: 1000 })','montarPista(def, { quantas: 5000 })');
    s=trocar(s,'Math.min(1000, Math.round(Number($("teste-quantas")','Math.min(5000, Math.round(Number($("teste-quantas")');
  }
  s=trocar(s,'100000000 + Math.floor(Math.random() * 4194967295)','123456789');
  const pronto='$("teste-largar").disabled = false;';
  s=trocar(s,pronto,pronto+' $("teste-centralizar").click(); $("teste-largar").click(); S.zero=performance.now();');
  // (perto: segue sempre a mesma bolinha, a de número do meio da lista)
  if(perto) s=trocar(s,'const fracao = teste.acumulado / PASSO, dpr','{const a=sim.bolinhas.find(b=>b.viva&&!b.tubo)||sim.bolinhas[0]; teste.cam.x=a.x; teste.cam.y=a.y; teste.cam.zoom=0.8;} const fracao = teste.acumulado / PASSO, dpr');
  s=trocar(s,'function quadro(agora) {','function quadro(agora) { S.ini=performance.now();');
  const chamada='desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);';
  return trocar(s,chamada,`
    const t0=performance.now();
    ${chamada}
    const custo=performance.now()-t0, t=S.ini-S.zero;
    S.q.push([t,agora,custo,sim.passos]);
    if(t>=8000){
      S.fim=true;
      S.resultado=()=>{
        const passos=sim.passos;
        while(sim.passos<500) passo(sim);
        return {passos,controle:sim.passos,cam:teste.cam,tela:[tela.width,tela.height],
          ok:sim.largou && !teste.pausado && !teste.erro && crossOriginIsolated,
          q:S.q,estado:[sim.chegaram.map(b=>b.id),sim.sairam.map(b=>b.id),sim.bolinhas.map(b=>{
            const v=b.corpo?.isValid()?b.corpo.linvel():{};
            return [b.id,b.viva,b.x,b.y,b.g,v.x,v.y,b.voo?.altura,b.tubo?.inicio];
          })]};
      };
      teste.rodando=false;
    }`);
}
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const base=new Map();
for(const nome of execFileSync('git',['ls-tree','-r','--full-tree','--name-only',BASE]).toString().split('\n')){
  if(mime[extname(nome)]&&!nome.startsWith('bancada/'))
    base.set('/'+nome,execFileSync('git',['show',BASE+':'+nome],{maxBuffer:1<<26}));
}
const arq=new Map(base);
arq.set('/editor.js',trocar(base.get('/editor.js').toString(),'const outroErro = analise.erros.find','analise.erros=analise.erros.filter(e=>!e.campo); const outroErro = analise.erros.find')+'\nwindow.abrirNaBancada=abrirDefinicao;');
const servidor=createServer((req,res)=>{
  const path=new URL(req.url,'http://x').pathname;
  if(!arq.has(path))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[extname(path)],'Cross-Origin-Opener-Policy':'same-origin',
    'Cross-Origin-Embedder-Policy':'require-corp','Cache-Control':'no-store'}).end(arq.get(path));
});
await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
const origem='http://127.0.0.1:'+servidor.address().port;
function parar(){return jogo()||telaCheia()}
async function tomar(n,dpr,cpu,lado,perto,rastro){
  for(const nome of ['desenho.js','bolinhas.js','externo.js']) arq.set('/'+nome,braco(lado,nome,base.get('/'+nome).toString()));
  arq.set('/externo.js',externo(arq.get('/externo.js'),n,perto));
  const b=await chromium.launch({headless:true,executablePath,args:['--enable-gpu','--use-gl=angle','--use-angle=metal','--mute-audio']});
  try{
    const {gpu}=await (await b.newBrowserCDPSession()).send('SystemInfo.getInfo');
    const renderer=gpu.auxAttributes.glRenderer, canvas=gpu.featureStatus['2d_canvas'];
    assert(/Metal/.test(renderer)&&! /SwiftShader/.test(renderer)&&/^enabled/.test(canvas),renderer+' '+canvas);
    const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:dpr});
    await p.route('**/*',r=>r.request().url().startsWith(origem+'/')?r.continue():r.abort());
    p.on('pageerror',e=>console.error(e.message));
    p.on('console',m=>{if(m.type()==='error') console.error(m.text())});
    await p.addInitScript(()=>window.S={q:[]});
    await p.goto(origem+'/index.html');
    await p.evaluate(async n=>{
      await document.fonts.ready;
      window.abrirNaBancada((await import('./blocos.js')).PISTAS_OFICIAIS.cima4);
      document.querySelector('[data-modo="3d"]').click();
      const campo=document.getElementById('teste-quantas');
      if(n===5000)campo.max=n;
      campo.value=n;
    },n);
    const cdp=await p.context().newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
    const pararRastro=rastro?await rastrear(b):null;
    const fim=medidor(process.pid);
    await p.evaluate(()=>document.getElementById('ed-testar').click());
    assert(await p.evaluate(()=>!document.getElementById('teste-externo').hidden),await p.evaluate(()=>document.body.innerText.slice(-350)));
    await p.waitForFunction(()=>S.fim,null,{polling:200,timeout:25000});
    const carga=fim();
    if(pararRastro) await pararRastro(rastro);
    const {estado,...r}=await p.evaluate(()=>S.resultado());
    assert(r.ok&&r.controle===500&&estado[2].length===n&&r.tela[0]===1280*dpr,JSON.stringify([r.ok,r.controle,estado[2].length,r.tela]));
    return {...r,...carga,chrome:b.version(),renderer,canvas,hash:createHash('sha256').update(JSON.stringify(estado)).digest('hex')};
  }finally{await b.close()}
}
const med=a=>{const v=a.toSorted((x,y)=>x-y);return (v[(v.length-1)>>1]+v[v.length>>1])/2};
export const resumir=(q)=>{const l=q.filter(([t])=>t>=3000&&t<8000);return {ms:+med(l.slice(1).map(([t],i)=>t-l[i][0])).toFixed(2),js:+med(l.map(x=>x[2])).toFixed(2)}};
async function lote(){
  for(const parte of plano.split(';')){
    const [cel,nr,lista]=parte.split(':'), [n,dpr,cpu,onde]=cel.split('/'), lados=lista.split(',');
    for(let rodada=1;rodada<=+nr;rodada++)for(const lado of rodada%2?lados:lados.toReversed()){
      const id=[cel,rodada,lado].join('-');
      while(!dados.some(d=>d.id===id&&d.valida)){
        if(existsSync('ate.txt')&&Date.now()>=Date.parse(readFileSync('ate.txt','utf8').trim()))return 6;
        if(Date.now()-inicio>135000)return 4;
        if(parar())return 5;
        const previa=await alheiaAgora();
        if(previa>25){
          appendFileSync('esperas.csv',[new Date().toISOString(),id,previa].join(',')+'\n');
          await esperar(3000);
          continue;
        }
        const r=await tomar(+n,+dpr,+cpu,lado,onde==='perto',process.env.RASTRO&&process.env.RASTRO+'-'+lado+'.json.gz');
        assert(Number.isFinite(r.cpuAlheia));
        const d={id,cel,rodada,lado,data:new Date(),valida:r.cpuAlheia<=25,...r};
        const ref=dados.find(x=>x.cel===cel&&x.valida);
        if(ref&&d.valida){assert.equal(d.hash,ref.hash); if(onde!=='perto') assert.deepEqual(d.cam,ref.cam)}
        appendFileSync(arquivo,JSON.stringify(d)+'\n');
        dados.push(d);
        console.log(id,d.cpuAlheia,d.passos,JSON.stringify(resumir(d.q)));
        if(parar())return 5;
      }
    }
  }
  return 0;
}
try{process.exitCode=await lote()}finally{servidor.close()}
