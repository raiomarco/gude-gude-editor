import fs from "node:fs";
import assert from "node:assert/strict";
const arqs = process.argv.slice(2);
const ler = arq => fs.readFileSync(arq, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
const mediana = nums => {
  const ordem = nums.toSorted((a, b) => a - b), meio = Math.floor(ordem.length / 2);
  return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
};
for (const arquivo of arqs) {
  if (!fs.existsSync(arquivo)) continue;
  const tomadas = ler(arquivo);
  const cenarios = new Map();
  const separar = (caso, par) => {
    if (!cenarios.has(caso)) cenarios.set(caso, new Map());
    const pares = cenarios.get(caso);
    if (!pares.has(par)) pares.set(par, new Map());
    return pares.get(par);
  };
  for (const t of tomadas) {
    if (t.tomadas) {
      assert.equal(new Set(t.tomadas.map(q => q.assinatura)).size, 1);
      const par = separar(t.pista, t.par);
      for (const q of t.tomadas) par.set(q.nome === "finalista" ? "candidata" : q.nome, q);
    } else if (t.tipo === "tomada") separar(t.perfil + ":" + t.caso.nome, t.par).set(t.id, t);
  }
  const custos = arquivo.includes("ganho-node") ? ["media", "cpu", "p50", "p95"] : ["fps", "p95"];
  for (const [caso, pares] of cenarios) for (const metrica of custos) {
    const direcao = metrica === "fps" ? 1 : -1;
    const deltas = [], ruidos = [];
    const amostras = [];
    for (const [par, rodada] of pares) {
      if (rodada.size !== 3) continue;
      const [a, b, aa] = ["base", "candidata", "aa"].map(id => rodada.get(id)[metrica]);
      const controle = (a + aa) / 2;
      const delta = direcao * 100 * (b - controle) / controle;
      const ruido = 100 * Math.abs(aa - a) / controle;
      amostras.push({ par, a, b, aa, controle, delta, ruido });
      deltas.push(delta);
      ruidos.push(ruido);
    }
    if (!amostras.length) continue;
    const delta = mediana(deltas), ruido = mediana(ruidos);
    console.log(JSON.stringify({ caso, metrica, pares: amostras.length,
      controle: mediana(amostras.map(t => t.controle)), candidata: mediana(amostras.map(t => t.b)),
      delta, ruido, estado: delta > ruido ? "ganho" : delta < -ruido ? "piora" : "dentro do A/A", amostras }));
  }
}
