import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as pausa } from "node:timers/promises";
import { once } from "node:events";
import { acervo, plano, versoes } from "./lotes.mjs";
import { editor, externo, medir } from "./gude-pagina.mjs";

const [, , lote, nome, destino] = process.argv;
const { pr, pista, campos } = plano(lote).find(u => u.nome === nome);
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
const git = (...args) => execFileSync("git", args, { windowsHide: true, maxBuffer: 8<<20 });
const def = pista === "cima1" ? null : JSON.parse(git("show", acervo + ":bancada/pistas-estresse/" + pista + ".json"));
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png" };
const sondas = { "editor.js": editor, "externo.js": externo };
const arquivos = new Map(), conteudos = new Map();
for (const lado of ["base", pr]) {
  const lista = git("ls-tree", "-r", versoes[lado]).toString().trim().split("\n");
  for (const linha of lista) {
    const [info, arq] = linha.split("\t"), id = info.split(" ")[2];
    if (!mime[extname(arq)] || arq.startsWith("bancada/")) continue;
    if (!conteudos.has(id)) {
      const bytes = git("cat-file", "blob", id);
      conteudos.set(id, sondas[arq] ? bytes.toString() + sondas[arq] : bytes);
    }
    arquivos.set("/"+lado+"/"+arq, conteudos.get(id));
  }
}
const servidor = createServer((req,res) => {
  const caminho = new URL(req.url, "http://localhost").pathname;
  if (!arquivos.has(caminho)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": mime[extname(caminho)], "Cache-Control": "no-store" }).end(arquivos.get(caminho));
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const origem = "http://127.0.0.1:" + servidor.address().port;
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM,
    args: ["--enable-gpu", "--single-process", "--in-process-gpu", "--enable-features=NetworkServiceInProcess2", "--disable-crashpad-for-testing", "--disable-background-networking", "--mute-audio"] });
  const sessao = await browser.newBrowserCDPSession();
  async function placa() {
    const { gpu } = await sessao.send("SystemInfo.getInfo");
    const renderer = gpu.auxAttributes?.glRenderer || "", canvas = gpu.featureStatus?.["2d_canvas"] || "";
    assert(/RTX 5090/i.test(renderer) && /^enabled/.test(canvas), "Placa ou canvas incorreto: " + renderer + " " + canvas);
    return { renderer, canvas };
  }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const gpu = await placa(), tomadas = [];
  const { processInfo } = await sessao.send("SystemInfo.getProcessInfo");
  const pid = processInfo.find(p => p.type === "browser").id;
  assert(Number.isInteger(pid) && pid > 0);
  const sinal = destino + ".pid";
  writeFileSync(sinal + ".tmp", String(pid));
  renameSync(sinal + ".tmp", sinal);
  const limite = Date.now() + 5000;
  while (existsSync(sinal)) {
    assert(Date.now() < limite, "Executor não confirmou o PID do Chrome");
    await pausa(25);
  }
  if (lote === "ensaio") console.log(gpu, processInfo.map(p => p.type));
  for (const lado of ["base", pr, pr, "base"]) {
    const pagina = await ctx.newPage(), erros = [];
    if (lote === "ensaio") console.log("Página", lado, (await sessao.send("SystemInfo.getProcessInfo")).processInfo.map(p => p.type));
    pagina.on("pageerror", e => erros.push(e.message));
    pagina.on("console", m => { if (m.type() === "error" && !/favicon/.test(m.location().url)) erros.push(m.text().slice(0,200)); });
    await pagina.addInitScript(() => { Math.random = () => .125; });
    await pagina.goto(origem + "/" + lado + "/index.html", { waitUntil: "load" });
    const inicio = Date.now();
    const { ms, estado } = await pagina.evaluate(medir, { pr, pista, def });
    const fim = Date.now();
    assert.deepEqual(erros, []);
    if (tomadas.length) assert.deepEqual(estado, tomadas[0].estado);
    for (const k of campos) assert(Number.isFinite(ms[k]) && ms[k] > 0, k);
    tomadas.push({ sha: versoes[lado], inicio, fim, ms, estado });
    await pagina.close();
  }
  assert.deepEqual(await placa(), gpu);
  writeFileSync(destino, JSON.stringify({ nome, pr, pista, chrome: browser.version(), ...gpu, cpu: 1, tomadas }));
} finally {
  await browser?.close();
  servidor.closeAllConnections();
  servidor.close();
}
