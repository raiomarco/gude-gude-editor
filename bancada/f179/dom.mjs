// F179: DOM e canvas de mentira para rodar editor.js e externo.js em Node, com suporte fiel a
// focus/blur (document.activeElement), matches/closest/querySelectorAll sobre a árvore real do painel
// e ordem real de eventos (captura -> alvo -> volta, com blur sem bubble).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cara, comTamanho, contexto, Path2D } from "./tela.mjs";
export { comecarQuadro, fimDoQuadro } from "./tela.mjs";

export const real = { setTimeout: globalThis.setTimeout, agora: performance.now.bind(performance) };
export const relogio = { agora: 1000, passo: 0 };
performance.now = () => (relogio.agora += relogio.passo);

const deCaptura = (o) => o === true || !!(o && o.capture);
const ouvir = (L) => ({
  addEventListener: (t, f, o) => { (L[t] ??= []).push({ f, c: deCaptura(o) }); },
  removeEventListener: (t, f, o) => { L[t] = (L[t] || []).filter((x) => x.f !== f || x.c !== deCaptura(o)); },
  __soltar: (e, c) => { for (const x of [...(L[e.type] || [])]) if (c === undefined || x.c === c) x.f(e); },
  dispatchEvent(e) {
    const tipo = e.type || "event";
    despachar(tipo, e, this);
    return true;
  },
});

export function despachar(tipo, dados = {}, alvo = document.body) {
  let parou = false;
  const bubbles = dados.bubbles !== undefined ? !!dados.bubbles : tipo !== "blur" && tipo !== "focus";
  const e = {
    type: tipo, target: alvo, isTrusted: true, bubbles,
    preventDefault() {}, stopPropagation() { parou = true; },
    ...dados,
  };
  const caminho = [];
  for (let p = alvo; p && p instanceof Element; p = p._pai) caminho.push(p);
  const fases = [[globalThis, true], [document, true]];
  for (let i = caminho.length - 1; i >= 1; i--) fases.push([caminho[i], true]);
  fases.push([alvo, undefined]);
  if (bubbles) {
    for (let i = 1; i < caminho.length; i++) fases.push([caminho[i], false]);
    fases.push([document, false], [globalThis, false]);
  }
  for (const [no, c] of fases) { if (parou) break; if (no && no.__soltar) no.__soltar(e, c); }
}

