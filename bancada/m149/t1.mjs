// Lê o T1 da F144 (navegador) por sítio: total, reanalisar e o resto do quadro, em cada tomada. uso: node t1.mjs <a.jsonl> <b.jsonl> <c.jsonl>
import { readFileSync } from "node:fs";
const f = (x) => x.toFixed(1);
for (const a of process.argv.slice(2)) {
  const l = readFileSync(a, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)).filter((x) => x.tipo === "tomada");
  console.log(`bloco ${l[0].bloco}: ${l.map((x) => x.tomada).join(" ")}`);
  for (const acao of ["girar", "soltar", "desfazer"]) for (let s = 0; s < 4; s++) {
    const c = (x, k) => { const q = x.acoes.filter((y) => y.acao === acao && y.sitio === s); return q.reduce((t, y) => t + (k === "resto" ? y.total - y.reanalisar : y[k]), 0) / q.length; };
    console.log(`  ${acao} ${s} | ` + ["total", "reanalisar", "resto"].map((k) => `${k}: ` + l.map((x) => `${x.tomada[0]} ${f(c(x, k))}`).join(", ")).join(" | "));
  }
}
