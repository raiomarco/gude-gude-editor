// Origem em (2088,6, 178,5). A altura da caixa da F121 dá 512 / 2^-6.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
function editar(nome,pares){
 let s=read('visual/orig/'+nome,'utf8')
 for(const [a,b] of pares){
  if(!s.includes(a))throw Error(a)
  s=s.replace(a,()=>b)
 }
 write('visual/f/'+nome,s)
}
function inserir(corpo){
 const dividir=`if(window.alvo){
   const c=document.createElement("canvas")
   c.width=c.height=520
   c.getContext("2d").drawImage(g.canvas,0,0)
   window.copia=c
 }`
 return corpo.toString()
  .replace('  const b = BORDA / S;\n  desenharPlataforma','  window.alvo=k===-6&&i===0&&j===0;\n$&')
  .replace('  return { canvas: c, S, W, i, j };','  window.alvo=false;\n$&')
  .replace('g.fillStyle = cor; g.fill();', '$& if(window.op==="mascara"&&g.canvas===camadaDoChao)'+dividir)
  .replace('if (!pula.has("topo")) desenharTopoDasParedes', 'if(window.op==="topo")'+dividir.replace('g.canvas','ctx.canvas')+'\n  $&')
  .replace('caminhoDasParedes(ctx, paredes, tx - 0.6, ty - 0.6); ctx.stroke();','if(window.op==="fio")'+dividir.replace('g.canvas','ctx.canvas')+'\n  $&')
}
editar('provar.mjs',[
 ['async function emPagina(', 'let ordem=0;async function emPagina('],
 ['await instalar(pagina);',`await instalar(pagina);await context.addInitScript(op=>window.op=op,['controle','mascara','topo','controle','fio','mascara'][ordem++%6]);`],
 ['corpo = instrumentar(arquivo,', 'if(arquivo==="desenho.js")corpo=('+inserir.toString()+')(corpo);corpo = instrumentar(arquivo,'],
 ['fatias:r.fatias,','diagnostico:r.diagnostico,hashes:r.quadros.map(q=>q.rgba),fatias:r.fatias,']
])
editar('pagina-f85.mjs',[['if (porteira) return {fatias:',`const diagnostico={op:window.op,copiou:!!window.copia,ladrilhos:{}}
 for(const [k,t] of teste.desenho.ladrilhos){
  const c=t.canvas
  diagnostico.ladrilhos[k]=await hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)
 }
 if (porteira) return {diagnostico,fatias:`]])
const s=read('visual/orig/comparar-imagem.mjs','utf8')
write('visual/f/comparar-imagem.mjs',s.slice(0,s.indexOf('  novaCena();'))+`
 let ref
 for(let i=0;i<2;i++){
  novaCena()
  const grupo=await Promise.all(Array.from({length:3},()=>tomar("base")))
  finalizarTrio()
  for(const q of grupo){
   const estado=JSON.stringify(q.map(x=>x.estado))
   ref??=estado
   assert.equal(estado,ref)
   emitir({tipo:"controle",estadoSHA256:createHash('sha256').update(estado).digest('hex'),hashes:q.map(x=>x.hash)})
  }
 }
}
`)
