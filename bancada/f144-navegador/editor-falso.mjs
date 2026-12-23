// O editor de verdade em Node, com DOM e canvas de mentira (o DOM é o de editor-node.mjs), já com as sondas do navegador (window.bancada).
// Faz os mesmos gestos de imagem.mjs. Usado por alvos.mjs, um lado por processo.
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
let relogio = 1000; performance.now = () => relogio;
let comandos = createHash("sha256"), nComandos = 0;
const nota = (nome, args) => { nComandos++; comandos.update(nome); for (const x of args) comandos.update(typeof x === "number" ? (Object.is(x, -0) ? "-0" : String(x)) + "," : x && x.__h ? x.__h() : typeof x === "string" ? x : Array.isArray(x) ? x.join() : typeof x); };
class Path2D { constructor(de) { this.h = createHash("sha256"); if (de) this.h.update(de.__h ? de.__h() : String(de)); } __h() { return this.h.copy().digest("hex"); } }
for (const m of ["moveTo", "lineTo", "arc", "arcTo", "rect", "roundRect", "ellipse", "closePath", "quadraticCurveTo", "bezierCurveTo", "addPath"]) Path2D.prototype[m] = function (...v) { this.h.update(m + v.map((x) => (x && x.__h ? x.__h() : x)).join()); };
const contexto = (canvas) => { const p = { canvas }; return new Proxy(p, {
  get: (t, k) => k in t ? t[k] : typeof k === "symbol" ? undefined : k === "measureText" ? (s) => ({ width: s.length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
    : k === "getImageData" || k === "createImageData" ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(4 * (w || 1) * (h || 1)) }) : /^create/.test(k) ? (...v) => { nota(k, v); return { addColorStop: (...c) => nota("stop", c), setTransform() {}, __h: () => k }; } : (...v) => nota(k, v),
  set: (t, k, v) => { t[k] = v; nota("=" + String(k), [v]); return true; } }); };
