// A simulação inteira, sem desenho. Cronometra blocos de 60 passos para
// incluir duas atualizações periódicas das peças próximas em cada bloco.
export async function tempoPasso({nome,defExterna}) {
  if(document.visibilityState!=="visible") throw Error("Janela oculta");
  const {B,F}=window.f46;
  const R=(await import("./rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const quantas=1000, semente=123456789;
  const analise=B.montarPista(defExterna??B.PISTAS_OFICIAIS[nome],{quantas});
  if(!analise.ok) throw Error("Pista inválida");
  const sim=F.criarSimulacao(R,analise.pista,{quantas,semente});
  try {
    if(sim.faltaram || sim.bolinhas.length!==quantas)throw Error("Largada incompleta");
    F.largar(sim);
    const aquecimento=300, passos=60, lotes=[];
    for(let i=0;i<aquecimento;i++)F.passo(sim);
    const inicial=F.assinatura(sim);
    for(let lote=0;lote<10;lote++) {
      const t=performance.now();
      for(let i=0;i<passos;i++)F.passo(sim);
      const ms=(performance.now()-t)/passos;
      if(sim.passos!==aquecimento+(lote+1)*passos || !(ms>0))throw Error("Sequência inválida");
      lotes.push({ms,passo:sim.passos,assinatura:F.assinatura(sim),vivas:sim.bolinhas.filter(b=>b.viva).length});
    }
    return {quantas,semente,aquecimento,passos,inicial,lotes};
  } finally { F.liberar(sim); }
}
