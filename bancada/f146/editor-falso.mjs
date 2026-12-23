// F146: o editor.js de verdade em Node, com DOM e canvas de mentira. O DOM de mentira veio da F142 (editor-node.mjs), sem mudança.
// carregar(pasta) devolve o editor aberto, os blocos.js da mesma pasta, o relógio e o que cada movimento fez.
// Um editor por processo: o DOM de mentira é global.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
export const BANCADA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const TODAS = ["cima1", "cima2", "cima3", "cima4", ...["pistas-estresse", "pistas-teste"].flatMap((p) => readdirSync(path.join(BANCADA, p)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort())];
export function pista(id, B) {
  if (B.PISTAS_OFICIAIS[id]) return B.PISTAS_OFICIAIS[id];
  for (const p of ["pistas-estresse", "pistas-teste"]) try { return JSON.parse(readFileSync(path.join(BANCADA, p, id + ".json"), "utf8")); } catch (e) { if (e.code !== "ENOENT") throw e; }
  throw new Error("pista desconhecida: " + id);
}
// (texto exato: a ordem das chaves, -0, NaN, undefined e Set; dois números dão o mesmo texto só se Object.is os dá iguais)
export const texto = (v) => typeof v === "number" ? (Object.is(v, -0) ? "-0" : String(v)) : Array.isArray(v) ? "[" + v.map(texto).join() + "]" : v instanceof Set ? "S" + texto([...v]) : v && typeof v === "object" ? "{" + Object.keys(v).map((k) => k + ":" + texto(v[k])).join() + "}" : typeof v === "string" ? JSON.stringify(v) : String(v);
export const h = (v) => createHash("sha256").update(texto(v)).digest("base64").slice(0, 16);
export function sorteio(semente) { let s = (Number(semente) * 7919 + 13) | 0; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000; return { rnd, ri: (n) => Math.floor(rnd() * n) }; }

// ---------- o DOM de mentira (F142) ----------
let comandos = createHash("sha256");
const nota = (nome, args) => { comandos.update(nome); for (const x of args) comandos.update(typeof x === "number" ? (Object.is(x, -0) ? "-0" : String(x)) + "," : x && x.__h ? x.__h() : typeof x === "string" ? x : Array.isArray(x) ? x.join() : typeof x); };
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

// ---------- o editor ----------
// relogioFixo: performance.now só anda quando a prova manda, e as regras de 8 e 120 ms ficam iguais nos dois lados
export async function carregar(pasta, { relogioFixo = true } = {}) {
  const dir = path.resolve(pasta), R = { agora: 1000 }, conta = { montagens: 0, comEncontros: 0 };
  if (relogioFixo) performance.now = () => R.agora;
  const fonte = readFileSync(path.join(dir, "editor.js"), "utf8"), arq = path.join(dir, `editor-f146-${process.pid}.js`);
  const troca = fonte.replace(/\bmontarPista\b(?=[^;]*from "\.\/blocos\.js")/, "montarPista as montarDeVerdade");
  if (troca === fonte) throw new Error("não achei o import de montarPista");
  globalThis.__conta = conta;
  writeFileSync(arq, troca + `
function montarPista(d, op) { __conta.montagens++; if (op.encontros !== false) __conta.comEncontros++; return montarDeVerdade(d, op); }
export const E = { get analise() { return analise; }, get rascunho() { return rascunho; }, get arraste() { return arraste; }, get marcados() { return marcados; }, set marcados(v) { marcados = v; }, get msEncontros() { return msDosEncontros; }, set encontros(v) { msDosEncontros = v; }, cam, quadro, abrirDefinicao, abrirEditor, comecarArrasteDaBiblioteca, paraTela, infoDe, blocoEm };
`);
  let E; try { ({ E } = await import(pathToFileURL(arq).href)); } finally { rmSync(arq, { force: true }); }
  const B = await import(pathToFileURL(path.join(dir, "blocos.js")).href);
  E.abrirEditor({ externo: true, aoMostrarInicio() {}, aoGerarCodigo() {}, aoPedirNomes() {}, aoSair() {}, aoTestar: () => "não abre aqui" });
  const tela = ids["ed-tela"];
  // na página, o pointermove passa pela tela e depois pela janela; o pointerdown e o pointerup são ouvidos na janela em captura
  const ev = (tipo, x, y, extra = {}) => { const e = new PointerEvent(tipo, { clientX: x, clientY: y, buttons: tipo === "pointerup" ? 0 : 1, ...extra }); if (tipo !== "pointermove") dispatchEvent(e); tela.dispatchEvent(e); if (tipo === "pointermove") dispatchEvent(e); };
  // (o hash de todos os comandos do canvas de um quadro)
  const imagem = () => { comandos = createHash("sha256"); E.quadro(R.agora); return comandos.digest("base64").slice(0, 16); };
  return { E, B, R, conta, ev, imagem };
}

// ---------- puxar uma peça ----------
// (a peça precisa caber: no máximo 196 blocos, e sem o Começo ou o Final que ela substitui)
export function definicaoPara(def, tipo, B, vazia = false) {
  const d = JSON.parse(JSON.stringify(def)), u = B.BLOCOS[tipo].unico;
  if (B.emSequencia(d.blocos)) d.blocos = B.encadear(d.blocos);
  d.blocos = vazia ? [] : d.blocos.filter((b) => !u || B.BLOCOS[b.tipo]?.unico !== u).slice(0, 196).map((b, i) => ({ ...b, id: i + 1 }));
  return d;
}
export const PECAS = (B) => Object.entries(B.BLOCOS).filter(([, d]) => !d.oculto).flatMap(([tipo, d]) => [{ tipo, extra: {} }, ...(d.variantes || []).map((v) => ({ tipo, extra: v.params }))]);
// As pontas da pista: [bloco, lado, índice, conexão]
export const pontas = (blocos, B) => blocos.flatMap((b) => { const c = B.conexoesDoBloco(b); return [...c.saidas.map((k) => ({ id: b.id, lado: "saida", k })), ...c.entradas.map((k) => ({ id: b.id, lado: "entrada", k }))]; });
// Onde pôr o mouse (no mundo) para a ponta `minha` da peça nova cair em cima do ponto p, com o giro de entrada
export function mouseParaPonta(tipo, extra, lado, p, giro, B) {
  const b = B.blocoNovo(tipo, 1e6, 0, 0, giro); Object.assign(b.params, extra);
  const c = B.geometriaDoBloco(b.tipo, b.params).caixa, a = (giro * Math.PI) / 180, mx = (c.x1 + c.x2) / 2, my = (c.y1 + c.y2) / 2;
  const meio = [mx * Math.cos(a) - my * Math.sin(a), mx * Math.sin(a) + my * Math.cos(a)], con = B.conexoesDoBloco(b), minha = con[lado === "saida" ? "entrada" : "saida"];
  return minha ? [p[0] - (minha.p[0] - meio[0]), p[1] - (minha.p[1] - meio[1])] : null;
}
