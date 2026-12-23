// Conta 2: quantas vezes blocos.js (v2.97) limpa o cache de geometria (mais de 400 entradas), por montagem.
// uso: node geometria.mjs acervo | sorteadas <parte 0..3>
// M149_LIMITE=100|200|250: controle, o contador tem de acusar limpezas.
// Cada pista num módulo novo: duas montagens completas seguidas (abrir; editar de novo) e duas rápidas (lados: false). «novas» = geometrias calculadas; «chaves» = as diferentes que a montagem pede.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { definicaoDaPista } from "../pista.mjs";
const [modo, parte] = process.argv.slice(2), dir = path.join(import.meta.dirname, "arvores", "V");
const trocar = (s, de, para) => { if (s.split(de).length !== 2) throw new Error("não achei 1x: " + de); return s.replace(de, () => para); };
let fonte = readFileSync(path.join(dir, "blocos.js"), "utf8");
fonte = trocar(fonte, "const cache = new Map();", "const cache = new Map(); export const limparGeometria = () => cache.clear();");
fonte = trocar(fonte, "  if (cache.has(chave)) return cache.get(chave);", "  K.chaves.add(chave);\n  if (cache.has(chave)) return cache.get(chave);\n  K.novas++;");
fonte = trocar(fonte, "  if (cache.size > 400) cache.clear();", "  if (cache.size > K.limite) { cache.clear(); K.limpezas++; }");
const copia = path.join(dir, `blocos-contado-${modo}${parte ?? ""}.mjs`); writeFileSync(copia, fonte);
globalThis.K = { limite: 400, chaves: new Set(), novas: 0, limpezas: 0 };
let vez = 0; const novo = () => import(pathToFileURL(copia).href + "?" + vez++);
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const aberta = (B, d) => { d = JSON.parse(JSON.stringify(d)); if (B.emSequencia(d.blocos)) d.blocos = B.encadear(d.blocos, 1000); for (const b of d.blocos) b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: B.normalizarGiro(Number(b.params?.giro) || 0) }; return d; };
const montar = (B, d, lados) => { K.chaves = new Set(); K.novas = K.limpezas = 0; const t = performance.now(), a = B.montarPista(d, { quantas: 1000, lados, campo: B.TAMANHO_DO_CAMPO }); return { ms: +(performance.now() - t).toFixed(2), chaves: K.chaves.size, novas: K.novas, limpezas: K.limpezas, paredes: a.pista.paredes.length, erros: a.erros.length }; };
async function contar(id, def, pronta = false) {
  K.limite = Number(process.env.M149_LIMITE || 400); K.limpezas = 0; const B = await novo(), d = pronta ? JSON.parse(JSON.stringify(def)) : aberta(B, def), r = { id, pecas: d.blocos.length, limpezasAoAbrir: K.limpezas, diferentes: new Set(d.blocos.map((b) => b.tipo + JSON.stringify({ ...b.params, giro: 0 }))).size };
  r.completa = [montar(B, d, true), montar(B, d, true)]; r.rapida = [montar(B, d, false), montar(B, d, false)];
  // o que custa a montagem logo depois de uma limpeza (cache vazio) e a de sempre, no mesmo módulo aquecido, em A/B/B/A
  for (const [nome, lados] of [["completa", true], ["rapida", false]]) { const v = { cheio: [], vazio: [] }; for (let i = 0; i < 4; i++) for (const x of ["cheio", "vazio", "vazio", "cheio"]) { if (x === "vazio") B.limparGeometria(); v[x].push(montar(B, d, lados).ms); } (r.depoisDeLimpar ??= {})[nome] = { cheio: +med(v.cheio).toFixed(2), vazio: +med(v.vazio).toFixed(2) }; }
  // uma medida mudando sem parar (montagens rápidas, um valor novo em cada): de quantas em quantas mudanças o cache limpa
  const alvo = d.blocos.find((b) => b.tipo === "reta" || b.tipo === "curva"); if (alvo && ["tudo-caro", "cima4", "livre-1", "livre-2"].includes(id)) { const k = alvo.tipo === "reta" ? "comprimento" : "raio", era = alvo.params[k], quando = []; for (let i = 0; i < 420; i++) { alvo.params[k] = 400 + 0.5 * (i + 1); if (montar(B, d, false).limpezas) quando.push(i + 1); } alvo.params[k] = era; r.mudancas = { montagens: 420, limpezasNaMudanca: quando }; }
  // custo: o mesmo módulo com limite 400 e com limite alto, já aquecidos, em A/B/B/A
  if (r.completa[1].limpezas || r.rapida[1].limpezas) for (const [nome, lados] of [["completa", true], ["rapida", false]]) { const v = { 400: [], 4000: [] }, M = { 400: await novo(), 4000: await novo() }, um = (x) => { K.limite = x; return montar(M[x], d, lados); };
    for (const x of [400, 4000, 400, 4000]) um(x); for (let i = 0; i < 6; i++) for (const x of [400, 4000, 4000, 400]) v[x].push(um(x).ms);
    (r.custo ??= {})[nome] = { com400: +med(v[400]).toFixed(2), com4000: +med(v[4000]).toFixed(2), ruido400: +Math.abs(med(v[400].filter((_, i) => i % 2)) - med(v[400].filter((_, i) => !(i % 2)))).toFixed(2) }; }
  console.log(JSON.stringify(r));
}
const B0 = await novo();
if (modo === "acervo") {
  const nomes = (p) => readdirSync(path.join(import.meta.dirname, "..", p)).filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5));
  for (const id of [...Object.keys(B0.PISTAS_OFICIAIS), ...nomes("pistas-estresse"), ...nomes("pistas-teste")]) await contar(id, definicaoDaPista(B0, id));
} else {
  const tipos = Object.keys(B0.BLOCOS).filter((t) => !/^(comeco|final|arco|portal|botao|porta)/.test(t) && !B0.BLOCOS[t].solto), comeco = Object.keys(B0.BLOCOS).find((t) => t.startsWith("comeco")), final = Object.keys(B0.BLOCOS).find((t) => t.startsWith("final"));
  for (let n = 0; n < 5; n++) {
    let s = (149 * 1000 + Number(parte) * 5 + n) >>> 0; const sorte = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, um = (l) => l[Math.floor(sorte() * l.length)];
    const vistas = new Set(), blocos = [B0.blocoNovo(comeco, 1)];
    while (blocos.length < 199) { const tipo = um(tipos), p = {}; for (const c of B0.BLOCOS[tipo].params) p[c.id] = c.opcoes ? um(c.opcoes)[0] : B0.valorDoDegrau(c, 1 + Math.floor(sorte() * B0.quantosDegraus(c))); const q = B0.parametrosDoBloco(tipo, p), k = tipo + JSON.stringify(q); if (vistas.has(k)) continue; vistas.add(k); blocos.push({ id: blocos.length + 1, tipo, x: 0, y: 0, espelhado: false, params: q }); }
    blocos.push(B0.blocoNovo(final, 200)); for (const b of blocos) delete b.params.giro;
    const nome = Number(parte) * 5 + n + 1, base = { nome: "sorteada", tema: "classico", jogo: B0.VERSAO_DO_JOGO };
    // encadeada: encaixar copia a largura da peça de antes, então as larguras quase não mudam de uma para a outra
    await contar(`encadeada-${nome}`, { ...base, blocos });
    // livre: a mesma, com a largura própria de cada peça (as 200 diferentes, com transição de largura em quase todas)
    const livres = []; let k = null; for (const b of blocos) { const q = JSON.parse(JSON.stringify(b)); q.params.giro = 90; if (k) { const c = JSON.parse(JSON.stringify(q)); B0.encaixarEntrada(c, k, 1000); Object.assign(q, { x: c.x, y: c.y, params: { ...q.params, giro: c.params.giro } }); } const s = B0.conexoesDoBloco(q, 1000).saida; if (s) k = s; livres.push(q); }
    await contar(`livre-${nome}`, { ...base, blocos: livres }, true);
  }
}