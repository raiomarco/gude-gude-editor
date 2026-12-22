// Fuzz: montagem rápida com reuso (cand) contra a montagem rápida da base, a cada passo de edição.
// uso: node fuzz-reuso.mjs <base> <cand> <passos por pista> <semente> [congelar 0|1]
import { readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
const [base, cand, np = "150", sem = "1", congelar = "1"] = process.argv.slice(2);
const A = await import(pathToFileURL(`${base}/blocos.js`).href + "?a");
const B = await import(pathToFileURL(`${cand}/blocos.js`).href + "?b");
let s = Number(sem) * 7919 + 13; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const ri = (n) => Math.floor(rnd() * n);
const raiz = "/tmp/gude-a29-w/banc/bancada/";
const pistas = [];
for (const pasta of ["pistas-estresse", "pistas-teste"]) for (const f of readdirSync(raiz + pasta)) if (f.endsWith(".json")) pistas.push([f.slice(0, -5), JSON.parse(readFileSync(`${raiz}${pasta}/${f}`, "utf8"))]);
for (const id of Object.keys(A.PISTAS_OFICIAIS)) pistas.push([id, A.PISTAS_OFICIAIS[id]]);
function rascunhoDe(M, def0) {
  const r = JSON.parse(JSON.stringify({ nome: def0.nome, tema: def0.tema, blocos: def0.blocos, jogo: def0.jogo || null }));
  if (M.emSequencia(r.blocos)) r.blocos = M.encadear(r.blocos);
  for (const b of r.blocos) b.params = { ...M.parametrosDoBloco(b.tipo, b.params), giro: M.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return r;
}
const congela = (o, vistos = new Set()) => { if (o && typeof o === "object" && !vistos.has(o) && !(o instanceof Map) && !(o instanceof Set)) { vistos.add(o); Object.freeze(o); for (const v of Object.values(o)) congela(v, vistos); } return o; };
const tipos = Object.keys(A.BLOCOS);
let comparacoes = 0, diferentes = 0, completas = 0, erros = 0, acertos = 0;
const exemplos = [];
for (const [id, def0] of pistas) {
  const ra = rascunhoDe(A, def0), rb = rascunhoDe(B, def0);
  let prox = Math.max(0, ...ra.blocos.map((b) => Number(b.id) || 0)) + 1;
  const ambos = (f) => { f(ra, A); f(rb, B); };
  for (let passo = 0; passo < Number(np); passo++) {
    const n = ra.blocos.length, r = rnd(), i = ri(Math.max(1, n)), j = ri(Math.max(1, n));
    const dx = Math.round((rnd() - 0.5) * (rnd() < 0.2 ? 4000 : 80)), dy = Math.round((rnd() - 0.5) * (rnd() < 0.2 ? 4000 : 80));
    const g = Math.round((rnd() - 0.5) * 360), k = 1 + ri(5), tipo = tipos[ri(tipos.length)], v = rnd(), frac = rnd() < 0.3;
    if (n === 0 || r < 0.08) ambos((R, M) => { if (R.blocos.length < 230) R.blocos.splice(Math.min(i, R.blocos.length), 0, M.blocoNovo(tipo, prox, dx * 3, dy * 3, g)); });
    else if (r < 0.45) ambos((R) => { const b = R.blocos[i]; b.x += frac ? dx + 0.125 : dx; b.y += dy; });
    else if (r < 0.55) ambos((R) => { for (let q = 0; q < k; q++) { const b = R.blocos[(i + q) % n]; b.x += dx; b.y += dy; } });
    else if (r < 0.65) ambos((R, M) => { const b = R.blocos[i]; b.params.giro = M.normalizarGiro((b.params.giro || 0) + g); });
    else if (r < 0.78) ambos((R, M) => { const b = R.blocos[i], cs = M.BLOCOS[b.tipo].params.filter((c) => !c.opcoes); if (!cs.length) return; const c = cs[Math.floor(v * cs.length)]; b.params = { ...M.parametrosDoBloco(b.tipo, { ...b.params, [c.id]: c.min + Math.round(((c.max - c.min) * ((v * 97) % 1)) / (c.passo || 1)) * (c.passo || 1) }), giro: b.params.giro || 0 }; });
    else if (r < 0.83) ambos((R) => { if (R.blocos.length > 2) R.blocos.splice(i, 1); });
    else if (r < 0.93) ambos((R, M) => { if (i === j) return; const a = R.blocos[i], b = R.blocos[j], ka = M.conexoesDoBloco(a).saida; if (!ka || !M.conexoesDoBloco(b).entrada) return; try { M.encaixarEntrada(b, ka); } catch (e) { /* igual nos dois */ } });
    else if (r < 0.96) ambos((R) => { const t = R.blocos[i]; R.blocos[i] = R.blocos[j]; R.blocos[j] = t; });
    else if (r < 0.98) ambos((R) => { R.blocos[i] = JSON.parse(JSON.stringify(R.blocos[i])); });
    else ambos((R) => { R.blocos[i].id = R.blocos[j].id; });   // (id repetido)
    prox++;
    const enc = rnd() < 0.7;
    let a, b, ea = null, eb = null;
    try { a = A.montarPista(ra, { quantas: 1000, lados: false, campo: A.TAMANHO_DO_CAMPO, encontros: enc }); } catch (e) { ea = String(e); }
    try { b = B.montarPista(rb, { quantas: 1000, lados: false, campo: B.TAMANHO_DO_CAMPO, encontros: enc, reuso: true }); } catch (e) { eb = String(e); }
    comparacoes++;
    if (ea || eb) { erros++; if (ea !== eb) { diferentes++; if (exemplos.length < 5) exemplos.push({ id, passo, ea, eb }); } continue; }
    a.pista.msDosEncontros = 0; b.pista.msDosEncontros = 0;
    if (!(isDeepStrictEqual(a, b) && JSON.stringify(a) === JSON.stringify(b))) { diferentes++; if (exemplos.length < 5) exemplos.push({ id, passo }); }
    if (congelar === "1") congela(b.pista);
    if (passo % 12 === 0) {
      const ca = A.montarPista(ra, { quantas: 1000, campo: A.TAMANHO_DO_CAMPO }), cb = B.montarPista(rb, { quantas: 1000, campo: B.TAMANHO_DO_CAMPO });
      ca.pista.msDosEncontros = 0; cb.pista.msDosEncontros = 0; completas++;
      if (!(isDeepStrictEqual(ca, cb) && JSON.stringify(ca) === JSON.stringify(cb))) { diferentes++; if (exemplos.length < 5) exemplos.push({ id, passo, completa: true }); }
    }
  }
}
console.log(JSON.stringify({ pistas: pistas.length, comparacoes, completas, comErroIgual: erros, diferentes, exemplos, semente: sem, congelar }));
