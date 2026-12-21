import {readFileSync as read,writeFileSync as write} from 'node:fs'
const dir='visual/f/'
function mudar(nome,pares){
 let s=read('visual/orig/'+nome,'utf8')
 for(const [a,b] of pares){
  if(!s.includes(a))throw Error(a)
  s=s.replace(a,()=>b)
 }
 write(dir+nome,s)
}
mudar('provar.mjs',[
 ["async function emPagina(", "let lote=0;async function emPagina("],
 ["await instalar(pagina);",`await instalar(pagina);await pagina.exposeFunction('salvar',(h,b)=>writeFileSync(process.env.RGBA+"/"+h+".gz",Buffer.from(b,'base64')));await context.addInitScript(n=>{window.lote=n;window.instrumentarMascara=${!!process.env.MASCARA};window.meio=window.instrumentarMascara&&n===1;window.verificar=${!!process.env.RECUPERAR}},lote++%3);await context.addInitScript(x=>window.reter=x,${process.env.RETER==="1"});`],
 ['const canvas = info.', 'emitir({tipo:"gpu",feature:info.featureStatus,aux:info.auxAttributes,devices:info.devices}); const canvas = info.'],
 ['corpo = instrumentar(arquivo,', 'if(arquivo==="desenho.js")corpo=corpo.toString().replace("m.setTransform(T); encherPiso(m, pisos, \\"#000\\");",a=>a+readFileSync("/tmp/gude-f130/recuperar.js","utf8")).replace("g.fillStyle = cor; g.fill();",()=> "g.fillStyle = cor; g.fill();"+readFileSync("/tmp/gude-f130/mascara.js","utf8")).replace("  const b = BORDA / S;\\n  desenharPlataforma",()=>readFileSync("/tmp/gude-f130/gancho.js","utf8")+"\\n  const b = BORDA / S;\\n  desenharPlataforma"); corpo = instrumentar(arquivo,'],
 ['fatias:r.fatias,','dados:r.dados, hashes:r.quadros.map(q=>q.rgba),fatias:r.fatias,']
])
mudar('pagina-f85.mjs', [['if (porteira) return {fatias:',read('ensaio.js','utf8')+'\n if (porteira) return {dados,fatias:']])
mudar('comparar-imagem.mjs',[['await serie(3,300);','/* Somente diagnóstico. */']])
