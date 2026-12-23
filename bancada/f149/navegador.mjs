// F149: servidor, Chrome novo por tomada, sonda e a tecla segurada por entrada real (CDP). Base: bancada/f144-navegador/comum.mjs (aud/f144-navegador).
// Precisa de PLAYWRIGHT_CORE (caminho do index.mjs do playwright-core) e CHROMIUM (executável do Chrome).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { REFS } from "./arvores.mjs";
const repo = fileURLToPath(new URL("../../", import.meta.url)), git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28, windowsHide: true });
export const definicao = (id) => (id.startsWith("cima") ? null : JSON.parse(readFileSync(new URL(`../pistas-estresse/${id}.json`, import.meta.url), "utf8")));
export const dormir = (ms) => new Promise((ok) => setTimeout(ok, Math.max(0, ms)));
// Antes de tudo na página: o primeiro ouvinte de keydown e keyup. (o último é posto no fim do editor.js)
const ANTES = `
window.F = { teclas: [], quadros: [], montagens: [], solta: null, x: () => null, relogioFixo: null };
window.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow") || "qe".includes(e.key)) F.teclas.push({ ts: e.timeStamp, ini: performance.now(), fim: null, repete: e.repeat, real: e.isTrusted }); }, true);
window.addEventListener("keyup", (e) => { F.solta ??= { ts: e.timeStamp, ini: performance.now() }; }, true);
{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => f(F.relogioFixo ?? t)); }
`;
const SONDA = `
{
  window.addEventListener("keydown", () => { const t = F.teclas.at(-1); if (t && t.fim === null) { if (F.atrasoPlantado) { const a = performance.now(); while (performance.now() - a < F.atrasoPlantado); } t.fim = performance.now(); } });
  const _re = reanalisar, _quadro = quadro;
  reanalisar = function () { const t = performance.now(); try { return _re(); } finally { F.montagens.push([t, performance.now()]); } };
  // (o lugar PINTADO vem da análise que o quadro desenhou, não do rascunho; conta os dois eixos e o giro)
  const lugar = () => { const q = analise && analise.pista.blocos.find((b) => b.id === F.id); return q ? [q.caixa.x1, q.caixa.y1, q.caixa.x2, q.caixa.y2] : null; };
  quadro = function (agora) { const ini = performance.now(), antes = ultimoDesenho; _quadro(agora); if (ultimoDesenho !== antes) { F.quadros.push({ ini, fim: performance.now(), lugar: lugar() }); if (F.pixel) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#ff00ff"; ctx.fillRect(tela.width >> 1, tela.height >> 1, 1, 1); ctx.restore(); } } };
  window.f149 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    escolher(quantas) {   // (a peça do meio que anda livre; a câmera nela, no zoom em que se trabalha)
      const l = rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro), i = l.length >> 1, ids = l.slice(i, i + quantas).map((b) => b.id);
      marcados = new Set(ids); mostrarPainel(); const c = infoDe(ids[0]).caixa; cam.zoom = 0.45; cam.x = (c.x1 + c.x2) / 2 + 300; cam.y = (c.y1 + c.y2) / 2; F.id = ids[0]; return ids;
    },
    soltarEscolha() { marcados.clear(); mostrarPainel(); },
    estado() { const b = rascunho.blocos.find((q) => q.id === F.id); return { x: b.x, y: b.y, giro: b.params.giro, passos: historico.length, blocos: JSON.stringify(rascunho.blocos), situacao: document.getElementById("ed-situacao").textContent }; },
    limpar() { F.teclas = []; F.quadros = []; F.montagens = []; F.solta = null; },
  };
}
`;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
export async function servir(lados) {
  const arquivos = new Map();
  for (const l of new Set(lados)) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[l]).toString().split("\n").filter((x) => MIME[extname(x)] && !x.startsWith("bancada/"))) {
    const corpo = git("show", `${REFS[l]}:${nome}`); arquivos.set(`${l}/${nome}`, nome === "editor.js" ? Buffer.from(corpo.toString("utf8") + SONDA) : corpo);
  }
  const s = createServer((req, res) => {
    const nome = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1), corpo = arquivos.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
export async function chrome(motor) {
  assert(["software", "placa"].includes(motor), "motor: software ou placa");
  if (!process.env.PLAYWRIGHT_CORE || !process.env.CHROMIUM) throw new Error("faltam PLAYWRIGHT_CORE e CHROMIUM");
  const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM, args: ["--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", ...(process.env.ARGS_DO_CHROME || "").split(" ").filter(Boolean), ...(motor === "placa" ? ["--enable-gpu"] : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])] });
  try {
    const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo"), canvas = gpu.featureStatus?.["2d_canvas"], renderer = gpu.auxAttributes?.glRenderer || "";
    assert(motor === "placa" ? /^enabled/.test(canvas) && !/SwiftShader/.test(renderer) : /software|disabled/.test(canvas), `renderizador errado para "${motor}": ${renderer}, canvas ${canvas}`);
    return { b, info: { chrome: b.version(), renderer, canvas } };
  } catch (e) { await b.close(); throw e; }
}
export async function abrir(b, origem, lado, { pista, quantas = 1, dpr = 1 }) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr }), erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  await ctx.addInitScript(ANTES);
  const page = await ctx.newPage(); page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ([def, id]) => { await document.fonts.ready; f149.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
  const ids = await page.evaluate((n) => f149.escolher(n), quantas);
  if (ids.length !== quantas) throw new Error("não achei peça que anda livre");
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros, ids };
}
const TECLAS = { ArrowRight: ["ArrowRight", 39], ArrowLeft: ["ArrowLeft", 37], ArrowDown: ["ArrowDown", 40], e: ["KeyE", 69], q: ["KeyQ", 81] };
// Segura a tecla como o sistema faz: 1 toque, 500 ms de espera, repetições a cada 1000/30 ms por 2 s, e solta.
// NÃO espera a resposta de cada evento: o Chrome só responde depois que a página o trata, e esperar esconderia a fila.
export async function segurar(cdp, key, { atraso = 500, duracao = 2000, passo = 1000 / 30, aoMandar } = {}) {
  const [code, vk] = TECLAS[key], base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }, letra = key.length === 1 ? { text: key, unmodifiedText: key } : {};
  const respostas = [], envios = [], t0 = performance.now(), mandar = (x) => { envios.push(performance.now() - t0); respostas.push(cdp.send("Input.dispatchKeyEvent", { ...base, ...x })); };
  const tipo = key.length === 1 ? "keyDown" : "rawKeyDown", n = Math.round(duracao / passo);
  mandar({ type: tipo, ...letra });
  for (let k = 0; k < n; k++) { await dormir(t0 + atraso + k * passo - performance.now()); mandar({ type: tipo, ...letra, autoRepeat: true }); if (aoMandar) respostas.push(aoMandar(k)); }
  await dormir(t0 + atraso + n * passo - performance.now()); mandar({ type: "keyUp" });
  await Promise.all(respostas);
  const vaos = envios.slice(2, -1).map((x, i) => x - envios[i + 1]).sort((a, b) => a - b);
  return { mandados: n + 1, vaoP95: +(vaos[Math.floor(vaos.length * 0.95)] ?? 0).toFixed(1), vaoMaximo: +(vaos.at(-1) ?? 0).toFixed(1) };
}
export const load1 = () => +os.loadavg()[0].toFixed(1);   // (no Windows é sempre 0: anote a carga à parte)
