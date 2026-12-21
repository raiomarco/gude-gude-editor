if(window.instrumentarMascara&&g.canvas===camadaDoChao && g.getTransform().e===516 && g.getTransform().f===4){
 const c=document.createElement("canvas")
 c.width=c.height=520
 const ctx=c.getContext("2d")
 if(window.meio&&!window.recuperando)ctx.drawImage(g.canvas,0,0)
 window.controle=c
 window.geometria=pisos
}
