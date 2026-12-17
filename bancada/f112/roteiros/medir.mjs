import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync, readFileSync, existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {setTimeout as esperar} from 'node:timers/promises';
import {preparar} from './pagina.mjs';
import {alternar} from './passo.mjs';

const {chromium} = await import(homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const ler = p => readFileSync(p,'utf8');
const cmd = (programa,...args) => execFileSync(programa,args,{encoding:'utf8',maxBuffer:4e6}).trimEnd();
const git = ref => cmd('git','show',ref);
const refs = {A:'d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b',8:'53dfe01d17f3393aaa057d7be627db1c2975ea85',
  '8-2':'77b641cd763054d9796d4d4d4a3e39d770780ab8'};
refs.A2=refs.A;
const pistas = {cima4:null, 'tudo-caro':JSON.parse(git('6b8e269:bancada/pistas-estresse/tudo-caro.json'))};
const repetir = process.env.ETAPA==='repetir';
const controle = repetir || process.env.ETAPA==='passo';
const arquivo = new URL(repetir?'../dados/repetir.jsonl':controle?'../dados/passo.jsonl':'../dados/criar.jsonl',import.meta.url);
const anotar = x => appendFileSync(arquivo, JSON.stringify(x)+'\n');
const feitas = new Set((existsSync(arquivo)?ler(arquivo):'').split('\n').filter(Boolean).map(JSON.parse)
  .filter(x=>x.valida).map(x=>x.chave));
const carga = () => Number(ler('/proc/loadavg').split(' ')[0]);
function cpu() {
  const MHz = [...ler('/proc/cpuinfo').matchAll(/^cpu MHz\s+: ([\d.]+)/gm)].slice(8,16).map(m=>+m[1]);
  assert(MHz.length===8 && MHz.every(v=>v>0));
  return {iso:new Date().toISOString(),load1:carga(),MHz};
}
async function janela() {
  if (carga()>=10) console.log('Pausa',cmd('uptime'));
  while(carga()>=10) await esperar(3000);
}
const fontes = new Map();
async function aba(browser, id, nome) {
  const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  await page.route('**/*',async route=>{
    const arq = new URL(route.request().url()).pathname.slice(1);
    if (!arq) return route.fulfill({contentType:'text/html',body:'<!doctype html><title>F112</title>'});
    if (!/^(blocos|fisica|tartaruga|versao|rapier2d-compat-0\.14\.0\.es)\.js$/.test(arq)) return route.abort();
    const chave = refs[id]+':'+arq;
    if (!fontes.has(chave)) {
      fontes.set(chave,git(chave));
    }
    return route.fulfill({contentType:'text/javascript',body:fontes.get(chave)});
  });
  await page.goto('http://localhost/');
  const cdp = await page.context().newCDPSession(page);
  const meta = await page.evaluate(preparar,{nome,externa:pistas[nome]});
  return {page,meta,ritmo:rate=>cdp.send('Emulation.setCPUThrottlingRate',{rate})};
}
async function perfil(perfil) {
  const total = repetir ? 30 : controle ? 60 : 80;
  if ([...feitas].filter(chave=>chave.startsWith(perfil+'/')).length===total) {
    console.log(perfil,total,'registros válidos já coletados');
    return;
  }
  await janela();
  const rtx=perfil==='rtx', ESCOPO='gude-f112-chromium-'+process.pid+'-'+perfil;
  const env={...process.env,ESCOPO};
  if(rtx) env.VK_DRIVER_FILES='/usr/share/vulkan/icd.d/nvidia_icd.json';
  else delete env.VK_DRIVER_FILES;
  const args = rtx ? ['--enable-gpu','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan,VulkanFromANGLE','--disable-vulkan-surface']
    : ['--disable-gpu','--disable-accelerated-2d-canvas','--disable-gpu-rasterization'];
  const browser = await chromium.launch({executablePath:fileURLToPath(new URL('navegador.sh',import.meta.url)),
    headless:false,env,args:['--ozone-platform=x11','--window-size=1366,800',...args]});
  try {
    const cdp=await browser.newBrowserCDPSession();
    const {gpu}=await cdp.send('SystemInfo.getInfo');
    const { '2d_canvas':canvas,rasterization:raster }=gpu.featureStatus;
    const renderer=gpu.auxAttributes.glRenderer;
    assert.equal(canvas,rtx?'enabled':'disabled_software');
    assert.equal(raster,canvas);
    assert.match(renderer,rtx?/NVIDIA.*4090/i:/SwiftShader/i);
    const limite=cmd('systemctl','--user','show',ESCOPO+'.scope','-p','MemoryMax','--value');
    assert.equal(limite,'4294967296');
    const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
    const processos=processInfo.filter(p=>['browser','gpu'].includes(p.type.toLowerCase()));
    assert(processos.some(p=>p.type.toLowerCase()==='browser'));
    for(const {id} of processos) {
      assert(ler('/proc/'+id+'/cgroup').includes('/'+ESCOPO+'.scope'));
      assert.match(ler('/proc/'+id+'/status'),/^Cpus_allowed_list:\s+8-15$/m);
    }
    anotar({perfil,renderer,canvas,raster,limite,cpus:'8-15',versao:browser.version(),refs,iso:new Date().toISOString()});
    if(controle) {
      for(const nome of repetir ? ['tudo-caro'] : Object.keys(pistas)) {
        await alternar({perfil,nome,criarAba:id=>aba(browser,id,nome),janela,cpu,anotar,feitas});
      }
      return;
    }
    for(const nome of Object.keys(pistas)) {
      const ids=['A','8','8-2','A2'];
      const abas={};
      for(let par=1;par<=10;par++) {
        const ordem=par%2?ids:ids.toReversed();
        for(const id of ordem) {
          const chave=[perfil,nome,par,id].join('/');
          if(feitas.has(chave)) continue;
          await janela();
          const nova=!abas[id];
          const {page,meta,ritmo}=abas[id]??=await aba(browser,id,nome);
          await page.bringToFront();
          const criar=()=>page.evaluate(()=>window.criar());
          if(nova) {
            await janela();
            await ritmo(4);
            try {await criar()} finally {await ritmo(1)}
          }
          while(!feitas.has(chave)) {
            await janela();
            await ritmo(4);
            const uptime=cmd('uptime');
            const leituras=[cpu()], amostras=[];
            const ok=()=>leituras.every(x=>x.load1<10) && carga()<10;
            const timer=setInterval(()=>leituras.push(cpu()),500);
            try {
              const n = id.startsWith('A') ? 1 : 3;
              for(let i=0;i<n && ok();i++) amostras.push(await criar());
            } finally {clearInterval(timer); await ritmo(1)}
            leituras.push(cpu());
            const valida=ok() && amostras.length===(id.startsWith('A')?1:3);
            anotar({chave,perfil,nome,par,id,meta,uptime,leituras,amostras,valida});
            console.log(chave,valida,leituras.at(-1).load1,amostras[0]?.ms);
            if(valida) feitas.add(chave);
          }
        }
      }
      for(const {page} of Object.values(abas)) await page.close();
    }
  } finally {await browser.close()}
}
for(const p of ['rtx','swiftshader']) await perfil(p);
