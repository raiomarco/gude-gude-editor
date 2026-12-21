import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {resolve,extname} from 'node:path'
import {loadavg} from 'node:os'
import {setTimeout as esperar} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import {iniciar,editar} from './pagina.mjs'

const [modo,raiz,perfil='software',vezes,filtro] = process.argv.slice(2)
assert(['imagem','ganho','corrida'].includes(modo))
const pistas = filtro ? [filtro] : modo==='ganho'?['tudo-caro','canhoes-198']: ['cima4','tudo-caro','canhoes-198']
const atraso=Number(process.env.ATRASO??500)
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost')
  const caminho=url.pathname.replace(/\/$/,'/index.html')
  try {
    let corpo=readFileSync(resolve(raiz,'.'+caminho))
    if(caminho.endsWith('/editor.js')) {
      corpo=corpo.toString().replace('function conferirCampo(an) {',
        'function conferirCampo(an) { if (window.campoF135) { an.erros=an.erros.filter(e=>!e.campo); return; }')
        +'\nwindow.abrirF135=abrirDefinicao;'
    }
    res.writeHead(200,{'Content-Type':mime[extname(caminho)]||'application/octet-stream'})
    res.end(corpo)
  } catch {res.writeHead(404);res.end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port
const rtx=perfil==='rtx'
const gpuArgs=rtx ? ['--enable-gpu','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan,VulkanFromANGLE','--disable-vulkan-surface']
  : ['--disable-gpu','--disable-accelerated-2d-canvas','--disable-gpu-rasterization']
async function tomar(pista,versao,i) {
  while(loadavg()[0]>60) await esperar(20000)
  const load1=loadavg()[0]
  const browser=await chromium.launch({executablePath:resolve('bancada/f135c/chromium.sh'),headless:false,
    args:[...gpuArgs,'--ozone-platform=x11','--window-size=1440,900','--no-sandbox']})
  try {
    const cdp=await browser.newBrowserCDPSession()
    const {gpu}=await cdp.send('SystemInfo.getInfo')
    const renderer=gpu.auxAttributes.glRenderer,canvas=gpu.featureStatus['2d_canvas']
    assert(rtx ? /RTX/.test(renderer)&&canvas==='enabled' : canvas==='disabled_software',JSON.stringify({renderer,canvas}))
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
    const erros=[]
    page.on('pageerror',e=>erros.push(e.message))
    await page.addInitScript(iniciar,modo!=='ganho')
    await page.goto(url+'/'+versao.replace("'","")+'/'+(versao.endsWith('W')?'?worker=1':''))
    await page.waitForFunction(()=>window.editorDeCima && window.testeDoEditor && document.querySelector('.ext-campo')!==null,null,{polling:50})
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    const codigo=pista.startsWith('cima')?null:readFileSync('bancada/pistas-estresse/'+pista+'.txt','utf8')
    const dados=await page.evaluate(editar,{pista,codigo,modo,atraso})
    assert.deepEqual(erros,[])
    assert.equal(dados.pendente,versao.startsWith('B'))
    console.log(JSON.stringify({pista,versao,i,modo,perfil,load1,renderer,canvas,chrome:browser.version(),...dados}))
    return dados
  } finally {await browser.close()}
}
try {
  for(let i=Number(process.env.INICIO||1);i<=Number(vezes||({ganho:7,imagem:5,corrida:1})[modo]);i++) for(const pista of pistas) {
    const versoes=modo==='ganho'?(i%2?['A','B',"A'"]:["A'",'B','A']):modo==='imagem'?['V','B']:['V','B','VW','BW']
    let assinatura
    for(const versao of versoes) {
      const dados=await tomar(pista,versao,i)
      if(modo==='corrida') {
        assert.equal(dados.corrida.passos,3600)
        assinatura??=dados.corrida.assinatura
        assert.equal(dados.corrida.assinatura,assinatura)
      }
    }
  }
} finally {server.close()}
