// Medida pareada: os braços se alternam quadro a quadro na mesma página. uso: node pareado.mjs <cpu> <rastro temporário> <saida.jsonl> V,BMP,ENXUTO,TUDO,V2
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync,readFileSync,existsSync,unlinkSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'node:http';
import {homedir} from 'node:os';
import {extname} from 'node:path';
import {medidor,jogo,telaCheia} from './maquina.mjs';
import {braco,BASE} from './bracos.mjs';
import {rastrear} from './rastro.mjs';
const home=homedir(), {chromium}=await import(home+'/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs');
const executablePath=home+'/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const [cpuArg,rastroSaida,resumoSaida,ordem]=process.argv.slice(2), LADOS=ordem.split(',');
function trocar(s,de,para){
  assert.equal(s.split(de).length,2,de);
  return s.replace(de,()=>para);
}
function externo(s){
  s=trocar(s,'100000000 + Math.floor(Math.random() * 4194967295)','123456789');
  const pronto='$("teste-largar").disabled = false;';
  s=trocar(s,pronto,pronto+' $("teste-centralizar").click(); $("teste-largar").click(); S.zero=performance.now();');
  return trocar(s,'desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);',`
    const k=S.n++%S.m.length, M=S.m[k];
    if(!S.d[k]){S.d[k]=M.criarDesenho(teste.pista,{...VISUAL_PADRAO,tema:teste.pista.tema});S.d[k].numerosDosBotoes=true;}
    performance.mark('A166-'+k); const t0=performance.now();
    M.desenharQuadro(S.d[k], ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);
    performance.mark('A166-fim');
    S.js.push([k,performance.now()-t0,performance.now()-S.zero]);
    if(performance.now()-S.zero>=11000){S.fim=true;teste.rodando=false;}`);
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
arq.set('/externo.js',externo(base.get('/externo.js').toString()));
arq.set('/bolinhas.js',braco('BMP','bolinhas.js',base.get('/bolinhas.js').toString()));   // (só exporta a cor do brilho; serve a todos)
LADOS.forEach((l,k)=>arq.set(`/desenho-${k}.js`,braco(l,'desenho.js',base.get('/desenho.js').toString())));
if(jogo()||telaCheia()) process.exit(5);
const b=await chromium.launch({headless:true,executablePath,args:['--enable-gpu','--use-gl=angle','--use-angle=metal','--mute-audio']});
try{
  const {gpu}=await (await b.newBrowserCDPSession()).send('SystemInfo.getInfo');
  assert(/Metal/.test(gpu.auxAttributes.glRenderer)&&/^enabled/.test(gpu.featureStatus['2d_canvas']));
  const p=await b.newPage({viewport:{width:1280,height:720}});
  await p.route('**/*',r=>r.request().url().startsWith(origem+'/')?r.continue():r.abort());
  p.on('pageerror',e=>console.error(e.message)); p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  await p.addInitScript(()=>window.S={n:0,d:[],js:[]});
  await p.goto(origem+'/index.html');
  await p.evaluate(async n=>{
    await document.fonts.ready; S.m=[]; for(let k=0;k<n;k++) S.m.push(await import(`./desenho-${k}.js`));
    window.abrirNaBancada((await import('./blocos.js')).PISTAS_OFICIAIS.cima4);
    document.querySelector('[data-modo="3d"]').click(); document.getElementById('teste-quantas').value=1000;
  },LADOS.length);
  await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:+cpuArg});
  const pararRastro=await rastrear(b), fim=medidor(process.pid);
  await p.evaluate(()=>document.getElementById('ed-testar').click());
  await p.waitForFunction(()=>S.fim,null,{polling:200,timeout:25000});
  const carga=fim(); await pararRastro(rastroSaida);
  const js=await p.evaluate(()=>S.js);
  // custo por quadro: do rastro, na thread que tem as marcas
  const ev=JSON.parse(gunzipSync(readFileSync(rastroSaida))), marcas=ev.filter(e=>/^A166-/.test(e.name)).sort((x,y)=>x.ts-y.ts);
  const ini=marcas.filter(e=>e.name!=='A166-fim'), fins=marcas.filter(e=>e.name==='A166-fim'), th=ini[0].pid+'/'+ini[0].tid;
  assert.equal(ini.length,js.length);
  const caros=ev.filter(e=>e.ph==='X'&&e.pid+'/'+e.tid===th&&(e.name==='RasterImplementation::RasterCHROMIUM'||e.name==='Commit')).sort((x,y)=>x.ts-y.ts);
  const quadros=ini.map((m,i)=>{const ate=ini[i+1]?.ts??Infinity,q={k:+m.name.slice(5),t:js[i][2],js:(fins[i].tts-m.tts)/1000,raster:0,commit:0};
    for(const e of caros) if(e.ts>=m.ts&&e.ts<ate) {
      if(e.name==='Commit') q.commit+=e.tdur/1000;
      else {q.raster+=e.tdur/1000; if(caros.some(c=>c.name==='Commit'&&c.ts<=e.ts&&c.ts+c.dur>=e.ts+e.dur)) q.commit-=e.tdur/1000;}   // (o Raster acontece dentro do Commit: não conta duas vezes)
    } return q}).filter(q=>q.t>=2000&&q.t<11000);
  const med=a=>{const v=a.toSorted((x,y)=>x-y);return (v[(v.length-1)>>1]+v[v.length>>1])/2};
  const r={cpu:+cpuArg,ordem:LADOS,...carga,hora:new Date(),bracos:LADOS.map((l,k)=>{const q=quadros.filter(x=>x.k===k);return {lado:l,quadros:q.length,js:med(q.map(x=>x.js)),raster:med(q.map(x=>x.raster)),commit:med(q.map(x=>x.commit)),total:med(q.map(x=>x.js+x.raster+x.commit))}})};
  appendFileSync(resumoSaida,JSON.stringify(r)+'\n');
  console.log('CPU',cpuArg+'×','alheia',carga.cpuAlheia); console.table(r.bracos.map(x=>({...x,js:+x.js.toFixed(3),raster:+x.raster.toFixed(3),commit:+x.commit.toFixed(3),total:+x.total.toFixed(3)})));
}finally{await b.close();servidor.close();unlinkSync(rastroSaida)}
