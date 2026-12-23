// F148: a página inteira do editor público (externo.js) em Node, com DOM e canvas de mentira.
// O DOM vem do editor-node.mjs da F142. Aqui ele também guarda a fila de quadros, para contar quem ficou marcado,
// e cada canvas tem a sua própria soma dos comandos, para comparar texturas.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const relogio = { agora: 1000 };
export const fila = [];            // os quadros pedidos: [número, função]
export const ids = {};
export const telas = { criadas: 0 };
const espera = globalThis.setImmediate;
export const umaVolta = () => new Promise((ok) => espera(ok));
export async function esperarAte(f, oque) { for (let k = 0; k < 20000; k++) { if (f()) return; await umaVolta(); } throw new Error(`não chegou: ${oque}`); }

// (texto exato: ordem das chaves, -0, NaN, undefined e Set. Textos iguais = valores iguais por Object.is)
export const texto = (v) => typeof v === "number" ? (Object.is(v, -0) ? "-0" : String(v)) : Array.isArray(v) || ArrayBuffer.isView(v) ? "[" + Array.from(v, texto).join() + "]" : v instanceof Set ? "S" + texto([...v]) : v instanceof Map ? "M" + texto([...v]) : v && typeof v === "object" ? "{" + Object.keys(v).map((k) => k + ":" + texto(v[k])).join() + "}" : typeof v === "string" ? JSON.stringify(v) : String(v);
export const soma = (v) => createHash("sha256").update(texto(v)).digest("base64").slice(0, 16);

const arg = (x) => typeof x === "number" ? (Object.is(x, -0) ? "-0" : String(x)) : x && x.__h ? x.__h() : typeof x === "string" ? x : Array.isArray(x) ? x.join() : typeof x;
class Path2D { constructor(de) { this.h = createHash("sha256"); if (de) this.h.update(arg(de)); } __h() { return this.h.copy().digest("hex"); } }
for (const m of ["moveTo", "lineTo", "arc", "arcTo", "rect", "roundRect", "ellipse", "closePath", "quadraticCurveTo", "bezierCurveTo", "addPath"]) Path2D.prototype[m] = function (...v) { this.h.update(m + v.map(arg).join()); };
const contexto = (canvas) => {
  const nota = (nome, v) => canvas.comandos.update(nome + v.map(arg).join() + ";");
  return new Proxy({ canvas }, {
    get: (t, k) => k in t ? t[k] : typeof k === "symbol" || k === "isContextLost" ? undefined
      : k === "measureText" ? (s) => ({ width: s.length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 })
      : k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
      : k === "getImageData" || k === "createImageData" ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * (w || 1) * (h || 1)) })
      : /^create/.test(k) ? (...v) => { nota(k, v); return { addColorStop: (...c) => nota("stop", c), setTransform() {}, __h: () => k }; }
      : (...v) => nota(String(k), v),
    set: (t, k, v) => { t[k] = v; nota("=" + String(k), [v]); return true; } });
};
const ouvir = (L) => ({ addEventListener: (t, f) => { (L[t] ??= []).push(f); }, removeEventListener: (t, f) => { L[t] = (L[t] || []).filter((x) => x !== f); }, dispatchEvent: (e) => { for (const f of [...(L[e.type] || [])]) f(e); return true; } });
class Element {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase(); Object.assign(this, ouvir({})); this.children = []; this.style = { setProperty() {}, removeProperty() {} }; this.dataset = {}; this.attrs = {}; this.q = {};
    this.hidden = false; this.checked = true; this.value = ""; this.className = ""; this.width = this.clientWidth = this.offsetWidth = this.scrollWidth = 1280; this.height = this.clientHeight = this.offsetHeight = this.scrollHeight = 800;
    const el = this, tem = (c) => el.className.split(" ").includes(c);
    this.classList = { contains: tem, add: (...c) => { for (const x of c) if (!tem(x)) el.className += " " + x; }, remove: (...c) => { el.className = el.className.split(" ").filter((x) => !c.includes(x)).join(" "); }, toggle: (c, v) => { const p = v ?? !tem(c); el.classList[p ? "add" : "remove"](c); return p; } };
  }
  get comandos() { return this._c ??= createHash("sha256"); } __h() { return "canvas" + this.width + "x" + this.height + (this._c ? this._c.copy().digest("base64") : ""); }
  get childNodes() { return this.children; } get childElementCount() { return this.children.length; } get firstChild() { return this.children[0] ?? null; } get firstElementChild() { return this.firstChild; } get lastChild() { return this.children.at(-1) ?? (this.q.ultimo ??= new Element()); } get lastElementChild() { return this.lastChild; } get parentNode() { return this.q.pai ??= new Element(); } get parentElement() { return this.parentNode; } get isConnected() { return true; }
  append(...x) { this.children.push(...x); } appendChild(x) { this.children.push(x); return x; } prepend(...x) { this.children.unshift(...x); } insertBefore(x) { this.children.push(x); return x; } before() {} after() {} remove() {} replaceWith() {} replaceChildren(...x) { this.children = x; } cloneNode() { return new Element(this.tagName); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; } toggleAttribute() {}
  querySelector(s) { return this.q[s] ??= new Element(); } querySelectorAll() { return []; } closest() { return null; } contains() { return false; } matches() { return false; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 1280, bottom: 40, width: 1280, height: 40, x: 0, y: 0 }; } getClientRects() { return []; } setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; } focus() {} blur() {} select() {} scrollIntoView() {} scrollTo() {} animate() { return { cancel() {} }; } getContext() { return this.ctx ??= contexto(this); }
  click() { this.dispatchEvent({ type: "click", target: this, preventDefault() {}, stopPropagation() {} }); }
  set textContent(v) { this.t = v; this.children = []; } get textContent() { return (this.t ?? "") + this.children.map((x) => (typeof x === "string" ? x : x.textContent)).join(""); } set innerHTML(v) { this.t = v; this.children = []; } get innerHTML() { return this.t ?? ""; }
}
export function porDom() {
  const g = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
  const criar = (t) => { if (t === "canvas") telas.criadas++; return new Element(t); };
  g("document", { ...ouvir({}), getElementById: (i) => ids[i] ??= new Element(), createElement: criar, createElementNS: (_, t) => criar(t), createTextNode: (t) => { const e = new Element("#text"); e.textContent = t; return e; }, createDocumentFragment: () => new Element(), querySelector: (s) => ids["?" + s] ??= new Element(), querySelectorAll: () => [], body: new Element("body"), documentElement: new Element("html"), head: new Element("head"), activeElement: null, hidden: false, execCommand() {}, fonts: { ready: Promise.resolve(), load: async () => [], check: () => true } });
  Object.assign(globalThis, ouvir({}), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800 });
  for (const [k, v] of Object.entries({ window: globalThis, Element, HTMLElement: Element, Path2D, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    history: { replaceState() {}, pushState() {}, back() {} }, location: { hash: "", search: "", href: "http://x/" }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} }, DOMMatrix: class { scale() { return this; } translate() { return this; } rotate() { return this; } }, Image: class extends Element {}, getComputedStyle: () => ({ getPropertyValue: () => "" }) })) g(k, v);
  let n = 0; g("requestAnimationFrame", (f) => { fila.push([++n, f]); return n; }); g("cancelAnimationFrame", (k) => { const i = fila.findIndex((q) => q[0] === k); if (i >= 0) fila.splice(i, 1); });
  performance.now = () => relogio.agora;
  let s = 148; Math.random = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000;
  for (const id of ["teste-externo", "ed-temas", "nomes-externo", "codigo-externo"]) document.getElementById(id).hidden = true;
}
export function umQuadro() { relogio.agora += 17; for (const [, f] of fila.splice(0)) f(relogio.agora); }

