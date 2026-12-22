// resume um .cpuprofile: tempo próprio e total por função
import { readFileSync } from "node:fs";
const prof = JSON.parse(readFileSync(process.argv[2], "utf8"));
const top = Number(process.argv[3] || 25);
const nos = new Map(prof.nodes.map((n) => [n.id, n]));
const proprio = new Map();
const dt = prof.timeDeltas; let total = 0;
prof.samples.forEach((id, i) => { const d = dt[i] || 0; total += d; proprio.set(id, (proprio.get(id) || 0) + d); });
const pai = new Map();
for (const n of prof.nodes) for (const c of n.children || []) pai.set(c, n.id);
const nome = (n) => `${n.callFrame.functionName || "(anon)"}:${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber + 1}`;
const self = new Map(), tot = new Map();
for (const [id, t] of proprio) {
  const n = nos.get(id); self.set(nome(n), (self.get(nome(n)) || 0) + t);
  const vistos = new Set();
  for (let x = id; x !== undefined; x = pai.get(x)) { const k = nome(nos.get(x)); if (!vistos.has(k)) { vistos.add(k); tot.set(k, (tot.get(k) || 0) + t); } }
}
const pct = (v) => (100 * v / total).toFixed(1).padStart(5);
console.log(`total ${(total / 1000).toFixed(0)} ms`);
console.log("--- próprio");
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(pct(v), k);
console.log("--- total");
for (const [k, v] of [...tot].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(pct(v), k);
