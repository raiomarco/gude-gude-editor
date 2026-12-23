// Conta 3: a mesma sequência de gestos do tempo.mjs da F144 (aquecimento, depois os sítios), no editor de verdade com DOM de mentira.
// uso: node girar.mjs <P|N|S|C> <ordem dos sítios, ex. 0123> <rodada>
// Uma linha por reanálise: ms (reanalisar), lados, comparar, bytes alocados, GC dentro dela (PerformanceObserver) e o que a conta fez.
import path from "node:path";
import { PerformanceObserver, performance as P } from "node:perf_hooks";
import { getHeapStatistics } from "node:v8";
import { pistaDeEstresse } from "./arvores/comum.mjs";
const [lado, ordem, rodada] = process.argv.slice(2), ms = P.now.bind(P), proximo = setImmediate, bytes = () => getHeapStatistics().total_allocated_bytes;
globalThis.G = { t: {}, n: {}, ms, bytes, soma(k, x) { G.t[k] = (G.t[k] || 0) + x; }, marca(k) { if (k === "comeco") G.c = ms(); else G.soma("grade", ms() - G.c); } };
const gcs = []; new PerformanceObserver((l) => { for (const x of l.getEntries()) gcs.push([x.startTime, x.startTime + x.duration, x.detail.kind]); }).observe({ entryTypes: ["gc"] });
const { carregar } = await import("./arvores/falso-sem-hash.mjs"), e = await carregar(path.join(import.meta.dirname, "arvores", lado)), b = e.b, r = [];
let janela = null; S.relogio = ms; S.reanalisou = (de, ate) => { janela = [de, ate]; };
e.abrir(pistaDeEstresse("tudo-caro"));
const escolhe = (k, n) => { const t = b.quantos(), i = Math.floor((k + 0.5) * t / n), pega = (ids, id) => { b.marcar(ids); const p = b.mirar(id); b.marcar([]); return !!p; };
  for (let d = 0; d < t; d++) { const j = (i + d) % t, [id] = b.escolher(j, 1), grupo = b.escolher(j - 10, 20); if (pega([id], id) && pega(grupo, id)) return { id, grupo }; } };
const medir = (acao, sitio, posicao, f) => { G.t = {}; G.n = {}; janela = null; const m = bytes(); f(); r.push({ acao, sitio, posicao, janela, kB: Math.round((bytes() - m) / 1024), ...Object.fromEntries(Object.entries(G.t).map(([k, x]) => [k, +x.toFixed(3)])), ...G.n }); };
for (const [posicao, k] of [[-1, Number(ordem[0])], ...[...ordem].map((x, i) => [i, Number(x)])]) {
  const s = escolhe(k, 4), pausa = () => new Promise((ok) => proximo(ok));
  if (!e.arrastar(s.id, [s.id])) throw new Error("não saiu"); medir("soltar", k, posicao, () => e.soltar()); await pausa(); medir("desfazer", k, posicao, () => e.tecla("z", true)); await pausa();
  b.marcar([s.id]); medir("girar", k, posicao, () => e.tecla("e")); await pausa(); medir("desfazer girar", k, posicao, () => e.tecla("z", true)); await pausa();
  if (!e.arrastar(s.id, s.grupo)) throw new Error("grupo não saiu"); medir("soltar grupo", k, posicao, () => e.soltar()); await pausa(); medir("desfazer grupo", k, posicao, () => e.tecla("z", true)); await pausa();
}
await new Promise((ok) => proximo(() => proximo(ok)));
for (const x of r) { const [de, ate] = x.janela; let gc = 0, maior = 0, n = 0; for (const [a, z, tipo] of gcs) { const d = Math.min(z, ate) - Math.max(a, de); if (d > 0) { gc += d; n++; if (tipo !== 1) maior += d; } } Object.assign(x, { ms: +(ate - de).toFixed(3), gc: +gc.toFixed(3), gcMaior: +maior.toFixed(3), gcs: n }); delete x.janela; }
console.log(JSON.stringify({ lado, ordem, rodada: +rodada, estado: e.resto(), r }));
process.exit(0);
