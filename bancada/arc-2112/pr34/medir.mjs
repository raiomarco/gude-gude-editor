// Adaptação de f140/tomada.mjs: geração inicial, referências completas do PR.
import { readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
const [arquivo, num = '1'] = process.argv.slice(2);
const ambiente = fileURLToPath(new URL('../m139/ambiente.ps1', import.meta.url));
const verificar = fileURLToPath(new URL('../m139/verificar-processos.ps1', import.meta.url));
const refs = { A:'d0b95eca', B:'36beffbc', Ap:'d0b95eca' };
const cache = new Map();
const hashes = new Map();
for (const pista of ['tudo-caro','canhoes-198'].filter(p=>!process.env.ARC_PISTA||p===process.env.ARC_PISTA)) {
 const def = JSON.parse(readFileSync(new URL(`../pistas-estresse/${pista}.json`, import.meta.url)));
 const trioInicial=Number(process.env.ARC_TRIO_INICIO||1);
 for(let trio=trioInicial;trio<trioInicial+Number(num);trio++) for(const lado of (trio%2?['A','B','Ap']:['Ap','B','A'])) {
  const carga = JSON.parse(execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',ambiente,'-Raiz',String(process.pid)],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']}));
  const navegador = await chromium.launch({executablePath:process.env.CHROMIUM,headless:true});
  try {
   execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',verificar,'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
   const cdp=await navegador.newBrowserCDPSession(); const {gpu}=await cdp.send('SystemInfo.getInfo');
   const pagina=await navegador.newPage();
   await pagina.route('**/*',rota=>{
    const url=new URL(rota.request().url());
    if(url.host!=='f140.test'||!/^\/[\w.-]+\.(html|js)$/.test(url.pathname)) return rota.abort();
    const chave=refs[lado]+':'+url.pathname.slice(1);
    if(!cache.has(chave)) { let body=execFileSync('git',['show',chave],{encoding:'utf8',maxBuffer:32*1024*1024,windowsHide:true}); if(url.pathname==='/externo.js') body+='\nwindow.gerar = gerarCodigo;'; cache.set(chave,body); }
    return rota.fulfill({body:cache.get(chave),contentType:url.pathname.endsWith('.js')?'text/javascript':'text/html'});
   });
   await pagina.goto('http://f140.test/index.html');
   execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',verificar,'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
   const inicioMedida=new Date().toISOString();
   const resultado=await pagina.evaluate(({def})=>{
    const inicio=performance.now();
    const erro=window.gerar(def,'Bancada');
    const ms=performance.now()-inicio;
    if(erro) throw new Error(erro);
    return {ms,codigo:document.getElementById('codigo-texto').value};
   },{def});
   const fimMedida=new Date().toISOString();
   const hash=createHash('sha256').update(resultado.codigo).digest('hex');
   appendFileSync(arquivo,JSON.stringify({tipo:'tomada',etapa:'A',pista,trio,lado,sha:refs[lado],operacao:'primeira',ms:resultado.ms,hash,...carga,inicioMedida,fimMedida,renderer:gpu.auxAttributes?.glRenderer,canvas:gpu.featureStatus?.['2d_canvas'],chrome:navegador.version()})+'\n');
   const chave=`${pista}:${trio}`; if(!hashes.has(chave))hashes.set(chave,[]); hashes.get(chave).push(hash);
   if(hashes.get(chave).length===3 && new Set(hashes.get(chave)).size!==1)throw Error(`Código gerado divergiu em ${chave}`);
  } finally { await navegador.close(); }
 }
}
