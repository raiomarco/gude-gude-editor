// A fita injeta a ação de corte sobre o A4. O produto continua usando
// seu protocolo normal para abrir, avançar, largar e tratar prazos.
import assert from "node:assert/strict";

function trocar(fonte, antes, depois) {
  assert(fonte.includes(antes), antes);
  return fonte.replace(antes, depois);
}

export function habilitarCortes(arquivo, fonte) {
  if (arquivo === "teste-no-worker.js") {
    fonte = trocar(fonte, '"mortes", "choques"', '"mortes", "choques", "saltos", "toquesNoPino"');
    fonte = trocar(fonte, '  if (m.acao === "pronto") {', `  if (m.blocosCaidos) {
    sim.blocosCaidos = m.blocosCaidos;
    for (const k of ["rotores", "caixas", "bumpers", "botoes", "portas"]) {
      sim[k].forEach((p, i) => { p.caiu = m.pecasCaidas[k][i]; });
    }
  }
  if (m.acao === "pronto") {`);
    fonte = trocar(fonte, '    esperarAcao() {', `    derrubarBlocos(ids) {
      return pedirAcao("corte", [...ids]);
    },
    esperarAcao() {`);
    fonte = trocar(fonte, 'return pedirLargada();', 'return pedirAcao("largar");');
    fonte = trocar(fonte, 'function pedirLargada()', 'function pedirAcao(acao, ids)');
    fonte = trocar(fonte, 'worker.postMessage({ acao: "largar", rodada, revisao: ++revisao });',
      'worker.postMessage({ acao, ids, passo: sim.passos, rodada, revisao: ++revisao, enviados: Object.fromEntries(LISTAS.map(k => [k, sim[k].length])) });');
    return fonte;
  }
  if (arquivo !== "teste-worker.js") return fonte;
  fonte = trocar(fonte, 'criarSimulacao, DURACAO', 'criarSimulacao, derrubarBlocos, DURACAO');
  fonte = trocar(fonte, 'pedido, revisao;', 'pedido, revisao, acoes;');
  fonte = trocar(fonte, 'mortes: 0, choques: 0', 'mortes: 0, choques: 0, saltos: 0, toquesNoPino: 0');
  fonte = trocar(fonte, 'function retrato(acao, enviarGrade = false)', 'function retrato(acao, enviarGrade = false, corte = false)');
  fonte = trocar(fonte, '    ...(enviarGrade &&', `    ...(corte && {
      blocosCaidos: sim.blocosCaidos,
      pecasCaidas: Object.fromEntries(["rotores", "caixas", "bumpers", "botoes", "portas"].map(k => [k, sim[k].map(p => !!p.caiu)])),
    }),
    ...(enviarGrade &&`);
  fonte = trocar(fonte, 'self.onmessage =', `function aplicarAcao(m) {
  if (m.acao === "largar") {
    largar(sim);
    if (pedido.opcoes.r6Velocidade) sim.bolinhas[0].corpo.setLinvel(pedido.opcoes.r6Velocidade, true);
  } else derrubarBlocos(sim, new Set(m.ids));
}

// Recria o Rapier na mesma ordem, incluindo cada parte das paredes.
// Os marcos da fita guardam o passo e a ação, sem depender de handles.
function voltarAoPasso(alvo) {
  const rapier = sim.RAPIER;
  liberar(sim);
  sim = criarSimulacao(rapier, pista, pedido.opcoes);
  let i = 0;
  for (let k = 0; k <= alvo; k++) {
    while (acoes[i]?.passo === k) aplicarAcao(acoes[i++]);
    if (k < alvo) passo(sim);
  }
}

self.onmessage =`);
  fonte = trocar(fonte, '      revisao = 0;', '      revisao = 0;\n      acoes = [];');
  return trocar(fonte, `    } else if (m.acao === "largar" && sim) {
      revisao = m.revisao;
      largar(sim);
      retrato("acao");`, `    } else if ((m.acao === "largar" || m.acao === "corte") && sim) {
      const recuou = sim.passos > m.passo;
      if (recuou) voltarAoPasso(m.passo);
      revisao = m.revisao;
      acoes.push(m);
      aplicarAcao(m);
      Object.assign(enviados, m.enviados);
      const cortou = m.acao === "corte";
      retrato("acao", cortou || recuou, cortou || recuou);`);
}
