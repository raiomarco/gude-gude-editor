import { readFileSync } from "node:fs";
const W = process.argv[2], src = readFileSync(W + "/externo.js", "utf8");
// 1. folga nunca concedida: sair cancela e solta a simulação
if (src.includes("function preencherNaFolga")) for (const comFolga of [true, false]) {
  const i = src.indexOf("let pararDePreencher = null"), corpo = src.slice(i, src.indexOf("function montarSimulacaoDoTeste"));
  const filas = { r: new Map, i: new Map, t: new Map }; let n = 0;
  const p = (q) => (f) => (filas[q].set(++n, f), n), c = (q) => (k) => filas[q].delete(k), teste = { sim: null };
  const roda = (q) => { const l = [...filas[q]]; filas[q].clear(); for (const [, f] of l) f({ timeRemaining: () => 5 }); };
  const m = new Function("teste", "window", "requestAnimationFrame", "cancelAnimationFrame", "requestIdleCallback", "cancelIdleCallback", "setTimeout", "clearTimeout", corpo + "; return { preencherNaFolga, parar: () => pararDePreencher?.() };")(teste, comFolga ? { requestIdleCallback: 1 } : {}, p("r"), c("r"), p("i"), c("i"), p("t"), c("t"));
  const refs = [];
  for (const passos of [[], ["r"], ["r", comFolga ? "i" : "r"], ["r", comFolga ? "i" : "r", comFolga ? "i" : "t"]]) (() => { let vezes = 0; const s = { completarCelulas: () => { vezes++; } }; teste.sim = s; refs.push(new WeakRef(s)); m.preencherNaFolga(s); for (const q of passos) roda(q); m.parar(); teste.sim = null; const sobra = filas.r.size + filas.i.size + filas.t.size; if (sobra) throw new Error("sobrou pedido " + passos); })();
  for (let k = 0; k < 4; k++) { await new Promise((r) => setTimeout(r, 5)); globalThis.gc(); }
  console.log("folga", comFolga, "vivas", refs.filter((r) => r.deref()).length);
  let faltam = 3; const s = { completarCelulas: () => { if (!--faltam) s.completarCelulas = null; } }; teste.sim = s; m.preencherNaFolga(s); for (let k = 0; k < 9; k++) { roda("r"); roda("i"); roda("t"); }
  console.log("preencheu até o fim:", s.completarCelulas === null, "sobras", filas.r.size + filas.i.size + filas.t.size); m.parar();
}
// 2. erro no meio: a tentativa seguinte preenche tudo igual
const F = await import(W + "/fisica.js"), { default: R } = await import(W + "/" + process.argv[3]); await R.init();
const pista = () => ({ zonas: [{ poligono: [[0, 0], [600, 0], [600, 600], [0, 600]], dir: [0, 1] }], paredes: [], largada: null });
const soma = (s) => [s.celulas.valores.reduce((a, b) => a + b, 0), !!s.celulas.atalhos, s.completarCelulas === null];
const boa = F.criarMundo(R, pista(), { adiarCelulas: true }); boa.completarCelulas();
for (const falha of ["hypot", "atalhos"]) {
  const p = pista(), a = F.criarMundo(R, p, { adiarCelulas: true }), h = Math.hypot, U = globalThis.Uint8Array; let caiu = false;
  if (falha === "hypot") Math.hypot = () => { throw new Error("plantado"); }; else globalThis.Uint8Array = class { constructor() { throw new RangeError("plantado"); } };
  try { a.completarCelulas(); } catch { caiu = true; } Math.hypot = h; globalThis.Uint8Array = U;
  const b = F.criarMundo(R, p, { adiarCelulas: true }); b.completarCelulas?.();
  console.log(falha, "caiu", caiu, "igual à boa", JSON.stringify(soma(b)) === JSON.stringify(soma(boa)), JSON.stringify(soma(b)));
}
