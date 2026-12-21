// Sem intervenção em desenho.js. O início da avaliação da porteira pode
// esperar um pouco mais numa página que noutra, mantendo o relógio da fita.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
function editar(nome,pares){
 let s=read('visual/orig/'+nome,'utf8')
 for(const [a,b] of pares){
  if(!s.includes(a))throw Error(a)
  s=s.replace(a,()=>b)
 }
 write('visual/f/'+nome,s)
}
editar('pagina-f85.mjs',[['if (porteira) return {fatias:',`if (porteira) {
    const camadas={}
    for(const [k,t] of teste.desenho.ladrilhos){
      const c=t.canvas
      camadas[k]=await hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)
    }
    return {camadas,quadros,cortes,abertura:f69.rgbaAbertura,cameraAbertura:f69.cameraAbertura,camerasPintadas}
  }
  if (porteira) return {fatias:`]])
editar('provar.mjs',[
 ['const canvas = info.', 'emitir({tipo:"gpu",feature:info.featureStatus,aux:info.auxAttributes,devices:info.devices});const canvas = info.'],
 ['const r = await pagina.evaluate(medir,',`if(caso.espera)await new Promise(ok=>setTimeout(ok,caso.espera))
    const r = await pagina.evaluate(medir,`],
 ['const r = await emPagina(browser, id, {...caso,porteira}, provar);',`const n=indice++
      const espera=[0,0,0,0,8,16,25,0,50,100,50,0,0,150,300][n%15]
      const r=await emPagina(browser,id,{...caso,porteira,espera},provar)
      emitir({tipo:"base",n,espera,camadas:r.camadas,hashes:[r.abertura,...r.quadros.map(q=>q.rgba)]})`],
 ['async function prova(browser, caso)', 'let indice=0;async function prova(browser, caso)']
])
const original=read('visual/orig/comparar-imagem.mjs','utf8')
write('visual/f/comparar-imagem.mjs',original.slice(0,original.indexOf('  novaCena();'))+`
 let ref
 for(let i=0;i<Number(process.env.N);i+=3){
  while((await import('node:os')).loadavg()[0]>60)await new Promise(ok=>setTimeout(ok,30000))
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
