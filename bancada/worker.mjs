// Bancada F4 (02/12): abre o Testar de verdade e mede a página que desenha.
// Dois diretórios no mesmo servidor estático: o original e esta versão.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const [original, atual, modo = "tudo", segundos = "15"] = process.argv.slice(2);
if (!original || !atual || !["tudo", "prova", "quadros"].includes(modo) || !(Number(segundos) > 0)) {
  console.error("Uso: node bancada/worker.mjs <URL-original/> <URL-atual/> [tudo|prova|quadros] [segundos]");
  process.exit(2);
}
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const args = process.env.CHROMIUM_GPU === "vulkan" ? [
  "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface",
] : [];
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args });
const semente = 123456789, pistas = ["cima1", "cima4"], quantidades = [200, 1000];

async function medir(pista, quantas, visual, worker) {
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
    await pagina.addInitScript((s) => {
      Math.random = () => (s - 100000000 + 0.5) / 4194967295;
      const raf = window.requestAnimationFrame;
      let msDeRetrato = 0;
      window.requestAnimationFrame = (fn) => raf((agora) => {
        if (fn.name !== "quadro" || !window.f4Quadros || !window.testeDoEditor?.sim) return fn(agora);
        const inicio = performance.now();
        fn(agora);
        window.f4Quadros.push({ agora, ms: performance.now() - inicio + msDeRetrato, passos: window.testeDoEditor.sim.passos });
        msDeRetrato = 0;
      });
      // (o retrato chega numa tarefa separada do rAF, mas custa CPU na
      // principal também: soma tudo o que chegou desde o quadro anterior)
      const adicionar = Worker.prototype.addEventListener;
      Worker.prototype.addEventListener = function (tipo, fn, opcoes) {
        if (tipo !== "message") return adicionar.call(this, tipo, fn, opcoes);
        return adicionar.call(this, tipo, (e) => {
          const inicio = performance.now();
          fn(e);
          if (window.f4Quadros) msDeRetrato += performance.now() - inicio;
        }, opcoes);
      };
    }, semente);
    const erros = [];
    pagina.on("pageerror", (erro) => erros.push(erro.message));
    // cima4 passa do limite de 200 blocos do código público. Chama a
    // entrada normal do Testar com a pista inteira, nos dois lados.
    await pagina.route("**/externo.js", async (rota) => {
      const resposta = await rota.fetch();
      await rota.fulfill({ response: resposta, body: (await resposta.text()) + "\nwindow.abrirTesteF4 = aoTestar;\n" });
    });
    await pagina.goto(worker ? new URL("?worker=1", atual).href : original);
    const erroDePista = await pagina.evaluate(async ({ pista, quantas }) => {
      const { PISTAS_OFICIAIS } = await import("./blocos.js");
      window.testeDoEditor.pausado = true;
      document.getElementById("teste-quantas").value = quantas;
      return window.abrirTesteF4(PISTAS_OFICIAIS[pista], () => {});
    }, { pista, quantas });
    assert.equal(erroDePista, null);
    await pagina.waitForFunction(() => window.testeDoEditor.sim);
    assert.equal(await pagina.evaluate(() => !!window.testeDoEditor.motor), worker);
    assert.equal(await pagina.evaluate(() => window.testeDoEditor.sim.bolinhas.length), quantas);
    if (visual === "3d") await pagina.locator('[data-modo="3d"]').click();
    await pagina.evaluate(() => {
      document.getElementById("teste-largar").click();
      window.testeDoEditor.pausado = false;
    });
    await pagina.waitForTimeout(3000);
    const quadros = await pagina.evaluate(async (ms) => {
      window.f4Quadros = [];
      await new Promise((ok) => setTimeout(ok, ms));
      return window.f4Quadros;
    }, Number(segundos) * 1000);
    assert.deepEqual(erros, []);
    assert.ok(quadros.length > 1);
    const [primeiro, ...medidos] = quadros, ultimo = medidos.at(-1);
    const duracao = (ultimo.agora - primeiro.agora) / 1000;
    const tempos = medidos.map((q) => q.ms).sort((a, b) => a - b);
    const percentil = (p) => tempos[Math.ceil(tempos.length * p) - 1];
    const perdidos = medidos.filter((q, i) => q.agora - quadros[i].agora >= 25).length;
    const passos = ultimo.passos - primeiro.passos;
    return { pista, quantas, visual, worker, duracao, quadros: tempos.length, fps: tempos.length / duracao,
      p50: percentil(0.50), p95: percentil(0.95), p99: percentil(0.99),
      acimaDe167: tempos.filter((ms) => ms > 16.7).length, intervalosDe25: perdidos, passos,
      tempoReal: passos / (60 * duracao) * 100 };
  } finally {
    await pagina.close();
  }
}

