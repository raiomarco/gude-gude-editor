// P158: canvas de mentira que compara o que é PINTADO, e não a lista de comandos.
// Duas árvores que pintam igual por caminhos diferentes dão o mesmo resumo:
//   beginPath + lineTo… + fill()  ==  fill(Path2D com os mesmos pontos)
//   cópia de um canvas auxiliar   ==  cópia de outro com o mesmo conteúdo, feito agora ou guardado
//   trocar um estilo que ninguém usa não conta; traço inteiro fora da tela não conta (recortes)
// Cada pintura leva: o caminho, a transformação, o recorte e os estilos que valem para ela, na ordem.
import { createHash } from "node:crypto";
const h = (s) => createHash("sha256").update(s).digest("base64").slice(0, 16);
const num = (x) => typeof x === "number" ? String(x) : x && x.__h ? x.__h() : typeof x === "string" ? x : Array.isArray(x) ? "[" + x.map(num).join() + "]" : x === undefined ? "u" : typeof x === "boolean" ? String(x) : typeof x;
const TRACOS = ["moveTo", "lineTo", "arc", "arcTo", "rect", "roundRect", "ellipse", "closePath", "quadraticCurveTo", "bezierCurveTo"];
const mult = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const ponto = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export class Caminho {
  constructor(de) { this.ops = de ? [...de.ops] : []; this.c = de ? [...de.c] : [Infinity, Infinity, -Infinity, -Infinity]; this.f = null; }
  ver(x, y) { const c = this.c; if (x < c[0]) c[0] = x; if (y < c[1]) c[1] = y; if (x > c[2]) c[2] = x; if (y > c[3]) c[3] = y; }
  op(m, v) {
    this.f = null; this.ops.push(m + v.map(num).join());
    if (m === "arc") { this.ver(v[0] - v[2], v[1] - v[2]); this.ver(v[0] + v[2], v[1] + v[2]); }
    else if (m === "ellipse") { const r = Math.max(v[2], v[3]); this.ver(v[0] - r, v[1] - r); this.ver(v[0] + r, v[1] + r); }
    else if (m === "rect" || m === "roundRect") { this.ver(v[0], v[1]); this.ver(v[0] + v[2], v[1] + v[3]); }
    else if (m === "arcTo") { this.ver(v[0], v[1]); this.ver(v[2], v[3]); }
    else for (let i = 0; i + 1 < v.length; i += 2) this.ver(v[i], v[i + 1]);
  }
  __h() { return this.f ??= h(this.ops.join(";")); }
}
export class Path2D extends Caminho { addPath(p, t) { this.f = null; if (t) this.ops.push("addPath" + num(t)); this.ops.push(...p.ops); this.ver(p.c[0], p.c[1]); this.ver(p.c[2], p.c[3]); } }
for (const m of TRACOS) Path2D.prototype[m] = function (...v) { this.op(m, v); };
const PADRAO = { fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", miterLimit: 10, lineDashOffset: 0, globalAlpha: 1, globalCompositeOperation: "source-over", filter: "none", imageSmoothingEnabled: true, imageSmoothingQuality: "low", shadowColor: "", shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic", direction: "inherit", letterSpacing: "0px" };
const GERAIS = ["globalAlpha", "globalCompositeOperation", "filter"], SOMBRA = ["shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"], TRACO = ["strokeStyle", "lineWidth", "lineCap", "lineJoin", "miterLimit", "lineDashOffset"], LETRA = ["font", "textAlign", "textBaseline", "direction", "letterSpacing"], IMAGEM = ["imageSmoothingEnabled", "imageSmoothingQuality"];
export const conta = { pinturas: 0, foraDaTela: 0 };
class Contexto {
  constructor(canvas) { this.canvas = canvas; this.zerar(); }
  zerar() { Object.assign(this, PADRAO); this.T = [1, 0, 0, 1, 0, 0]; this.tr = []; this.corte = ""; this.pilha = []; this.log = []; this.vivo = new Caminho(); this.Tv = null; this.f = null; }
  // ---------- estado ----------
  save() { const e = { T: this.T, tr: this.tr, corte: this.corte }; for (const k in PADRAO) e[k] = this[k]; this.pilha.push(e); }
  restore() { const e = this.pilha.pop(); if (e) Object.assign(this, e); }
  reset() { this.zerar(); }
  setTransform(a, ...r) { this.T = typeof a === "object" && a ? [a.a ?? 1, a.b ?? 0, a.c ?? 0, a.d ?? 1, a.e ?? 0, a.f ?? 0] : a === undefined ? [1, 0, 0, 1, 0, 0] : [a, ...r]; }
  resetTransform() { this.T = [1, 0, 0, 1, 0, 0]; }
  transform(...m) { this.T = mult(this.T, m); }
  translate(x, y) { this.T = mult(this.T, [1, 0, 0, 1, x, y]); }
  scale(x, y) { this.T = mult(this.T, [x, 0, 0, y, 0, 0]); }
  rotate(t) { const c = Math.cos(t), s = Math.sin(t); this.T = mult(this.T, [c, s, -s, c, 0, 0]); }
  getTransform() { const [a, b, c, d, e, f] = this.T; return { a, b, c, d, e, f }; }
  setLineDash(l) { this.tr = [...l]; } getLineDash() { return [...this.tr]; }
  isContextLost() { return false; } getContextAttributes() { return {}; }
  isPointInPath() { return false; } isPointInStroke() { return false; }
  measureText(s) { return { width: s.length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; }
  // ---------- caminho vivo ----------
  beginPath() { this.vivo = new Caminho(); this.Tv = null; }
  // ---------- pinturas ----------
  cara(l) { return l.map((k) => num(this[k])).join("|") + (this.shadowBlur || this.shadowOffsetX || this.shadowOffsetY ? SOMBRA.map((k) => num(this[k])).join("|") : ""); }
  nota(s) { this.log.push(s); this.f = null; conta.pinturas++; }
  fora(c, margem) {   // (a caixa inteira fora do canvas, com a largura do traço)
    if (this.shadowBlur || this.shadowOffsetX || this.shadowOffsetY || !(c[0] <= c[2])) return false;
    const T = this.T, q = [ponto(T, c[0], c[1]), ponto(T, c[2], c[1]), ponto(T, c[0], c[3]), ponto(T, c[2], c[3])], m = margem * Math.max(Math.hypot(T[0], T[1]), Math.hypot(T[2], T[3])) + 2, xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    const sim = Math.max(...xs) < -m || Math.max(...ys) < -m || Math.min(...xs) > this.canvas.width + m || Math.min(...ys) > this.canvas.height + m;
    if (sim) conta.foraDaTela++; return sim;
  }
  qual(v) { return v[0] instanceof Caminho ? [v[0], v.slice(1)] : [this.vivo, v]; }
  onde(p) { return p === this.vivo && this.Tv && this.Tv !== "igual" && num(this.Tv) !== num(this.T) ? num(this.Tv) + ">" + num(this.T) : num(this.T); }
  fill(...v) { const [p, r] = this.qual(v); if (!p.ops.length || this.fora(p.c, 0)) return; this.nota(["fill", p.__h(), r.join() || "nonzero", this.onde(p), this.corte, this.cara(["fillStyle", ...GERAIS])].join("~")); }
  stroke(...v) { const [p] = this.qual(v); if (!p.ops.length || this.fora(p.c, this.lineWidth * Math.max(1, this.lineJoin === "miter" ? this.miterLimit : 1))) return; this.nota(["stroke", p.__h(), this.onde(p), this.corte, this.tr.join(), this.cara([...TRACO, ...GERAIS])].join("~")); }
  clip(...v) { const [p, r] = this.qual(v); this.corte = h([this.corte, p.__h(), r.join() || "nonzero", this.onde(p)].join("~")); }
  fillRect(...v) { if (this.fora([v[0], v[1], v[0] + v[2], v[1] + v[3]], 0)) return; this.nota(["fillRect", v.join(), num(this.T), this.corte, this.cara(["fillStyle", ...GERAIS])].join("~")); }
  strokeRect(...v) { this.nota(["strokeRect", v.join(), num(this.T), this.corte, this.tr.join(), this.cara([...TRACO, ...GERAIS])].join("~")); }
  clearRect(...v) { this.nota(["clearRect", v.join(), num(this.T), this.corte].join("~")); }
  // (texto: a caixa é folgada, a largura e a altura inteiras de letra para cada lado)
  textoFora([t, x, y]) { const n = parseFloat((/([\d.]+)px/.exec(this.font) || [0, 10])[1]), L = String(t).length * n; return this.fora([x - L, y - 2 * n, x + L, y + 2 * n], 0); }
  fillText(...v) { if (this.textoFora(v)) return; this.nota(["fillText", v.map(num).join(), num(this.T), this.corte, this.cara(["fillStyle", ...LETRA, ...GERAIS])].join("~")); }
  strokeText(...v) { if (this.textoFora(v)) return; this.nota(["strokeText", v.map(num).join(), num(this.T), this.corte, this.tr.join(), this.cara([...TRACO, ...LETRA, ...GERAIS])].join("~")); }
  drawImage(de, ...v) { const d = v.length >= 8 ? v.slice(4) : [v[0], v[1], v[2] ?? de.width, v[3] ?? de.height]; if (this.fora([d[0], d[1], d[0] + d[2], d[1] + d[3]], 0)) return; this.nota(["drawImage", num(de), v.join(), num(this.T), this.corte, this.cara([...IMAGEM, ...GERAIS])].join("~")); }
  putImageData(de, ...v) { this.nota(["putImageData", de.data ? h(Buffer.from(de.data.buffer)) : "?", v.join()].join("~")); }
  getImageData(x, y, w, a) { return { width: w, height: a, data: new Uint8ClampedArray(4 * (w || 1) * (a || 1)) }; }
  createImageData(w, a) { return this.getImageData(0, 0, w, a); }
  gradiente(nome, v) { const s = [nome + v.join()]; return { addColorStop: (...c) => { s.push(c.join()); }, __h: () => h(s.join(";")) }; }
  createLinearGradient(...v) { return this.gradiente("lin", v); } createRadialGradient(...v) { return this.gradiente("rad", v); } createConicGradient(...v) { return this.gradiente("con", v); }
  createPattern(de, r) { const feito = num(de); let t = ""; return { setTransform: (m) => { t = m && m.a !== undefined ? num([m.a, m.b, m.c, m.d, m.e, m.f]) : ""; }, __h: () => h("pat" + feito + r + t) }; }
  __h() { return this.f ??= h(this.canvas.width + "x" + this.canvas.height + this.log.join("\n")); }
}
for (const m of TRACOS) Contexto.prototype[m] = function (...v) {
  if (this.Tv === null) this.Tv = this.T; else if (this.Tv !== this.T && num(this.Tv) !== num(this.T)) { this.vivo.ops.push("T" + num(this.T)); this.Tv = this.T; }
  this.vivo.op(m, v);
};
const contextos = new WeakMap();
export const contexto = (canvas) => { let c = contextos.get(canvas); if (!c) contextos.set(canvas, c = new Contexto(canvas)); return c; };
// mudar a largura ou a altura limpa o canvas, como no navegador
export function comTamanho(el) {
  let w = el.width, a = el.height; const limpar = () => contextos.get(el)?.zerar();
  Object.defineProperty(el, "width", { get: () => w, set: (v) => { w = v; limpar(); }, enumerable: true, configurable: true });
  Object.defineProperty(el, "height", { get: () => a, set: (v) => { a = v; limpar(); }, enumerable: true, configurable: true });
}
export const cara = (el) => contextos.get(el)?.__h() ?? `vazio${el.width}x${el.height}`;
// o quadro: o que foi pintado em ed-tela desde o comecarQuadro
const tela = () => contexto(document.getElementById("ed-tela"));
export const comecarQuadro = () => { const c = tela(); c.log = []; c.f = null; };
export const fimDoQuadro = () => { const c = tela(); if (process.env.P158_TELA) (globalThis.quadrosP158 ??= []).push(c.log); return `${c.log.length}:${h(c.log.join("\n"))}`; };
