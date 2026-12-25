// E177 no Chrome: versões (lidas do git), sondas, erros plantados, servidor local e Chrome novo por tomada.
// Vem de origin/aud/n173 (8e353416):bancada/n173/roletas/comum.mjs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// V = v2.97 pura; B = base dos 3 PRs (grade-fina + grade-laco + preparar-pista); N = v297/grade-magra (final).
// Controles, todos sobre B: I = igual; A = atraso plantado (em criarMundo na abertura, em passo na corrida);
// X = física torta (uma bolinha empurrada 1 mm no passo 100).
const V = "d0b95eca", B = "1ef7ecd0", N = "c7f8fc07";
export const REFS = { V, B, N, I: B, A: B, X: B };
export const atrasoAberturaMs = (cpu) => (cpu > 1 ? 200 : 60);   // (menor que o ganho esperado ~388 ms em 4x na Maratona)
export const atrasoPassoMs = (cpu) => (cpu > 1 ? 1.5 : 0.4);    // (menor que a piora antiga de 451 vs 481 passos em 20 s, ~2,7 ms/passo em 4x)
const git = (...a) => execFileSync("git", a, { maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
export const pistaDeEstresse = (id) => (id.startsWith("cima") ? null : JSON.parse(git("show", `42702a83:bancada/pistas-estresse/${id}.json`)));
export const ps1 = (nome) => process.platform !== "win32"
  ? JSON.stringify({ regua: "nenhuma: fora do Windows" })
  : execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`./regua/${nome}`, import.meta.url)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });

function trocar(s, de, para, vezes = 1) {
  assert.equal(s.split(de).length - 1, vezes, `sonda: "${de}" deveria aparecer ${vezes}x`);
  return s.replaceAll(de, () => para);
}
function sondarExterno(s) {
  s = trocar(s, "const sim = criarSimulacao", "S.marca('montagem'); const sim = criarSimulacao");
  s = trocar(s, "teste.sim = sim; teste.largou = false;", "teste.sim = sim; S.montou(sim); teste.largou = false;");
  s = trocar(s, "if (sim.largou || !noCheckpoint()) passo(sim);", "if (S.pode(sim)) { const deS = S.relogio(); passo(sim); S.andou(sim, S.relogio() - deS); }");
  s = trocar(s, "medirLentidao(performance.now() - inicio);", "const msS = performance.now() - inicio; S.fisica = msS; medirLentidao(msS);");
  s = trocar(s, "if (!teste.rodando) return;", "if (!teste.rodando) return; S.inicio(agora);");
  s = trocar(s, "desenharQuadroDoTeste(agora); }", "desenharQuadroDoTeste(agora); S.fim(teste, ctx, agora); }");
  if (s.includes("else pararDePreencher = null;")) s = trocar(s, "else pararDePreencher = null;", "else { pararDePreencher = null; S.marca('gradeCheia'); }");
  return s;
}
const CRIAR = "export function criarMundo(RAPIER, pista, { ajuste = AJUSTE_PADRAO } = {}) {\n";
const PASSO = "export function passo(sim) {\n";
function plantar(s, lado) {
  if (lado === "A") {
    s = trocar(s, CRIAR, CRIAR + "  { const deA = performance.now(), msA = globalThis.ATRASO_ABERTURA_MS || 0; while (performance.now() - deA < msA); }\n");
    s = trocar(s, PASSO, PASSO + "  if (sim.largou && globalThis.ATRASO_PASSO_MS) { const deA = performance.now(), msA = globalThis.ATRASO_PASSO_MS; while (performance.now() - deA < msA); }\n");
  } else if (lado === "X") {
    s = trocar(s, PASSO, PASSO + "  if (sim.largou && sim.passos === 100) { const oX = sim.bolinhas.find((o) => o.viva && o.corpo), pX = oX.corpo.translation(); oX.corpo.setTranslation({ x: pX.x + 0.001, y: pX.y }, true); globalThis.TORTA = true; }\n");
  }
  return s;
}
function sondarEditor(s) {
  const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);";
  s = trocar(s, de, "  analise.erros = analise.erros.filter((e) => !e.campo);\n" + de);
  return s + "\nwindow.abrirNaBancada = abrirDefinicao;";
}
export function arquivosDe(lados) {
  const arquivos = new Map(), lidos = new Map(), ler = (x) => { if (!lidos.has(x)) lidos.set(x, git("show", x)); return lidos.get(x); };
  for (const lado of lados) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[lado]).toString().split("\n").filter((n) => /\.(html|js|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"))) {
    let corpo = ler(`${REFS[lado]}:${nome}`);
    if (nome === "externo.js") corpo = Buffer.from(sondarExterno(corpo.toString("utf8")));
    if (nome === "editor.js") corpo = Buffer.from(sondarEditor(corpo.toString("utf8")));
    if (nome === "fisica.js" && (lado === "A" || lado === "X")) corpo = Buffer.from(plantar(corpo.toString("utf8"), lado));
    arquivos.set(`${lado}/${nome}`, corpo);
  }
  return arquivos;
}
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
export async function servir(lados) {
  const arquivos = arquivosDe(lados);
  const s = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const corpo = arquivos.get(decodeURIComponent(url.pathname).slice(1));
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" });
    res.end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
export async function navegador(motor) {
  assert(["software", "placa"].includes(motor), "motor: software ou placa");
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM,
    args: ["--mute-audio", ...(motor === "placa" ? ["--enable-gpu"] : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])] });
  try {
    const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo"), renderer = gpu.auxAttributes?.glRenderer || "", canvas = gpu.featureStatus?.["2d_canvas"];
    assert(motor === "placa" ? /RTX/.test(renderer) && /^enabled/.test(canvas) : /SwiftShader/.test(renderer) && canvas === "disabled_software", `renderizador errado para "${motor}": ${renderer}, canvas ${canvas}`);
    return { b, info: { chrome: b.version(), renderer, canvas } };
  } catch (e) { await b.close(); throw e; }
}
export async function abrir(b, origem, lado, { pista, dpr = 1, bolinhas = 200 }, antes) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr }), erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  await ctx.addInitScript(antes);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push("página: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.location().url)) erros.push("console: " + m.text() + " " + m.location().url); });
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ({ def, pista, bolinhas }) => {
    await document.fonts.ready;
    window.abrirNaBancada(def || (await import("./blocos.js")).PISTAS_OFICIAIS[pista]);
    document.querySelector('[data-modo="simples"]').click();
    document.getElementById("teste-quantas").value = bolinhas;
  }, { def: pistaDeEstresse(pista), pista, bolinhas });
  return { page, ctx, erros };
}
// O objeto S mínimo. Sorteio fixo (semente 123456789) em toda simulação.
export const BASE_DA_SONDA = `
window.S = { passos: 0, fisica: 0, relogio: performance.now.bind(performance), marca() {}, montou() {}, inicio() {}, fim() {}, pode() { return true; }, andou() {} };
Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
`;
