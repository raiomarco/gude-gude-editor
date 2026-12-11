import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { chromium } from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
import pngjs from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js";
import { conferirRenderer } from "./renderer.mjs";

const [raster, etapa, quantidade = "9"] = process.argv.slice(2);
const rtx = raster === "rtx";
const navegador = await chromium.launch({
  headless: false, executablePath: new URL("./chromium.sh", import.meta.url).pathname,
  args: ["--ozone-platform=x11", "--use-gl=angle", ...(rtx ?
    ["--use-angle=vulkan", "--enable-features=Vulkan", "--enable-accelerated-2d-canvas"] :
    ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])]
});
const tipos = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const roteiros = new Map();
let sequencia = 0;
const servidor = createServer(async (req, res) => {
  const [, id, ...partes] = new URL(req.url, "http://localhost").pathname.split("/");
  const estado = roteiros.get(id), arquivo = partes.join("/");
  if (!estado || !arquivo || arquivo.includes("..")) { res.writeHead(404).end(); return; }
  estado.pedidos[arquivo] = (estado.pedidos[arquivo] ?? 0) + 1;
  try {
    const bytes = await readFile(new URL(estado.lado + "/" + arquivo, import.meta.url));
    if (arquivo !== "index.html" && estado.atraso) await new Promise(ok => setTimeout(ok, estado.atraso));
    res.writeHead(200, {
      "Content-Type": tipos[extname(arquivo)] ?? "application/octet-stream",
      "Content-Length": bytes.length,
      "Connection": medir ? "close" : "keep-alive",
    }).end(bytes);
  } catch (e) {
    estado.erros.push([arquivo, e.code]);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${servidor.address().port}`;
const emitir = reg => console.log(JSON.stringify({raster, etapa, ...reg}));
const medir = etapa === "tempos";
const botao = ".ext-inicio .ext-botoes button";
async function tomada(lado, atraso, dpr, testar = false) {
  const id = String(++sequencia);
  const estado = { lado, atraso, pedidos: {}, erros: [] };
  roteiros.set(id, estado);
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  try {
    const pagina = await contexto.newPage();
    const erros = [], falhasRede = [];
    pagina.on("pageerror", e => erros.push(e.message));
    pagina.on("requestfailed", req => falhasRede.push([new URL(req.url()).pathname, req.failure()?.errorText]));
    pagina.on("response", res => {
      if (!res.ok()) falhasRede.push([new URL(res.url()).pathname, res.status()]);
    });
    await pagina.addInitScript(({medir, botao}) => {
      const fillRect = CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect = function(x, y, w, h) {
        const retorno = fillRect.call(this, x, y, w, h);
        if (this.canvas.id === "ed-tela" && x === 0 && y === 0 &&
            w === this.canvas.width && h === this.canvas.height && !window.f96Desenhou) {
          window.f96Desenhou = true;
          queueMicrotask(() => { window.f96PrimeiroQuadro = performance.now(); });
        }
        return retorno;
      };
      if (medir) document.addEventListener("DOMContentLoaded", () => {
        const nova = document.querySelector(botao);
        if (!nova) throw Error("Nova pista ausente no DOMContentLoaded");
        nova.click();
      }, {once: true});
    }, {medir, botao});
    await pagina.goto(`${url}/${id}/index.html`, { waitUntil: "domcontentloaded" });
    const hashes = [];
    if (!medir) {
      await pagina.evaluate(() => document.fonts.ready);
      hashes.push(await rgba(pagina, dpr));
      await pagina.locator(botao).click();
    }
    try {
      await pagina.waitForFunction(() => Number.isFinite(window.f96PrimeiroQuadro), null,
        {polling: 20, timeout: 10000});
    } catch (causa) {
      const dom = await pagina.evaluate(() => ({
        click: document.querySelector("#ed-lista").hidden,
        editor: !document.querySelector("#ed-construcao").hidden,
        tela: [document.querySelector("#ed-tela").width, document.querySelector("#ed-tela").height],
        visivel: document.visibilityState
      }));
      const dados = {lado, atraso, dpr, erros, falhasRede, dom, pedidos: estado.pedidos};
      const erro = new Error(JSON.stringify(dados), {cause: causa});
      if (falhasRede.length && !dom.editor) erro.transporte = dados;
      throw erro;
    }
    if (!medir) {
      await pagina.evaluate(() => document.fonts.ready);
      hashes.push(await rgba(pagina, dpr));
    }
    const tempos = await pagina.evaluate(() => ({
      dcl: performance.getEntriesByType("navigation")[0].domContentLoadedEventStart,
      quadro: window.f96PrimeiroQuadro,
    }));
    assert(tempos.dcl > 0 && tempos.quadro >= tempos.dcl);
    assert.deepEqual(erros, []);
    assert.deepEqual(estado.erros, []);
    const esperados = [
      "externo", "marca", "editor", "codigo", "versao", "blocos", "fisica", "desenho", "bolinhas", "tartaruga", "temas", "arte",
      ...(["otim", "preload-otim"].includes(lado) ? ["raster"] : []),
    ].map(n => n + ".js").sort();
    assert.deepEqual(Object.keys(estado.pedidos).filter(n => n.endsWith(".js")).sort(), esperados);
    for (const [arquivo, n] of Object.entries(estado.pedidos)) assert.equal(n, 1, arquivo);
    const pedidos = {...estado.pedidos};
    let rapierAoTestar;
    if (testar) {
      await pagina.locator("#ed-sair").click();
      if (await pagina.locator("#ed-sair").isVisible()) await pagina.locator("#ed-sair").click();
      const codigo = await pagina.evaluate(async () => {
        const [B, C] = await Promise.all([import("./blocos.js"), import("./codigo.js")]);
        return C.codificar(B.PISTAS_OFICIAIS.cima1, "F96");
      });
      await pagina.locator(".ext-inicio textarea").fill(codigo);
      await pagina.locator(".ext-abrir button").click();
      const rapier = "rapier2d-compat-0.14.0.es.js";
      assert.equal(estado.pedidos[rapier], undefined);
      await pagina.locator("#ed-testar").click();
      await pagina.waitForFunction(() => window.testeDoEditor?.sim?.RAPIER &&
        !document.getElementById("teste-largar").disabled);
      assert.equal(estado.pedidos[rapier], 1);
      assert.deepEqual(erros, []);
      assert.deepEqual(estado.erros, []);
      rapierAoTestar = estado.pedidos[rapier];
    }
    return {lado, ...tempos, hashes, pedidos, rapierAoTestar};
  } finally {
    await contexto.close();
    roteiros.delete(id);
  }
}

async function rgba(pagina, dpr) {
  const png = pngjs.PNG.sync.read(await pagina.screenshot({ animations: "disabled", scale: "device" }));
  assert.deepEqual([png.width, png.height], [1280 * dpr, 720 * dpr]);
  return createHash("sha256").update(png.data).digest("hex");
}

const pares = [["base", "preload"], ["otim", "preload-otim"]];
try {
  const {raster: rasterizacao, ...perfil} = await conferirRenderer(navegador, rtx);
  emitir({...perfil, rasterizacao});
  if (medir) {
    for (const [base, candidata] of pares) {
      for (const atraso of [0, 40, 80]) {
        for (let par = 0; par < Number(quantidade); par++) {
          const ordem = par % 2 ? [candidata, base, base] : [base, base, candidata];
          for (let tentativa = 1; ; tentativa++) {
            try {
              const tomadas = [];
              for (const lado of ordem) tomadas.push(await tomada(lado, atraso, 1));
              emitir({base, atraso, par, tomadas});
              break;
            } catch (erro) {
              if (!erro.transporte || tentativa >= 3) throw erro;
              emitir({tipo: "transporte", tentativa, caso: {base, atraso, par}, ...erro.transporte});
            }
          }
        }
      }
    }
  } else {
    for (const [base, candidata] of pares) {
      for (const dpr of [1, 2]) {
        const a = [], b = [];
        for (let i = 0; i < 5; i++) {
          a.push(await tomada(base, 0, dpr, i === 0));
          b.push(await tomada(candidata, 0, dpr, i === 0));
        }
        const faltam = () => b.flatMap(t => t.hashes.map((hash, i) => ({hash, i}))).filter(
          ({hash, i}) => !a.some(controle => controle.hashes[i] === hash));
        if (faltam().length) {
          do { a.push(await tomada(base, 0, dpr)); } while (a.length < 305 && (a.length < 35 || faltam().length));
        }
        emitir({base, dpr, controle: a, candidata: b, faltam: faltam()});
        assert.deepEqual(faltam(), []);
      }
    }
  }
} finally {
  await navegador.close();
  await new Promise(ok => servidor.close(ok));
}
