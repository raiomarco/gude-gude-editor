import fs from "node:fs";
const med = (l) => { l = [...l].sort((a, b) => a - b); return l.length % 2 ? l[l.length >> 1] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2; };
const D = import.meta.dirname + "/dados/";
for (const f of fs.readdirSync(D).filter((f) => /^fria-.*jsonl$/.test(f))) {
  const l = fs.readFileSync(D + f, "utf8").trim().split("\n").map((x) => JSON.parse(x)), T = {};
  for (const r of l) (T[r.trio] ??= {})[r.rotulo] = r;
  const t = Object.values(T).filter((x) => x.A && x.A2);
  for (const x of ["B", "D"]) if (t.every((q) => q[x])) for (const k of ["lados", "montagem"]) {
    const g = t.map((q) => 100 * (2 * q[x][k] / (q.A[k] + q.A2[k]) - 1)), r = t.map((q) => 200 * Math.abs(q.A[k] - q.A2[k]) / (q.A[k] + q.A2[k]));
    console.log(f, x, k, "A", med(t.map((q) => (q.A[k] + q.A2[k]) / 2)).toFixed(1), x, med(t.map((q) => q[x][k])).toFixed(1), "variação pareada", med(g).toFixed(1) + "%", "ruído", med(r).toFixed(1) + "%", "piores", g.filter((v) => v > 0).length + "/" + g.length, "load1", Math.min(...l.map((q) => q.load1)), Math.max(...l.map((q) => q.load1)));
  }
}
