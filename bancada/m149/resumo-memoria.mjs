// Tabela da conta 1. uso: node resumo-memoria.mjs [dados/memoria.jsonl]
import { readFileSync } from "node:fs";
const l = readFileSync(process.argv[2] || new URL("dados/memoria.jsonl", import.meta.url), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)), MB = (x) => (x / 2 ** 20).toFixed(1);
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
console.log("Em MiB acima de «editor» (pista aberta, antes do Testar): heap + ArrayBuffers; mediana de 3 processos [faixa do total]\n\n| Caso | Versão | na simulação | sim. solta | voltou ao editor | testou 2x | foi à lista | reabriu e testou | editou 1 peça | pista viva ao voltar / na lista |\n|" + "---|".repeat(10));
for (const [k, g] of Map.groupBy(l, (x) => `${x.pista} ${x.modo} | ${x.lado}`)) { const c = (f) => { const t = g.map((x) => x.fotos[f].heap + x.fotos[f].buffers - x.fotos.editor.heap - x.fotos.editor.buffers); return `${MB(med(g.map((x) => x.fotos[f].heap - x.fotos.editor.heap)))} + ${MB(med(g.map((x) => x.fotos[f].buffers - x.fotos.editor.buffers)))} [${MB(Math.min(...t))}..${MB(Math.max(...t))}]`; };
  console.log(`| ${k} (${g.length}) | ${["simulacao", "simSolta", "voltou", "voltou2", "lista", "reabriu", "editou"].map(c).join(" | ")} | ${[...new Set(g.map((x) => `${x.fotos.voltou.pistaViva} / ${x.fotos.lista.pistaViva}`))]} |`); }
