// F143b, prova 3: custo por passo em Node. Quatro corridas iguais no mesmo processo, passo a passo, com a ordem girando:
//   cheia (D, grade pronta), vazia (E, nunca enche: conta exata sempre), confirma (D, nunca enche: só a confirmação) e cheia2 (A/A)
// uso: node passos.mjs <T> <tudo-caro|cima4> <30|200|1000> <tomada>       uma linha JSON. 30 = checkpoint do editor; 200 e 1.000 = Início
// Janelas: até 3 s de corrida (180 passos) e de 3 a 20 s. Na primeira caem as células novas; na segunda pesa a falta dos atalhos.
import os from "node:os";
import { pathToFileURL } from "node:url";
const [T, pista, nArg, tomada] = process.argv.slice(2), n = Number(nArg), imp = (d, f) => import(pathToFileURL(`${T}/${d}/${f}`).href);
// (o 1º checkpoint de cada pista, de navegador/pontos.json)
const CHECKPOINT = { "tudo-caro": [9450.716, -5620], cima4: [-1969.207, 15490.766] }[pista];
if (!CHECKPOINT || ![30, 200, 1000].includes(n) || !tomada) throw new Error("uso: node passos.mjs <T> <tudo-caro|cima4> <30|200|1000> <tomada>");
const { montarPistaDaBancada } = await imp("ref", "bancada/pista.mjs");
const abrir = async (d) => { const [F, B, { default: R }] = await Promise.all(["fisica.js", "blocos.js", "rapier2d-compat-0.14.0.es.js"].map((f) => imp(d, f))); await R.init(); return { F, B, R }; };
const E = await abrir("E"), D = await abrir("D"), nomes = ["cheia", "vazia", "confirma", "cheia2"], modulos = [D, E, D, D];
const sims = nomes.map((nome, i) => {
  const { F, B, R } = modulos[i], p = montarPistaDaBancada(B, pista), lugares = n === 30 ? F.lugaresNoCheckpoint(p, CHECKPOINT, 30) : null;
  const sim = F.criarSimulacao(R, p, { quantas: n, semente: 123456789, lugares, adiarCelulas: nome === "vazia" || nome === "confirma" });
  F.largar(sim); return sim;
});
const inicio = Number(tomada) % 4, corte = 180, total = 1200, soma = nomes.map(() => [0, 0]), carga = os.loadavg()[0];
for (let k = 0; k < total; k++) for (let i = 0; i < 4; i++) {
  const j = (i + k + inicio) % 4, t = performance.now();
  modulos[j].F.passo(sims[j]);
  soma[j][k < corte ? 0 : 1] += performance.now() - t;
}
const a = sims.map((s, i) => modulos[i].F.assinatura(s));
if (new Set(a).size !== 1) throw new Error("FÍSICA DIFERENTE: " + a.join(" "));
let confirmadas = 0; for (const f of sims[2].celulas.feitas) confirmadas += f;
if (!confirmadas || !sims[1].completarCelulas || !sims[2].completarCelulas) throw new Error("a grade não ficou como o braço pede");
const media = (w) => Object.fromEntries(nomes.map((nome, i) => [nome, soma[i][w] / (w ? total - corte : corte)]));
console.log(JSON.stringify({ pista, n, tomada: Number(tomada), carga: +carga.toFixed(1), bolinhas: sims[0].bolinhas.length, vivas: sims[0].bolinhas.filter((b) => b.viva).length, confirmadas, assinatura: a[0], ate3: media(0), depois: media(1) }));
