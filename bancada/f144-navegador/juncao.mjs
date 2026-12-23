// Prova da junção F144 + reuso no arrasto: sequências como as do editor, contra a v2.97, valor a valor (Object.is).
// uso: node juncao.mjs <JI|E1|E2|E3> <pista> <semente> <edições> [segundos]
// O rascunho da candidata é VIVO: o arrasto muda os mesmos objetos (é por eles que o reuso guarda as peças) e desfazer/refazer cria novos,
// como voltarPara. Cada gesto faz de 2 a 6 montagens rápidas ({ lados: false, reuso: true }) e, ao soltar, a completa ({ anterior }).
// Tudo o que a candidata devolve é congelado: quem escrever numa peça, compartilhada ou não, lança erro. E, depois das rápidas, a completa
// guardada é comparada de novo com a da v2.97 daquele momento.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { definicaoDaPista } from "../pista.mjs";
const [arvore, id, sementeArg, nArg, segArg] = process.argv.slice(2), raiz = path.resolve(import.meta.dirname, "arvores");
const imp = (a) => import(pathToFileURL(path.join(raiz, a, "blocos.js")).href), V = await imp("VI"), J = await imp(arvore);
let s = (Number(sementeArg) * 2654435761 + [...id].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 11)) >>> 0;
const sorte = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ate = (n) => Math.floor(sorte() * n), um = (l) => l[ate(l.length)], copia = (v) => JSON.parse(JSON.stringify(v));
const def = copia(definicaoDaPista(V, id));
if (V.emSequencia(def.blocos)) def.blocos = V.encadear(def.blocos, 1000);
for (const b of def.blocos) b.params = { ...V.parametrosDoBloco(b.tipo, b.params), giro: V.normalizarGiro(Number(b.params?.giro) || 0) };
const N0 = def.blocos.length, tipos = Object.keys(V.BLOCOS), campo = V.TAMANHO_DO_CAMPO;
const R = { arvore, pista: id, semente: Number(sementeArg), edicoes: 0, gestos: 0, rapidas: 0, rapidasSemEncontros: 0, completas: 0, guardadaConferida: 0, blocosReaproveitados: 0, blocosRefeitos: 0, ladosCopiados: 0, ladosRefeitos: 0, completasSemAtalho: 0,
  pecasDaRapidaNaCompleta: 0, comParedesTiradas: 0, comMiolos: 0, comErrosNaPista: 0, lancaramIgual: 0, valores: { paredes: 0, lados: 0, pisos: 0, miolos: 0, avisos: 0, erros: 0, resto: 0 }, diferentes: 0, primeiras: [], ops: {} };
