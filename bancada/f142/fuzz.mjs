// F142: montagem com reuso × a da base, a cada edição, com as peças congeladas (Object.freeze profundo).
// uso: node fuzz.mjs <base> <cand> <semente> [--passos 120] [--parte 1/4] [--dirigido]
// Comparação estrita: isDeepStrictEqual (NaN, -0, Set) + JSON (a ordem das chaves), sem msDosEncontros (é tempo).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { BANCADA } from "./comum.mjs";
const { values: o, positionals: [base, cand, semente] } = parseArgs({ allowPositionals: true, options: { passos: { type: "string", default: "120" }, parte: { type: "string", default: "1/1" }, dirigido: { type: "boolean" } } });
const A = await import(pathToFileURL(path.resolve(base, "blocos.js")).href), B = await import(pathToFileURL(path.resolve(cand, "blocos.js")).href);
let s = (Number(semente) * 7919 + 13) | 0; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000, ri = (n) => Math.floor(rnd() * n);
let pistas = Object.entries(A.PISTAS_OFICIAIS);
for (const p of ["pistas-estresse", "pistas-teste"]) for (const f of readdirSync(path.join(BANCADA, p)).sort()) if (f.endsWith(".json")) pistas.push([f.slice(0, -5), JSON.parse(readFileSync(path.join(BANCADA, p, f), "utf8"))]);
const ESPECIAIS = ["portal", "portal_saida", "botao", "porta", "canhao", "bumper", "caixa", "turbo_solto", "final", "arco", "comeco", "comeco_reto"].filter((t) => A.BLOCOS[t]);
const doEncontro = [...A.BLOCOS_DO_ENCONTRO];
if (o.dirigido) {   // pequenas, cheias de Portal, Botão, Porta e peças de pista umas em cima das outras
  pistas = Array.from({ length: 40 }, (_, k) => [`dirigida-${k}`, { nome: "D", tema: "classico", jogo: k % 2 ? "2.97" : null, blocos: Array.from({ length: 6 + ri(16) }, (_, i) => { const b = A.blocoNovo(i ? (rnd() < 0.5 ? ESPECIAIS : doEncontro)[ri(rnd() < 0.5 ? 99 : 7) % (i ? 7 : 1)] || "reta" : "comeco", i + 1, ri(2400) - 1200, ri(2400) - 1200, ri(8) * 45); return b; }) }]);
}
const total = pistas.length, [parte, partes] = o.parte.split("/").map(Number); pistas = pistas.filter((_, i) => i % partes === parte - 1);
const rascunho = (M, d) => { const r = JSON.parse(JSON.stringify({ nome: d.nome, tema: d.tema, blocos: d.blocos, jogo: d.jogo || null })); if (M.emSequencia(r.blocos)) r.blocos = M.encadear(r.blocos); for (const b of r.blocos) b.params = { ...M.parametrosDoBloco(b.tipo, b.params), giro: M.normalizarGiro(Number(b.params?.giro) || 0) }; return r; };
const vistos = new WeakSet(); const congelar = (v) => { if (v && typeof v === "object" && !vistos.has(v) && !(v instanceof Set)) { vistos.add(v); Object.freeze(v); for (const k of Object.values(v)) congelar(k); } };
const c = { pistas: pistas.length, totalDePistas: total, rapidas: 0, completas: 0, comErroIgual: 0, reaproveitadas: 0, blocos: 0, comEncontro: 0, comPortal: 0, comBotaoOuPorta: 0, diferentes: 0 }, exemplos = [];
const montar = (M, r, op) => { try { const a = M.montarPista(r, { quantas: 1000, campo: M.TAMANHO_DO_CAMPO, ...op }); a.pista.msDosEncontros = 0; return a; } catch (e) { return { lancou: String(e) }; } };
const conferir = (a, b, onde) => { if (a.lancou) c.comErroIgual++; if (!isDeepStrictEqual(a, b) || JSON.stringify(a) !== JSON.stringify(b)) { c.diferentes++; if (exemplos.length < 5) exemplos.push(onde); } };
const tipos = Object.keys(A.BLOCOS);
for (const [id, def] of pistas) {
  const ra = rascunho(A, def), rb = rascunho(B, def); let prox = Math.max(0, ...ra.blocos.map((b) => Number(b.id) || 0)) + 1, antes = new Map(), foto = JSON.stringify(ra.blocos);
  for (let passo = 0; passo < Number(o.passos); passo++) {
    const n = ra.blocos.length, r = rnd(), i = ri(n || 1), j = ri(n || 1), longe = rnd() < 0.15 ? 5000 : 90, dx = Math.round((rnd() - 0.5) * longe) + (rnd() < 0.3 ? 0.125 : 0), dy = Math.round((rnd() - 0.5) * longe), g = ri(721) - 360, k = 1 + ri(5), v = rnd(), w = rnd();
    const tipo = o.dirigido ? (v < 0.6 ? ESPECIAIS : doEncontro)[ri(v < 0.6 ? ESPECIAIS.length : doEncontro.length)] : tipos[ri(tipos.length)];
    const f =
      !n || r < 0.08 ? (R, M) => { if (R.blocos.length < (o.dirigido ? 26 : 220)) R.blocos.splice(Math.min(i, R.blocos.length), 0, M.blocoNovo(tipo, prox, dx * 3, dy * 3, g)); }
      : r < 0.42 ? (R) => { const b = R.blocos[i]; b.x += dx; b.y += dy; }
      : r < 0.5 ? (R) => { for (let q = 0; q < k; q++) { const b = R.blocos[(i + q) % n]; b.x += dx; b.y += dy; } }
      : r < 0.59 ? (R, M) => { const b = R.blocos[i]; b.params.giro = M.normalizarGiro((b.params.giro || 0) + g); }
      : r < 0.73 ? (R, M) => { const b = R.blocos[i], cs = M.BLOCOS[b.tipo].params; if (!cs.length) return; const q = cs[Math.floor(v * cs.length)]; const x = q.opcoes ? q.opcoes[Math.floor(w * q.opcoes.length)][0] : q.min + Math.round((q.max - q.min) * w / (q.passo || 1)) * (q.passo || 1);
          if (w < 0.5) b.params[q.id] = x; else b.params = { ...M.parametrosDoBloco(b.tipo, { ...b.params, [q.id]: x }), giro: b.params.giro || 0 }; }   // (no lugar ou trocando o objeto)
      : r < 0.78 ? (R) => { if (R.blocos.length > 2) R.blocos.splice(i, 1); }
      : r < 0.88 ? (R, M) => { const a = R.blocos[i], b = R.blocos[j], s = a !== b && M.conexoesDoBloco(a).saida; if (s && M.conexoesDoBloco(b).entrada) M.encaixarEntrada(b, s); }
      : r < 0.91 ? (R) => { [R.blocos[i], R.blocos[j]] = [R.blocos[j], R.blocos[i]]; }
      : r < 0.93 ? (R) => { R.blocos.reverse(); }
      : r < 0.95 ? (R) => { R.blocos[i] = JSON.parse(JSON.stringify(R.blocos[i])); }
      : r < 0.96 ? (R) => { R.blocos[i].id = R.blocos[j].id; }   // (id repetido)
      : r < 0.97 ? (R) => { R.blocos[i].tipo = tipo; }            // (o tipo trocado no mesmo objeto: o editor não faz)
      : r < 0.98 ? (R) => { R.jogo = R.jogo ? null : "2.97"; }     // (muda o sInteiro)
      : r < 0.99 ? (R) => { R.blocos[i].x = [-0, NaN, "12", 1e7][k % 4]; }
      : (R) => { R.blocos = JSON.parse(foto); };                  // (desfazer)
    f(ra, A); f(rb, B); prox++;
    if (passo % 25 === 0) foto = JSON.stringify(ra.blocos);
    const encontros = w < 0.75, a = montar(A, ra, { lados: false, encontros }), b = montar(B, rb, { lados: false, encontros, reuso: true });
    conferir(a, b, { id, passo }); c.rapidas++;
    if (b.pista) {
      const p = b.pista; c.blocos += p.blocos.length; c.comEncontro += p.paredesTiradas.length > 0; c.comPortal += p.portais.length + p.saidasDePortal.length > 0; c.comBotaoOuPorta += p.botoes.length + p.portas.length > 0;
      const agora = new Map(p.blocos.map((q) => [q.formas, 1])); for (const q of agora.keys()) if (antes.has(q)) c.reaproveitadas++; antes = agora;
      congelar(b);
    }
    if (passo % 10 === 0) { conferir(montar(A, ra, {}), montar(B, rb, {}), { id, passo, completa: true }); c.completas++; }
  }
}
console.log(JSON.stringify({ semente, parte: o.parte, dirigido: !!o.dirigido, ...c, exemplos }));
process.exitCode = c.diferentes ? 1 : 0;