function casaSimples(el, s) {
  s = s.trim();
  if (!s) return false;
  let resto = s;
  const tag = resto.match(/^([a-zA-Z][\w-]*)/);
  if (tag) {
    if (el.tagName !== tag[1].toUpperCase()) return false;
    resto = resto.slice(tag[0].length);
  }
  while (resto) {
    let m;
    if ((m = resto.match(/^#([\w-]+)/))) { if (el.id !== m[1]) return false; resto = resto.slice(m[0].length); }
    else if ((m = resto.match(/^\.([\w-]+)/))) { if (!el.classList.contains(m[1])) return false; resto = resto.slice(m[0].length); }
    else if ((m = resto.match(/^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/))) {
      const k = m[1], v = m[2];
      const atual = k === "type" ? el.type : k.startsWith("data-") ? el.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] : el.attrs[k];
      if (v === undefined) { if (atual === undefined && !(k in el.attrs)) return false; }
      else if (String(atual ?? "") !== v) return false;
      resto = resto.slice(m[0].length);
    } else return false;
  }
  return true;
}

function casaSeletor(el, seletor) {
  for (const parte of seletor.split(",")) {
    const passos = parte.trim().split(/\s+/).filter(Boolean);
    if (!passos.length) continue;
    if (!casaSimples(el, passos.at(-1))) continue;
    let cur = el._pai, ok = true;
    for (let i = passos.length - 2; i >= 0; i--) {
      while (cur && !casaSimples(cur, passos[i])) cur = cur._pai;
      if (!cur) { ok = false; break; }
      cur = cur._pai;
    }
    if (ok) return true;
  }
  return false;
}

class Element {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase();
    Object.assign(this, ouvir({}));
    this.children = [];
    this._pai = null;
    this.style = { setProperty() {}, removeProperty() {} };
    this.dataset = {};
    this.attrs = {};
    this.hidden = false;
    this.checked = true;
    this.disabled = false;
    this.value = "";
    this.type = "";
    this.width = 1280;
    this.height = 800;
    this.q = {};
    this.clientWidth = this.offsetWidth = this.scrollWidth = 1280;
    this.clientHeight = this.offsetHeight = this.scrollHeight = 800;
    this.className = "";
    comTamanho(this);
    const el = this;
    this.classList = {
      add: (...c) => { for (const x of c) if (x && !this.classList.contains(x)) el.className = (el.className ? el.className + " " : "") + x; },
      remove: (...c) => { el.className = el.className.split(" ").filter((x) => x && !c.includes(x)).join(" "); },
      contains: (c) => el.className.split(" ").includes(c),
      toggle: (c, v) => { const p = v ?? !el.classList.contains(c); el.classList[p ? "add" : "remove"](c); return p; },
    };
  }
  get childNodes() { return this.children; }
  get childElementCount() { return this.children.filter((x) => x instanceof Element).length; }
  get firstChild() { return this.children[0] ?? null; }
  get firstElementChild() { return this.children.find((x) => x instanceof Element) ?? null; }
  get lastChild() { return this.children.at(-1) ?? (this.q.ultimo ??= new Element()); }
  get lastElementChild() { return this.lastChild; }
  get parentNode() { return this._pai ?? (this.q.pai ??= new Element()); }
  get parentElement() { return this.parentNode; }
  get isConnected() {
    for (let p = this; p; p = p._pai) if (p === document.body || (p.id && ids[p.id] === p)) return true;
    return false;
  }
  _adotar(xs) { for (const x of xs) if (x && typeof x === "object") x._pai = this; }
  append(...x) { this._adotar(x); this.children.push(...x); }
  appendChild(x) { this._adotar([x]); this.children.push(x); return x; }
  prepend(...x) { this._adotar(x); this.children.unshift(...x); }
  insertBefore(x) { this._adotar([x]); this.children.push(x); return x; }
  before() {}
  after() {}
  remove() {
    if (this._pai) { this._pai.children = this._pai.children.filter((x) => x !== this); this._pai = null; }
    if (document.activeElement === this) document.activeElement = document.body;
  }
  replaceWith(outro) {
    if (this._pai) {
      const i = this._pai.children.indexOf(this);
      if (i >= 0) { this._pai.children[i] = outro; if (outro && typeof outro === "object") outro._pai = this._pai; }
      this._pai = null;
    }
  }
  replaceChildren(...x) {
    // Se o activeElement estava dentro desta subárvore, o navegador devolve o foco ao body
    if (document.activeElement && document.activeElement !== this && this.contains(document.activeElement)) {
      document.activeElement = document.body;
    }
    for (const old of this.children) if (old && typeof old === "object") old._pai = null;
    this._adotar(x);
    this.children = x;
  }
  cloneNode() { return new Element(this.tagName); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); if (k === "type") this.type = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  toggleAttribute() {}
  _achar(sel, todos) {
    const out = [];
    const anda = (no) => {
      for (const f of no.children) {
        if (!(f instanceof Element)) continue;
        if (casaSeletor(f, sel)) { out.push(f); if (!todos) return true; }
        if (anda(f) && !todos) return true;
      }
      return false;
    };
    anda(this);
    return out;
  }
  querySelector(s) { const a = this._achar(s, false); return a[0] ?? (this.q[s] ??= new Element()); }
  querySelectorAll(s) { return this._achar(s, true); }
  closest(s) { for (let p = this; p instanceof Element; p = p._pai) if (casaSeletor(p, s)) return p; return null; }
  contains(outro) { for (let p = outro; p; p = p._pai) if (p === this) return true; return false; }
  matches(s) { return casaSeletor(this, s); }
  getBoundingClientRect() { return { left: 0, top: 0, right: 1280, bottom: 800, width: 1280, height: 800, x: 0, y: 0 }; }
  getClientRects() { return []; }
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() { return false; }
  focus() {
    if (this.disabled) return;
    const ant = document.activeElement;
    if (ant === this) return;
    if (ant && ant !== document.body) {
      document.activeElement = this;
      despachar("blur", { bubbles: false }, ant);
    } else {
      document.activeElement = this;
    }
    despachar("focus", { bubbles: false }, this);
  }
  blur() {
    if (document.activeElement !== this) return;
    document.activeElement = document.body;
    despachar("blur", { bubbles: false }, this);
  }
  select() {}
  click() { despachar("click", {}, this); }
  scrollIntoView() {}
  scrollTo() {}
  animate() { return { cancel() {} }; }
  getContext() { return this.ctx ??= contexto(this); }
  set textContent(v) { this.t = String(v); this.children = []; }
  get textContent() { return this.children.length ? this.children.map((x) => (x instanceof Element ? x.textContent : x.t ?? "")).join("") : (this.t ?? ""); }
  set innerHTML(v) { this.t = String(v); this.children = []; }
  get innerHTML() { return this.t ?? ""; }
  __h() { return cara(this); }
}

const _ids = {}, _dq = {};
export const ids = new Proxy(_ids, { get: (_, id) => document.getElementById(id) });

const g = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
const body = new Element("body");
g("document", {
  ...ouvir({}),
  getElementById: (i) => {
    if (!_ids[i]) { const el = new Element(); el.id = i; _ids[i] = el; }
    return _ids[i];
  },
  createElement: (t) => new Element(t),
  createElementNS: (_, t) => new Element(t),
  createTextNode: (t) => { const e = new Element("#text"); e.textContent = String(t); return e; },
  createDocumentFragment: () => new Element("#frag"),
  execCommand() {},
  querySelector: (s) => {
    for (const el of Object.values(_ids)) {
      if (casaSeletor(el, s)) return el;
      const ach = el._achar(s, false);
      if (ach.length) return ach[0];
    }
    return _dq[s] ??= new Element();
  },
  querySelectorAll: (s) => {
    const out = [];
    for (const el of Object.values(_ids)) {
      if (casaSeletor(el, s)) out.push(el);
      out.push(...el._achar(s, true));
    }
    return out;
  },
  body,
  documentElement: new Element("html"),
  head: new Element("head"),
  activeElement: body,
  hidden: false,
  fonts: { ready: Promise.resolve(), load: async () => [], check: () => true },
});
Object.assign(globalThis, ouvir({}));
for (const [k, v] of Object.entries({
  window: globalThis, Element, HTMLElement: Element, HTMLCanvasElement: Element, SVGElement: Element, Path2D,
  DOMMatrix: class { scale() { return this; } },
  history: { replaceState() {}, pushState() {}, back() {} },
  ResizeObserver: class { observe() {} disconnect() {} },
  IntersectionObserver: class { observe() {} disconnect() {} },
  MutationObserver: class { observe() {} disconnect() {} },
  Image: class extends Element {}, Audio: class { play() { return Promise.resolve(); } pause() {} },
  AudioContext: class { createGain() { return { connect() {}, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} } }; } },
  localStorage: { _m: new Map(), getItem(k) { return this._m.get(k) ?? null; }, setItem(k, v) { this._m.set(k, String(v)); }, removeItem(k) { this._m.delete(k); } },
  navigator: { clipboard: { writeText: () => Promise.resolve() }, userAgent: "node", maxTouchPoints: 0 },
  location: { href: "http://localhost/", search: "", hash: "", pathname: "/" },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800,
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  confirm: () => true, alert: () => {}, prompt: () => null,
  Event: class { constructor(t, o = {}) { this.type = t; Object.assign(this, o); } },
})) g(k, v);
g("getComputedStyle", () => ({ getPropertyValue: () => "" }));

