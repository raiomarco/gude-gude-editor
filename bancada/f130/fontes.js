const dados={}
if(porteira){
 const d=teste.desenho
 const ler=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data
 const ref=ler(d.ladrilhos.get("-8|-1|0").canvas)
 dados.real=await hash(ref.buffer)
 dados.serie=[]
 for(const op of ['normal','normal','nova','rampa','chao','pontas','todas','normal','sombra','textura','normal']){
  window.op=op
  window.lista=[]
  const c=repintar(), a=ler(c)
  let n=0,max=0
  for(let j=0;j<a.length;j+=4){
   const delta=Math.max(...[0,1,2,3].map(k=>Math.abs(a[j+k]-ref[j+k])))
   if(delta)n++;max=Math.max(max,delta)
  }
  dados.serie.push([op,await hash(a.buffer),n,max,...await Promise.all(fontes().map(async f=>f&&hash(ler(f).buffer)))])
  if(!dados.lista)dados.lista=lista
  c.width=0
 }
}
