// F150: a página real do editor público, com uma lista de todos os canvas e, na prova de imagem, um relógio de mentira.
import { pista, servir } from "../f142/comum.mjs";
export const TELAS = { pc: { width: 1280, height: 800 }, celular: { width: 390, height: 844 } };
export const servidor = (raizes) => servir(raizes, (fonte) => fonte + "\nglobalThis.__ed = { abrirDefinicao, testar, oficiais: async () => (await import('./blocos.js')).PISTAS_OFICIAIS };\n");
function antesDeTudo(parado) {
  // todos os canvas que já pediram contexto (referência fraca: não segura ninguém)
  const lista = new Set(), pedir = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...v) { if (!this.__visto) { this.__visto = true; lista.add(new WeakRef(this)); } return pedir.apply(this, v); };
  globalThis.__canvas = () => [...lista].map((r) => r.deref()).filter((c) => c && c.width * c.height).map((c) => ({ id: c.id || c.className || "solto", w: c.width, h: c.height, mb: c.width * c.height * 4 / 1e6 }));
  if (!parado) return;
  // relógio, sorteio e quadros na mão da prova: os dois lados veem os mesmos números
  let agora = 1000, s = 150, n = 0; const fila = new Map();
  performance.now = () => agora; Math.random = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000;
  const deVerdade = globalThis.requestAnimationFrame.bind(globalThis);
  globalThis.requestAnimationFrame = (f) => { fila.set(++n, f); return n; }; globalThis.cancelAnimationFrame = (k) => fila.delete(k);
  globalThis.__quadro = async () => { agora += 17; const q = [...fila.values()]; fila.clear(); for (const f of q) f(agora); await new Promise((ok) => deVerdade(ok)); };
}
export async function abrir(b, origem, lado, dpr, tela, parado = false) {
  const c = await b.newContext({ viewport: TELAS[tela], deviceScaleFactor: dpr });
  await c.addInitScript(antesDeTudo, parado);
  await c.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  const page = await c.newPage(); page.on("pageerror", (e) => { console.error("ERRO NA PÁGINA", e); process.exitCode = 1; });
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => globalThis.__ed && document.querySelector(".ext-botoes button"));
  await page.evaluate(() => document.fonts.ready.then(() => 1));
  return page;
}
export const abrirPista = (page, id) => page.evaluate(async ([id, def]) => { __ed.abrirDefinicao(def || (await __ed.oficiais())[id]); }, [id, pista(id)]);
export const testar = async (page) => { await page.evaluate(() => document.getElementById("ed-testar").click()); await page.waitForFunction(() => testeDoEditor.sim, null, { polling: 50 }); };
export const voltar = (page) => page.evaluate(() => document.getElementById("teste-voltar").click());
// (o 1º clique pode pedir confirmação)
export const sair = (page) => page.evaluate(() => { for (let k = 0; k < 2 && !document.getElementById("ed-construcao").hidden; k++) document.getElementById("ed-sair").click(); if (!document.getElementById("ed-construcao").hidden) throw new Error("não saiu da pista"); });
