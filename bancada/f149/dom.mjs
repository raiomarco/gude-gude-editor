// F149: DOM e canvas de mentira para rodar o editor.js e o externo.js de verdade em Node. É o dom.mjs da F147 (aud/f147), com uma diferença:
// os ouvintes guardam se são de captura, e despachar() segue a ordem do navegador: janela e documento na captura, o alvo, documento e janela na volta.
// Todo comando de canvas entra num hash. O relógio é do roteiro: performance.now() devolve relogio.agora e anda relogio.passo por leitura.
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
export const real = { setTimeout: globalThis.setTimeout, agora: performance.now.bind(performance) };
export const relogio = { agora: 1000, passo: 0 };
export const usarRelogioReal = () => { performance.now = real.agora; };
performance.now = () => (relogio.agora += relogio.passo);
let hash = createHash("sha256"), n = 0;
export const comecarQuadro = () => { hash = createHash("sha256"); n = 0; };
export const fimDoQuadro = () => `${n}:${hash.digest("base64").slice(0, 22)}`;
const nota = (nome, args) => { n++; hash.update(nome); for (const x of args) hash.update(typeof x === "number" ? (Object.is(x, -0) ? "-0" : String(x)) + "," : x && x.__h ? x.__h() : typeof x === "string" ? x : Array.isArray(x) ? x.join() : typeof x); };
class Path2D { constructor(de) { this.h = createHash("sha256"); if (de) this.h.update(de.__h ? de.__h() : String(de)); } __h() { return this.h.copy().digest("hex"); } }
for (const m of ["moveTo", "lineTo", "arc", "arcTo", "rect", "roundRect", "ellipse", "closePath", "quadraticCurveTo", "bezierCurveTo", "addPath"]) Path2D.prototype[m] = function (...v) { this.h.update(m + v.map((x) => (x && x.__h ? x.__h() : x)).join()); };
const contexto = (canvas) => { const p = { canvas }; return new Proxy(p, {
  get: (t, k) => k in t ? t[k] : typeof k === "symbol" || k === "isContextLost" ? undefined : k === "measureText" ? (s) => ({ width: s.length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
    : k === "getImageData" || k === "createImageData" ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * (w || 1) * (h || 1)) }) : /^create/.test(k) ? (...v) => { nota(k, v); return { addColorStop: (...c) => nota("stop", c), setTransform() {}, __h: () => k }; } : (...v) => nota(k, v),
  set: (t, k, v) => { t[k] = v; nota("=" + String(k), [v]); return true; } }); };
const deCaptura = (o) => o === true || !!(o && o.capture);
const ouvir = (L) => ({ addEventListener: (t, f, o) => { (L[t] ??= []).push({ f, c: deCaptura(o) }); }, removeEventListener: (t, f, o) => { L[t] = (L[t] || []).filter((x) => x.f !== f || x.c !== deCaptura(o)); },
  __soltar: (e, c) => { for (const x of [...(L[e.type] || [])]) if (c === undefined || x.c === c) x.f(e); }, dispatchEvent(e) { this.__soltar(e); return true; } });
