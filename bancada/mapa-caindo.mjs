// F10, física sem tela. Uso: taskset -c 19 node bancada/mapa-caindo.mjs
// Uma linha JSON por execução. A/B alterna quem roda primeiro a cada par.
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import * as F from "../fisica.js";
import * as blocos from "../blocos.js";
import RAPIER from "../rapier2d-compat-0.14.0.es.js";
import { montarPistaDaBancada, SEMENTE } from "./pista.mjs";

const DURACOES = { rapido: 15, minuto: 60, devagar: 120 };
export const VERSOES = ["ingenua", "otimizada"];
export const AQUECIMENTO = 30;
export const CASOS = ["cima4", "cima1"].flatMap((pista) => [0, 200, 1000].flatMap((bolinhas) =>
  Object.keys(DURACOES).map((ritmo) => ({ pista, bolinhas, ritmo }))));

export function resumir(ms, picos) {
  const ordenados = [...ms].sort((a, b) => a - b);
  const p = (q) => ordenados[Math.max(0, Math.ceil(q * ordenados.length) - 1)];
  return { n: ms.length, media: ms.reduce((a, b) => a + b, 0) / ms.length, p50: p(0.5), p95: p(0.95), p99: p(0.99), max: ordenados.at(-1),
    acima_16_7: ms.filter((t) => t > 16.7).length, max_corte: Math.max(...picos) };
}

function medir(caso, versao, repeticao, quantosCortes) {
  const pista = montarPistaDaBancada(blocos, caso.pista), duracao = DURACOES[caso.ritmo];
  const sim = F.criarSimulacao(RAPIER, pista, { quantas: caso.bolinhas, semente: SEMENTE, mapaCaindo: { versao, duracao } });
  if (sim.faltaram) throw new Error(`Faltaram ${sim.faltaram} posições na largada`);
  F.largar(sim);
  for (let i = 0; i < AQUECIMENTO; i++) F.passo(sim);
  const ms = [], cortes = [], estado = createHash("sha256");
  const m = sim.mapaCaindo;
  const passos = 30 + (m.cortes[quantosCortes - 1] ?? m.total);
  for (let i = 0; i < passos; i++) {
    if (i === 30) F.iniciarMapaCaindo(sim);
    const antes = sim.mapaCaindo.apagados, quedas = sim.quedas.length;
    const t = performance.now();
    F.passo(sim);
    const tempo = performance.now() - t;
    ms.push(tempo);
    if (antes !== sim.mapaCaindo.apagados) {
      const blocos = sim.mapaCaindo.ordem.slice(antes, sim.mapaCaindo.apagados).map((grupo) => grupo.map((b) => b.tipo));
      cortes.push({ passo: sim.passos, blocos, ms: tempo, quedas: sim.quedas.length - quedas });
      estado.update(JSON.stringify([sim.passos, blocos, F.assinatura(sim), sim.quedas.slice(quedas)]));
    }
  }
  if (passos === 30 + m.total && m.apagados !== m.ordem.length) throw new Error("Sobrou pista depois do tempo de queda.");
  const assinatura = F.assinatura(sim), quedas = sim.quedas.length;
  const hash = estado.update(JSON.stringify([assinatura, sim.quedas])).digest("hex");
  F.liberar(sim);
  return { ...caso, versao, repeticao, duracao, comprimento: m.comprimento, partes: m.ordem.length,
    ...resumir(ms, cortes.map((c) => c.ms)), assinatura, hash, quedas, cortes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repeticoes = Number(process.argv[2] || 5), filtro = new RegExp(process.argv[3] || ".");
  const quantosCortes = Number(process.argv[4] || 0), so = process.argv[5];
  await RAPIER.init();
  const esperados = new Map();
  for (let r = 1; r <= repeticoes; r++) for (const caso of CASOS) {
    const chave = `${caso.pista}/${caso.bolinhas}/${caso.ritmo}`;
    if (!filtro.test(chave)) continue;
    const versoes = so ? so.split(",") : VERSOES;
    for (const v of r % 2 ? versoes : [...versoes].reverse()) {
      const resultado = medir(caso, v, r, quantosCortes), outro = esperados.get(chave);
      if (outro && outro !== resultado.hash) throw new Error(`Estado diferente em ${chave}, ${v}, repetição ${r}`);
      esperados.set(chave, resultado.hash);
      console.log(JSON.stringify(resultado));
    }
  }
}
