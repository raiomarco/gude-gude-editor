// F12 (02/12): duas criações seguidas com a mesma pista, como no Recomeçar.
// uso: node --expose-gc bancada/preparacao.mjs <repo> <pista> [bolinhas=1000] [segundos=0]
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { montarPistaDaBancada, SEMENTE } from "./pista.mjs";

const [repo, id, n = "1000", s = "0"] = process.argv.slice(2);
const quantas = Number(n), segundos = Number(s);
if (!repo || !id || !Number.isInteger(quantas) || quantas < 1 || quantas > 1000 ||
    !Number.isFinite(segundos) || segundos < 0 || !globalThis.gc) {
  throw new Error("Informe repo, pista, quantidade (1 a 1000) e duração (>= 0). Use --expose-gc.");
}
const url = (f) => pathToFileURL(resolve(repo, f)).href;
const fisica = url("fisica.js");
const alvo = "function montarCelulas(sim) {";
const marca = Symbol.for("bancada.tempoDaGradeFina");
// Cronometra só a entrada e a saída da grade, também nas versões antigas.
const gancho = registerHooks({
  load(endereco, contexto, proximo) {
    const carregado = proximo(endereco, contexto);
    if (endereco !== fisica) return carregado;
    const fonte = carregado.source.toString();
    if (!fonte.includes(alvo)) throw new Error("Não achei montarCelulas para cronometrar.");
    return { ...carregado, source: fonte.replace(alvo, `${alvo}
  const inicio = performance.now(), celulas = montarCelulasMedida(sim);
  globalThis[Symbol.for("bancada.tempoDaGradeFina")] = performance.now() - inicio;
  return celulas;
}
function montarCelulasMedida(sim) {`) };
  },
});
const F = await import(fisica);
gancho.deregister();
const RAPIER = (await import(url("rapier2d-compat-0.14.0.es.js"))).default;
await RAPIER.init();
const pista = montarPistaDaBancada(await import(url("blocos.js")), id);
const total = Math.round(segundos / F.PASSO);

function criar() {
  globalThis[marca] = 0;
  const inicio = performance.now();
  const sim = F.criarMundo(RAPIER, pista);
  const mundo_ms = performance.now() - inicio, grade_ms = globalThis[marca];
  const c = sim.celulas;
  const grade_bytes = c ? c.valores?.byteLength ?? (c.zona.byteLength + c.piso.byteLength) : 0;
  const blocos = c?.blocos?.size ?? 0;
  const antesDasBolinhas = performance.now();
  F.colocarBolinhas(sim, { quantas, semente: SEMENTE });
  const bolinhas_ms = performance.now() - antesDasBolinhas;
  if (sim.faltaram) throw new Error(`${id}: faltaram ${sim.faltaram} lugares para as bolinhas`);
  return { sim, dados: { mundo_ms, grade_ms, grade_bytes, blocos, bolinhas_ms } };
}
function fria() {
  const { sim, dados } = criar();
  F.liberar(sim);
  return dados;
}

const primeira = fria();
globalThis.gc();
const { sim, dados: segunda } = criar();
F.largar(sim);
const tempos = [];
for (let k = 0; k < total; k++) {
  const inicio = performance.now();
  F.passo(sim);
  tempos.push(performance.now() - inicio);
}
tempos.sort((a, b) => a - b);
const corrida = total ? { p50: tempos[Math.floor(total * 0.5)], p99: tempos[Math.floor(total * 0.99)], assinatura: F.assinatura(sim) } : null;
F.liberar(sim);
console.log(JSON.stringify({ pista: id, quantas, passos: total, primeira, segunda, corrida }));
