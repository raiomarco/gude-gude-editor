// A/B/A' da montagem rápida por quadro num arrasto de UM bloco, com conferência de igualdade.
// uso: node ab-arrasto.mjs <base> <cand> <pista> <quadros> <encontros 0|1> [ids movidos=1]
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
const [base, cand, id, nq = "120", enc = "1", quantos = "1", modo = "mover"] = process.argv.slice(2);
const A = await import(pathToFileURL(`${base}/blocos.js`).href + "?a");
const B = await import(pathToFileURL(`${cand}/blocos.js`).href + "?b");
const A2 = await import(pathToFileURL(`${base}/blocos.js`).href + "?a2");
const pasta = ["canhoes-198", "canhoes-16", "tudo-caro", "longa", "diagonal", "roletas", "funis"].includes(id) ? "pistas-estresse" : "pistas-teste";
const def0 = A.ehOficial(id) ? A.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(`/tmp/gude-a29-w/banc/bancada/${pasta}/${id}.json`, "utf8"));
function rascunhoDe(M) {
  const r = JSON.parse(JSON.stringify({ nome: def0.nome, tema: def0.tema, blocos: def0.blocos, jogo: def0.jogo || null }));
  if (M.emSequencia(r.blocos)) r.blocos = M.encadear(r.blocos);
  for (const b of r.blocos) b.params = { ...M.parametrosDoBloco(b.tipo, b.params), giro: M.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return r;
}
const rs = [rascunhoDe(A), rascunhoDe(B), rascunhoDe(A2)], Ms = [A, B, A2];
const op = (M, i) => ({ quantas: 1000, lados: false, campo: M.TAMANHO_DO_CAMPO, encontros: enc === "1", ...(i === 1 ? { reuso: true } : {}) });
const monta = (i) => Ms[i].montarPista(rs[i], op(Ms[i], i));
for (let k = 0; k < 6; k++) for (let i = 0; i < 3; i++) monta(i);
const N = Number(nq), n = rs[0].blocos.length, t = [[], [], []];
let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const alvo = Math.floor(n / 2), k = Number(quantos);
let iguais = 0, diferentes = 0;
for (let q = 0; q < N; q++) {
  const dx = Math.round((rnd() - 0.5) * 60), dy = Math.round((rnd() - 0.5) * 60);
  if (modo === "alca") rs.forEach((r, i) => { const b = r.blocos.find((x) => x.tipo === "reta") || r.blocos[alvo]; b.params = { ...Ms[i].parametrosDoBloco(b.tipo, { ...b.params, comprimento: 300 + 10 * (q % 40) }), giro: b.params.giro || 0 }; });
  else for (const r of rs) for (let j = 0; j < k; j++) { const b = r.blocos[(alvo + j) % n]; b.x += dx; b.y += dy; }
  const ordem = q % 2 ? [0, 1, 2] : [2, 1, 0], sai = [];
  for (const i of ordem) { const t0 = performance.now(); sai[i] = monta(i); t[i].push(performance.now() - t0); }
  for (const x of sai) x.pista.msDosEncontros = 0;
  const ok = isDeepStrictEqual(sai[0], sai[1]) && JSON.stringify(sai[0]) === JSON.stringify(sai[1]);
  if (ok) iguais++; else diferentes++;
}
const med = (v) => { const o = [...v].sort((a, b) => a - b); return o[o.length >> 1]; };
const m = t.map(med);
console.log(JSON.stringify({ id, blocos: n, movidos: k, modo, encontros: enc === "1", quadros: N, base: +m[0].toFixed(2), cand: +m[1].toFixed(2), base2: +m[2].toFixed(2),
  ganho: +(100 * (m[1] / ((m[0] + m[2]) / 2) - 1)).toFixed(1), ruidoAA: +(100 * Math.abs(m[0] - m[2]) / ((m[0] + m[2]) / 2)).toFixed(1), iguais, diferentes, load1: readFileSync("/proc/loadavg", "utf8").split(" ")[0] }));
