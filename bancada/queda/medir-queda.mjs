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
const comparar = process.env.GUDE_QUEDA_COMPARAR && resolve(process.env.GUDE_QUEDA_COMPARAR);
assert(!comparar || !navegador, "A medição A/B em um processo está disponível no Node.");
const playwright = navegador && (await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright")).chromium;
const fontes = new Map();
if (navegador) for (const f of ["queda.mjs", "agendador.mjs"]) fontes.set(f, await readFile(new URL(f, import.meta.url)));
const chave = (id, n, ligada, rodada, variante) => JSON.stringify([id, n, ligada, rodada, variante]);
const feitos = new Set();
if (process.env.GUDE_QUEDA_RETOMAR === "1") {
  const dados = await readFile(destino, "utf8");
  for (const linha of dados.trim().split("\n")) {
    if (!linha) continue;
    const r = JSON.parse(linha);
    assert.equal(r.camada, camada);
    assert.equal(r.minuto.n, +limite || 3600);
    feitos.add(chave(r.id, r.n, r.ligada, r.rodada, r.variante));
  }
}
const mime = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".json": "application/json" };

function simplesDaBancada(fonte) {
  const ajustada = fonte.replace("function desenharSimples(sim, fracao, dpr, agora) {",
    "function desenharSimples(sim, fracao, dpr, agora, telaDaBancada = null) {").replace(
    'const p = teste.pista, paleta = paletaDoTema(p.tema), cam = teste.cam, z = cam.zoom * dpr, w = tela.width, h = tela.height;',
    'const ctx = telaDaBancada ? telaDaBancada.contexto : tela.getContext("2d");\n' +
    '  const p = telaDaBancada?.pista || teste.pista, paleta = paletaDoTema(p.tema), cam = telaDaBancada?.camera || teste.cam, z = cam.zoom * dpr, w = ctx.canvas.width, h = ctx.canvas.height;'
  ).replace(
    'const inteiras = (p.caixas || []).filter((_, i) => !sim.caixas || !sim.caixas[i] || sim.caixas[i].quebrou === null);',
    'const inteiras = telaDaBancada && sim.caixas ? sim.caixas.filter((c) => !c.caiu && c.quebrou === null) : (p.caixas || []).filter((_, i) => !sim.caixas || !sim.caixas[i] || sim.caixas[i].quebrou === null);'
  ).replace("for (const ro of sim.rotores || []) {", "for (const ro of sim.rotores || []) { if (ro.caiu && telaDaBancada) continue;");
  assert(ajustada.includes("const p = telaDaBancada?.pista"), "Vista simples da v2.0 incompatível");
  return ajustada + `\nexport function desenharSimplesDaBancada(sim, contexto, camera, pista, agora) {
      desenharSimples(sim, 1, 1, agora, { contexto, camera, pista });
    }\n`;
}

async function medirNoChromium(opcoes, progresso) {
  assert(process.env.CHROMIUM, "CHROMIUM precisa limitar o navegador às CPUs 16–17.");
  const browser = await playwright.launch({ executablePath: process.env.CHROMIUM, headless: true,
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"] });
  try {
    const host = opcoes.prova ? "localhost" : "gude-queda.test";
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo"), renderer = gpu.auxAttributes?.glRenderer;
    assert(/Vulkan/i.test(renderer) && !/swiftshader|llvmpipe|software/i.test(renderer), renderer);
    for (const k of ["2d_canvas", "gpu_compositing", "rasterization"]) assert.equal(gpu.featureStatus[k], "enabled", k);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.exposeFunction("progressoDaQueda", progresso);
    const erros = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url()), caminho = url.pathname.slice(1) || "index.html";
      if (url.hostname !== host) return route.abort();
      const contentType = mime[extname(caminho)];
      if (fontes.has(caminho)) return route.fulfill({ contentType, body: fontes.get(caminho) });
      try {
        const arquivo = caminho.startsWith("pistas/") ? join(bancada, caminho.slice(7)) : join(raiz, caminho);
        let body = await readFile(arquivo);
        if (caminho === "externo.js") body = simplesDaBancada(String(body));
        return await route.fulfill({ contentType, body });
      } catch (erro) { if (erro.code !== "ENOENT") throw erro; return route.fulfill({ status: 404, body: "" }); }
    });
    await page.goto(`http://${host}/`);
    const resultado = await page.evaluate(async (opcoes) => {
      document.querySelector("#editor").hidden = true;
      return (await import("/queda.mjs")).medirQueda((f) => import("/" + f),
        async (id) => (await fetch("/pistas/" + id + ".json")).json(), opcoes, globalThis.progressoDaQueda);
    }, opcoes);
    assert.deepEqual(erros, []);
    return { ...resultado, renderer, chromium: browser.version() };
  } finally { await browser.close(); }
}

async function medirPista(id, n, rodada) {
  const origens = comparar ? [["base", raiz], ["candidata", comparar]] : [["base", raiz]];
  for (const ligada of prova || comparar ? [true] : rodada % 2 ? [false, true] : [true, false]) {
    const opcoes = { id, n, ligada, navegador, prova, limite: +limite };
    let anterior;
    for (const [variante, repo] of rodada % 2 ? origens : origens.toReversed()) {
      if (feitos.has(chave(id, n, ligada, rodada, variante))) continue;
      const progresso = (segundo) => console.log(id, n, rodada, ligada ? "queda" : "controle", segundo + "s");
      const r = navegador ? await medirNoChromium(opcoes, progresso) : await medirQueda(
        (f) => import(pathToFileURL(join(repo, f)).href), async (id) => JSON.parse(await readFile(join(bancada, id + ".json"))), opcoes);
      const estado = [r.assinatura, r.estados, r.eventos, r.blocosCaidos];
      if (anterior) assert.deepEqual(estado, anterior, `${id}/${n} rodada ${rodada}`);
      anterior = estado;
      await appendFile(destino, JSON.stringify({ ...r, rodada, camada, variante }) + "\n");
      console.log(id, n, rodada, variante, ligada ? "queda" : "controle", r.assinatura);
    }
  }
}
const primeiraRodada = Number(process.env.GUDE_QUEDA_PRIMEIRA_RODADA || 1);
for (let rodada = primeiraRodada; rodada <= +repeticoes; rodada++) for (const id of ["cima4", "diagonal", "longa"]) {
  for (const n of [0, 1000]) if (incluir.test(`${id}/${n}`)) await medirPista(id, n, rodada);
}
