export async function preparar({nome, externa, grande, motor, lados}) {
  const B = await import('./blocos.js');
  const def = externa ?? (nome === 'grande' ? eval('('+grande+')')(B)[0] : B.PISTAS_OFICIAIS[nome]);
  const op = {quantas:1000, semente:123456789};
  const campo = B.TAMANHO_DO_CAMPO;
  const {pista, ok, erros} = B.montarPista(def, {quantas:op.quantas});
  const meta = {blocos:pista.blocos.length, paredes:pista.paredes.length, ok, erros:erros.length};
  if (!meta.paredes || (!ok && nome !== 'grande')) throw Error(JSON.stringify(erros));
  const medir = (fn, n=1) => {
    if (document.visibilityState !== 'visible') throw Error('aba oculta');
    const t = performance.now();
    for (let i=0; i<n; i++) fn();
    return (performance.now()-t)/n;
  };
  if (!motor) {
    const n = nome === 'bumper-e-caixa' ? 12 : 1;
    let resultado, resposta;
    const rapido = () => resultado = B.montarPista(def,{campo, lados:false, encontros:false});
    const completo = () => resultado = B.montarPista(def,{campo});
    // A cópia com o gancho só é usada para cronometrar a função interna.
    let decidir;
    if (lados) {
      window.capturar = (fn, ...args) => decidir = () => resposta = fn(...args);
      (await import('./sonda.js')).montarPista(def,{campo, lados:false});
      delete window.capturar;
    }
    window.editor = () => {
      const dados = {n, completo:medir(completo,n)};
      const ref = resultado.pista.ladoDasParedes;
      dados.estado = [resultado.erros.length,resultado.ligacoes.length,ref.length,
        ref.reduce((h,v)=>(Math.imul(h,31)+v)|0,0)];
      if (decidir) {
        dados.lados = medir(decidir,n);
        if (String(resposta)!==String(ref)) throw Error('sonda divergente');
      }
      dados.rapido = medir(rapido,n);
      dados.estado.push(resultado.erros.length,resultado.ligacoes.length,resultado.pista.paredes.length);
      return dados;
    };
  } else {
    const F = await import('./fisica.js');
    const R = (await import('./rapier2d-compat-0.14.0.es.js')).default;
    await R.init();
    let sim;
    window.criar = () => {
      if (sim) F.liberar(sim);
      const ms = medir(()=>sim=F.criarSimulacao(R,pista,op));
      if (sim.faltaram || sim.bolinhas.length!==op.quantas) throw Error('largada incompleta');
      return {ms, assinatura:F.assinatura(sim)};
    };
    window.avancar = () => {
      if (!sim.passos) F.largar(sim);
      const ms = medir(()=>F.passo(sim),60);
      return {ms, passo:sim.passos, vivas:sim.bolinhas.filter(b=>b.viva).length, assinatura:F.assinatura(sim)};
    };
  }
  return meta;
}
