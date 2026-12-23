// Quantos códigos, ao serem lidos, trazem -0 e deixam a chave da montagem nula?
import { readdirSync, readFileSync } from "node:fs";
import { codificar, decodificar, lerPista } from "./arv/codigo.js";
import { chaveDaMontagem } from "./arv/blocos.js";
const dir = "/tmp/gude-a38/textos/", codigos = new Map(); let defs = 0, semCodigo = 0; const motivos = {};
const guarda = (c, o) => { if (!codigos.has(c)) codigos.set(c, o); };
const tenta = (s, o) => { try { decodificar(s); guarda(s, o); return true; } catch { return false; } };
const vistas = new Set();
const anda = (v, o, k = "") => {
  if (typeof v === "string") { if (v.length >= 20) tenta(v, `${o}:${k}`); return; }
  if (!v || typeof v !== "object") return;
  if (Array.isArray(v.blocos) && v.blocos[0]?.tipo) {
    const j = JSON.stringify(v); if (!vistas.has(j)) { vistas.add(j); defs++;
      try { const c = codificar(JSON.parse(j), v.autor ?? ""); guarda(typeof c === "string" ? c : c.codigo, `${o}:${k}`); } catch (e) { semCodigo++; motivos[e.message] = (motivos[e.message] ?? 0) + 1; } }
    return;
  }
  for (const [q, w] of Object.entries(v)) anda(w, o, k ? `${k}/${q}` : q);
};
for (const f of readdirSync(dir)) {
  const t = readFileSync(dir + f, "utf8");
  if (f.endsWith(".json")) { try { anda(JSON.parse(t), f); continue; } catch {} }
  if (f.endsWith(".jsonl")) for (const l of t.split("\n")) { try { anda(JSON.parse(l), f); } catch {} }
  for (const m of t.matchAll(/[A-Za-z0-9._-]{20,}/g)) tenta(m[0], f);
}
const temZero = (v) => { let n = 0; JSON.stringify(v, (_, x) => { if (Object.is(x, -0)) n++; return x; }); return n; };
let lidos = 0, nulas = 0, difere = 0; const casos = [];
for (const [c, o] of codigos) {
  const p = decodificar(c); lidos++;
  const chave = chaveDaMontagem(p), copia = JSON.parse(JSON.stringify(p));
  if (chave === null) { nulas++; casos.push([o, p.nome, p.blocos.length, temZero(p)]); }
  if (chave === null && chaveDaMontagem(copia) === null) difere++;
}
// Controle: um -0 plantado tem de ser acusado; a mesma pista sem ele, não.
const q = JSON.parse(JSON.stringify(decodificar([...codigos.keys()][0]))); const limpa = chaveDaMontagem(q) !== null; q.blocos[0].x = -0;
console.log(JSON.stringify({ defs, semCodigo, motivos, codigos: lidos, nulas, nulasMesmoNaCopia: difere, controle: { limpa, plantadoAcusa: chaveDaMontagem(q) === null } }, null, 1));
for (const c of casos.slice(0, 60)) console.log(c.join(" | "));