const janela = {}, ouvir = (L) => ({ addEventListener: (t, f) => { (L[t] ??= []).push(f); }, removeEventListener: (t, f) => { L[t] = (L[t] || []).filter((x) => x !== f); }, dispatchEvent: (e) => { for (const f of [...(L[e.type] || [])]) f(e); return true; } });
class Element {
  constructor(tag = "div") { this.tagName = tag.toUpperCase(); this.L = {}; Object.assign(this, ouvir(this.L)); this.children = []; this.style = { setProperty() {}, removeProperty() {} }; this.dataset = {}; this.attrs = {}; this.hidden = false; this.checked = true; this.value = ""; this.width = 1280; this.height = 800; this.q = {}; this.clientWidth = this.offsetWidth = this.scrollWidth = 1280; this.clientHeight = this.offsetHeight = this.scrollHeight = 800; this.className = "";
    const el = this; this.classList = { add: (...c) => { for (const x of c) if (!this.classList.contains(x)) el.className += " " + x; }, remove: (...c) => { el.className = el.className.split(" ").filter((x) => !c.includes(x)).join(" "); }, contains: (c) => el.className.split(" ").includes(c), toggle: (c, v) => { const p = v ?? !el.classList.contains(c); el.classList[p ? "add" : "remove"](c); return p; } }; }
  get childNodes() { return this.children; } get firstChild() { return this.children[0] ?? null; } get lastChild() { return this.children.at(-1) ?? (this.q.ultimo ??= new Element()); } get lastElementChild() { return this.lastChild; } get parentNode() { return this.q.pai ??= new Element(); } get parentElement() { return this.parentNode; } get isConnected() { return true; }
  append(...x) { this.children.push(...x); } appendChild(x) { this.children.push(x); return x; } prepend(...x) { this.children.unshift(...x); } insertBefore(x) { this.children.push(x); return x; } before() {} after() {} remove() {} replaceWith() {} replaceChildren(...x) { this.children = x; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; } toggleAttribute() {}
  querySelector(s) { return this.q[s] ??= new Element(); } querySelectorAll() { return []; } closest() { return null; } contains() { return false; } matches() { return false; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 1280, bottom: 800, width: 1280, height: 800, x: 0, y: 0 }; } getClientRects() { return []; } setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; } focus() {} blur() {} select() {} click() {} scrollIntoView() {} scrollTo() {} animate() { return { cancel() {} }; } getContext() { return this.ctx ??= contexto(this); }
  set textContent(v) { this.t = v; this.children = []; } get textContent() { return this.t ?? ""; } set innerHTML(v) { this.t = v; this.children = []; } get innerHTML() { return this.t ?? ""; } __h() { return "canvas"; }
}
const ids = {}, docL = {}, winL = {};
const g = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
g("document", { ...ouvir(docL), getElementById: (i) => ids[i] ??= new Element(), createElement: (t) => new Element(t), createElementNS: (_, t) => new Element(t), createTextNode: (t) => { const e = new Element("#text"); e.textContent = t; return e; }, createDocumentFragment: () => new Element(), querySelector: (s) => ids["?" + s] ??= new Element(), querySelectorAll: () => [], body: new Element("body"), documentElement: new Element("html"), head: new Element("head"), activeElement: null, hidden: false, fonts: { ready: Promise.resolve(), load: async () => [], check: () => true } });
Object.assign(globalThis, ouvir(winL), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800, EDITOR_EXTERNO: true });
g("window", globalThis); g("Element", Element); g("HTMLElement", Element); g("Path2D", Path2D); g("requestAnimationFrame", () => 0); g("cancelAnimationFrame", () => {}); g("setTimeout", () => 0); g("setInterval", () => 0);
g("matchMedia", () => ({ matches: false, addEventListener() {} })); g("ResizeObserver", class { observe() {} disconnect() {} }); g("IntersectionObserver", class { observe() {} disconnect() {} }); g("DOMMatrix", class { scale() { return this; } }); g("Image", class extends Element {}); g("getComputedStyle", () => ({ getPropertyValue: () => "" }));
g("PointerEvent", class { constructor(type, i) { Object.assign(this, { type, preventDefault() {}, stopPropagation() {}, target: ids["ed-tela"], button: 0, pointerId: 1, pointerType: "mouse" }, i); } });
(ids["ed-biblioteca"] ??= new Element()).getBoundingClientRect = () => ({ left: 0, top: 720, right: 1280, bottom: 800, width: 1280, height: 80, x: 0, y: 720 });
g("S", { relogio: () => relogio, reanalisou() {}, pintou() {}, montou() {}, testou() {} });
export async function carregar(dir) {
  const { E } = await import(pathToFileURL(path.join(dir, "editor.js")).href), B = await import(pathToFileURL(path.join(dir, "blocos.js")).href), b = globalThis.bancada, tela = ids["ed-tela"];
  E.abrirEditor({ externo: true, aoMostrarInicio() {}, aoGerarCodigo() {}, aoPedirNomes() {}, aoSair() {}, aoTestar: () => "não abre aqui" });
  const quadro = () => { relogio += 17; E.quadro(relogio); };
  const ev = (tipo, x, y, shift = false) => { const e = new PointerEvent(tipo, { clientX: x, clientY: y, shiftKey: shift, buttons: tipo === "pointerup" ? 0 : 1 }); if (tipo !== "pointermove") dispatchEvent(e); tela.dispatchEvent(e); if (tipo === "pointermove") dispatchEvent(e); };
  let solto = null;
  return {
    B, b, abrir: (def) => { b.abrir(def); quadro(); },
    tecla(t, ctrl = false) { dispatchEvent({ type: "keydown", key: t, ctrlKey: ctrl, target: null, preventDefault() {} }); dispatchEvent({ type: "keyup", key: t }); quadro(); },
    // (o mesmo de comum.mjs: arrastar)
    arrastar(id, lista) {
      b.marcar(lista); quadro(); const p = b.mirar(id); if (!p) return false; quadro(); ev("pointerdown", ...p, lista.length === 1);
      for (const [k, [dx, dy]] of [[12, 7], [24, 14], [37, 21], [80, 45], [130, 75], [190, 110], [-150, -90], [150, -120]].entries()) { ev("pointermove", p[0] + dx, p[1] + dy); solto = [p[0] + dx, p[1] + dy]; quadro(); if (k >= 2 && b.saiu()) break; }
      return b.arraste?.tipo === "mover" && b.saiu();
    },
    soltar() { ev("pointerup", ...solto); quadro(); },
    lados: () => b.analise.pista.ladoDasParedes,
    resto: () => { const { ladoDasParedes, msDosEncontros, ...p } = b.analise.pista; return createHash("sha256").update(JSON.stringify([b.blocos, p, b.analise.erros])).digest("base64").slice(0, 12); },
  };
}