async function provar() {
  const pagina = await navegador.newPage();
  try {
    await pagina.goto(atual);
    for (const pista of pistas) for (const quantas of quantidades) {
      const resultado = await pagina.evaluate(async ({ original, pista, quantas, semente }) => {
        const { PISTAS_OFICIAIS, montarPista } = await import(new URL("blocos.js", original));
        const F = await import(new URL("fisica.js", original));
        const RAPIER = (await import(new URL("rapier2d-compat-0.14.0.es.js", original))).default;
        await RAPIER.init();
        const geometria = montarPista(PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista, opcoes = { quantas, semente };
        const local = F.criarSimulacao(RAPIER, geometria, opcoes);
        const worker = new Worker(new URL("./teste-worker.js", location.href), { type: "module" });
        const pedir = (m, transferidos = []) => new Promise((resolver, rejeitar) => {
          worker.onmessage = ({ data }) => data.acao === "falhou" ? rejeitar(new Error(data.mensagem)) : resolver(data);
          worker.onerror = rejeitar;
          worker.postMessage(m, transferidos);
        });
        try {
          let retrato = await pedir({ acao: "criar", pista: geometria, opcoes });
          F.largar(local);
          for (let k = 0; k < 600; k += 4) {
            const { numeros } = retrato;
            retrato = await pedir({ acao: "avancar", passos: 4, largarDepois: k === 0 ? 0 : null, numeros }, [numeros.buffer]);
            for (let i = 0; i < 4; i++) F.passo(local);
            // O retrato traz inclusive a posição do passo anterior, que o
            // desenho precisa para interpolar quando o lote tem vários passos.
            const campos = ["x", "y", "g", "ax", "ay", "ag"];
            for (const b of local.bolinhas) for (let i = 0; i < campos.length; i++) {
              if (b[campos[i]] !== retrato.numeros[b.id * 7 + i]) throw new Error(`Retrato divergente no passo ${retrato.passos}, bolinha ${b.id}, ${campos[i]}`);
            }
          }
          const resposta = await pedir({ acao: "assinatura" });
          return { pista, quantas, passos: resposta.passos, original: F.assinatura(local), worker: resposta.assinatura };
        } finally {
          worker.terminate();
          F.liberar(local);
        }
      }, { original, pista, quantas, semente });
      assert.equal(resultado.passos, 600);
      assert.equal(resultado.worker, resultado.original);
      console.log(JSON.stringify(resultado));
    }
  } finally {
    await pagina.close();
  }
}

try {
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  console.log(JSON.stringify({ canvas: gpu.featureStatus["2d_canvas"], raster: gpu.featureStatus.rasterization, renderer: gpu.auxAttributes.glRenderer }));
  if (modo !== "quadros") await provar();
  if (modo !== "prova") for (const pista of pistas) for (const quantas of quantidades) {
    for (const visual of ["simples", "3d"]) for (const worker of [false, true]) {
      console.log(JSON.stringify(await medir(pista, quantas, visual, worker)));
    }
  }
} finally {
  await navegador.close();
}
