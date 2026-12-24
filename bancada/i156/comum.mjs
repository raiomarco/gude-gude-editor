// I156: servidor (cada lado sai de `git show`), sonda, relógio manual, gestos por CDP e a foto. Precisa de PLAYWRIGHT_CORE; CHROMIUM = headless shell.
// Base: bancada/n146/{comum,arvores,imagem}.mjs. A diferença: aqui o quadro só roda quando o roteiro manda (F.rodar), então os dois lados dão o MESMO número de quadros e de passos.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = fileURLToPath(new URL("../../", import.meta.url)), git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });
export const BASE = "d0b95eca", CAND = { A: "d8a0f602", B: "c73eca2c" };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
export const sha = (x) => createHash("sha256").update(x).digest("hex").slice(0, 16);
export const definicao = (id) => (id.startsWith("cima") ? null : JSON.parse(readFileSync(new URL(`../pistas-estresse/${id}.json`, import.meta.url), "utf8")));

const SONDA = `
{
  const _quadro = quadro;
  quadro = function (agora) { const antes = ultimoDesenho; _quadro(agora);
    if (ultimoDesenho !== antes && F.pixel) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#ff00ff"; ctx.fillRect(4, tela.height >> 1, 1, 1); ctx.restore(); } };
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => { const c = infoDe(b.id).caixa; cam.zoom = zoom; cam.x = (c.x1 + c.x2) / 2; cam.y = (c.y1 + c.y2) / 2; };
  window.i156 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    verTudo() { marcados = new Set(); mostrarPainel(); verTudo(); },
    escolher(k, n, zoom = 0.45) { const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))]; marcados = new Set([b.id]); mostrarPainel(); mira(b, zoom); return b.id; },
    grupo(k, n, quantas, zoom) { const l = livres(), i = Math.floor((l.length * (k + 1)) / (n + 1)), g = l.slice(i, i + quantas); marcados = new Set(g.map((b) => b.id)); mostrarPainel(); mira(g[0], zoom); return g[0].id; },
    soltarEscolha() { marcados = new Set(); mostrarPainel(); },
    // um ponto da tela em que apertar pega ESTA peça (sem botão, alça, junta ou painel por cima)
    pegavel(id) { const c = infoDe(id).caixa, r = tela.getBoundingClientRect(), n = 24; let melhor = null;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) { const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n; if (blocoEm(x, y) !== id) continue; const [sx, sy] = paraTela(x, y);
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy) || document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const d = (i - n / 2) ** 2 + (j - n / 2) ** 2; if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top]; }
      return melhor && melhor.slice(1); },
    arraste: () => arraste && { tipo: arraste.tipo, ids: (arraste.ids || []).length, moveu: !!arraste.moveu },
    olhar(x, y, zoom) { marcados = new Set(); mostrarPainel(); cam.x = x; cam.y = y; cam.zoom = zoom; },
    zonas: () => analise.pista.zonas, setas: () => setas,
    deslocar(dx, dy) { for (const b of rascunho.blocos) { b.x += dx; b.y += dy; } reanalisar(); },
    estado() { return JSON.stringify([rascunho.nome, rascunho.tema, rascunho.blocos, historico.length, refeitos.length, analise.erros.map((e) => e.texto), analise.avisos.map((e) => e.texto), document.getElementById("ed-situacao").textContent, [cam.x, cam.y, cam.zoom], [...marcados], setas.map((s) => s.map((v) => (typeof v === "number" ? (Object.is(v, -0) ? "-0" : String(v)) : v)))]); },
  };
}
`;
const contar = (nome) => `\n;{ const m = (globalThis.__exec ??= {}); m["${nome}"] = (m["${nome}"] || 0) + 1; }\n`;
const LINHA_DO_MUTANTE = "if (ponto) ponto[2] = z; else pontos.set(chave, [x, y, z, iz]);";
function lerLado(ref, { mutante = false, faltando = false } = {}) {
  const m = new Map();
  for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", ref).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = corpo.toString("utf8");
      if (nome === "editor.js") { if (mutante) { assert.equal(t.split(LINHA_DO_MUTANTE).length, 2, "linha do mutante"); t = t.replace(LINHA_DO_MUTANTE, "if (!ponto) pontos.set(chave, [x, y, z, iz]);"); } t += SONDA; }
      corpo = Buffer.from(t + contar(nome));
    }
    if (nome === "index.html" && faltando) { const t = corpo.toString("utf8"), a = '<link rel="modulepreload" href="./externo.js">'; assert(t.includes(a)); corpo = Buffer.from(t.replace(a, '<link rel="modulepreload" href="./nao-existe.js">\n' + a)); }
    m.set(nome, corpo);
  }
  return m;
}
// pedidos: { lado: [[nome, status], ...] }, zerado por quem abre a página
export async function servir(prova, lados, cache = "no-store") {
  const de = { V: () => lerLado(BASE), C: () => lerLado(CAND[prova]), M: () => lerLado(CAND[prova], { mutante: true }), E: () => lerLado(CAND[prova], { faltando: true }) };
  const arvores = Object.fromEntries(lados.map((l) => [l, de[l]()])), pedidos = Object.fromEntries(lados.map((l) => [l, []]));
  const s = createServer((req, res) => {
    const [, lado, ...resto] = decodeURIComponent(new URL(req.url, "http://x").pathname).split("/"), nome = resto.join("/"), corpo = arvores[lado]?.get(nome);
    pedidos[lado]?.push([nome, corpo ? 200 : 404]);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cache-Control": cache }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  const origem = `http://127.0.0.1:${s.address().port}`, paginas = {};
  for (const l of lados) { const t = await (await fetch(`${origem}/${l}/index.html`)).text(); paginas[l] = { sha: sha(t), preloads: (t.match(/rel="modulepreload"/g) || []).length }; pedidos[l].length = 0; }
  return { origem, pedidos, paginas, fechar: () => { s.closeAllConnections(); s.close(); } };
}
export async function chrome() {
  const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM, args: ["--mute-audio", "--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"] });
  const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo"), canvas = gpu.featureStatus?.["2d_canvas"] || "";
  if (!/software|disabled/.test(canvas)) { await b.close(); throw new Error("canvas não é por software: " + canvas); }
  return { b, info: { chrome: b.version(), canvas } };
}
// O relógio é nosso: performance.now e o tempo do quadro só andam em F.rodar; o sorteio tem semente.
const ANTES = `
window.F = { agora: 1000, fila: new Map(), n: 0, quadros: 0, pixel: false };
{ performance.now = () => F.agora;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => { F.fila.set(++F.n, f); return F.n; };
  window.cancelAnimationFrame = (n) => { F.fila.delete(n); };
  F.pintar = () => new Promise((ok) => raf(() => raf(ok)));
  F.rodar = async (n = 1, ms = 1000 / 60) => { for (let i = 0; i < n; i++) { F.agora += ms; F.quadros++; const l = [...F.fila.values()]; F.fila.clear(); for (const f of l) f(F.agora); } await F.pintar(); };
  let s = 123456789; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
`;
export async function abrirPagina(b, srv, lado, dpr) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr }), erros = [], console_ = [];
  await ctx.addInitScript(ANTES);
  const page = await ctx.newPage(); page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(srv.origem, "")));
  srv.pedidos[lado].length = 0;
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => window.i156, null, { polling: 50 }); await page.evaluate(async () => { await document.fonts.ready; await F.rodar(2); });
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros, console: console_ };
}
export const rodar = (page, n, ms) => page.evaluate(([n, ms]) => F.rodar(n, ms), [n, ms]);
export const abrirPista = async (page, pista) => { await page.evaluate(async ([def, id]) => { i156.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); await F.rodar(2); }, [definicao(pista), pista]); };
export const mouse = (cdp, type, [x, y], buttons = 0) => cdp.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
export async function clicar({ page, cdp }, seletor) {
  const p = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, seletor);
  await mouse(cdp, "mouseMoved", p); await mouse(cdp, "mousePressed", p, 1); await mouse(cdp, "mouseReleased", p);
}
const TECLAS = { e: ["KeyE", 69, 0], z: ["KeyZ", 90, 2] };   // (z vai com Ctrl)
export async function tecla({ page, cdp }, key) {
  const [code, vk, modifiers] = TECLAS[key], base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers }, letra = key === "e" ? { text: key, unmodifiedText: key } : {};
  await cdp.send("Input.dispatchKeyEvent", { type: letra.text ? "keyDown" : "rawKeyDown", ...base, ...letra }); await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...base }); await rodar(page, 2);
}
// A foto: 2 quadros com salto de 200 ms (a camada pronta da pista entra nos dois lados), botões ao lado escondidos e redesenhados, recados fora da imagem (o texto entra no estado).
export async function foto(p, nome, l, { pixelNaPagina = false, extra = "" } = {}) {
  const { page } = p;
  await rodar(page, 2, 200);
  const estado = await page.evaluate(async (naPagina) => {
    const r = document.getElementById("ed-recados"), t = r.textContent; r.replaceChildren();
    const c = document.getElementById("ed-opcoes-lado"); if (c) { c.style.display = "none"; await F.pintar(); c.style.display = ""; }
    if (F.pixel && naPagina && !document.getElementById("i156-px")) { const n = devicePixelRatio, d = document.createElement("canvas"); d.id = "i156-px"; d.width = d.height = n; const g = d.getContext("2d"); g.fillStyle = "#f0f"; g.fillRect(0, 0, 1, 1); d.style.cssText = "position:fixed;left:640px;top:400px;width:1px;height:1px;image-rendering:pixelated;z-index:2147483647;pointer-events:none"; document.body.append(d); }
    await F.pintar();
    const aberto = !document.getElementById("ed-construcao").hidden; let e = `${F.quadros}|${t}|`;
    if (aberto) e += i156.estado();
    const s = window.testeDoEditor?.sim; if (s) e += JSON.stringify([s.passos, s.tempo, s.largou, testeDoEditor.modo, testeDoEditor.cam, s.bolinhas.length, s.chegaram.length, s.sairam.length, (await import("./fisica.js")).assinatura(s)]);
    return e;
  }, pixelNaPagina);
  const png = await page.screenshot({ animations: "disabled" });
  l.push({ nome, png, sha: sha(png), estado: sha(estado + extra) });
}
