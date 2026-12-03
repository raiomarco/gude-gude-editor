// F17 (02/12): uma criação fria por processo, sem dar nenhum passo.
// Uso: node bancada/criacao.mjs <repo> <pista> [bolinhas=1000]
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { definicaoDaPista, SEMENTE } from "./pista.mjs";

const [repo, id, n = "1000"] = process.argv.slice(2);
const quantas = Number(n);
if (!repo || !id || !Number.isInteger(quantas) || quantas < 1 || quantas > 1000) {
  throw new Error("Informe repo, pista e quantidade (1 a 1000).");
}
const imp = (f) => import(pathToFileURL(resolve(repo, f)).href);
const [blocos, F, { default: RAPIER }] = await Promise.all([
  imp("blocos.js"), imp("fisica.js"), imp("rapier2d-compat-0.14.0.es.js"),
]);
await RAPIER.init();
const definicao = definicaoDaPista(blocos, id);
const t0 = performance.now();
const analise = blocos.montarPista(definicao, { quantas: 1000 });
const t1 = performance.now();
if (!analise.ok) throw new Error(`${id}: ${analise.erros.map((erro) => erro.texto).join(" ")}`);
const sim = F.criarSimulacao(RAPIER, analise.pista, { quantas, semente: SEMENTE });
const t2 = performance.now();
try {
  if (sim.faltaram) throw new Error(`${id}: faltaram ${sim.faltaram} lugares para as bolinhas`);
  // No Linux, o VmHWM começa no exec do Node. O maxRSS pode herdar um pico
  // do processo que chamou exec, antes de carregar a bancada.
  const pico = process.platform === "linux" ? readFileSync("/proc/self/status", "utf8").match(/^VmHWM:\s+(\d+) kB$/m)?.[1] : null;
  console.log(JSON.stringify({
    pista: id, quantas, montar_ms: t1 - t0, sim_ms: t2 - t1, total_ms: t2 - t0,
    rss_pico_mib: Number(pico ?? process.resourceUsage().maxRSS) / 1024,
  }));
} finally {
  F.liberar(sim);
}