export async function carregar(a) {
  for (const [, id] of execFileSync("git", ["show", "d0b95eca:index.html"], { cwd: import.meta.dirname, encoding: "utf8" }).matchAll(/<\w+(?=[^>]*\shidden\b)[^>]*\sid="([^"]+)"/g)) {
    ids[id].hidden = id !== "editor";
  }
  const de = (f) => import(new URL(`arvores/${a}/${f}`, import.meta.url).href);
  const { T } = await de("externo.js"), { E } = await de("editor.js"), B = await de("blocos.js"), { TEMAS } = await de("temas.js");
  ids["ed-biblioteca"].hidden = true;
  return { E, T, B, temas: Object.keys(TEMAS) };
}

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
  anda(v);
  h.update(new Uint8Array(new Float64Array(nums).buffer));
  return h.digest("base64").slice(0, 12);
}

export const pagina = (e) => [
  e.tagName, e.t ?? "", e.hidden ? e.className.replace(" abaixo", "") : e.className,
  e.hidden, e.value, e.min, e.max, e.step, e.disabled,
  ...(e.hidden ? [] : [e.style.left, e.style.top, e.style.visibility]),
  e.style.background, (e.children || []).map(pagina),
];

export const emCima = () => resumo([
  "ed-painel", "ed-opcoes-lado", "ed-tema-nome", "ed-tema-amostra",
  "ed-situacao", "ed-nao-salvo", "ed-salvar", "ed-lista-situacao", "ed-pecas",
].map((id) => pagina(ids[id])));

export function focoAtual() {
  const a = document.activeElement;
  if (!a || a === document.body) return "body";
  const caixa = a.closest ? a.closest(".ed-parametro") : null;
  return `${a.tagName}:${a.type || ""}:${a.id || ""}:${caixa ? caixa.dataset.param : ""}:${a.value ?? ""}`;
}

export function sorteio(semente, pista) {
  let s = (Number(semente) * 2654435761 + [...pista].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 11)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