const EXPORTA = {
  "editor.js": `export const E = { get analise() { return analise; }, get rascunho() { return rascunho; }, get voos() { return typeof voosAnteriores === "undefined" ? null : voosAnteriores; }, get montagem() { return typeof montagemCompleta === "undefined" ? null : montagemCompleta; }, voosDoCanhao, abrirDefinicao, reanalisar, testar, desfazer };`,
  "externo.js": `export const X = { get teste() { return teste; } };`,
  "desenho.js": `export const D = { temas: typeof TEXTURAS_DO_TEMA === "undefined" ? null : TEXTURAS_DO_TEMA, pisos: typeof TEXTURAS_DO_PISO === "undefined" ? null : TEXTURAS_DO_PISO, cenarios: typeof TEXTURAS_DO_CENARIO === "undefined" ? null : TEXTURAS_DO_CENARIO, prepararTexturas: typeof prepararTexturas === "undefined" ? null : prepararTexturas };`,
};
// Copia a árvore para uma pasta temporária, acrescenta as saídas acima e importa os módulos pedidos.
export async function carregar(pasta, modulos = ["externo.js", "editor.js", "blocos.js"], campo = 0) {
  porDom();
  const dir = mkdtempSync(path.join(os.tmpdir(), "f148-"));
  process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
  for (const f of readdirSync(pasta)) if (f.endsWith(".js")) cpSync(path.join(pasta, f), path.join(dir, f));
  appendFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  for (const [f, s] of Object.entries(EXPORTA)) appendFileSync(path.join(dir, f), "\n" + s + "\n");
  if (campo) { const f = path.join(dir, "blocos.js"), s = readFileSync(f, "utf8"), de = "export const TAMANHO_DO_CAMPO = 32000;"; if (!s.includes(de)) throw new Error("TAMANHO_DO_CAMPO"); writeFileSync(f, s.replace(de, `export const TAMANHO_DO_CAMPO = ${campo};`)); }
  const r = {}; for (const f of modulos) Object.assign(r, await import(pathToFileURL(path.join(dir, f)).href));
  return r;
}
// Roda o roteiro uma vez em cada árvore e compara campo a campo. Cada lado imprime uma linha JSON por estado;
// a chave «falhas» (o que tem de valer sozinho) só reprova no lado «depois», e «so*» não entra na comparação.
export function doisLados(url, antes, depois, resto = [], opcoesDoNode = []) {
  const lado = (nome, pasta) => { const r = spawnSync(process.execPath, [...opcoesDoNode, fileURLToPath(url), pasta, "--lado", nome, ...resto], { encoding: "utf8", maxBuffer: 1 << 30 }); if (r.status) { console.error(r.stdout.slice(-500), r.stderr.slice(-3000)); process.exit(2); } return r.stdout.trim().split("\n").map((l) => JSON.parse(l)); };
  const a = lado("antes", antes), b = lado("depois", depois), dif = [], falhas = []; let comparacoes = 0;
  if (a.length !== b.length) dif.push({ estados: [a.length, b.length] });
  b.forEach((y, i) => {
    for (const f of y.falhas || []) falhas.push(`${y.onde}: ${f}`);
    const x = a[i] || {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (k !== "falhas" && !k.startsWith("so")) { comparacoes++; if (!Object.is(x[k], y[k])) dif.push({ onde: y.onde, k, antes: x[k], depois: y[k] }); }
  });
  console.log(JSON.stringify({ roteiro: path.basename(fileURLToPath(url)), antes: path.basename(antes), depois: path.basename(depois), estados: b.length, comparacoes, diferentes: dif.length, falhas: falhas.length, exemplos: [...dif.slice(0, 4), ...falhas.slice(0, 4)] }));
  process.exit(dif.length || falhas.length ? 1 : 0);
}
