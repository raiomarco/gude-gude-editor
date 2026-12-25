// v2.97 contra a candidata, passo a passo: posição, giro e velocidade de cada bolinha, bit a bit. E o tempo do passo.
// uso: node pas-passo.mjs igual|tempo <base> <cand> <pista> <bolinhas> <segundos> [rodadas]
import path from "node:path"; import { pathToFileURL } from "node:url"; import { analisarPistaDaBancada, SEMENTE } from "./pista.mjs";
const [modo, A, B, id, n, s, rod = 3] = process.argv.slice(2), imp = (r, f) => import(pathToFileURL(path.resolve(r, f)).href);
async function abrir(r) { const R = (await imp(r, "rapier2d-compat-0.14.0.es.js")).default; await R.init(); const blocos = await imp(r, "blocos.js"), F = await imp(r, "fisica.js");
  return () => { const pista = analisarPistaDaBancada(blocos, id).pista;
    // (DOBRAR=n: n cópias de cada roleta, coladas, com giros diferentes: a bolinha passa de uma para a outra no mesmo passo)
    if (process.env.DOBRAR) pista.rotores = pista.rotores.flatMap((o) => [o, ...Array.from({ length: +process.env.DOBRAR }, (_, k) => ({ ...o, centro: [o.centro[0] + Math.cos(k * 2.4) * o.braco * 1.2, o.centro[1] + Math.sin(k * 2.4) * o.braco * 1.2], omega: o.omega * (k % 2 ? 1.3 : -1.1) }))]);
    const sim = F.criarSimulacao(R, pista, { quantas: +n, semente: SEMENTE }); F.largar(sim); return { sim, F }; }; }
const a = await abrir(A), b = await abrir(B), passos = s * 60;
if (modo === "igual") {
  const x = a(), y = b(), f = new Float64Array(6 * n), g = new Float64Array(6 * n);
  const tirar = (sim, v) => sim.bolinhas.forEach((o, i) => { v[6 * i] = o.x; v[6 * i + 1] = o.y; v[6 * i + 2] = o.g; if (o.corpo) { const l = o.corpo.linvel(); v[6 * i + 3] = l.x; v[6 * i + 4] = l.y; v[6 * i + 5] = o.corpo.angvel(); } });
  let dif = -1;
  for (let k = 0; k < passos && dif < 0; k++) { x.F.passo(x.sim); y.F.passo(y.sim); tirar(x.sim, f); tirar(y.sim, g); if (Buffer.compare(Buffer.from(f.buffer), Buffer.from(g.buffer))) dif = k; }
  console.log(dif < 0 ? "IGUAL" : `DIFERENTE no passo ${dif}`, id, n, passos, "passos", JSON.stringify(globalThis.PAS || {})); process.exit(dif < 0 ? 0 : 1);
}
const t = { A: [], B: [], A2: [] };
const correr = (abre) => { const { sim, F } = abre(); for (let k = 0; k < 300; k++) F.passo(sim); const t0 = performance.now(); for (let k = 300; k < passos; k++) F.passo(sim); const ms = (performance.now() - t0) / (passos - 300); F.liberar(sim); return ms; };
correr(a); correr(b);
for (let r = 0; r < rod; r++) for (const l of r % 2 ? ["A2", "B", "A"] : ["A", "B", "A2"]) t[l].push(correr(l === "B" ? b : a));
const med = (v) => [...v].sort((p, q) => p - q)[v.length >> 1], d = t.A.map((v, i) => (v + t.A2[i]) / 2 - t.B[i]), ru = t.A.map((v, i) => Math.abs(v - t.A2[i]));
console.log(id, n, `base ${med([...t.A, ...t.A2]).toFixed(3)} cand ${med(t.B).toFixed(3)} ms/passo; ganho ${med(d).toFixed(3)} (${d.map((v) => v.toFixed(2)).join(" ")}), ruído ${med(ru).toFixed(3)}, acima ${d.filter((v) => v > med(ru)).length}/${rod}`);
