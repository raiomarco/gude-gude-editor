import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { conferirPerfil, flagsRTX } from "./perfil.mjs";
import { PISTAS_OFICIAIS } from "./fonte/base/blocos.js";

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const def = { ...PISTAS_OFICIAIS.cima4, checkpoints: [[4251.874, 14128.843], [-921.627, 27769.609], [-14048.26, 41772.298]] };
const tipos = { js: "text/javascript", mjs: "text/javascript", html: "text/html", css: "text/css", svg: "image/svg+xml", woff2: "font/woff2" };
const arquivos = new Map();
const registrar = dado => console.log(JSON.stringify(dado));
const servidor = createServer((req, res) => {
  try {
    const [, versao, ...partes] = new URL(req.url, "http://localhost").pathname.split("/");
    assert.match(versao, /^(base|preparar|grade|otimizada)$/);
    assert(partes.every(p => /^[\w.-]+$/.test(p) && p !== ".."));
    const nome = partes.join("/");
    const chave = versao + "/" + nome;
    if (!arquivos.has(chave)) {
      let fonte = readFileSync(new URL(nome === "f91.mjs" ? "pagina.mjs" : "fonte/" + chave, import.meta.url));
      if (nome === "externo.js") {
        fonte = fonte.toString();
        assert.match(fonte, /\$\("teste-tempo"\)\.textContent/);
        assert(fonte.includes("function quadro(agora) {"));
        // Mantém os números de linha originais no perfil.
        fonte = fonte.replace(/^( +)\$\("teste-tempo"\)\.textContent = .+;$/m, "$& window.f91Quadro?.(sim);")
          .replace("function quadro(agora) {", "$& if (window.f91Suspenso) { window.f91Retomar = () => requestAnimationFrame(quadro); return; }") +
          "\nwindow.f91 = { aoTestar, bandeiraNoTeste };";
      }
      arquivos.set(chave, fonte);
    }
    res.setHeader("Content-Type", tipos[nome.split(".").at(-1)] ?? "application/octet-stream").end(arquivos.get(chave));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + servidor.address().port;

let browser;
async function tomar(versao, par, perfilar = false) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
    const erros = [];
    page.on("pageerror", e => erros.push(e.message));
    page.on("console", m => {
      if (m.type() === "error" && /TESTE|WebGL/.test(m.text())) erros.push(m.text());
      if (m.text().startsWith("F91-MARCA ")) registrar({ tipo: "gesto", versao, par, ...JSON.parse(m.text().slice(10)) });
    });
    await page.context().route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.setPointerCapture = () => {};
      Math.random = () => 0.125;
    });
    await page.goto(url + "/" + versao + "/index.html", { waitUntil: "commit" });
    await page.waitForFunction(() => Boolean(window.f91 && window.testeDoEditor), undefined, { polling: 25, timeout: 40000 });
    const zoom = await page.evaluate(async def => {
      await document.fonts.ready;
      const programa = await import("./f91.mjs");
      await programa.abrir({ def, modo: "simples", worker: false });
      window.f91Programa = programa;
      const zoom = await programa.aquecerCamera();
      await programa.suspender();
      return zoom;
    }, def);
    const cdp = await page.context().newCDPSession(page);
    await page.bringToFront();
    registrar({ tipo: "inicio", versao, par, zoom });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    if (perfilar) {
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
      await cdp.send("Profiler.start");
    }
    const dados = await page.evaluate(async perfil => {
      const programa = window.f91Programa;
      programa.retomar();
      return programa.tempos({ amostras: 1, aquecer: 0, perfil });
    }, perfilar);
    if (perfilar) {
      const { profile } = await cdp.send("Profiler.stop");
      writeFileSync(new URL("base.cpuprofile", import.meta.url), JSON.stringify(profile));
    }
    assert.deepEqual(erros, []);
    registrar({ tipo: "tempo", versao, par, perfilado: perfilar, dados });
  } finally {
    await page.close();
  }
}
try {
  browser = await chromium.launch({ executablePath: fileURLToPath(new URL("chromium.sh", import.meta.url)), headless: false,
    args: ["--ozone-platform=x11", "--window-size=1366,800", "--no-proxy-server", ...flagsRTX] });
  const inicial = await browser.newPage();
  const cdp = await browser.newBrowserCDPSession();
  registrar({ tipo: "ambiente", chromium: browser.version(), cpuMedicao: 4, cpuPreparo: 1, ...await conferirPerfil(cdp, "a") });
  await inicial.close();
  if (process.argv[2] === "perfil") {
    await tomar("base", 0, true);
  } else {
    const ordem = [
      ["base", "preparar", "grade", "otimizada"],
      ["base", "otimizada", "grade", "preparar"],
      ["base"],
    ];
    for (const [par, versoes] of ordem.entries()) {
      for (const versao of versoes) await tomar(versao, par);
    }
  }
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
