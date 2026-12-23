// F147, tempo: girar, desfazer, refazer, trocar de tema (a chamada inteira, com painel e situação; sem pintura).
// uso: node bancada/f147/tempo.mjs <base> <candidata> <pista> [voltas=15]     Tomadas em A/B/B/A, um processo novo por tomada. Acrescenta em dados/tempo.jsonl.
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
const op = process.argv.slice(2), med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
if (op[0] === "--tomada") {
  const { carregar, modulo, real, usarRelogioReal } = await import("./dom.mjs"), { definicaoDaPista } = await import("../pista.mjs");
  const [, arvore, id, voltas] = op, { E, temas } = await carregar(arvore), F = await modulo("R", "blocos.js"), l = { girar: [], desfazer: [], refazer: [], tema: [] }; usarRelogioReal();
  const medir = (nome, f, vale) => { const t = real.agora(); f(); const d = real.agora() - t; if (vale) l[nome].push(d); };
  E.abrirDefinicao(structuredClone(definicaoDaPista(F, id)));
  for (let k = -3; k < Number(voltas); k++) {   // (3 voltas de aquecimento)
    const b = E.rascunho.blocos[(k + 3) % E.rascunho.blocos.length], vale = k >= 0; E.marcados = new Set([b.id]);
    medir("girar", () => E.girarSelecao(45), vale); medir("desfazer", () => E.desfazer(), vale); medir("refazer", () => E.refazer(), vale); E.desfazer();
    medir("tema", () => { E.rascunho.tema = temas[(temas.indexOf(E.rascunho.tema) + 1) % temas.length]; E.reanalisar(); }, vale);
  }
  console.log(JSON.stringify(Object.fromEntries(Object.entries(l).map(([k, v]) => [k, med(v)])))); process.exit(0);
}
const [base, cand, id, voltas = "15"] = op, tomadas = [], carga = [];
for (const lado of [base, cand, cand, base]) {
  carga.push(+os.loadavg()[0].toFixed(1));
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--tomada", lado, id, voltas], { encoding: "utf8" });
  if (r.status) { console.error(r.stderr.slice(-2000)); process.exit(1); } tomadas.push(JSON.parse(r.stdout));
}
const [a1, b1, b2, a2] = tomadas, nucleos = os.availableParallelism(), linha = { hora: new Date().toISOString(), base, cand, pista: id, voltas: Number(voltas), load1: carga, nucleos, soDimensionamento: Math.max(...carga) > nucleos / 2, ms: {} };
for (const k of Object.keys(a1)) { const a = (a1[k] + a2[k]) / 2, b = (b1[k] + b2[k]) / 2; linha.ms[k] = { antes: +a.toFixed(2), depois: +b.toFixed(2), mudou: `${(100 * (b / a - 1)).toFixed(1)}%`, ruido: `${(100 * Math.abs(a1[k] - a2[k]) / a).toFixed(1)}%` }; }
const pasta = fileURLToPath(new URL("dados/", import.meta.url)); mkdirSync(pasta, { recursive: true }); appendFileSync(pasta + "tempo.jsonl", JSON.stringify(linha) + "\n"); console.log(JSON.stringify(linha, null, 1));
