// node resumir.mjs <dados.jsonl>...   ruído = mediana de |a − b| por trio; plantado − a deve dar ~5 ms
import { readFileSync } from "node:fs";
import { mediana } from "../f153/cdp.mjs";
const regs = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").trim().split("\n").map(JSON.parse)), f = (x) => x.toFixed(2);
console.log("pista\tpeça\tcontroles\tn\tmétrica\ta\tb\truído\tp90 de a\tplantado − a\tcarga 1 min");
for (const [k, g] of Map.groupBy(regs, (r) => `${r.pista}\t${r.peca}\t${r.controles}`)) {
  const s = (lado) => g.filter((r) => r.lado === lado).sort((x, y) => x.i - y.i), a = s("a"), b = s("b"), p = s("plantado"), c = g.map((r) => r.carga[0]);
  for (const m of ["primeira", "segunda", "pintura"]) console.log([k, a.length, m, f(mediana(a.map((r) => r[m]))), f(mediana(b.map((r) => r[m]))),
    f(mediana(a.map((r, i) => Math.abs(r[m] - b[i][m])))), f(a.map((r) => r[m]).sort((x, y) => x - y)[Math.ceil(a.length * 0.9) - 1]),
    f(mediana(p.map((r, i) => r[m] - a[i][m]))), `${Math.min(...c)}–${Math.max(...c)}`].join("\t"));
}
