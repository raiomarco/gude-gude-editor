async function isolar(browser, caso) {
  const hist = JSON.parse(readFileSync(process.env.DIAG_HIST, "utf8"));
  const { indice, alvo } = hist;
  const total = Number(process.env.R6C2_TOMADAS);
  const lote = Number(process.env.R6C2_LOTE);
  const grupo = process.env.DIAG_GRUPO;
  const ids = process.env.R6C2_LADOS.split(",");
  assert.deepEqual(caso, hist.caso);
  assert.equal(hist.perfilF73, "a-w"+process.env.F93_WORKER+"-"+process.env.F93_CUSTO);
  assert(Number.isInteger(total) && total > 0 && total <= 300);
  assert(Number.isInteger(lote) && lote >= 1 && lote <= 4);
  assert(ids.every(id => ["v27","candidata"].includes(id)));
  const vista = ({cam,w,h}) => ({cam,w,h});
  const padrao = await emPagina(browser, "v27", caso, null, true);
  emitir({tipo:"referencia-local", grupo, caso, indice, alvo, padrao, lote, total, ids, tratamento});
  const busca = indice === 0 ? {alvoAbertura:alvo} : {limite:1, alvos:[[1,alvo]]};
  for (let n=0; n<total; n+=lote) {
    const ordem = n/lote % 2 ? [...ids].reverse() : ids;
    for (const id of ordem) {
      const execucoes = Array.from({length:Math.min(lote,total-n)}, () =>
        emPagina(browser,id,caso,provar,false,busca));
      const resultados = await Promise.allSettled(execucoes);
      for (const [i, resultado] of resultados.entries()) {
        if (resultado.status !== "fulfilled") throw resultado.reason;
        const t = resultado.value;
        const hashes = [t.abertura,...t.quadros.map(q => q.rgba)];
        const atingiu = hashes[indice] === alvo;
        assert.equal(t.quadros.length, atingiu ? hist.estados.length : indice);
        assert.deepEqual(vista(t.config.abertura), vista(padrao));
        assert.deepEqual(t.quadros.map(({rgba,...q}) => q),hist.estados.slice(0,t.quadros.length));
        assert.deepEqual(t.cortes, atingiu ? hist.cortes : []);
        emitir({tipo:"busca", grupo, caso, id, ordem:n+i+1, tratamento, sha:copias[id], hashes, atingiu,
          vista:vista(t.config.abertura), estadosConferidos:t.quadros.length, cortes:t.cortes,
          carga:loadavg()[0], primeiroDesenho:t.primeiroDesenho});
      }
    }
  }
}
