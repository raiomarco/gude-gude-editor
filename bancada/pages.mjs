// (02/12) Fumaça da demo no Pages, servida como arquivos estáticos.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const [alvo] = process.argv.slice(2);
if (!alvo) throw new Error("Uso: node bancada/pages.mjs <URL da comparação>");
const url = new URL(alvo);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
try {
  const pagina = await navegador.newPage({ viewport: { width: 1440, height: 960 } });
  const erros = [], externas = [];
  pagina.on("pageerror", erro => erros.push(erro.message));
  pagina.on("response", r => { if (r.status() >= 400) erros.push(r.status() + " " + r.url()); });
  await pagina.route("**/*", r => {
    if (new URL(r.request().url()).origin === url.origin) return r.continue();
    externas.push(r.request().url());
    return r.abort();
  });
  await pagina.goto(url.href);
  const largar = pagina.getByRole("button", { name: "Largar os dois juntos" });
  for (const worker of [false, true]) {
    if (worker) {
      await pagina.locator("#pista").selectOption("cima1");
      await pagina.locator("#bolinhas").selectOption("200");
      await pagina.locator("#modo").selectOption("3d");
      await pagina.locator("#worker").check();
    }
    await pagina.waitForFunction(() => !document.querySelector("#largar").disabled, null, { timeout: 35000 });
    const fotosDasPistas = () => pagina.evaluate(() => [...document.querySelectorAll("iframe")].map(
      ({ contentWindow: w }) => JSON.stringify(w.testeDoEditor.pista)));
    const pistasNaLargada = await fotosDasPistas();
    assert.equal(pistasNaLargada[0], pistasNaLargada[1]);
    const lados = await pagina.evaluate(() => [...document.querySelectorAll("iframe")].map(({ contentWindow: w }) => {
      const { sim, modo, motor } = w.testeDoEditor;
      return { bolinhas: sim.bolinhas.length, passos: sim.passos, modo, worker: !!motor, isolado: w.crossOriginIsolated };
    }));
    assert.deepEqual(lados, [false, worker].map(motor => ({
      bolinhas: worker ? 200 : 1000, passos: 0, modo: worker ? "3d" : "simples", worker: motor, isolado: false,
    })));
    // Confere que os quadros recebem a mesma hora e largam no passo zero.
    await pagina.evaluate(() => {
      window.largadasVerificadas = [];
      for (const { contentWindow: w } of document.querySelectorAll("iframe")) {
        const iniciar = w.largarDemoGude;
        w.largarDemoGude = inicio => {
          window.largadasVerificadas.push({ inicio, passos: w.testeDoEditor.sim.passos });
          return iniciar(inicio);
        };
      }
    });
    await largar.click();
    const largadas = await pagina.evaluate(() => window.largadasVerificadas);
    assert.equal(largadas.length, 2);
    assert.deepEqual(largadas[0], largadas[1]);
    assert.equal(largadas[0].passos, 0);
    await pagina.waitForFunction(() => /Assinaturas iguais no passo (?:60|[1-9]\d{2,})\./.test(document.querySelector("#comparacao").textContent),
      null, { timeout: 35000 });
    const mostrados = await pagina.locator("[data-medida]").allTextContents();
    assert.equal(mostrados.length, 8);
    assert.ok(mostrados.every(texto => Number.parseFloat(texto.replace(",", ".")) > 0));
    assert.deepEqual(await fotosDasPistas(), pistasNaLargada);
    assert.deepEqual(erros, []);
    assert.deepEqual(externas, []);
    console.log(JSON.stringify({ worker, mostrados, comparacao: await pagina.locator("#comparacao").innerText() }));
  }
} finally {
  await navegador.close();
}
