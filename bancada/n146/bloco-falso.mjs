// Bloco do ensaio do madrugada.mjs: grava rodadas inventadas, sem Chrome. uso: node bloco-falso.mjs <saida.jsonl> <cenário> <célula em JSON>
import { appendFileSync } from "node:fs";
import { ordem } from "./contas.mjs";
let vez = 0;
export function inventar(c, { efeito = 2, invalidas = false } = {}) {
  vez++; const evento = ["reta", "turbo_solto", "canhao"].map((x) => x + ": evento (ms)"), quadro = ["girar", "desfazer", "refazer", "tema"].map((x) => x + ": até o quadro (ms)"), l = [];
  for (const id of c.ids || [c.id]) for (let r = 1; r <= c.rodadas; r++) ordem(r).forEach((lado, i) => l.push({ celula: id, rodada: r, tentativa: `${process.pid}-${vez}`, lado, valida: !(invalidas && i === 3), estados: ["x"], regime: {},
    res: Object.fromEntries((id.startsWith("F145") ? ["setas, quente (ms)"] : id.startsWith("F146") ? evento : quadro).map((m) => [m, 20 + [0, 0.3, 0.1, 0.2][i] - (lado === "C" ? efeito : 0)])) }));
  return l;
}
export const efeitoDe = (c, cenario) => (c.controle === "igual" ? (cenario === "reprovado" ? 5 : 0) : c.controle === "atraso" ? (cenario === "cego" ? 0 : -5) : 2);
if (process.argv[1]?.endsWith("bloco-falso.mjs")) {
  const [, , saida, cenario, json] = process.argv, c = JSON.parse(json);
  if (["prazo", "morte"].includes(cenario) && c.frente) await new Promise((ok) => setTimeout(ok, 600000));   // (um Chrome que não acaba)
  if (cenario === "erro" && c.frente === "F147") { console.log("ESTADO DIFERENTE entre V e C"); process.exit(2); }
  appendFileSync(saida, inventar(c, { efeito: efeitoDe(c, cenario) }).map((x) => JSON.stringify(x) + "\n").join("")); console.log("inventado");
}
