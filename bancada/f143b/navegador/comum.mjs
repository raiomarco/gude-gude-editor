// Comum aos roteiros de navegador da F143b (adaptados de aud/f143-navegador 098cfd8f): as versões (lidas do git), as sondas, o servidor local e o Chrome novo por tomada.
// Sondas e régua reaproveitadas de aud/ima-1bloco:bancada/arc-2212 e de origin/aud/f142-imagem:bancada/f142.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// P = pr/grade-adiada, C = F143, D = folga + confirmação, E = só a folga.
// N = a D sem folga nenhuma (só a confirmação preenche); S = a D sem requestIdleCallback (Safari); Z e X = a D com erro plantado (controles da imagem).
const D = "8cb63297";
export const REFS = { P: "48c5c539", C: "3d067854", D, E: "7f104c5c", N: D, S: D, Z: D, X: D };
export const PONTOS = JSON.parse(readFileSync(new URL("pontos.json", import.meta.url), "utf8"));
const git = (...a) => execFileSync("git", a, { maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
export const pistaDeEstresse = (id) => (id.startsWith("cima") ? null : JSON.parse(git("show", `origin/bancada-2.97:bancada/pistas-estresse/${id}.json`)));
export const ps1 = (nome) => execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`regua/${nome}`, import.meta.url)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });

