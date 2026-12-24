// Q161: tabelas dos dois roteiros. uso: node bancada/q161/resumo.mjs [pasta=bancada/q161/dados-medida]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const pasta = process.argv[2] || fileURLToPath(new URL("dados-medida/", import.meta.url));
const ler = (f) => (existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const med = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const grupos = (l, f) => { const g = new Map(); for (const x of l) (g.get(f(x)) || g.set(f(x), []).get(f(x))).push(x); return [...g].sort(); };
console.log("PUXAR (tomadas; mediana entre elas)");
for (const f of readdirSync(pasta).filter((x) => /^puxar.*jsonl$/.test(x))) for (const [k, l] of grupos(ler(join(pasta, f)), (x) => `${x.envio} ${x.tipo} CPU ${x.cpu}x ${x.lado}`)) {
  const seguidos = l.map((x) => Math.max(...x.ordem.split("q").map((s) => s.length))), v = l.flatMap((x) => x.vaos.slice(0, x.ordem.replace(/q+$/, "q").split("q").length - 2));
  console.log(`  ${k}: n ${l.length}, movimentos ${med(l.map((x) => x.mov))}, evento ${med(l.map((x) => x.evento)).toFixed(0)}, vão mediano ${med(v)}, pior vão ${med(l.map((x) => x.pior))}, movimentos seguidos sem quadro ${med(seguidos)}`);
}
console.log("GIRAR (mediana dos giros de cada tomada; mediana, menor e maior entre as tomadas)");
for (const f of readdirSync(pasta).filter((x) => /^girar.*jsonl$/.test(x))) for (const [k, l] of grupos(ler(join(pasta, f)), (x) => `${x.pista} CPU ${x.cpu}x ${x.modo} ${x.lado}`)) {
  const c = (n) => { const v = l.map((x) => x[n]).filter((x) => x !== undefined); return v.length ? `${med(v).toFixed(2)} (${Math.min(...v).toFixed(2)} a ${Math.max(...v).toFixed(2)})` : "?"; };
  console.log(`  ${k}: n ${l.length}, análise ${c("analise")}, montar ${c("montar")}, até o quadro ${c("total")}`);
}
