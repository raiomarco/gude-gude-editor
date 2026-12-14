import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
const t = process.argv[2];
const { defs, B } = await import(t + "/comum.mjs");
const lados = ["base", "base", "pr", "pr", "codificar"];
const mods = await Promise.all(lados.map((nome, i) => import(t + "/" + nome + "/codigo.js?" + i)));
const soltas = Array.from({length: 200}, (_, i) =>
  B.blocoNovo(i === 0 ? "comeco" : i === 199 ? "final" : "reta", i + 1, i % 20 * 1400 - 14000, Math.floor(i / 20) * 1400, 0));
const casos = { ligacao: defs.ligacao, soltas: {nome: "Soltas", tema: "classico", blocos: soltas},
  cima3: defs.cima3, funis: defs.funis, "tudo-caro": defs["tudo-caro"] };
for (const [nome, pista] of Object.entries(casos)) {
  const def = {...pista, jogo: "2.96"};
  const gerar = m => m.codificar(def, "Bancada");
  const esperado = gerar(mods[0]);
  const n = nome === "ligacao" ? 1 : nome === "cima3" ? 12 : 3;
  for (let rodada = -2; rodada < 10; rodada++) {
    const ordem = [0,1,2,3,4].map(i => (i + rodada + 5) % 5);
    if (rodada % 2) ordem.reverse();
    const ms = [];
    for (const i of ordem) {
      const inicio = performance.now();
      const codigos = Array.from({length: n}, () => gerar(mods[i]));
      ms[i] = (performance.now() - inicio) / n;
      for (const c of codigos) assert(Buffer.from(c).equals(Buffer.from(esperado)));
    }
    console.log(JSON.stringify({nome, blocos: def.blocos.length, ligacoes: def.blocos.filter(b => b.tipo === "ligacao").length,
      rodada, n, ordem, ms, bytes: Buffer.byteLength(esperado)}));
  }
}
