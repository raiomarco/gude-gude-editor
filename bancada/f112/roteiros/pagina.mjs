export async function preparar({nome, externa}) {
  const B = await import('./blocos.js');
  const def = externa ?? B.PISTAS_OFICIAIS[nome];
  const op = {quantas:1000, semente:123456789};
  const {pista, ok, erros} = B.montarPista(def, {quantas:op.quantas});
  const meta = {blocos:pista.blocos.length, paredes:pista.paredes.length, ok, erros:erros.length};
  if (!meta.paredes || !ok) throw Error(JSON.stringify(erros));
  const medir = (fn, n=1) => {
    if (document.visibilityState !== 'visible') throw Error('aba oculta');
    const t = performance.now();
    for (let i=0; i<n; i++) fn();
    return (performance.now()-t)/n;
  };
  const F = await import('./fisica.js');
  const R = (await import('./rapier2d-compat-0.14.0.es.js')).default;
  await R.init();
  let sim;
  window.criar = () => {
    if (sim) F.liberar(sim);
    const ms = medir(()=>sim=F.criarSimulacao(R,pista,op));
    if (sim.faltaram || sim.bolinhas.length!==op.quantas) throw Error('largada incompleta');
    const c=sim.celulas;
    const grade=c.valores ? {blocos:c.blocos.size, mapa:c.blocos instanceof Map, bytes:c.valores.byteLength,
      colunas:c.colunas, linhas:Math.ceil((c.ny+c.dy)/8)} : {bytes:c.zona.byteLength+c.piso.byteLength};
    return {ms, assinatura:F.assinatura(sim), grade};
  };
  window.avancar = () => {
    if (!sim.passos) F.largar(sim);
    const ms = medir(()=>F.passo(sim),60);
    return {ms, passo:sim.passos, vivas:sim.bolinhas.filter(b=>b.viva).length, assinatura:F.assinatura(sim)};
  };
  return meta;
}
