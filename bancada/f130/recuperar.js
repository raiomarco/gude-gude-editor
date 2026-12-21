// Sonda limitada a esta máscara e este backend. A leitura é feita em uma
// cópia para manter o contexto da máscara acelerado.
if(T.e===516&&T.f===4&&window.verificar){
 const c=document.createElement("canvas")
 c.width=c.height=520
 const aux=c.getContext("2d",{willReadFrequently:true})
 function suspeita(){
  aux.clearRect(0,0,520,520)
  aux.drawImage(m.canvas,0,0)
  const a=aux.getImageData(0,0,520,520).data
  const niveis=new Set([0,32,64,96,127,159,191,223,255])
  let n=0
  for(let p=3;p<a.length;p+=4)if(!niveis.has(a[p]))n++
  return n
 }
 const antes=suspeita()
 if(antes){
  m.resetTransform()
  m.clearRect(0,0,520,520)
  m.setTransform(T)
  window.recuperando=true
  try{encherPiso(m,pisos,"#000")}finally{window.recuperando=false}
 }
 window.diagnostico=[antes,antes?suspeita():0]
}
