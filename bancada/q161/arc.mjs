// Q161: qual é o pior vão nos dados do arc? uso: node bancada/q161/arc.mjs   (só lê bancada/n146/dados-medida-arc/madrugada/tempo.jsonl)
import { readFileSync } from "node:fs";
const l = readFileSync(new URL("../n146/dados-medida-arc/madrugada/tempo.jsonl", import.meta.url), "utf8").trim().split("\n").map((x) => JSON.parse(x)).filter((x) => x.celula === "F146 tudo-caro CPU 4x"), med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2); };
for (const p of ["reta", "turbo_solto", "canhao"]) for (const lado of ["V", "C"]) {
  const q = l.filter((x) => x.lado === lado).map((x) => { const v = x.cru[p].vaos.slice(0, -1), pior = Math.max(...v), i = v.indexOf(pior); return { antes: i, comeca: v.slice(0, i).reduce((a, b) => a + b, 0), pior, total: v.reduce((a, b) => a + b, 0), ultimo: i === v.length - 1, regime: x.regime[p] }; });
  console.log(`${p} ${lado}: ${q.length} tomadas; quadros antes do pior ${q.map((x) => x.antes).join("")}; ele começa em ${med(q.map((x) => x.comeca))} ms, dura ${med(q.map((x) => x.pior))}, e o gesto inteiro ${med(q.map((x) => x.total))}; é o último em ${q.filter((x) => x.ultimo).length}; encontros: ${[...new Set(q.map((x) => x.regime))]}`);
}
