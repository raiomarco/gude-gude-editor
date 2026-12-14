// Sonda separada da prova de pixels. Módulos do produto sem os ganchos da F73.
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {homedir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const {chromium} = await import(join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'));
const lados={a:'5299be8',b:'39f4f3b',aa:'5299be8'};
const ler=(sha,arq)=>execFileSync('git',['show',sha+':'+arq],{maxBuffer:12*1024*1024,cwd:raiz,stdio:['ignore','pipe','ignore']});
const raiz=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
const servidor=createServer((req,res)=>{
  const [,id,...caminho]=new URL(req.url,'http://localhost').pathname.split('/');
  const arquivo=caminho.join('/');
  if(!Object.hasOwn(lados,id)||!/^[-\w.]+$/.test(arquivo)) return res.writeHead(404).end();
  try {
    let corpo=ler(lados[id],arquivo);
    if(arquivo==='externo.js'){
      const editor=ler(lados[id],'editor.js').toString();
      const trecho=editor.slice(editor.indexOf('if (!podeTestar(montagem.analise)) return;',editor.indexOf('function agendarPreparoDoTeste(')),editor.indexOf('\n    });',editor.indexOf('function agendarPreparoDoTeste(')));
      assert.equal(trecho.includes('prepararPista('),id!=='b');
      assert(trecho.includes('opcoesExternas.aoPrepararTeste?.('));
      corpo=corpo.toString()+`
        import {podeTestar as podeF98, PISTAS_OFICIAIS as pistasF98} from './blocos.js';
        window.sondaF98=()=>{
          if(querWorker) throw Error('Worker ligado');
          const montagem={analise:montarPista(pistasF98.cima4,{quantas:1000})};
          const podeTestar=podeF98, opcoesExternas={aoPrepararTeste};
          const revisaoAtual=()=>true,cancelar=()=>{},arraste=false,arrasteDaBandeira=false,montagemPendente=false;
          if(!podeTestar(montagem.analise)) throw Error('Pista inválida');
          teste.comeco=-1;
          const ocioso=()=>{${trecho}};
          ocioso();
          if(opcoesDaSimulacaoDoTeste().lugares!==null) throw Error('Checkpoint');
          return (tipo,n)=>{
            const f=tipo==='opcoes'?opcoesDaSimulacaoDoTeste:ocioso;
            let ultimo;
            const t=performance.now();
            for(let i=0;i<n;i++) ultimo=f();
            window.ultimo=ultimo;
            return performance.now()-t;
          };
        };`;
    }
    const tipo={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml'}[arquivo.split('.').at(-1)];
    res.setHeader('Content-Type',tipo??'application/octet-stream').end(corpo);
  }catch{res.writeHead(404).end()}
});
await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
const local='http://127.0.0.1:'+servidor.address().port;
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.F98_LAUNCHER,headless:false,args:['--enable-gpu','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan,VulkanFromANGLE','--disable-vulkan-surface','--ozone-platform=x11']});
  const cdp=await browser.newBrowserCDPSession();
  const {gpu}=await cdp.send('SystemInfo.getInfo');
  const renderer=gpu.auxAttributes.glRenderer;
  assert.match(renderer,/^ANGLE \(NVIDIA, Vulkan .*RTX 4090/);
  assert.equal(gpu.featureStatus['2d_canvas'],'enabled');
  assert.equal(gpu.featureStatus.rasterization,'enabled');
  console.log(JSON.stringify({renderer,chromium:browser.version(),lados}));
  const paginas={};
  for(const id in lados){
    const p=paginas[id]=await browser.newPage();
    await p.route('**/*',r=>new URL(r.request().url()).origin===local?r.continue():r.abort());
    p.on('pageerror',e=>console.error(e.message.slice(0,200)));
    await p.goto(local+'/'+id+'/index.html');
    await p.evaluate(()=>{window.medir=window.sondaF98()});
  }
  for(const [tipo,n] of [['opcoes',20000],['ocioso',100000]]){
    for(let i=-5;i<51;i++){
      const ordem=i%2?['aa','b','a']:['a','b','aa'];
      const tempos={};
      for(const id of ordem) tempos[id]=await paginas[id].evaluate(([tipo,n])=>window.medir(tipo,n),[tipo,n]);
      console.log(JSON.stringify({tipo,n,i,ordem,tempos}));
    }
  }
}finally{await browser?.close();servidor.close()}