function trocar(s, de, para, vezes = 1) {
  assert.equal(s.split(de).length - 1, vezes, `sonda: "${de}" deveria aparecer ${vezes}x`);
  return s.replaceAll(de, () => para);
}
// (as mesmas nas três versões; S é o objeto que cada roteiro põe na página antes de tudo)
function sondarExterno(s, lado) {
  s = trocar(s, "function aoTestar(def, aoVoltar) {", "function aoTestar(def, aoVoltar) { S.marca('entrada');");
  s = trocar(s, "const sim = criarSimulacao", "S.marca('montagem'); const sim = criarSimulacao");
  s = trocar(s, "teste.sim = sim; teste.largou = false;", "teste.sim = sim; S.montou(sim); teste.largou = false;");
  s = trocar(s, "if (sim.largou || !noCheckpoint()) passo(sim);", "if (sim.largou || !noCheckpoint()) { passo(sim); S.passos++; }");
  s = trocar(s, "medirLentidao(performance.now() - inicio);", "const msS = performance.now() - inicio; S.fisica = msS; medirLentidao(msS);");
  s = trocar(s, "if (!teste.rodando) return;", "if (!teste.rodando) return; S.inicio(agora);");
  s = trocar(s, "desenharQuadroDoTeste(agora); }", "desenharQuadroDoTeste(agora); S.fim(teste, ctx, agora); }");
  s = trocar(s, "if (teste.sim) { liberar(teste.sim); teste.sim = null; }", "if (teste.sim) { S.troca(teste.sim); liberar(teste.sim); teste.sim = null; }", 2);
  s = trocar(s, "desenharQuadro(teste.desenho, ctx,", "S.camera(teste.cam); desenharQuadro(teste.desenho, ctx,");
  s = trocar(s, 'if (teste.modo === "simples") desenharSimples(', 'if (teste.modo === "simples") S.camera(teste.cam); if (teste.modo === "simples") desenharSimples(');
  if (lado === "P" || lado === "C") s = trocar(s, "sim.completarCelulas(() => performance.now() >= ate);", "const iniS = S.relogio(); sim.completarCelulas(() => performance.now() >= ate); S.fatia(sim, iniS);");
  else s = trocar(s, "if (prazo.timeRemaining() > 2) sim.completarCelulas(() => prazo.timeRemaining() < 1);", "S.folga(prazo); if (prazo.timeRemaining() > 2) { const iniS = S.relogio(); sim.completarCelulas(() => prazo.timeRemaining() < 1); S.fatia(sim, iniS); }");
  return s;
}
function sondarEditor(s) {
  // (mesmo conserto da F121: o Testar recusa pista fora do campo; aqui só esse erro é dispensado, igual em todos os lados)
  const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);";
  s = trocar(s, de, "  analise.erros = analise.erros.filter((e) => !e.campo);\n" + de);
  s = trocar(s, "checkpoints: checkpointsNoMundo()", "checkpoints: window.checkpointsDaBancada || checkpointsNoMundo()");
  return s + "\nwindow.abrirNaBancada = abrirDefinicao;";
}
const CELULA = "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;", CONFIRMA = "  c.feitas[k] = 1;\n";
export function arquivosDe(lados) {
  const arquivos = new Map();
  for (const lado of lados) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[lado]).toString().split("\n").filter((n) => /\.(html|js|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"))) {
    let corpo = git("show", `${REFS[lado]}:${nome}`);
    if (nome === "externo.js") corpo = Buffer.from(sondarExterno(corpo.toString("utf8"), lado));
    if (nome === "editor.js") corpo = Buffer.from(sondarEditor(corpo.toString("utf8")));
    if (nome === "fisica.js" && lado === "Z") corpo = Buffer.from(trocar(corpo.toString("utf8"), CELULA, CELULA + " if (achada > 0 && (i * 31 + j) % 97 === 0) valores[base + deslocamento + i - i0] -= 2;"));
    // (o mesmo erro nas células confirmadas pela bolinha: sai antes da linha que classifica direito)
    if (nome === "fisica.js" && lado === "Z") corpo = Buffer.from(trocar(corpo.toString("utf8"), CONFIRMA, CONFIRMA + "  const iZ = Math.floor((x - c.x1) / LADO), jZ = Math.floor((y - c.y1) / LADO), vZ = refazerCelula(sim, c, iZ, jZ);\n  if (vZ >= 4 && (iZ * 31 + jZ) % 97 === 0) { c.valores[k] = vZ - 2; return; }\n"));
    arquivos.set(`${lado}/${nome}`, corpo);
  }
  return arquivos;
}
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
export async function servir(lados, receber) {
  const arquivos = arquivosDe(lados);
  const s = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (req.method === "POST" && receber) { const p = []; req.on("data", (d) => p.push(d)); req.on("end", () => { receber(url, Buffer.concat(p)); res.writeHead(200).end("ok"); }); return; }
    const corpo = arquivos.get(decodeURIComponent(url.pathname).slice(1));
    if (!corpo) { res.writeHead(404).end(); return; }
    // (página isolada: performance.now com 5 µs)
    res.writeHead(200, { "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }); res.end(corpo);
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
// Abre o editor com a pista, o modo e o ponto de largada já escolhidos; falta só clicar em Testar.
export async function abrir(b, origem, lado, { pista, modo, largada, dpr = 1, bolinhas = 200 }, antes) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr }), erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  // (Safari: a página não acha requestIdleCallback e usa a alternativa)
  await ctx.addInitScript((lado === "S" ? "delete window.requestIdleCallback; delete window.cancelIdleCallback;\n" : "") + antes);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push("página: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.location().url)) erros.push("console: " + m.text() + " " + m.location().url); });
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ({ def, pista, modo, checkpoints, bolinhas }) => {
    await document.fonts.ready;
    window.checkpointsDaBancada = checkpoints;
    window.abrirNaBancada(def || (await import("./blocos.js")).PISTAS_OFICIAIS[pista]);
    document.querySelector(`[data-modo="${modo === "3d" ? "3d" : "simples"}"]`).click();
    document.getElementById("teste-quantas").value = bolinhas;
  }, { def: pistaDeEstresse(pista), pista, modo, bolinhas, checkpoints: largada === "checkpoint" ? PONTOS[pista].checkpoints : [] });
  return { page, ctx, erros };
}
// O objeto S mínimo: cada roteiro troca o que precisa. O sorteio é fixo: semente 123456789 em toda simulação.
export const BASE_DA_SONDA = `
window.S = { passos: 0, fisica: 0, relogio: performance.now.bind(performance), marca() {}, montou() {}, inicio() {}, fim() {}, troca() {}, camera() {}, fatia() {}, folga() {} };
Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
`;
