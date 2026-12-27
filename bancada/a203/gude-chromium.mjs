import {readFileSync,existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_CORE);
export async function comChromium(rodar){
  const gpu=process.env.GUDE_GPU==='1';
  const render=gpu?['--enable-gpu','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface']:['--disable-gpu','--disable-accelerated-2d-canvas'];
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:[
    '--single-process','--no-zygote',...render,'--disable-dev-shm-usage','--disable-background-networking']});
  try{
    if(gpu){
      const info=(await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')).gpu;
      console.log(info.featureStatus['2d_canvas'],info.auxAttributes.glRenderer);
      assert(info.featureStatus['2d_canvas'].startsWith('enabled')&&info.auxAttributes.glRenderer.includes('NVIDIA'));
    }
    const ctx=await browser.newContext({viewport:{width:1280,height:800}});
    console.log(browser.version());
    await rodar(async(lado,fn,dpr=1)=>{
      const page=await ctx.newPage(),erros=[];
      try{
        page.on('pageerror',e=>erros.push(e.message));
        page.setDefaultTimeout(15000);
        await page.route('**/*',route=>{
          const url=new URL(route.request().url()),nome=url.pathname.slice(1)||'index.html';
          const pasta=resolve('.gude-a203',lado),f=resolve(pasta,nome);
          if(url.hostname!=='localhost'||!f.startsWith(pasta+'/')||!existsSync(f))return route.abort();
          const contentType={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2'}[extname(f)];
          let body=readFileSync(f);
          if(nome==='editor.js')body+='\nwindow.ed={abrirDefinicao,paraTela,cam,selecionar:ids=>marcados=new Set(ids),get blocos(){return rascunho.blocos},get ids(){return [...marcados]},get erros(){return analise.erros}};';
          if(nome==='externo.js')body+='\nwindow.ex={aoTestar,carregarRapier,escolherModoDoTeste,t:teste,tela,naTelaDoTeste,bandeiraNoTeste,desenharQuadroDoTeste};';
          return route.fulfill({body,contentType});
        });
        await page.addInitScript(dpr=>{
          Math.random=()=>0.125;
          Object.defineProperty(window,'devicePixelRatio',{value:dpr});
        },dpr);
        await page.goto('http://localhost/');
        assert.deepEqual(erros,[]);
        const r=await fn(page,browser.version());
        assert.deepEqual(erros,[]);
        return r;
      }finally{await page.close()}
    });
  }finally{await browser.close()}
}
