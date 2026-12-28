import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PISTAS } from "./gude-catalogo.mjs";
import { carregarMotor, gravarJson, montarECodificar, resumirCorridas, simularCorrida } from "../gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = /^--([^=]+)=(.*)$/.exec(a);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ""), true];
}));

const ids = String(args.pistas || "serpente,fliperama,ultima").split(",");
const ns = String(args.bolinhas || "200").split(",").map(Number);
const sementes = Number(args.sementes || 1);
const teto = Number(args.teto || 240);

await carregarMotor();
const saida = { quando: new Date().toISOString(), teto, corridas: [] };

for (const id of ids) {
  const r = await montarECodificar(PISTAS[id]);
  if (!r.ok) throw new Error(`${id} inválida`);
  for (const n of ns) {
    const lista = [];
    for (let s = 1; s <= sementes; s++) {
      const t0 = Date.now();
      const corrida = await simularCorrida(r.analise.pista, { quantas: n, semente: 1000 + s, tetoSegundos: teto });
      corrida.ms = Date.now() - t0;
      corrida.id = id;
      lista.push(corrida);
      saida.corridas.push(corrida);
      console.log(JSON.stringify({
        id, n, semente: corrida.semente, chegaram: corrida.chegaram, cairam: corrida.cairam,
        presas: corrida.presas.length, t1: corrida.tempoVencedora, tN: corrida.tempoUltima,
        trocas: corrida.trocasDeLider, ms: corrida.ms,
      }));
    }
    console.log(JSON.stringify({ resumo: id, n, ...resumirCorridas(lista) }));
  }
}

gravarJson(args.saida || join(AQUI, "dados", "simulacao-parcial.json"), saida);
