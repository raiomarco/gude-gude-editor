// Comum aos roteiros de página da F142: servidor local, sonda no editor.js e Chrome novo por tomada.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const BANCADA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export function pista(id, B) {
  if (B?.PISTAS_OFICIAIS[id]) return B.PISTAS_OFICIAIS[id];
  for (const p of ["pistas-estresse", "pistas-teste"]) { const f = path.join(BANCADA, p, id + ".json"); if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8")); }
  return null;   // (oficial: a página pega do blocos.js dela)
}
export const agora = () => new Date().toLocaleString("sv-SE", { timeZone: "America/Maceio" });
// uso da máquina inteira (%) entre duas leituras
export const cpu = () => os.cpus().reduce((s, c) => { const t = Object.values(c.times).reduce((a, b) => a + b, 0); return [s[0] + t - c.times.idle, s[1] + t]; }, [0, 0]);
export const uso = (a, b) => +(100 * (b[0] - a[0]) / Math.max(1, b[1] - a[1])).toFixed(1);

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2" };
export async function servir(raizes, sonda, { blocos, receber, extras = {} } = {}) {
  const s = createServer((req, res) => {
    if (req.method === "POST" && receber) { const partes = []; req.on("data", (d) => partes.push(d)); req.on("end", () => { res.writeHead(200).end(String(receber(new URL(req.url, "http://x"), Buffer.concat(partes)))); }); return; }
    const [lado, ...resto] = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1).split("/"), nome = resto.join("/");
    if (extras[nome] && raizes[lado]) { res.writeHead(200, { "Content-Type": TIPOS[".js"], "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }); res.end(readFileSync(extras[nome])); return; }
    const raiz = raizes[lado], arq = raiz && path.join(raiz, nome);
    if (!raiz || nome.includes("..") || !existsSync(arq)) { res.writeHead(404).end(); return; }
    // (isolada: performance.now com 5 µs em vez de 100)
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(nome)] || "application/octet-stream", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" });
    res.end(nome === "editor.js" ? sonda(readFileSync(arq, "utf8")) : nome === "blocos.js" && blocos ? blocos(readFileSync(arq, "utf8")) : readFileSync(arq));
  });
  await new Promise((ok, erro) => s.once("error", erro).listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => new Promise((ok) => { s.closeAllConnections(); s.close(ok); }) };
}
function acharPlaywright() {
  if (process.env.PLAYWRIGHT_CORE) return process.env.PLAYWRIGHT_CORE;
  const npx = path.join(process.env.LOCALAPPDATA || "", "npm-cache", "_npx");
  for (const d of existsSync(npx) ? readdirSync(npx) : []) { const f = path.join(npx, d, "node_modules/playwright-core/index.mjs"); if (existsSync(f)) return f; }
  throw new Error("Defina PLAYWRIGHT_CORE (o index.mjs do playwright-core)");
}
const CHROMES = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/chromium", "/usr/bin/google-chrome"];
// raster: "software" | "gpu". Sempre sem janela. Prioridade abaixo do normal (o Chrome herda).
export async function navegador(raster) {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const { chromium } = await import(pathToFileURL(acharPlaywright()).href);
  // (Linux, como na F138: a GPU só com janela no Xvfb e ANGLE/Vulkan; rodar com xvfb-run)
  const linux = process.platform === "linux", janela = linux && raster === "gpu";
  const b = await chromium.launch({ headless: !janela, executablePath: CHROMES.find((c) => c && existsSync(c)),
    args: ["--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
           ...(janela ? ["--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface", "--ozone-platform=x11", "--window-size=1440,900"] : []),
           ...(raster === "gpu" ? ["--enable-gpu", "--ignore-gpu-blocklist"] : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])] });
  const s = await b.newBrowserCDPSession(), { gpu } = await s.send("SystemInfo.getInfo"); await s.detach();
  const canvas = gpu.featureStatus["2d_canvas"];
  if ((raster === "gpu") !== (canvas === "enabled")) { await b.close(); throw new Error(`Pedi ${raster}, mas o 2d_canvas está "${canvas}"`); }
  if (linux && raster === "gpu" && !/RTX/.test(gpu.auxAttributes?.glRenderer || "")) { await b.close(); throw new Error(`Pedi a RTX, mas o renderer é "${gpu.auxAttributes?.glRenderer}"`); }
  return { b, info: { chrome: b.version(), canvas2d: canvas, placa: gpu.auxAttributes?.glRenderer || "" } };
}
export async function abrir(b, origem, lado, dpr, antes) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  if (antes) await ctx.addInitScript(antes);
  const page = await ctx.newPage(); page.on("pageerror", (e) => { console.error("ERRO NA PÁGINA", e); process.exitCode = 1; });
  // (o Windows às vezes nega a porta de saída, ERR_ADDRESS_IN_USE: a tomada ainda não começou, então tenta de novo)
  for (let k = 0; ; k++) try { await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" }); break; } catch (e) { if (k === 4 || !/ERR_ADDRESS_IN_USE/.test(e)) throw e; await page.waitForTimeout(1000); }
  await page.waitForSelector(".ext-botoes button");
  await page.evaluate(async () => { await document.fonts.ready; document.querySelector(".ext-botoes button").click(); });
  return page;
}
// Os ids que andam: do meio da pista, sem Começo/Final/Portal/Botão/Porta
export const ESCOLHER = `(blocos, n) => { const s = blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo)); return s.slice(Math.max(0, Math.min(s.length - n, s.length >> 1)), Math.max(0, Math.min(s.length - n, s.length >> 1)) + n).map((b) => b.id); }`;
