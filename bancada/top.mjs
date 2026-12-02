import fs from "node:fs";
const f = fs.readdirSync("prof")[0]; const p = JSON.parse(fs.readFileSync("prof/" + f));
const byId = new Map(p.nodes.map((n) => [n.id, n])); const self = new Map();
const dt = p.timeDeltas; const counts = new Map();
p.samples.forEach((s, i) => counts.set(s, (counts.get(s) || 0) + (dt[i] || 0)));
let tot = 0; const agg = new Map();
for (const [id, t] of counts) { const n = byId.get(id); const cf = n.callFrame; const k = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`; agg.set(k, (agg.get(k) || 0) + t); tot += t; }
const files = new Map(); for (const [k, t] of agg) { const f = k.split(" ")[1].split(":")[0] || "(nativo/wasm)"; files.set(f, (files.get(f) || 0) + t); }
console.log("POR ARQUIVO"); [...files].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, t]) => console.log((100 * t / tot).toFixed(1).padStart(5), k));
console.log("TOP FUNÇÕES (self)"); [...agg].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, t]) => console.log((100 * t / tot).toFixed(1).padStart(5), k));
