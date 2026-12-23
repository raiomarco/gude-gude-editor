// F142: o caminho REAL do editor em Node (DOM e canvas de mentira): arrasto com o ponteiro, alça, biblioteca, desfazer no meio,
// girar, colar, apagar, reordenar, parâmetro. A cada passo guarda o hash de: pista, erros+avisos, choques, ligações, ímã, rascunho e
// TODOS os comandos do canvas do quadro. A candidata roda com a pista de cada montagem congelada por inteiro.
// (cópia de origin/aud/f142; o acréscimo é o arrasto de grupo de até 20 em 30% dos arrastos)
// uso: node editor-node.mjs <base> <cand> <semente> [--passos 60] [--pistas cima1,...]   (roda um lado por vez, em processos separados)
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { BANCADA, pista } from "./comum-f142.mjs";
const TODAS = ["cima1", "cima2", "cima3", "cima4", ...["pistas-estresse", "pistas-teste"].flatMap((p) => readdirSync(path.join(BANCADA, p)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort())];
const { values: o, positionals: a } = parseArgs({ allowPositionals: true, options: { passos: { type: "string", default: "60" }, pistas: { type: "string", default: TODAS.join(",") }, lado: { type: "string" } } });
if (!o.lado) {
  const [base, cand, semente] = a, lados = [];
  for (const [lado, pasta] of [["base", base], ["cand", cand]]) {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), pasta, semente, "--lado", lado, "--passos", o.passos, "--pistas", o.pistas], { encoding: "utf8", maxBuffer: 1 << 30 });
    if (r.status) { console.error(r.stdout.slice(-500), r.stderr.slice(-3000)); process.exit(1); }
    lados.push(r.stdout.trim().split("\n").map((l) => JSON.parse(l)));
  }
  const fim = lados[1].pop(), fimBase = lados[0].pop(); let estados = 0, comparacoes = 0, erros = 0; const dif = [];
  if (lados[0].length !== lados[1].length) dif.push("número de estados");
  lados[0].forEach((x, i) => { const y = lados[1][i] || {}; estados++; erros += !!x.erro; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { comparacoes++; if (x[k] !== y[k] && dif.length < 8) dif.push({ i, onde: [x.pista, x.passo, x.op], k, base: String(x[k]).slice(0, 200), cand: String(y[k]).slice(0, 200) }); } });
  console.log(JSON.stringify({ semente, pistas: o.pistas.split(",").length, estados, comparacoes, comErroIgual: erros, ops: fim.ops, reuso: fim.reuso, reusoBase: fimBase.reuso, testar: fim.testar, diferentes: dif.length, dif }));
  process.exit(dif.length ? 1 : 0);
}
// ---------- um lado ----------
const [pasta, semente] = a, dir = path.resolve(pasta);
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
const fonte = readFileSync(path.join(dir, "editor.js"), "utf8"), arq = path.join(dir, `editor-f142-${process.pid}.js`);
const troca = fonte.replace(/\bmontarPista\b(?=[^;]*from "\.\/blocos\.js")/, "montarPista as montarDeVerdade"); if (troca === fonte) throw new Error("import de montarPista");
writeFileSync(arq, troca + `
function montarPista(d, op) { const a = montarDeVerdade(d, op); globalThis.__montou(a, op); return a; }
export const E = { get analise() { return analise; }, get rascunho() { return rascunho; }, get arraste() { return arraste; }, get marcados() { return marcados; }, set marcados(v) { marcados = v; }, set encontros(v) { msDosEncontros = v; }, cam, quadro, abrirDefinicao, abrirEditor, desfazer, refazer, girarSelecao, copiar, colar, apagar, reanalisar, mudarParametro, imaPara, comecarArrasteDaBiblioteca, alcasAgora, blocoEm, paraTela, infoDe, verTudo, testar, caminhosDaPista };
`);
(ids["ed-biblioteca"] ??= new Element()).getBoundingClientRect = () => ({ left: 0, top: 720, right: 1280, bottom: 800, width: 1280, height: 80, x: 0, y: 720 });   // (soltar em cima dela apaga a peça)
let E; try { ({ E } = await import(pathToFileURL(arq).href)); } finally { rmSync(arq, { force: true }); }
// as peças: congeladas na candidata; as da montagem com reuso ficam marcadas, para a prova do Testar
const congelados = new WeakSet(), doReuso = new WeakSet(), reuso = { comReuso: 0, ladosComReuso: 0, blocosReaproveitados: 0 }; let formasAntes = new Set();
const andar = (v, f, vistos = new Set()) => { if (v && typeof v === "object" && !vistos.has(v)) { vistos.add(v); f(v); for (const k of Object.values(v)) andar(k, f, vistos); } };
const congelar = (v) => { if (v && typeof v === "object" && !(v instanceof Set) && !congelados.has(v)) { congelados.add(v); Object.freeze(v); for (const k of Object.values(v)) congelar(k); } };
globalThis.__montou = (an, op) => {
  if (op.reuso) { reuso.comReuso++; if (an.pista.ladoDasParedes !== null) reuso.ladosComReuso++; const f = new Set(an.pista.blocos.map((b) => b.formas)); for (const x of f) if (formasAntes.has(x)) reuso.blocosReaproveitados++; formasAntes = f; for (const b of an.pista.blocos) doReuso.add(b.formas), doReuso.add(b.caminho); for (const k of ["zonas", "pisos", "paredes", "postes", "turbos", "canhoes", "funis", "rotores", "bumpers", "caixas", "obstaculos"]) for (const q of an.pista[k]) doReuso.add(q); }
  if (o.lado === "cand") congelar(an.pista);
};
const testar = { vezes: 0, comMontagemPronta: 0, pecasDoReuso: 0 };
const B = await import(pathToFileURL(path.join(dir, "blocos.js")).href);
E.abrirEditor({ externo: true, aoMostrarInicio() {}, aoGerarCodigo() {}, aoPedirNomes() {}, aoSair() {}, aoTestar: (copia, volta, montada) => {
  testar.vezes++; const an = montada ? montada.analise : B.montarPista(copia, { quantas: 1000 }); testar.comMontagemPronta += !!montada;
  if (an.pista.ladoDasParedes === null) testar.pecasDoReuso += 1e6; andar([copia, an.pista], (v) => { if (doReuso.has(v)) testar.pecasDoReuso++; }); return "não abre aqui"; } });
