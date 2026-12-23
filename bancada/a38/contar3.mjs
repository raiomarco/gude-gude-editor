// Oficiais + pistas sorteadas: quantas perdem o reaproveitamento por -0, e se o conserto muda alguma resposta.
import { readdirSync, readFileSync } from "node:fs";
import { codificar, decodificar } from "./arv/codigo.js";
import { PISTAS_OFICIAIS, chaveDaMontagem, montarPista, encaixar, conexoesDoBloco } from "./arv/blocos.js";
const T = "./textos/", defs = new Map();
const anda = (v, n = "") => { if (!v || typeof v !== "object") return; if (Array.isArray(v.blocos) && v.blocos[0]?.tipo) { defs.set(JSON.stringify(v), n || v.nome); return; } for (const [k, w] of Object.entries(v)) anda(w, k); };
for (const f of readdirSync(T)) if (f.endsWith(".json")) try { anda(JSON.parse(readFileSync(T + f, "utf8"))); } catch {}
for (const [k, v] of Object.entries(PISTAS_OFICIAIS)) defs.set(JSON.stringify(v), k);
const cod = (d) => { const c = codificar(d, "Teste"); return typeof c === "string" ? c : c.codigo; };
let s = 20261223; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const CAMPO = 32000;
const resp = (p) => { const a = montarPista(p, { quantas: 1000, campo: CAMPO }); return { ok: a.ok, erros: a.erros, a }; };
const semMenos = (v) => JSON.stringify(v, (_, x) => (Object.is(x, -0) ? 0 : x instanceof Map ? [...x] : x instanceof Set ? [...x] : ArrayBuffer.isView(x) ? [...x] : x));
const conta = { oficiais: [0, 0], sorteadas: [0, 0], recusadas: 0, conserto: { conferidas: 0, respostaDiferente: 0, montagemDiferente: 0 } }, onde = {}, motivos = {};
const ver = (c, g, nome) => {
  const p = decodificar(c), n = chaveDaMontagem(p) === null; conta[g][0]++;
  if (!n) return; conta[g][1]++;
  p.blocos.forEach((b) => { const an = (v, k) => { if (Object.is(v, -0)) onde[k] = (onde[k] ?? 0) + 1; else if (v && typeof v === "object") for (const [q, w] of Object.entries(v)) an(w, k ? `${k}.${q}` : q); }; an(b, ""); });
  if (g === "oficiais") console.log("nula:", nome, p.blocos.length);
  if (conta.conserto.conferidas < 150) { conta.conserto.conferidas++; const A = resp(p), B = resp({ ...p, blocos: JSON.parse(JSON.stringify(p.blocos)) });
    if (A.ok !== B.ok || semMenos(A.erros) !== semMenos(B.erros)) conta.conserto.respostaDiferente++; else if (semMenos(A.a) !== semMenos(B.a)) conta.conserto.montagemDiferente++; }
};
const pecas = [], porGiro = {}; let antes = 0;
for (const [j, nome] of defs) { const d = JSON.parse(j); pecas.push(...d.blocos.filter((b) => !["comeco", "final"].includes(b.tipo) && !b.x && !b.y && !b.de && !b.params?.giro).map((b) => ({ tipo: b.tipo, params: b.params ?? {} })));
  try { ver(cod({ ...d, nome: String(nome).slice(0, 30).replace(/[^\p{L}\d ]/gu, " ") }), "oficiais", nome); } catch (e) { console.log("fora:", nome, "|", e.message.slice(0, 80)); } }
console.log("peças no sorteio:", pecas.length, [...new Set(pecas.map((p) => p.tipo))].join(","));
const fim = Date.now() + 50000;
while (conta.sorteadas[0] < 2000 && Date.now() < fim) {
  const n = 4 + Math.floor(r() * 25), G = [90, 180, -90, 45][conta.sorteadas[0] % 4], b = [{ id: 1, tipo: "comeco", x: 0, y: 0, params: { giro: G } }];
  for (let i = 0; i < n; i++) b.push({ id: i + 2, ...structuredClone(pecas[Math.floor(r() * pecas.length)]) });
  b.push({ id: n + 2, tipo: "final" });
  const P = Math.floor(conta.sorteadas[0] / 4) % 2 ? 0 : 1000 * Math.floor(r() * 5 - 2);
  b[0].x = P; b[0].y = P; let k = null;
  for (const q of b) { q.x ??= 0; q.y ??= 0; q.espelhado = false; q.params ??= {}; if (k) encaixar(q, "entrada", 0, k); k = conexoesDoBloco(q).saida ?? k; }
  try { ver(cod({ nome: "Sorteada", modo: "cima", blocos: b }), "sorteadas"); const pg = `${G}${P ? "" : " na origem"}`, q = (porGiro[pg] ??= [0, 0]); q[0]++; if (conta.sorteadas[1] > antes) q[1]++; antes = conta.sorteadas[1]; } catch (e) { conta.recusadas++; motivos[e.message.slice(0, 70)] = (motivos[e.message.slice(0, 70)] ?? 0) + 1; if (conta.recusadas > 20000) break; }
}
console.log(JSON.stringify(conta), "\nporGiro:", JSON.stringify(porGiro), "\nonde:", JSON.stringify(onde), "\nrecusas:", JSON.stringify(Object.entries(motivos).sort((a, b) => b[1] - a[1]).slice(0, 4)));