// Um evento de verdade: `alvo` é um Element (padrão: o body). stopPropagation vale entre um nó e outro.
export function despachar(tipo, dados = {}, alvo = document.body) {
  let parou = false;
  const e = { type: tipo, target: alvo, isTrusted: true, preventDefault() {}, stopPropagation() { parou = true; }, ...dados };
  for (const [no, c] of [[globalThis, true], [document, true], [alvo, undefined], [document, false], [globalThis, false]]) { if (parou) break; no.__soltar(e, c); }
}
class Element {
  constructor(tag = "div") { this.tagName = tag.toUpperCase(); Object.assign(this, ouvir({})); this.children = []; this.style = { setProperty() {}, removeProperty() {} }; this.dataset = {}; this.attrs = {}; this.hidden = false; this.checked = true; this.value = ""; this.width = 1280; this.height = 800; this.q = {}; this.clientWidth = this.offsetWidth = this.scrollWidth = 1280; this.clientHeight = this.offsetHeight = this.scrollHeight = 800; this.className = "";
    const el = this; this.classList = { add: (...c) => { for (const x of c) if (!this.classList.contains(x)) el.className += " " + x; }, remove: (...c) => { el.className = el.className.split(" ").filter((x) => !c.includes(x)).join(" "); }, contains: (c) => el.className.split(" ").includes(c), toggle: (c, v) => { const p = v ?? !el.classList.contains(c); el.classList[p ? "add" : "remove"](c); return p; } }; }
  get childNodes() { return this.children; } get firstChild() { return this.children[0] ?? null; } get lastChild() { return this.children.at(-1) ?? (this.q.ultimo ??= new Element()); } get lastElementChild() { return this.lastChild; } get parentNode() { return this.q.pai ??= new Element(); } get parentElement() { return this.parentNode; } get isConnected() { return true; }
  append(...x) { this.children.push(...x); } appendChild(x) { this.children.push(x); return x; } prepend(...x) { this.children.unshift(...x); } insertBefore(x) { this.children.push(x); return x; } before() {} after() {} remove() {} replaceWith() {} replaceChildren(...x) { this.children = x; } cloneNode() { return new Element(this.tagName); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; } toggleAttribute() {}
  querySelector(s) { return this.q[s] ??= new Element(); } querySelectorAll() { return []; } closest() { return null; } contains() { return false; } matches() { return false; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 1280, bottom: 800, width: 1280, height: 800, x: 0, y: 0 }; } getClientRects() { return []; } setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; } focus() {} blur() {} select() {} click() { despachar("click", {}, this); } scrollIntoView() {} scrollTo() {} animate() { return { cancel() {} }; } getContext() { return this.ctx ??= contexto(this); }
  set textContent(v) { this.t = v; this.children = []; } get textContent() { return this.t ?? ""; } set innerHTML(v) { this.t = v; this.children = []; } get innerHTML() { return this.t ?? ""; } __h() { return "canvas"; }
}
export const ids = {};
const g = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
g("document", { ...ouvir({}), getElementById: (i) => ids[i] ??= new Element(), createElement: (t) => new Element(t), createElementNS: (_, t) => new Element(t), createTextNode: (t) => { const e = new Element("#text"); e.textContent = t; return e; }, createDocumentFragment: () => new Element(), querySelector: (s) => ids["?" + s] ??= new Element(), querySelectorAll: () => [], execCommand() {}, body: new Element("body"), documentElement: new Element("html"), head: new Element("head"), activeElement: null, hidden: false, fonts: { ready: Promise.resolve(), load: async () => [], check: () => true } });
Object.assign(globalThis, ouvir({}), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800 });
g("window", globalThis); g("Element", Element); g("HTMLElement", Element); g("Path2D", Path2D); g("requestAnimationFrame", () => 0); g("cancelAnimationFrame", () => {}); g("setTimeout", () => 0); g("setInterval", () => 0); g("history", { replaceState() {}, pushState() {}, back() {} }); g("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
g("matchMedia", () => ({ matches: false, addEventListener() {} })); g("ResizeObserver", class { observe() {} disconnect() {} }); g("IntersectionObserver", class { observe() {} disconnect() {} }); g("DOMMatrix", class { scale() { return this; } }); g("Image", class extends Element {}); g("getComputedStyle", () => ({ getPropertyValue: () => "" }));
// carrega uma árvore: { E: o editor, T: o Testar, B: o blocos.js dela, temas }
const pasta = (a) => path.join(path.dirname(fileURLToPath(import.meta.url)), "arvores", a);
export const modulo = (a, f) => import(pathToFileURL(path.join(pasta(a), f)).href);
export async function carregar(a) {
  const { T } = await modulo(a, "externo.js"), { E } = await modulo(a, "editor.js"), B = await modulo(a, "blocos.js"), { TEMAS } = await modulo(a, "temas.js");
  return { E, T, B, temas: Object.keys(TEMAS) };
}
