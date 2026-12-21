const dados={}
if(porteira){
 const d=teste.desenho
 const ler=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data
 const ref=ler(d.ladrilhos.get("-8|-1|0").canvas)
 dados.real=await hash(ref.buffer)
 dados.serie=[]
 const lote=window.lote
 window.foto=true
 for(const i of [0,1,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,710,711,768,769,770,826,827,0]){
  window.pausa=i
  const c=repintar(), a=ler(c)
  let n=0,max=0,x1=520,y1=520,x2=0,y2=0
  for(let j=0;j<a.length;j+=4){
   const delta=Math.max(...[0,1,2,3].map(k=>Math.abs(a[j+k]-ref[j+k])))
   if(!delta)continue
   n++;max=Math.max(max,delta)
   const x=j/4%520,y=Math.floor(j/2080)
   x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)
  }
  dados.serie.push([i,await hash(a.buffer),n,max,x1,y1,x2,y2])
  c.width=0
 }
}
