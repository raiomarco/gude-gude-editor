import assert from "node:assert/strict";
import { appendFile, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { medirQueda } from "./queda.mjs";

const [pasta, destino, camada, repeticoes = "3", filtro = ".", limite = "0"] = process.argv.slice(2);
assert(pasta && destino && ["node", "chromium", "prova", "prova-node"].includes(camada),
  "Uso: medir-queda.mjs REPO JSONL node|chromium|prova|prova-node [REP] [FILTRO] [PASSOS]");
const raiz = resolve(pasta), incluir = new RegExp(filtro), navegador = ["chromium", "prova"].includes(camada);
const prova = camada.startsWith("prova"), bancada = process.env.GUDE_PISTAS || join(raiz, "bancada/pistas-estresse");
const playwright = navegador && (await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright")).chromium;
const fontes = new Map();
if (navegador) for (const f of ["queda.mjs", "agendador.mjs"]) fontes.set(f, await readFile(new URL(f, import.meta.url)));
const mime = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".json": "application/json" };

function simplesDaBancada(fonte) {
  return fonte.replace("function desenharSimples(sim, fracao, dpr, agora) {",
    `function desenharSimples(sim, fracao, dpr, agora, telaDaBancada = null) {`) +
    `\nexport function desenharSimplesDaBancada(sim, contexto, camera, pista, agora) {
      desenharSimples(sim, 1, 1, agora, { contexto, camera, pista });
    }\n`;
}

async function medirNoChromium(opcoes) {
  assert(process.env.CHROMIUM, "CHROMIUM precisa limitar o navegador às CPUs 16–17.");
  const browser = await playwright.launch({ executablePath: process.env.CHROMIUM, headless: true,
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"] });
  try {
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo"), renderer = gpu.auxAttributes?.glRenderer;
    assert(/Vulkan/i.test(renderer) && !/swiftshader|llvmpipe|software/i.test(renderer), renderer);
    for (const k of ["2d_canvas", "gpu_compositing", "rasterization"]) assert.equal(gpu.featureStatus[k], "enabled", k);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const erros = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url()), caminho = url.pathname.slice(1) || "index.html";
      if (url.hostname !== "gude-queda.test") return route.abort();
      const contentType = mime[extname(caminho)];
      if (fontes.has(caminho)) return route.fulfill({ contentType, body: fontes.get(caminho) });
      try {
        const arquivo = caminho.startsWith("pistas/") ? join(bancada, caminho.slice(7)) : join(raiz, caminho);
        let body = await readFile(arquivo);
        if (caminho === "externo.js") body = simplesDaBancada(String(body)).replace(
          'const p = teste.pista, paleta = paletaDoTema(p.tema), cam = teste.cam, z = cam.zoom * dpr, w = tela.width, h = tela.height;',
          'const ctx = telaDaBancada ? telaDaBancada.contexto : tela.getContext("2d");\n' +
          '  const p = telaDaBancada?.pista || teste.pista, paleta = paletaDoTema(p.tema), cam = telaDaBancada?.camera || teste.cam, z = cam.zoom * dpr, w = ctx.canvas.width, h = ctx.canvas.height;'
        ).replace(
          'const inteiras = (p.caixas || []).filter((_, i) => !sim.caixas || !sim.caixas[i] || sim.caixas[i].quebrou === null);',
          'const inteiras = telaDaBancada && sim.caixas ? sim.caixas.filter((c) => !c.caiu && c.quebrou === null) : (p.caixas || []).filter((_, i) => !sim.caixas || !sim.caixas[i] || sim.caixas[i].quebrou === null);'
        ).replace("for (const ro of sim.rotores || []) {", "for (const ro of sim.rotores || []) { if (ro.caiu && telaDaBancada) continue;");
        return await route.fulfill({ contentType, body });
      } catch (erro) { if (erro.code !== "ENOENT") throw erro; return route.fulfill({ status: 404, body: "" }); }
    });
    await page.goto("http://gude-queda.test/");
    const resultado = await page.evaluate(async (opcoes) => {
      document.querySelector("#editor").hidden = true;
      return (await import("/queda.mjs")).medirQueda((f) => import("/" + f),
        async (id) => (await fetch("/pistas/" + id + ".json")).json(), opcoes);
    }, opcoes);
    assert.deepEqual(erros, []);
    return { ...resultado, renderer, chromium: browser.version() };
  } finally { await browser.close(); }
}

for (const id of ["cima4", "longa", "diagonal"]) for (const n of [0, 1000]) {
  if (!incluir.test(`${id}/${n}`)) continue;
  for (let rodada = 1; rodada <= +repeticoes; rodada++) for (const ligada of prova ? [true] : rodada % 2 ? [false, true] : [true, false]) {
    const opcoes = { id, n, ligada, navegador, prova, limite: +limite };
    const r = navegador ? await medirNoChromium(opcoes) : await medirQueda(
      (f) => import(pathToFileURL(join(raiz, f)).href), async (id) => JSON.parse(await readFile(join(bancada, id + ".json"))), opcoes);
    await appendFile(destino, JSON.stringify({ ...r, rodada, camada }) + "\n");
    console.log(id, n, rodada, ligada ? "queda" : "controle", r.assinatura);
  }
}