// ---------- comparação ----------
let onde = null, n = 0;
function igual(a, b, cam) {
  if (a === null || typeof a !== "object") { n++; if (Object.is(a, b)) return true; onde = [cam, a, b]; return false; }
  if (b === null || typeof b !== "object" || a.constructor !== b.constructor) { onde = [cam, "tipo"]; return false; }
  if (Array.isArray(a)) { if (a.length !== b.length) { onde = [cam + ".length", a.length, b.length]; return false; } for (let i = 0; i < a.length; i++) if (!igual(a[i], b[i], cam)) { onde[0] += `[${i}]`; return false; } return true; }
  if (a instanceof Map || a instanceof Set) return igual([...a], [...b], cam);
  const ka = Object.keys(a), kb = Object.keys(b); if (ka.join() !== kb.join()) { onde = [cam, ka.join(), kb.join()]; return false; }
  for (const k of ka) if (!igual(a[k], b[k], cam + "." + k)) return false;
  return true;
}
function comparar(certa, nova, op, completa) {
  const pv = { ...certa.pista, msDosEncontros: 0 }, pj = { ...nova.pista, msDosEncontros: 0 }, resto = (p) => { const { paredes, ladoDasParedes, pisos, ...r } = p; return r; }, fora = ({ pista, chaoDosBlocos, erros, avisos, ...r }) => r;
  const partes = [["paredes", pv.paredes, pj.paredes], ["lados", pv.ladoDasParedes, pj.ladoDasParedes], ["pisos", pv.pisos, pj.pisos], ["avisos", certa.avisos, nova.avisos], ["erros", certa.erros, nova.erros], ["resto", [resto(pv), fora(certa)], [resto(pj), fora(nova)]]];
  if (completa) partes.push(["miolos", certa.chaoDosBlocos, nova.chaoDosBlocos]);   // (pisos e miolos de cada bloco; a rápida com reuso não os devolve todos, e ninguém os lê)
  for (const [k, a, b] of partes) { n = 0; if (!igual(a, b, k)) { R.diferentes++; if (R.primeiras.length < 4) R.primeiras.push({ edicao: R.edicoes, op, parte: k, onde }); } R.valores[k] += n; }
}
const vistos = new WeakSet();
const congelar = (v) => { if (v === null || typeof v !== "object" || vistos.has(v)) return; vistos.add(v); if (v instanceof Map || v instanceof Set) { for (const x of v instanceof Map ? v.values() : v) congelar(x); return; } Object.freeze(v); for (const x of Object.values(v)) congelar(x); };
const LISTAS = ["zonas", "pisos", "paredes", "postes", "obstaculos", "turbos", "bumpers", "caixas", "rotores", "canhoes", "funis"];
const pecas = (a) => [...LISTAS.flatMap((k) => a.pista[k]), ...a.pista.blocos.flatMap((b) => [b.formas, b.caixa, b.caminho])];
// ---------- montagens ----------
const montar = (M, d, o) => { try { return M.montarPista(d, { quantas: 1000, campo, ...o }); } catch (e) { return { lancou: String(e) }; } };
let anterior = null, certaAnterior = null, daRapida = new WeakSet(), formasAntes = new Set(), prontos;
globalThis.contarLados = (p) => { prontos = p; };
function lancou(a, b, op) { if (!a.lancou && !b.lancou) return false; if (a.lancou === b.lancou) R.lancaramIgual++; else { R.diferentes++; if (R.primeiras.length < 4) R.primeiras.push({ edicao: R.edicoes, op, parte: "exceção", onde: [a.lancou || "nada", b.lancou || "nada"] }); } return true; }
function rapida(op, encontros) {
  const certa = montar(V, copia(def), { lados: false, encontros }), nova = montar(J, def, { lados: false, encontros, reuso: true });
  R.rapidas++; if (!encontros) R.rapidasSemEncontros++;
  if (lancou(certa, nova, op)) return;
  comparar(certa, nova, op + ":rapida", false); congelar(nova);
  const f = new Set(nova.pista.blocos.map((b) => b.formas)); for (const x of f) formasAntes.has(x) ? R.blocosReaproveitados++ : R.blocosRefeitos++; formasAntes = f;
  for (const x of pecas(nova)) daRapida.add(x);
}
function completa(op) {
  if (anterior && op.startsWith("arraste")) { const { chaoDosBlocos, ...x } = certaAnterior, { chaoDosBlocos: c, ...y } = anterior; void x; void y; comparar(certaAnterior, anterior, op + ":guardada", true); R.guardadaConferida++; }
  const certa = montar(V, copia(def), {}); prontos = null; const nova = montar(J, def, { anterior });
  R.completas++; if (lancou(certa, nova, op)) return;
  comparar(certa, nova, op, true); congelar(nova);
  if (prontos) { let c = 0; for (const x of prontos) if (x !== undefined) c++; R.ladosCopiados += c; R.ladosRefeitos += prontos.length - c; } else R.completasSemAtalho++;
  for (const x of pecas(nova)) if (daRapida.has(x)) R.pecasDaRapidaNaCompleta++;
  if (certa.pista.paredesTiradas.length) R.comParedesTiradas++; if (certa.erros.length) R.comErrosNaPista++; if ([...certa.chaoDosBlocos.values()].some((q) => q.miolos.length)) R.comMiolos++;
  anterior = nova; certaAnterior = certa;
}
// ---------- histórico e operações ----------
let historico = [], refeitos = [], foto = JSON.stringify(def.blocos);
const anotar = () => { const f = JSON.stringify(def.blocos); if (f === foto) return; historico.push(foto); if (historico.length > 60) historico.shift(); refeitos = []; foto = f; };
const voltarPara = (f) => { def.blocos = JSON.parse(f); foto = f; };
const desfazer = () => { if (historico.length) { refeitos.push(foto); voltarPara(historico.pop()); } }, refazer = () => { if (refeitos.length) { historico.push(foto); voltarPara(refeitos.pop()); } };
const novoId = () => Math.max(0, ...def.blocos.map((b) => Number(b.id) || 0)) + 1, giros = [90, -90, 45, -45, 30, 1];
const grupo = (k = 20) => { const i = ate(Math.max(1, def.blocos.length - k + 1)); return def.blocos.slice(i, i + k); };
const girar = (bs, g) => { const cx = bs.reduce((t, b) => t + b.x, 0) / bs.length, cy = bs.reduce((t, b) => t + b.y, 0) / bs.length, a = g * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); for (const b of bs) { const dx = b.x - cx, dy = b.y - cy; b.x = Math.round((cx + dx * co - dy * si) * 1000) / 1000; b.y = Math.round((cy + dx * si + dy * co) * 1000) / 1000; b.params.giro = V.normalizarGiro((b.params.giro || 0) + g); } };
function arrastar(bs, op) {
  const encontros = sorte() < 0.6, passos = 2 + ate(5), longe = sorte() < 0.2 ? 1500 : 90, origem = bs.map((b) => [b.x, b.y]), eixo = sorte(); R.gestos++;
  const alvo = sorte() < 0.35 ? um(def.blocos) : null;   // (uma parte dos gestos vai para cima de outra peça: encontros abrindo e fechando)
  for (let k = 1; k <= passos; k++) {
    let dx = alvo ? (alvo.x - bs[0].x) * 0.6 + (sorte() - 0.5) * 40 : (sorte() - 0.5) * longe, dy = alvo ? (alvo.y - bs[0].y) * 0.6 + (sorte() - 0.5) * 40 : (sorte() - 0.5) * longe;
    if (eixo < 0.25) dy = 0; else if (eixo < 0.5) dx = 0;   // (metade dos gestos anda num eixo só: sem isso, a mudança no outro escondia o erro plantado E2)
    for (const b of bs) { b.x += dx; b.y += dy; }
    rapida(op, encontros);
    if (sorte() < 0.03) { desfazer(); completa(op + ":desfazer no meio"); bs = bs.map((b) => def.blocos.find((q) => q.id === b.id)).filter(Boolean); if (!bs.length) return; }   // (Ctrl+Z com o botão apertado)
  }
  if (sorte() < 0.12) { bs.forEach((b, i) => { if (origem[i]) [b.x, b.y] = origem[i]; }); rapida(op, encontros); }   // (volta ao lugar e solta)
}
const ops = {
  arraste() { arrastar([um(def.blocos)], "arraste"); },
  "arraste grupo"() { arrastar(grupo(), "arraste grupo"); },
  "arraste alça"() { const b = um(def.blocos), ks = V.BLOCOS[b.tipo].params.filter((c) => !c.opcoes && Number.isFinite(c.min)), encontros = sorte() < 0.6; if (!ks.length) return arrastar([b], "arraste"); R.gestos++; const c = um(ks); for (let k = 0; k < 3; k++) { b.params = { ...V.parametrosDoBloco(b.tipo, { ...b.params, [c.id]: c.min + (c.max - c.min) * sorte() * 0.7 }), giro: b.params.giro || 0 }; rapida("arraste alça", encontros); } },
  "arraste novo"() { const v = um(def.blocos), b = V.blocoNovo(um(tipos), novoId(), v.x + 300, v.y - 300, 0); if (def.blocos.length > N0 * 1.15 + 3) return ops.apagar(); def.blocos.push(b); arrastar([b], "arraste novo"); },
  girar() { girar([um(def.blocos)], um(giros)); }, "girar grupo"() { girar(grupo(), um(giros)); },
  apagar() { if (def.blocos.length > Math.max(3, N0 * 0.75)) def.blocos.splice(ate(def.blocos.length), 1); else ops.colar(); },
  "apagar grupo"() { if (def.blocos.length > Math.max(25, N0 * 0.9)) { const g = new Set(grupo(8)); def.blocos = def.blocos.filter((b) => !g.has(b)); } else ops.colar(); },
  colar() { if (def.blocos.length > N0 * 1.15 + 3) return ops.apagar(); let i = novoId(); for (const b of copia(grupo(1 + ate(4)))) { b.id = i++; b.x += 60; b.y += 60; def.blocos.push(b); } },
  desfazer() { for (let k = ate(3); k >= 0; k--) desfazer(); return true; }, refazer() { refazer(); return true; },
  reordenar() { const [b] = def.blocos.splice(ate(def.blocos.length), 1); def.blocos.splice(ate(def.blocos.length + 1), 0, b); },
  espelhar() { const b = um(def.blocos); b.espelhado = !b.espelhado; },
  encaixar() { const a = um(def.blocos), b = um(def.blocos), so = a !== b && V.conexoesDoBloco(b, 1000).saidas[0]; if (so && V.conexoesDoBloco(a, 1000).entradas.length) { const r = V.encaixarEntrada(a, so, 1000); if (r && Number.isFinite(r.x)) { a.x = r.x; a.y = r.y; a.params = { ...a.params, giro: r.giro ?? r.params?.giro ?? a.params.giro }; } } },
};
const pesos = { arraste: 30, "arraste grupo": 9, "arraste alça": 6, "arraste novo": 5, girar: 10, "girar grupo": 3, apagar: 6, "apagar grupo": 1, colar: 4, desfazer: 12, refazer: 7, reordenar: 2, espelhar: 2, encaixar: 5 }, total = Object.values(pesos).reduce((a, b) => a + b);
const t0 = Date.now(); completa("abrir");
for (let k = 0; k < Number(nArg) && (Date.now() - t0) / 1000 < Number(segArg || 1e9); k++) {
  let r = sorte() * total, op = "arraste"; for (const [o, p] of Object.entries(pesos)) if ((r -= p) < 0) { op = o; break; }
  R.edicoes++; R.ops[op] = (R.ops[op] || 0) + 1;
  if (!ops[op]() || op.startsWith("arraste")) anotar();
  completa(op);
}
R.segundos = (Date.now() - t0) / 1000; R.pedidas = Number(nArg);
console.log(JSON.stringify(R));
