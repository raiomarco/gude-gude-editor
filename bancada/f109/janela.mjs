import {createServer} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
import {loadavg,homedir} from 'node:os'
import assert from 'node:assert/strict'
const [t,perfil]=process.argv.slice(2)
const {chromium}=await import(homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs')
const {conferirRenderer}=await import(t+'/prova/renderer.mjs')
const a=perfil==='a',alvos=['recorte','canhao','pouso','quedas']
const servidor=createServer((req,res)=>{
  try{
    if(req.url==='/')return res.setHeader('Content-Type','text/html').end('<!doctype html><body style="margin:0"><canvas width="1280" height="720"></canvas>')
    if(req.url==='/favicon.ico')return res.writeHead(204).end()
    const [,nome,arquivo]=req.url.split('/')
    if(!['base',...alvos].includes(nome)||!/^[-a-zA-Z0-9_.]+\.js$/.test(arquivo))throw Error()
    res.setHeader('Content-Type','text/javascript').end(readFileSync(t+'/'+nome+'/'+arquivo))
  }catch{res.writeHead(404).end()}
})
await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+servidor.address().port
const args=a?['--enable-gpu','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan,VulkanFromANGLE','--disable-vulkan-surface']:['--enable-gpu','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-rasterization','--disable-accelerated-2d-canvas']
let browser
const log=o=>console.log(JSON.stringify({perfil,...o}))
function carga(){
  return {load:loadavg()[0],kHz:Array.from({length:8},(_,i)=>+readFileSync('/sys/devices/system/cpu/cpu'+(4+i)+'/cpufreq/scaling_cur_freq','utf8'))}
}
const feitos=new Set()
const arquivo='dados/janela-'+perfil+'.jsonl'
if(existsSync(arquivo))for(const row of readFileSync(arquivo,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse))if(row.valido)feitos.add(row.chave)
try{
  browser=await chromium.launch({headless:false,executablePath:t+'/prova/chromium.sh',args:[...args,'--ozone-platform=x11','--window-size=1366,800']})
  log({tipo:'ambiente',...await conferirRenderer(browser,a),versao:browser.version(),taxa:4})
  for(const pista of ['canhoes-198','canhoes-16','tudo-caro','cima4']){
    const lista=alvos.flatMap(alvo=>Array.from({length:9},(_,j)=>({alvo,j,chave:pista+'-'+alvo+'-'+j}))).filter(x=>!feitos.has(x.chave))
    if(!lista.length)continue
    if(loadavg()[0]>=10){process.exitCode=3;break}
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    page.on('pageerror',e=>console.error(e))
    await page.goto(url)
    const def=pista==='cima4'?null:JSON.parse(readFileSync(t+'/ref/bancada/pistas-estresse/'+pista+'.json'))
    const info=await page.evaluate(async({def,alvos})=>{
      const B=await import('/base/blocos.js')
      const {pista,ok,erros}=B.montarPista(def??B.PISTAS_OFICIAIS.cima4,{quantas:1000})
      if(!ok)throw Error(JSON.stringify(erros))
      const ctx=document.querySelector('canvas').getContext('2d')
      const mods={}
      for(const nome of ['base',...alvos])mods[nome]=await import('/'+nome+'/desenho.js')
      const [x,y]=pista.canhoes?.[0]?.de??pista.pisos[0][0],cam={x,y,zoom:.65}
      const bolinhas=Array.from({length:1000},(_,id)=>({id,x:x+id%20*30,y:y+Math.floor(id/20)*25,skin:id%5+1,g:0,ag:0,viva:id<100}))
      for(const b of bolinhas){b.ax=b.x;b.ay=b.y}
      const sim={bolinhas,chegaram:[],sairam:[],pedacos:[],rotores:[],porteira:false,passos:1500,largou:true,tempo:25,
        quedas:bolinhas.slice(100).map(b=>({id:b.id,x:b.x,y:b.y,vx:0,vy:0,passo:b.id}))}
      let atual,par
      window.preparar=alvo=>{
        if(par)for(const [m,d] of par)m.liberarDesenho(d)
        atual=alvo
        par=['base',alvo].map(nome=>{
          const m=mods[nome],d=m.criarDesenho(pista,{tema:pista.tema})
          d.numerosDosBotoes=true
          return [m,d]
        })
      }
      window.tomar=async(lado,n)=>{
        const [m,d]=par[lado],valores=[]
        for(let k=0;k<n;k++){
          await new Promise(requestAnimationFrame)
          cam.x=x+(atual==='recorte'?1024*(k%2):0)
          if(atual==='canhao'){
            for(const c of pista.canhoes??[])c.ateAsParedes2=null
            d.indiceDaPlataforma=null
          }
          const a=performance.now()
          m.desenharQuadro(d,ctx,cam,1280,720,1,sim,.5,25000)
          valores.push(performance.now()-a)
        }
        return valores
      }
      return {canhoes:pista.canhoes?.length??0,paredes:pista.paredes.length,pisos:pista.pisos.length,cam}
    },{def,alvos})
    log({pista,...info})
    const cdp=await page.context().newCDPSession(page)
    let ultimo
    for(const {alvo,j,chave} of lista){
      if(loadavg()[0]>=10){process.exitCode=3;break}
      if(ultimo!==alvo){
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
        await page.evaluate(n=>preparar(n),alvo)
        for(const lado of [0,1])await page.evaluate(l=>tomar(l,12),lado)
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
        ultimo=alvo
      }
      const medidas=[],ordem=j%2?[2,1,0]:[0,1,2]
      for(const pos of ordem){
        const antes=carga()
        if(antes.load>=10)break
        const quadros=await page.evaluate(([l,n])=>tomar(l,n),[pos===1?1:0,alvo==='canhao'?1:6])
        const depois=carga()
        medidas[pos]={antes,quadros,depois}
        if(depois.load>=10)break
      }
      const valido=medidas.filter(Boolean).length===3&&medidas.every(x=>x.antes.load<10&&x.depois.load<10)
      log({pista,alvo,chave,j,ordem,medidas,valido})
      if(!valido){process.exitCode=3;break}
    }
    await page.close()
    if(process.exitCode)break
  }
}finally{await browser?.close();servidor.close()}
