// node resumir.mjs <dados.jsonl>...   ganho = a − b (positivo: o lado b ficou pronto antes)
import { readFileSync } from "node:fs";
import { mediana } from "./cdp.mjs";
const regs = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").trim().split("\n").map(JSON.parse));
const grupos = Map.groupBy(regs, (r) => `${r.protocolo}\t${r.atraso}`), f = (x) => x.toFixed(1);
console.log("protocolo\tatraso\ttipo\tmétrica\tn\ta\tb\tganho\truído\tpares acima do ruído\tpares a favor\tcarga 1 min");
for (const [chave, g] of grupos) for (const m of ["botao", "fcp", "quadro"]) {
  const aa = g.filter((r) => r.tipo === "base-base").map((r) => Math.abs(r.a[m] - r.b[m])), ruido = mediana(aa);
  for (const [tipo, rs] of Map.groupBy(g, (r) => r.tipo)) {
    const d = rs.map((r) => r.a[m] - r.b[m]), c = rs.map((r) => r.carga[0]);
    console.log([chave, tipo, m, d.length, f(mediana(rs.map((r) => r.a[m]))), f(mediana(rs.map((r) => r.b[m]))), f(mediana(d)), f(ruido),
      d.filter((x) => x > ruido).length, d.filter((x) => x > 0).length, `${Math.min(...c)}–${Math.max(...c)}`].join("\t"));
  }
}
