// F150: a tabela e a decisão a partir das linhas do memoria.mjs. uso: node resumo.mjs <arquivo.jsonl>...
// Para cada caso e momento: mediana de «antes» menos mediana de «depois».
import { readFileSync } from "node:fs";
const linhas = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l)));
const meio = (v) => { const q = [...v].sort((a, b) => a - b); return q.length ? (q[(q.length - 1) >> 1] + q[q.length >> 1]) / 2 : NaN; };
const soma = (o, re) => Object.entries(o).reduce((n, [k, v]) => n + (re.test(k) ? v : 0), 0);
const LER = {
  "canvas (conta)": (l) => l.canvasMB,
  "canvas (Chrome)": (l) => soma(l.raizes, /:canvas/),
  "gpu/shared_images": (l) => soma(l.raizes, /GPU:gpu\/shared_images/i),
  "processos, residente": (l) => Object.values(l.processos).reduce((n, p) => n + (p.resident_set_bytes || p.private_footprint_bytes || 0), 0),
};
const casos = new Map(); for (const l of linhas) { const k = [l.raster, l.tela, l.modo, l.pista, `DPR ${l.dpr}`, l.momento].join(" | "); casos.set(k, [...(casos.get(k) || []), l]); }
console.log("caso | " + Object.keys(LER).map((n) => `${n}: antes − depois`).join(" | ") + " | tomadas");
const comum = {};
for (const [k, ls] of casos) {
  const v = Object.values(LER).map((f) => meio(ls.filter((l) => l.lado === "antes").map(f)) - meio(ls.filter((l) => l.lado === "depois").map(f)));
  console.log([k, ...v.map((n) => n.toFixed(1)), ls.length].join(" | "));
  const l = ls[0]; if (l.tela === "pc" && l.modo === "2d" && String(l.dpr) === "1" && /^cima[13]$/.test(l.pista) && /^[234]/.test(l.momento)) (comum[`${l.raster} ${l.pista}`] ??= []).push(Math.max(v[1], v[2]));
}
// REGRA, escrita antes da medida: caso comum = cima1 e cima3, PC, DPR 1. Vale o melhor momento de cada uma; as duas têm de chegar a 20 MB.
const melhores = Object.entries(comum).map(([k, v]) => [k, Math.max(...v)]);
for (const [k, v] of melhores) console.log(`caso comum, ${k}: ${v.toFixed(1)} MB`);
console.log(new Set(melhores.map(([k]) => k.split(" ")[1])).size < 2 ? "FALTA o caso comum: sem decisão" : melhores.every(([, v]) => v >= 20) ? "PASSA da regra dos 20 MB" : "ARQUIVA: menos de 20 MB no caso comum");
