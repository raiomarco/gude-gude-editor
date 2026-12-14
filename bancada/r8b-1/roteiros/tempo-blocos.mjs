export function tempoBlocos({nome,defExterna,pistas}) {
  if(document.visibilityState!=="visible")throw Error("Janela oculta");
  const B=window.f46.B;
  const def=defExterna??(nome==="ligacao"?eval("("+pistas+")")(B)[0]:B.PISTAS_OFICIAIS[nome]);
  let medir;
  window.guardar=(fn,...args)=>{medir=()=>fn(...args).length};
  const base=B.montarPista(def,{lados:false});
  delete window.guardar;
  const n=base.pista.paredes.length;
  if(!medir||n===0)throw Error("Sem paredes");
  const rapido=()=>B.montarPista(def,{encontros:false,lados:false}).pista.blocos.length;
  const completo=()=>B.montarPista(def).pista.ladoDasParedes.length;
  const serie=(f,total)=>{
    const dados=[];
    for(let i=0;i<5;i++) {
      const ini=performance.now();
      let soma=0;
      for(let j=0;j<total;j++)soma+=f();
      dados.push({ms:(performance.now()-ini)/total,soma:soma/total});
    }
    return dados;
  };
  return {n,rapido:serie(rapido,3),lados:serie(medir,n>1000?1:5),completo:serie(completo,1)};
}
