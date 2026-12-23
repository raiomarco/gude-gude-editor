// F151 e F152: o editor de uma árvore no DOM de mentira da F149, com o que o index.html traz escondido já escondido, e os resumos das provas.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { despachar, ids as todos, relogio } from "../f149/dom.mjs";
export { comecarQuadro, despachar, fimDoQuadro, relogio } from "../f149/dom.mjs";
export const ids = new Proxy(todos, { get: (_, id) => document.getElementById(id) });   // (o elemento nasce quando alguém o pede, como no editor)
export async function carregar(a) {
  for (const [, id] of execFileSync("git", ["show", "d0b95eca:index.html"], { cwd: import.meta.dirname, encoding: "utf8" }).matchAll(/<\w+(?=[^>]*\shidden\b)[^>]*\sid="([^"]+)"/g)) ids[id].hidden = id !== "editor";   // (o editor já está aberto)
  const de = (f) => import(new URL(`arvores/${a}/${f}`, import.meta.url).href);
  const { T } = await de("externo.js"), { E } = await de("editor.js"), B = await de("blocos.js"), { TEMAS } = await de("temas.js");
  ids["ed-biblioteca"].hidden = true;   // (no DOM de mentira ela cobre a tela inteira: todo arrasto acabaria em apagar)
  return { E, T, B, temas: Object.keys(TEMAS) };
}
// Object.is em cada valor (o -0 conta), mesma ordem de chaves
export function resumo(v) {
  const h = createHash("sha256"), nums = [];
  const anda = (x) => {
    if (typeof x === "number") { nums.push(x); h.update("n"); return; }
    if (x === null || typeof x !== "object") { h.update(typeof x + String(x) + ";"); return; }
    if (ArrayBuffer.isView(x)) { h.update(`V${x.length};`); for (const q of x) nums.push(q); return; }
    if (x instanceof Set || x instanceof Map) { h.update(`${x.constructor.name}${x.size};`); for (const q of x) anda(q); return; }
    if (Array.isArray(x)) { h.update(`[${x.length};`); for (const q of x) anda(q); return; }
    const ks = Object.keys(x); h.update(`{${ks.join()};`); for (const k of ks) anda(x[k]);
  };
  anda(v); h.update(new Uint8Array(new Float64Array(nums).buffer)); return h.digest("base64").slice(0, 12);
}
// um elemento inteiro: texto, classe, valor, limites, escondido, lugar e os filhos
// (escondido, o lugar não conta: a coluna das opções guarda o left/top, o visibility e o "abaixo" do último passo em que apareceu, e ele é refeito sempre que ela volta)
export const pagina = (e) => [e.tagName, e.t ?? "", e.hidden ? e.className.replace(" abaixo", "") : e.className, e.hidden, e.value, e.min, e.max, e.step, e.disabled, ...(e.hidden ? [] : [e.style.left, e.style.top, e.style.visibility]), e.style.background, (e.children || []).map(pagina)];
// O que está em cima da pista: a coluna das opções, o painel, o tema e a situação
export const emCima = () => resumo(["ed-painel", "ed-opcoes-lado", "ed-tema-nome", "ed-tema-amostra", "ed-situacao", "ed-nao-salvo", "ed-salvar", "ed-lista-situacao"].map((id) => pagina(ids[id])));
export function sorteio(semente, pista) {
  let s = (Number(semente) * 2654435761 + [...pista].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 11)) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
