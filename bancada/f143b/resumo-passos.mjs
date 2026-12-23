// uso: node resumo-passos.mjs <passos.jsonl>     ms por passo: mediana das tomadas; diferença contra a média das duas cheias; ruído = |cheia − cheia2|
import { readFileSync } from "node:fs";
const L = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l)), med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, f = (x) => x.toFixed(3);
console.log("| Pista | Bolinhas | Janela | Cheia | Vazia (E) | Confirma (D) | E − cheia | D − cheia | D − E | Ruído A/A mediano, máx | Tomadas | load1 |\n|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const [, l] of Map.groupBy(L, (o) => o.pista + o.n)) for (const w of ["ate3", "depois"]) {
  const x = l.map((o) => o[w]), dif = (g) => { const v = x.map(g); return `${f(med(v))} [${f(Math.min(...v))}..${f(Math.max(...v))}]`; }, r = x.map((o) => Math.abs(o.cheia - o.cheia2)), cargas = l.map((o) => o.carga);
  console.log(`| ${l[0].pista} | ${l[0].n} | ${w === "ate3" ? "0 a 3 s" : "3 a 20 s"} | ${f(med(x.map((o) => (o.cheia + o.cheia2) / 2)))} | ${f(med(x.map((o) => o.vazia)))} | ${f(med(x.map((o) => o.confirma)))} | ${dif((o) => o.vazia - (o.cheia + o.cheia2) / 2)} | ${dif((o) => o.confirma - (o.cheia + o.cheia2) / 2)} | ${dif((o) => o.confirma - o.vazia)} | ${f(med(r))}, ${f(Math.max(...r))} | ${l.length} | ${Math.min(...cargas)} a ${Math.max(...cargas)} |`);
}
