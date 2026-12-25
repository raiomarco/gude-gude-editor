// N173, roletas. Vem de aud/janela-2412-dados:bancada/f143b/navegador/comum.mjs; mudou: as versões, a sonda por passo, o atraso e a física torta plantados, e o ensaio em Linux.
// Comum aos roteiros: as versões (lidas do git), as sondas, o servidor local e o Chrome novo por tomada.
// Sondas e régua reaproveitadas de aud/ima-1bloco:bancada/arc-2212 e de origin/aud/f142-imagem:bancada/f142.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// B = v2.97; N = v2.97 + pas-casas (só o fisica.js muda).
// Controles, todos sobre a B: I = igual; A = atraso plantado dentro de varrerPasRapidas, a função que a N mexe; X = física torta (uma bolinha empurrada 1 mm no passo 100).
const B = "d0b95eca";
export const REFS = { B, N: "0099a193", I: B, A: B, X: B };
const DO_ENSAIO = process.platform === "win32" ? 0 : Number(process.env.N173_ATRASO_MS || 0);   // (só no ensaio em Linux: a máquina dividida tem ruído maior que o atraso de verdade)
export const atrasoMs = (cpu) => DO_ENSAIO || (cpu > 1 ? 2 : 0.4);   // (menos que a diferença esperada na Tudo Caro: ~3,5 ms por passo em 4x e ~0,7 em 1x; ver RODAR.md)
export const PASSOS_ANTES = 60;   // passos dados antes de Largar, sempre os mesmos: sem isso cada tomada larga num ponto diferente do giro das roletas e a corrida é outra
const git = (...a) => execFileSync("git", a, { maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
export const pistaDeEstresse = (id) => (id.startsWith("cima") ? null : JSON.parse(git("show", `42702a83:bancada/pistas-estresse/${id}.json`)));
// (Linux: só o ensaio do roteiro; a régua é do Windows)
export const ps1 = (nome) => process.platform !== "win32" ? JSON.stringify({ regua: "nenhuma: ensaio fora do Windows" }) : execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`../regua/${nome}`, import.meta.url)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });

function trocar(s, de, para, vezes = 1) {
  assert.equal(s.split(de).length - 1, vezes, `sonda: "${de}" deveria aparecer ${vezes}x`);
  return s.replaceAll(de, () => para);
}
// (as mesmas em todas as versões; S é o objeto que o roteiro põe na página antes de tudo)
function sondarExterno(s) {
  s = trocar(s, "const sim = criarSimulacao", "S.marca('montagem'); const sim = criarSimulacao");
  s = trocar(s, "teste.sim = sim; teste.largou = false;", "teste.sim = sim; S.montou(sim); teste.largou = false;");
  s = trocar(s, "if (sim.largou || !noCheckpoint()) passo(sim);", "if (S.pode(sim)) { const deS = S.relogio(); passo(sim); S.andou(sim, S.relogio() - deS); }");
  s = trocar(s, "medirLentidao(performance.now() - inicio);", "const msS = performance.now() - inicio; S.fisica = msS; medirLentidao(msS);");
  s = trocar(s, "if (!teste.rodando) return;", "if (!teste.rodando) return; S.inicio(agora);");
  s = trocar(s, "desenharQuadroDoTeste(agora); }", "desenharQuadroDoTeste(agora); S.fim(teste, ctx, agora); }");
  return s;
}
const VARRER = "function varrerPasRapidas(sim, leitura) {\n";
const PLANTADO = {
  A: VARRER + "  { const deA = performance.now(); while (performance.now() - deA < (globalThis.ATRASO_MS || 0)); }\n",
  X: VARRER + "  if (sim.passos === 100) { const oX = sim.bolinhas.find((o) => o.viva && o.corpo), pX = oX.corpo.translation(); oX.corpo.setTranslation({ x: pX.x + 0.001, y: pX.y }, true); globalThis.TORTA = true; }\n",
};
function sondarEditor(s) {
  // (mesmo conserto da F121: o Testar recusa pista fora do campo; aqui só esse erro é dispensado, igual em todos os lados)
  const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);";
  s = trocar(s, de, "  analise.erros = analise.erros.filter((e) => !e.campo);\n" + de);
  return s + "\nwindow.abrirNaBancada = abrirDefinicao;";
}
export function arquivosDe(lados) {
  const arquivos = new Map(), lidos = new Map(), ler = (x) => { if (!lidos.has(x)) lidos.set(x, git("show", x)); return lidos.get(x); };   // (B, I, A e X são o mesmo commit)
  for (const lado of lados) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[lado]).toString().split("\n").filter((n) => /\.(html|js|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"))) {
    let corpo = ler(`${REFS[lado]}:${nome}`);
    if (nome === "externo.js") corpo = Buffer.from(sondarExterno(corpo.toString("utf8")));
    if (nome === "editor.js") corpo = Buffer.from(sondarEditor(corpo.toString("utf8")));
    if (nome === "fisica.js" && PLANTADO[lado]) corpo = Buffer.from(trocar(corpo.toString("utf8"), VARRER, PLANTADO[lado]));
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
export async function abrir(b, origem, lado, { pista, dpr = 1, bolinhas = 1000 }, antes) {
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
// O objeto S mínimo: cada roteiro troca o que precisa. O sorteio é fixo: semente 123456789 em toda simulação.
export const BASE_DA_SONDA = `
window.S = { passos: 0, fisica: 0, relogio: performance.now.bind(performance), marca() {}, montou() {}, inicio() {}, fim() {}, pode() { return true; }, andou() {} };
Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
`;
