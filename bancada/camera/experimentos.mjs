// Experimentos de bancada sobre o agendamento da v2.0. Nenhum entra na candidata.
export function alterarAgendamento(fonte, experimento) {
  if (!experimento) return fonte;
  const inicio = fonte.indexOf("function desenharLadrilhos(");
  const fim = fonte.indexOf("\n  d.novosDoQuadro = novos;", inicio);
  if (inicio < 0 || fim < 0) throw new Error("Agendamento da v2.0 ausente");
  let parte = fonte.slice(inicio, fim);
  function trocar(antes, depois) {
    if (!parte.includes(antes)) throw new Error("Ponto do experimento ausente: " + antes);
    parte = parte.replace(antes, depois);
  }
  if (experimento === "tempo") {
    const anterior = "if (d.inicioDoQuadro !== undefined && agora - d.inicioDoQuadro > TEMPO_DOS_LADRILHOS) novos = 0;";
    trocar(anterior, `novos = Infinity;
  const temTempo = () => performance.now() - (d.inicioDoQuadro ?? agora) < TEMPO_DOS_LADRILHOS;`);
    parte = parte.replaceAll("novos > 0", "temTempo()");
  } else if (experimento === "direcao") {
    trocar("const [i1, i2, j1, j2] = faixa(k)", `const x = (vis.x1 + vis.x2) / 2, y = (vis.y1 + vis.y2) / 2;
  const dx = x - (d.xDaJanelaAnterior ?? x), dy = y - (d.yDaJanelaAnterior ?? y);
  d.xDaJanelaAnterior = x; d.yDaJanelaAnterior = y;
  const [i1, i2, j1, j2] = faixa(k)`);
    trocar(`for (let i = r1; i <= r2 && novos > 0; i++) for (let j = s1; j <= s2 && novos > 0; j++) {
      if (i >= i1 && i <= i2 && j >= j1 && j <= j2) continue;
      const t = ladrilho(d, k, i, j, dpr, false);`, `const vizinhos = [];
    for (let i = r1; i <= r2; i++) for (let j = s1; j <= s2; j++) {
      if (i >= i1 && i <= i2 && j >= j1 && j <= j2) continue;
      vizinhos.push([i, j]);
    }
    vizinhos.sort(([i, j], [a, b]) => (a - i) * dx + (b - j) * dy);
    for (const [i, j] of vizinhos) {
      if (novos <= 0 || performance.now() - (d.inicioDoQuadro ?? agora) >= TEMPO_DOS_LADRILHOS) break;
      const t = ladrilho(d, k, i, j, dpr, false);`);
  } else throw new Error("Experimento desconhecido: " + experimento);
  return fonte.slice(0, inicio) + parte + fonte.slice(fim);
}

export function marcarSelecao(fonte) {
  const inicio = fonte.indexOf("function desenharPlataforma(");
  const fim = fonte.indexOf("  // A lateral da plataforma", inicio);
  const parte = fonte.slice(inicio, fim);
  const marca = "  const fica =";
  if (inicio < 0 || fim < 0 || !parte.includes(marca)) throw new Error("Seleção de peças ausente");
  return fonte.slice(0, inicio) + parte.replace(marca, "  const iniciouSelecao = performance.now();\n" + marca)
    + "  if (janela) window.selecoesDaBancada.push(performance.now() - iniciouSelecao);\n" + fonte.slice(fim);
}
