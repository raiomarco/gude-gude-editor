// Fumaça e medição da demo no Pages, servida em um subcaminho estático.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const [alvo] = process.argv.slice(2);
if (!alvo) throw new Error("Uso: node bancada/pages.mjs <URL da comparação>");
const url = new URL(alvo);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const args = process.env.CHROMIUM_GPU === "vulkan" ? [
  "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface",
] : [];
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args });

try {
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const canvas = gpu.featureStatus["2d_canvas"], renderer = gpu.auxAttributes.glRenderer;
  if (args.length) {
    assert.equal(canvas, "enabled");
    assert.match(renderer, /vulkan/i);
    assert.doesNotMatch(renderer, /swiftshader|llvmpipe/i);
  }
  console.log(JSON.stringify({ chromium: navegador.version(), canvas, raster: gpu.featureStatus.rasterization, renderer }));
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 1000 } });
  const erros = [], externas = [];
  pagina.on("pageerror", erro => erros.push(erro.message));
  pagina.on("response", resposta => { if (resposta.status() >= 400) erros.push(resposta.url()); });
  await pagina.route("**/*", rota => {
    if (new URL(rota.request().url()).origin === url.origin) return rota.continue();
    externas.push(rota.request().url());
    return rota.abort();
  });
  await pagina.addInitScript(() => {
    if (parent !== window) return;
    window.fases = [];
    window.maximoDeQuadros = 0;
    new MutationObserver(() => {
      window.maximoDeQuadros = Math.max(window.maximoDeQuadros, document.querySelectorAll("iframe").length);
    }).observe(document, { childList: true, subtree: true });
    window.addEventListener("message", ({ data, source }) => {
      if (!data?.demoGude || !["pronto", "fim"].includes(data.tipo)) return;
      const quadros = [...document.querySelectorAll("iframe")];
      const quadro = quadros.find(f => f.contentWindow === source);
      if (!quadro) return;
      const { sim, modo } = source.testeDoEditor;
      window.fases.push({ ...data, lado: new URL(quadro.src).pathname.split("/").at(-2),
        quadros: quadros.length, bolinhas: sim.bolinhas.length, modo, isolado: source.crossOriginIsolated });
    });
  });
  await pagina.goto(url.href);
  assert.equal(await pagina.locator("#ensaio").inputValue(), "medicao");
  assert.equal(await pagina.locator("iframe").count(), 0);
  for (const modo of ["simples", "3d"]) for (const worker of [false, true]) {
    await pagina.locator("#modo").selectOption(modo);
    await pagina.locator("#worker").setChecked(worker);
    await pagina.evaluate(() => { window.fases.length = 0; });
    await pagina.locator("#largar").click();
    await pagina.locator("#resultados").waitFor({ state: "visible", timeout: 65000 }).catch(async erro => {
      throw new Error(await pagina.locator("#situacao").innerText(), { cause: erro });
    });
    assert.equal(await pagina.locator("iframe").count(), 0);
    assert.equal(await pagina.evaluate(() => window.maximoDeQuadros), 1);
    const fases = await pagina.evaluate(() => window.fases);
    assert.deepEqual(fases.map(f => [f.tipo, f.lado, f.quadros, f.bolinhas, f.modo, f.isolado]), [
      ["pronto", "original"], ["fim", "original"], ["pronto", "otimizado"], ["fim", "otimizado"],
    ].map(([tipo, lado]) => [tipo, lado, 1, 1000, modo, false]));
    assert.equal(fases[0].noWorker, false);
    assert.equal(fases[2].noWorker, worker);
    assert.deepEqual(fases[0].tela, fases[2].tela);
    assert.deepEqual(fases[0].assinaturas, fases[2].assinaturas);
    const fimOriginal = fases[1].marcas, fimOtimizado = fases[3].marcas;
    const passo = Math.min(fimOriginal.at(-1).passo, fimOtimizado.at(-1).passo);
    const original = fimOriginal.find(m => m.passo === passo), otimizado = fimOtimizado.find(m => m.passo === passo);
    assert.equal(original.hash, otimizado.hash);
    assert.equal(await pagina.locator("#comparacao").innerText(), `Assinaturas iguais no passo ${passo}.`);
    assert.deepEqual(await pagina.locator('[data-medida="hash"] td').allTextContents(), [original.hash, otimizado.hash]);
    assert.equal(await pagina.locator(".barra-fps").count(), 2);
    console.log(JSON.stringify({ modo, worker, tela: fases[0].tela, original, otimizado }));
  }

  await pagina.locator("#largar").click();
  await pagina.locator("#cancelar").click();
  assert.equal(await pagina.locator("iframe").count(), 0);
  assert.equal(await pagina.locator("#resultados").isVisible(), false);
  await pagina.locator("#pista").selectOption("cima1");
  await pagina.locator("#bolinhas").selectOption("200");
  await pagina.locator("#ensaio").selectOption("vivo");
  for (const worker of [false, true]) {
    await pagina.locator("#worker").setChecked(worker);
    await pagina.waitForFunction(() => !document.querySelector("#largar").disabled);
    const largadas = await pagina.evaluate(() => {
      const chamadas = [];
      for (const { contentWindow: w } of document.querySelectorAll("iframe")) {
        const iniciar = w.largarDemoGude;
        w.largarDemoGude = inicio => {
          chamadas.push({ inicio, passos: w.testeDoEditor.sim.passos });
          return iniciar(inicio);
        };
      }
      document.querySelector("#largar").click();
      return chamadas;
    });
    assert.equal(largadas.length, 2);
    assert.deepEqual(largadas[0], largadas[1]);
    assert.equal(largadas[0].passos, 0);
    assert.match(await pagina.locator("#aviso-vivo").innerText(), /dividem o processador da aba/);
    await pagina.waitForFunction(() => /Assinaturas iguais no passo (?:60|[1-9]\d{2,})\./.test(document.querySelector("#comparacao").textContent));
    assert.equal(await pagina.locator("#resultados").isVisible(), false);
    const quadroOtimizado = pagina.frameLocator('iframe[src*="/otimizado/"]');
    assert.equal(await quadroOtimizado.locator("body").evaluate(() => !!window.testeDoEditor.motor), worker);
    console.log(JSON.stringify({ aoVivo: await pagina.locator("#comparacao").innerText(), worker }));
  }
  assert.deepEqual(erros, []);
  assert.deepEqual(externas, []);
} finally {
  await navegador.close();
}
