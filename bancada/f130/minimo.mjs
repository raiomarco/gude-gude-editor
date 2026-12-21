import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {homedir} from 'node:os'
const {chromium}=await import(process.env.PLAYWRIGHT_CORE??homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs')
const pisos=JSON.parse(gunzipSync(readFileSync('pisos.json.gz')))
const args=['--enable-gpu','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan,VulkanFromANGLE','--disable-vulkan-surface','--ozone-platform=x11','--window-size=1366,800']
const browser=await chromium.launch({headless:false,executablePath:process.cwd()+'/chromium.sh',args})
try{
 const {gpu}=await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')
 console.log(JSON.stringify({chrome:browser.version(),backend:gpu.auxAttributes.skiaBackendType,renderer:gpu.auxAttributes.glRenderer,canvas:gpu.featureStatus['2d_canvas'],args}))
 const p=await browser.newPage()
 await p.goto('file://'+process.cwd()+'/minimo.html')
 await p.evaluate(pisos=>{window.pisos=pisos},pisos)
 await p.exposeFunction("guardar",(modo,b)=>writeFileSync("dados/"+modo+".gz",Buffer.from(b,"base64")))
 for(let i=0;i<Number(process.env.N||10);i++){
  for(const modo of process.env.ALFAS?["so-fill","so-stroke","junto","meio","tarefa","path","path-tarefa","tempo","bitmap"]: ['junto','antes','meio','depois','ler','tarefa','raf','pattern','criar','cpu','micro','so-fill','limpar','limpar-tarefa','inverso']){
   const h=await p.evaluate(async modo=>{
    const c=document.createElement('canvas'),dest=document.createElement('canvas')
    c.width=c.height=dest.width=dest.height=520
    const g=c.getContext('2d',modo==='cpu'?{willReadFrequently:true}:{}),out=dest.getContext('2d')
    const foto=()=>out.drawImage(c,0,0)
    g.clearRect(0,0,520,520)
    g.setTransform(1/256,0,0,1/256,516,4)
    const caminho=modo.startsWith("path")?new Path2D():g
    g.beginPath()
    for(const p of pisos){
     caminho.moveTo(...p[0])
     for(let i=1;i<p.length;i++)caminho.lineTo(...p[i])
     caminho.closePath()
    }
    if(modo==='antes')foto()
    if(modo.startsWith('limpar'))foto()
    if(modo==='inverso'){g.lineWidth=24;g.lineJoin=g.lineCap='round';g.stroke()}
    g.fillStyle='#000'
    if(modo==='micro')await Promise.resolve()
    if(modo!=="so-stroke")caminho===g?g.fill():g.fill(caminho)
    if(modo==="tempo"){const fim=performance.now()+15;while(performance.now()<fim){}}
    if(modo==="bitmap")(await createImageBitmap(c)).close()
    if(modo==='micro')await Promise.resolve()
    if(modo==='meio')foto()
    if(modo==='ler')g.getImageData(0,0,1,1)
    if(modo==='pattern')window.pat=out.createPattern(c,'repeat')
    if(modo==='criar')document.createElement('canvas').getContext('2d')
    if(modo.endsWith('tarefa'))await new Promise(r=>setTimeout(r,0))
    if(modo==='raf')await new Promise(requestAnimationFrame)
    g.strokeStyle='#000'
    g.lineWidth=24
    g.lineJoin=g.lineCap='round'
    if(modo!=='so-fill'&&modo!=='inverso')caminho===g?g.stroke():g.stroke(caminho)
    if(modo==='depois')foto()
    const a=g.getImageData(0,0,520,520).data
    if(modo==="so-fill"||modo==="so-stroke")await guardar(modo,new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()).toBase64())
    return new Uint8Array(await crypto.subtle.digest('SHA-256',a)).toHex()
   },modo)
   console.log(JSON.stringify({i,modo,h}))
  }
 }
}finally{await browser.close()}