const tela = ids["ed-tela"], ev = (tipo, x, y, shift = false) => { const e = new PointerEvent(tipo, { clientX: x, clientY: y, shiftKey: shift, buttons: tipo === "pointerup" ? 0 : 1 }); if (tipo !== "pointermove") dispatchEvent(e); tela.dispatchEvent(e); if (tipo === "pointermove") dispatchEvent(e); };
let s = (Number(semente) * 7919 + 13) | 0; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000, ri = (n) => Math.floor(rnd() * n);
// (texto exato: a ordem das chaves, -0, NaN, undefined e Set)
const texto = (v) => typeof v === "number" ? (Object.is(v, -0) ? "-0" : String(v)) : Array.isArray(v) ? "[" + v.map(texto).join() + "]" : v instanceof Set ? "S" + texto([...v]) : v && typeof v === "object" ? "{" + Object.keys(v).map((k) => k + ":" + texto(v[k])).join() + "}" : typeof v === "string" ? JSON.stringify(v) : String(v);
const h = (v) => createHash("sha256").update(texto(v)).digest("base64").slice(0, 16), linhas = [], ops = {};
const anotar = (pistaId, passo, op, erro) => {
  relogio += 17; comandos = createHash("sha256"); nComandos = 0; let err = erro || "";
  try { E.quadro(relogio); } catch (e) { err += " | quadro: " + e.message; }
  const an = E.analise, { msDosEncontros, ...p } = an.pista; ops[op] = (ops[op] || 0) + 1;
  linhas.push(JSON.stringify({ pista: pistaId, passo, op, erro: err, peca: h(p), avisos: h([an.ok, an.erros, an.avisos, [...an.cruzados], an.foraDoCampo]), choques: h(an.choques), ligacoes: h(an.ligacoes), ima: h((() => { try { return E.imaPara(new Set(E.marcados)); } catch (e) { return e.message; } })()), rascunho: h(JSON.stringify(E.rascunho)), nComandos, tela: comandos.digest("base64").slice(0, 16) }));
};
const tipos = Object.keys(B.BLOCOS).filter((t) => !B.BLOCOS[t].oculto);
for (const id of o.pistas.split(",")) {
  const def = pista(id, B); E.abrirDefinicao(def); E.encontros = 0; anotar(id, -1, "abrir");
  for (let passo = 0; passo < Number(o.passos); passo++) {
    const bl = E.rascunho.blocos, b = bl[ri(bl.length)], r = rnd(); let op = "?", erro = "";
    try {
      if (!b) { op = "abrir"; E.abrirDefinicao(def); }
      else if (r < 0.4) {   // o arrasto, com o ponteiro de verdade (o desfazer às vezes no meio)
        op = "arrasto"; const q = E.infoDe(b.id); if (!q || !q.formas.length) continue;
        E.cam.zoom = 0.45; E.cam.x = q.formas[0][0][0]; E.cam.y = q.formas[0][0][1]; const m = q.formas[0].reduce((t, v) => [t[0] + v[0] / q.formas[0].length, t[1] + v[1] / q.formas[0].length], [0, 0]);
        E.marcados = new Set(); if (rnd() < 0.3) { const i = bl.indexOf(b); E.marcados = new Set(bl.slice(Math.max(0, i - 10), i + 10).map((q) => q.id)); op = "arrasto grupo"; } let [x, y] = E.paraTela(...m); ev("pointerdown", x, y, rnd() < 0.5); const vira = rnd() < 0.2 ? ri(6) : -1; E.encontros = rnd() < 0.2 ? 20 : 0;
        for (let k = 0; k < 6; k++) { x += ri(90) - 45; y += ri(90) - 45; ev("pointermove", x, y); anotar(id, passo, "arrasto:quadro"); if (k === vira) { E.desfazer(); anotar(id, passo, "arrasto:desfazer no meio"); } if (k === 3) relogio += 130; }
        ev("pointerup", x, y);
      } else if (r < 0.5) {
        op = "alça"; E.marcados = new Set([b.id]); const q = E.infoDe(b.id); if (q?.caixa) { E.cam.zoom = 0.45; E.cam.x = (q.caixa.x1 + q.caixa.x2) / 2; E.cam.y = (q.caixa.y1 + q.caixa.y2) / 2; } const al = E.alcasAgora(), c = al[ri(al.length || 1)]; if (!c) continue;
        let [x, y] = E.paraTela(...c.p); ev("pointerdown", x, y); for (let k = 0; k < 4; k++) { x += ri(80) - 40; y += ri(80) - 40; ev("pointermove", x, y); anotar(id, passo, "alça:quadro"); } ev("pointerup", x, y);
      } else if (r < 0.58) {
        op = "biblioteca"; E.comecarArrasteDaBiblioteca(tipos[ri(tipos.length)], new PointerEvent("pointerdown", { clientX: 600, clientY: 700 })); let x = 600, y = 700; for (let k = 0; k < 4; k++) { x += ri(60) - 30; y -= 30 + ri(90); dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y })); anotar(id, passo, "biblioteca:quadro"); } dispatchEvent(new PointerEvent("pointerup", { clientX: x, clientY: y }));
      } else if (r < 0.66) { op = "parâmetro"; E.marcados = new Set([b.id]); const cs = B.BLOCOS[b.tipo].params, c = cs[ri(cs.length || 1)]; if (!c) continue; for (const rapido of [true, true, false]) { E.mudarParametro(b.id, c.id, c.opcoes ? c.opcoes[ri(c.opcoes.length)][0] : c.min + (c.max - c.min) * rnd(), rapido); anotar(id, passo, "parâmetro:quadro"); } }
      else if (r < 0.74) { op = "girar"; E.marcados = new Set([b.id]); E.girarSelecao([45, -45, 90, 7][ri(4)]); }
      else if (r < 0.8) { op = "colar"; E.marcados = new Set([b.id, bl[ri(bl.length)].id]); E.copiar(false); E.colar([ri(400) - 200, ri(400) - 200]); }
      else if (r < 0.85) { op = "apagar"; E.apagar([b.id]); }
      else if (r < 0.89) { op = "reordenar"; const i = ri(bl.length), j = ri(bl.length); [bl[i], bl[j]] = [bl[j], bl[i]]; E.reanalisar(); }
      else if (r < 0.95) { op = "desfazer"; for (let k = ri(4); k >= 0; k--) E.desfazer(); }
      else if (r < 0.98) { op = "refazer"; E.refazer(); }
      else { op = "testar"; E.testar(); }
    } catch (e) { erro = e.message; }
    anotar(id, passo, op, erro);
  }
  // Testar logo depois de um arrasto que voltou ao lugar: os blocos do rascunho são os mesmos objetos que têm peças guardadas
  E.abrirDefinicao(def); const q = E.infoDe(E.rascunho.blocos[1].id); E.cam.x = (q.caixa.x1 + q.caixa.x2) / 2; E.cam.y = (q.caixa.y1 + q.caixa.y2) / 2; E.cam.zoom = 0.45; E.marcados = new Set();
  const alvo = E.rascunho.blocos.find((b) => { const f = E.infoDe(b.id)?.formas[0]; if (!f) return false; E.cam.x = f.reduce((t, v) => t + v[0] / f.length, 0); E.cam.y = f.reduce((t, v) => t + v[1] / f.length, 0); return E.blocoEm(E.cam.x, E.cam.y) === b.id; });
  if (alvo) { const [x, y] = E.paraTela(E.cam.x, E.cam.y); ev("pointerdown", x, y, true); for (const [dx, dy] of [[40, 0], [80, 30], [0, 0]]) { ev("pointermove", x + dx, y + dy); anotar(id, 1e6, "testar:quadro"); } ev("pointerup", x, y); }
  E.testar(); ids["editor"].hidden = false; anotar(id, 1e6, "testar no fim");
}
console.log(linhas.join("\n")); console.log(JSON.stringify({ ops, reuso, testar }));
