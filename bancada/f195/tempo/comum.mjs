// F195 no Chrome: versões (lidas do git), sondas, atraso plantado, servidor local e Chrome novo por tomada.
// Adaptado de origin/aud/e177:bancada/e177/chrome/comum.mjs para rodar no surge (Linux) e no arc (Windows).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// V = v2.97 pura; C = v297/camada-ja sobre V; B = integracao-32; M = v297/camada-ja mesclada em B.
// Controles: I = igual a V; A = atraso plantado em V; J = igual a B; K = atraso plantado em B.
const V = "d0b95eca", C = "615d0538", B = "d9377623", M = "4ac3110c";
export const REFS = { V, C, I: V, A: V, B, M, J: B, K: B };
export const COM_CAMADA_JA = new Set(["C", "M"]);
export const COM_ATRASO = new Set(["A", "K"]);
export const atrasoAberturaMs = (cpu) => (cpu > 1 ? 120 : 40);

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
export const pistaDeEstresse = (id) => (id.startsWith("cima") ? null : JSON.parse(git("show", `42702a83:bancada/pistas-estresse/${id}.json`)));
export const ps1 = (nome) => process.platform !== "win32"
  ? JSON.stringify({ regua: "linux", loadavg: os.loadavg().map((x) => +x.toFixed(2)) })
  : execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`./regua/${nome}`, import.meta.url)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });

function trocar(s, de, para, vezes = 1) {
  assert.equal(s.split(de).length - 1, vezes, `sonda: "${de}" deveria aparecer ${vezes}x`);
  return s.replaceAll(de, () => para);
}

function sondarExterno(s, lado) {
  // 1) Marca quando teste.sim fica pronto e Largar é habilitado (igual em d0b95eca e d9377623)
  s = trocar(s, '$("teste-largar").disabled = false;', '$("teste-largar").disabled = false; S.montou(sim);');
  // 2) Marca início e fim de quadro na página (d0b95eca e d9377623)
  s = trocar(
    s,
    "if (!teste.erro) try { conferirCanvasDoTeste(); desenharQuadroDoTeste(agora); }",
    "if (!teste.erro) try { conferirCanvasDoTeste(); S.inicio(agora); desenharQuadroDoTeste(agora); S.fim(teste, ctx, agora); }"
  );
  // 3) Marca início e fim de quadro no Worker (só d9377623 / M / J / K)
  if (s.includes("teste.quadroPendente = desenharQuadroDoWorker(agora);")) {
    s = trocar(
      s,
      "teste.quadroPendente = desenharQuadroDoWorker(agora);\n    await teste.quadroPendente;",
      "S.inicio(agora);\n    teste.quadroPendente = desenharQuadroDoWorker(agora);\n    await teste.quadroPendente;\n    S.fim(teste, ctx, agora);"
    );
  }
  // 4) Observa se desenharSimples recebeu camada pronta (prova não-vazia)
  s = trocar(
    s,
    "if (camadas) { ctx.drawImage(camadas.chao,",
    "S.viuCamada(Boolean(camadas));\n  if (camadas) { ctx.drawImage(camadas.chao,"
  );
  // 5) Atraso plantado (controles A e K): na 1ª chamada de desenharSimples de cada abertura
  if (COM_ATRASO.has(lado)) {
    const assinatura = s.includes("function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {")
      ? "function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {"
      : "function desenharSimples(sim, fracao, dpr, agora) {";
    s = trocar(
      s,
      assinatura,
      assinatura + "\n  if (S.atrasarAntes()) { const deA = performance.now(), msA = globalThis.ATRASO_MS || 0; while (performance.now() - deA < msA); globalThis.ATRASOS = (globalThis.ATRASOS || 0) + 1; }"
    );
  }
  return s;
}

function sondarEditor(s) {
  const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);";
  s = trocar(s, de, "  analise.erros = analise.erros.filter((e) => !e.campo);\n" + de);
  const lib = "    if (feita) { feita.chao.width = feita.paredes.width = 0; }";
  s = trocar(s, lib, "    window.S?.camadaMontada?.();\n" + lib);
  return s + "\nwindow.abrirNaBancada = abrirDefinicao;";
}

export function arquivosDe(lados) {
  const arquivos = new Map(), lidos = new Map(), ler = (x) => { if (!lidos.has(x)) lidos.set(x, git("show", x)); return lidos.get(x); };
  for (const lado of lados) {
    for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[lado]).toString().split("\n").filter((n) => /\.(html|js|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"))) {
      let corpo = ler(`${REFS[lado]}:${nome}`);
      if (nome === "externo.js") corpo = Buffer.from(sondarExterno(corpo.toString("utf8"), lado));
      if (nome === "editor.js") corpo = Buffer.from(sondarEditor(corpo.toString("utf8")));
      arquivos.set(`${lado}/${nome}`, corpo);
    }
  }
  return arquivos;
}

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
export async function servir(lados) {
  const arquivos = arquivosDe([...new Set(lados)]);
  const s = createServer((req, res) => {
    const p = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "");
    const corpo = arquivos.get(p);
    if (!corpo) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(p)] || "application/octet-stream", "Cache-Control": "no-store", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" });
    res.end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}

function resolverPlaywright() {
  if (process.env.PLAYWRIGHT_CORE) return process.env.PLAYWRIGHT_CORE;
  const linux = "/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core/index.mjs";
  if (existsSync(linux)) return linux;
  throw new Error("Defina PLAYWRIGHT_CORE");
}

function resolverChrome(motor) {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const gpuLinux = "/home/raiomarco/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
  const swLinux = "/home/raiomarco/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
  if (motor === "placa" && existsSync(gpuLinux)) return gpuLinux;
  if (motor === "software" && existsSync(swLinux)) return swLinux;
  if (existsSync(gpuLinux)) return gpuLinux;
  throw new Error("Defina CHROMIUM");
}

export async function navegador(motor) {
  assert(["software", "placa"].includes(motor), "motor: software ou placa");
  if (process.platform === "win32") os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const { chromium } = await import(pathToFileURL(resolverPlaywright()).href);
  const gpuArgs = process.platform === "win32"
    ? ["--enable-gpu"]
    : ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan"];
  const swArgs = ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  const b = await chromium.launch({
    headless: true,
    executablePath: resolverChrome(motor),
    args: ["--mute-audio", ...(motor === "placa" ? gpuArgs : swArgs)],
  });
  try {
    const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo");
    const renderer = gpu.auxAttributes?.glRenderer || "", canvas = gpu.featureStatus?.["2d_canvas"];
    assert(
      motor === "placa" ? /RTX|NVIDIA|GeForce|AMD|Radeon|D3D11|Vulkan/i.test(renderer) && /^enabled/.test(canvas) : /SwiftShader/.test(renderer) && canvas === "disabled_software",
      `renderizador errado para "${motor}": ${renderer}, canvas ${canvas}`
    );
    return { b, info: { chrome: b.version(), renderer, canvas, host: os.hostname(), platform: process.platform } };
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

export const BASE_DA_SONDA = `
window.S = {
  relogio: performance.now.bind(performance),
  montou() {}, inicio() {}, fim() {}, viuCamada() {}, camadaMontada() {}, atrasarAntes() { return false; },
};
Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
`;
