// Hipótese da bancada sobre corrida.js, que fica no jogo fechado. A API
// pública da v2.0 mantém o Final e usa segundos de simulação para os fades.
const DURACAO = 60;
const AVISO = 1;

export function agendar(analise, B, passo, janela) {
  const { pista, ligacoes } = analise, porId = new Map(pista.blocos.map((b) => [b.id, b]));
  const ordem = [], vistos = new Set(), saidas = new Map();
  for (const [a, b, i] of ligacoes) {
    if (!saidas.has(a)) saidas.set(a, []);
    saidas.get(a).push([i, b]);
  }
  for (const lista of saidas.values()) lista.sort(([a], [b]) => a - b);
  const juntar = (b) => {
    if (!b || vistos.has(b.id) || B.BLOCOS[b.tipo].final) return;
    vistos.add(b.id); ordem.push(b);
  };
  juntar(pista.blocos.find((b) => B.ehComeco(b.tipo)));
  for (let i = 0; i < ordem.length; i++) {
    for (const [, id] of saidas.get(ordem[i].id) || []) juntar(porId.get(id));
  }
  for (const b of pista.blocos) juntar(b);
  const duracao = Math.round(DURACAO / passo);
  const cortes = ordem.map((b, i) => {
    const fim = janela ? janela.primeiraQueda + i * janela.intervalo : Math.round(((i + 1) * duracao) / ordem.length);
    return { id: b.id, fim, inicio: Math.max(0, fim - Math.round(AVISO / passo)), foco: b.caminho.at(-1) || b.fim.p };
  });
  const hora = new Map(), caidos = new Set();
  let proximo = 0;
  return {
    total: cortes.at(-1)?.fim ?? 0, cortes, caidos,
    foco: () => cortes[Math.min(proximo, cortes.length - 1)].foco,
    avancar(sim, F, decorrido, ligada) {
      if (decorrido !== cortes[proximo]?.fim) return false;
      const { id } = cortes[proximo++];
      if (ligada) {
        F.derrubarBlocos(sim, new Set([id]));
        caidos.add(id);
        hora.set(id, sim.passos * passo);
      }
      return true;
    },
    quadro(sim, decorrido) {
      const tremendo = [];
      for (let i = proximo; cortes[i]?.inicio <= decorrido; i++) {
        const { id, inicio, fim } = cortes[i];
        tremendo.push({ id, forca: (decorrido - inicio) / (fim - inicio), h: i * 0.618 });
      }
      return { tremendo, caidos, hora, agora: sim.passos * passo };
    },
  };
}
