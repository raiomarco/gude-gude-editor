import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PISTAS } from "./gude-catalogo.mjs";
import { carregarMotor, gravarJson, montarECodificar, resumirCorridas, simularCorrida } from "./gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = /^--([^=]+)=(.*)$/.exec(a);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ""), true];
}));

const ids = String(args.pistas || "reviravoltas,suspense,caos").split(",");
const ns = String(args.bolinhas || "200").split(",").map(Number);
const sementes = Number(args.sementes || 1);
const teto = Number(args.teto || 240);
const oficiais = String(args.oficiais || "") === "1" || ids.some((id) => id.startsWith("cima"));

const { blocos } = await carregarMotor();
const saida = { quando: new Date().toISOString(), teto, corridas: [] };

async function pistaDe(id) {
  if (blocos.ehOficial(id)) {
    const analise = blocos.montarPista(blocos.PISTAS_OFICIAIS[id], { quantas: 1000 });
    if (!analise.ok) throw new Error(`${id}: ${analise.erros.map((e) => e.texto).join(" ")}`);
    return { nome: blocos.PISTAS_OFICIAIS[id].nome, pista: analise.pista };
  }
  const r = await montarECodificar(PISTAS[id]);
  if (!r.ok) throw new Error(`${id} inválida`);
  return { nome: PISTAS[id].nome, pista: r.analise.pista };
}

for (const id of ids) {
  const { nome, pista } = await pistaDe(id);
  for (const n of ns) {
    const lista = [];
    for (let s = 1; s <= sementes; s++) {
      const t0 = Date.now();
      const r = await simularCorrida(pista, { quantas: n, semente: 1000 + s, tetoSegundos: teto });
      r.ms = Date.now() - t0;
      r.id = id;
      lista.push(r);
      saida.corridas.push(r);
      console.log(JSON.stringify({
        id, nome, n, semente: r.semente, chegaram: r.chegaram, cairam: r.cairam,
        presas: r.presas.length, t1: r.tempoVencedora, tN: r.tempoUltima,
        trocas: r.trocasDeLider, ms: r.ms,
      }));
    }
    const resumo = resumirCorridas(lista);
    console.log(JSON.stringify({ resumo: id, n, ...resumo }));
  }
}

const dest = args.saida || join(AQUI, "dados", oficiais ? "medida-parcial.json" : "simulacao-parcial.json");
gravarJson(dest, saida);
