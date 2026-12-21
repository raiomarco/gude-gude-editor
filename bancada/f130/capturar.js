const dados={}
if(porteira){
 const d=teste.desenho
 const ler=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data
 async function salvar(c){
  const a=ler(c), h=await hash(a.buffer)
  const bytes=new Blob([a]).stream().pipeThrough(new CompressionStream('gzip'))
  await window.salvar(h,new Uint8Array(await new Response(bytes).arrayBuffer()).toBase64())
  return h
 }
 dados.real=await salvar(d.ladrilhos.get("-8|-1|0").canvas)
 dados.diagnostico=window.diagnostico
 dados.meio=window.meio;dados.pisos=window.geometria?.length
 if(window.meio&&window.geometria)await window.salvar("pisos",new Uint8Array(await new Response(new Blob([JSON.stringify(geometria)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()).toBase64())
 dados.outras={}
 for(const [nome,t] of d.ladrilhos)dados.outras[nome]=await hash(ler(t.canvas).buffer)
 dados.fontes=await Promise.all(guardadas.map(salvar))
 dados.repetir=await salvar(repintar())
 dados.novas=await Promise.all(guardadas.map(salvar))
}
