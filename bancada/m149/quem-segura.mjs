// Quem segura a pista: menor caminho da raiz até cada objeto com «ladoDasParedes», sem arestas fracas. uso: node quem-segura.mjs <arquivo.heapsnapshot>
import { readFileSync } from "node:fs";
const s = JSON.parse(readFileSync(process.argv[2], "utf8")), { nodes: N, edges: E, strings: T } = s, m = s.snapshot.meta, nf = m.node_fields.length, ef = m.edge_fields.length, et = m.edge_types[0], nt = m.node_types[0], total = N.length / nf;
const ini = new Uint32Array(total + 1); for (let i = 0; i < total; i++) ini[i + 1] = ini[i] + N[i * nf + 4];
const nomeE = (k) => { const t = et[E[k]]; return t === "element" || t === "hidden" ? `[${E[k + 1]}]` : T[E[k + 1]]; }, nome = (i) => `${nt[N[i * nf]]}:${T[N[i * nf + 1]].slice(0, 50)}`;
const alvos = new Set(); for (let i = 0; i < total; i++) if (nt[N[i * nf]] === "object") for (let k = ini[i] * ef; k < ini[i + 1] * ef; k += ef) if (et[E[k]] === "property" && T[E[k + 1]] === "ladoDasParedes") alvos.add(i);
const pai = new Int32Array(total).fill(-2), por = new Int32Array(total); pai[0] = -1; const fila = [0];
for (let q = 0; q < fila.length; q++) { const i = fila[q]; for (let k = ini[i] * ef; k < ini[i + 1] * ef; k += ef) { if (et[E[k]] === "weak") continue; const j = E[k + 2] / nf; if (pai[j] === -2) { pai[j] = i; por[j] = k; fila.push(j); } } }
console.log("pistas no heap:", alvos.size);
for (const a of alvos) { const c = []; for (let i = a; i > 0 && pai[i] >= 0; i = pai[i]) c.unshift(`${nomeE(por[i])} → ${nome(i)}`); console.log("\n" + (pai[a] === -2 ? "(só por referência fraca)" : c.join("\n  "))); }
