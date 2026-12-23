// F143, passo 3: tempos em Node. Um processo frio por tomada, uma linha JSON.
// uso: node tempo.mjs <ref> abrir  <repo> <pista> <bolinhas> <sincrona|adiada>
//      node tempo.mjs <ref> passos <repo> <pista> <bolinhas> [passos=300]
import { pathToFileURL } from "node:url";
import path from "node:path";
import os from "node:os";
const [ref, tipo, repo, pista, nArg, extra] = process.argv.slice(2);
const imp = (d, f) => import(pathToFileURL(path.resolve(d, f)).href);
const { definicaoDaPista } = await imp(ref, "bancada/pista.mjs");
const [blocos, F, { default: R }] = await Promise.all(["blocos.js", "fisica.js", "rapier2d-compat-0.14.0.es.js"].map((f) => imp(repo, f)));
await R.init();
const n = Number(nArg), agora = () => performance.now(), semente = 123456789;
const analise = blocos.montarPista(definicaoDaPista(blocos, pista), { quantas: 2000 });
if (!analise.ok) throw new Error(pista);
const p = analise.pista, base = { tipo, repo: path.basename(repo), pista, n, carga: +os.loadavg()[0].toFixed(2) };
if (tipo === "abrir") {
  const t0 = agora();
  const mundo = F.criarMundo(R, p, { adiarCelulas: extra === "adiada" });
  const t1 = agora();
  const sim = F.colocarBolinhas(mundo, { quantas: n, semente });
  const t2 = agora();
  F.largar(sim);
  const t3 = agora();
  F.passo(sim);
  const t4 = agora();
  // o preenchimento em fatias de 4 ms, com um passo entre elas, como na página
  const fatias = [];
  while (sim.completarCelulas) {
    F.passo(sim);
    const f0 = agora(), ate = f0 + 4;
    sim.completarCelulas(() => agora() >= ate);
    fatias.push(agora() - f0);
  }
  console.log(JSON.stringify({ ...base, modo: extra, bolinhas: sim.bolinhas.length, mundo: t1 - t0, colocar: t2 - t1, largar: t3 - t2, passo1: t4 - t3, total: t4 - t0,
    fatias: fatias.length, fatiaMax: Math.max(0, ...fatias), fatiasSoma: fatias.reduce((a, b) => a + b, 0) }));
} else {
  // Quatro corridas iguais, passo a passo, com a ordem girando: cheia, vazia, cheia′ e meia.
  const passos = Number(extra || 300), aquecer = 60, nomes = ["cheia", "vazia", "cheia2", "meia"];
  const sims = nomes.map((nome) => {
    const q = blocos.montarPista(definicaoDaPista(blocos, pista), { quantas: 2000 }).pista;   // (preparo próprio)
    const sim = F.criarSimulacao(R, q, { quantas: n, semente, adiarCelulas: nome === "vazia" || nome === "meia" });
    if (nome === "meia") { let total = 0; const c = F.criarMundo(R, blocos.montarPista(definicaoDaPista(blocos, pista), { quantas: 2000 }).pista, { adiarCelulas: true });
      c.completarCelulas(() => { total++; return false; }); F.liberar(c);
      let falta = Math.floor(total / 2); sim.completarCelulas(() => --falta <= 0); }
    F.largar(sim);
    return sim;
  });
  const soma = [0, 0, 0, 0];
  for (let k = 0; k < aquecer + passos; k++) for (let i = 0; i < 4; i++) {
    const j = (i + k) % 4, t = agora();
    F.passo(sims[j]);
    if (k >= aquecer) soma[j] += agora() - t;
  }
  const a = sims.map((s) => F.assinatura(s));
  if (new Set(a).size !== 1) throw new Error("assinaturas diferentes: " + a);
  console.log(JSON.stringify({ ...base, bolinhas: sims[0].bolinhas.length, passos, assinatura: a[0], vivas: sims[0].bolinhas.filter((b) => b.viva).length,
    ...Object.fromEntries(nomes.map((nome, i) => [nome, soma[i] / passos])) }));
}
