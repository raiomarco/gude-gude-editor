if(k===-8&&i===-1&&j===0){
 window.repintar=()=>pintarLadrilho(d,k,i,j,dpr).canvas
 let n=0
 for(const method of ['fill','stroke','drawImage','fillRect','clip']){
  const orig=g[method]
  g[method]=function(...args){
   ++n
   if(window.lista && n<=5000)lista.push([n,method,String(g[method==='stroke'?'strokeStyle':'fillStyle']),args.map(a=>a.width?[a.width,a.height]:String(a)),g.imageSmoothingQuality])
   orig.apply(g,args)
   if(n===45&&window.reter){window.guardadas=[camadaDaRampa,camadaDoChao,camadaDasPontas];camadaDaRampa=camadaDoChao=camadaDasPontas=null}
   if(window.pausa===n){
    if(window.foto){const f=document.createElement("canvas");f.width=f.height=520;f.getContext("2d").drawImage(c,0,0);window.ultima=f}
    else g.getImageData(0,0,1,1)
   }
  }
 }
}
if(k===-8&&i===-1&&j===0&&window.op){
 function criar(cpu,w=520,h=520){
  const c=document.createElement("canvas")
  c.width=w;c.height=h
  if(cpu)c.getContext("2d",{willReadFrequently:true})
  return c
 }
 camadaDaRampa=criar(op==='rampa'||op==='todas')
 camadaDoChao=criar(op==='chao'||op==='todas')
 camadaDasPontas=criar(op==='pontas'||op==='todas')
 window.fontes=()=>[camadaDaRampa,camadaDoChao,camadaDasPontas]
 if(op==='sombra'||op==='textura'){
  const src=op==='sombra'?d.sombrasDoPiso.canvas:d.texturaDoChao
  const f=criar(true,src.width,src.height)
  f.getContext("2d").drawImage(src,0,0)
  if(op==='sombra')d.sombrasDoPiso.canvas=f
  else d.texturaDoChao=f
 }
}
