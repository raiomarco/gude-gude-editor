import fs from "node:fs";
const ler = (f) => fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
const D = import.meta.dirname + "/dados/", med = (l) => { l = [...l].sort((a, b) => a - b); return l.length % 2 ? l[l.length >> 1] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2; };
for (const f of ["prova", "controle"]) {
  const l = ler(D + f + ".jsonl"), t = {}, ops = {};
  for (const r of l) { for (const [k, v] of Object.entries(r)) if (typeof v === "number" && k !== "semente") t[k] = (t[k] || 0) + v; for (const [k, v] of Object.entries(r.ops)) ops[k] = (ops[k] || 0) + v; }
  console.log(f, "lotes", l.length, "pistas", new Set(l.map((r) => r.pista)).size, "lotes com diferença", l.filter((r) => r.diferentes).length, JSON.stringify(t), JSON.stringify(ops));
  if (f === "prova") for (const p of new Set(l.map((r) => r.pista))) { const q = l.filter((r) => r.pista === p); console.log("  ", p, q.reduce((s, r) => s + r.edicoes, 0), "edições", q.reduce((s, r) => s + r.valores, 0), "lados", q.reduce((s, r) => s + r.diferentes, 0), "diferentes"); }
  else console.log("   sem acusar:", l.filter((r) => !r.diferentes).map((r) => r.pista).join(" "));
}
// ganho e ruído pareados por trio: M = (A + A')/2
console.log("| pista | caso | lados A | lados B | A/B | ruído lados % | montagem A | montagem B | ganho % | ruído % | load1 |\n|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|");
for (const p of ["tudo-caro", "cima4", "canhoes-198", "cima1"]) {
  const l = ler(D + `tempo-${p}.jsonl`);
  for (const c of new Set(l.map((r) => r.caso))) {
    const q = l.filter((r) => r.caso === c), T = [...new Set(q.map((r) => r.trio))].map((t) => Object.fromEntries(q.filter((r) => r.trio === t).map((r) => [r.rotulo, r]))).filter((t) => t.A && t.B && t.A2);
    const f = (k) => ({ m: med(T.map((t) => (t.A[k] + t.A2[k]) / 2)), b: med(T.map((t) => t.B[k])), x: med(T.map((t) => (t.A[k] + t.A2[k]) / 2 / t.B[k])), r: med(T.map((t) => 200 * Math.abs(t.A[k] - t.A2[k]) / (t.A[k] + t.A2[k]))), g: med(T.map((t) => 100 * (1 - 2 * t.B[k] / (t.A[k] + t.A2[k])))) });
    const a = f("lados"), m = f("montagem"), L = q.map((r) => r.load1);
    console.log(`| ${p} | ${c} (${T.length}) | ${a.m.toFixed(2)} | ${a.b.toFixed(2)} | ${a.x.toFixed(1)}× | ${a.r.toFixed(1)} | ${m.m.toFixed(1)} | ${m.b.toFixed(1)} | ${m.g.toFixed(1)} | ${m.r.toFixed(1)} | ${Math.min(...L)}–${Math.max(...L)} |`);
  }
}
