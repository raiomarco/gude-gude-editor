// Bancada F4 (02/12): abre o Testar de verdade e mede a página que desenha.
// Dois diretórios no mesmo servidor estático: o original e esta versão.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { loadavg } from "node:os";

const [original, atual, modo = "tudo", segundos = "15", repeticoes = "1", dpr = "1"] = process.argv.slice(2);
if (!original || !atual || !["tudo", "prova", "quadros", "falhas"].includes(modo) || !(Number(segundos) > 0) ||
    !/^\d+$/.test(repeticoes) || Number(repeticoes) < 1 || !["1", "2"].includes(dpr)) {
  console.error("Uso: node bancada/worker.mjs <URL-original/> <URL-atual/> [tudo|prova|quadros|falhas] [segundos] [repetições] [DPR]");
  process.exit(2);
}
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const janela = process.env.GUDE_JANELA === "1";
const args = process.env.CHROMIUM_GPU === "vulkan" ? [
  "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface",
] : [];
if (janela) args.push("--ozone-platform=x11", "--window-size=2600,1550");
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", headless: !janela, args });
const semente = 123456789, pistas = ["cima1", "cima4"], quantidades = [200, 1000];
const pistasAB = process.env.PISTAS_AB_WORKER?.split(",") ?? pistas;
const quantidadesAB = process.env.QUANTIDADES_AB_WORKER?.split(",").map(Number) ?? quantidades;
const visuaisAB = process.env.VISUAIS_AB_WORKER?.split(",") ?? ["simples", "3d"];
assert(visuaisAB.every(visual => ["simples", "3d"].includes(visual)), "Visual do Testar desconhecido");

async function medir(pista, quantas, visual, versao, worker, rodada) {
  const inicio = new Date().toISOString();
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number(dpr) });
  try {
    await pagina.addInitScript((s) => {
      Math.random = () => (s - 100000000 + 0.5) / 4194967295;
      const raf = window.requestAnimationFrame;
      let msDeRetrato = 0;
      window.requestAnimationFrame = (fn) => raf((agora) => {
        if (fn !== window.f4QuadroDoTeste || !window.f4Quadros || !window.testeDoEditor?.sim) return fn(agora);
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
    const url = new URL(versao === "original" ? original : atual);
    if (worker) url.searchParams.set("worker", "1");
    await pagina.route("**/*", async (rota) => {
      const pedido = new URL(rota.request().url());
      if (pedido.origin !== url.origin) return rota.abort();
      if (!pedido.pathname.endsWith("/externo.js")) return rota.continue();
      const resposta = await rota.fetch();
      const ponte = "\nwindow.abrirTesteF4 = aoTestar; window.f4QuadroDoTeste = quadro;\n";
      await rota.fulfill({ response: resposta, body: (await resposta.text()) + ponte });
    });
    await pagina.goto(url.href);
    const erroDePista = await pagina.evaluate(async ({ pista, quantas }) => {
      const { PISTAS_OFICIAIS } = await import("./blocos.js");
      const teste = window.testeDoEditor;
      teste.pausado = true;
      let sim = null;
      let inicio;
      window.cronometrarCriacaoF4 = () => { inicio = performance.now(); window.msParaTestar = null; };
      // (02/12) Conta do Testar até o motor estar pronto, sem esperar a
      // próxima pintura nem incluir o tempo de abrir a página do editor.
      Object.defineProperty(teste, "sim", {
        get: () => sim,
        set: (valor) => { sim = valor; if (valor) window.msParaTestar = performance.now() - inicio; },
      });
      document.getElementById("teste-quantas").value = quantas;
      window.cronometrarCriacaoF4();
      return window.abrirTesteF4(PISTAS_OFICIAIS[pista], () => {});
    }, { pista, quantas });
    assert.equal(erroDePista, null);
    await pagina.waitForFunction(() => window.testeDoEditor.sim);
    assert.equal(await pagina.evaluate(() => !!window.testeDoEditor.motor), worker);
    assert.equal(await pagina.evaluate(() => window.testeDoEditor.sim.bolinhas.length), quantas);
    const criarMs = await pagina.evaluate(() => window.msParaTestar);
    assert.ok(criarMs > 0);
    if (visual === "3d") await pagina.locator('[data-modo="3d"]').click();
    const camera = await pagina.evaluate(() => {
      document.querySelector('[data-teste="toda"]').click();
      document.getElementById("teste-largar").click();
      window.testeDoEditor.pausado = false;
      return { ...window.testeDoEditor.cam };
    });
    await pagina.waitForTimeout(2000);
    const quadros = await pagina.evaluate(async (ms) => {
      window.f4Quadros = [];
      await new Promise((ok) => setTimeout(ok, ms));
      return window.f4Quadros;
    }, Number(segundos) * 1000);
    assert.deepEqual(erros, []);
    assert.deepEqual(await pagina.evaluate(() => ({
      dpr: devicePixelRatio, visual: window.testeDoEditor.modo,
      camera: { ...window.testeDoEditor.cam },
    })), { dpr: Number(dpr), visual, camera });
    assert.ok(quadros.length > 1);
    const [primeiro, ...medidos] = quadros, ultimo = medidos.at(-1);
    const duracao = (ultimo.agora - primeiro.agora) / 1000;
    const resumir = (amostras) => {
      const a = [...amostras].sort((x, y) => x - y);
      const percentil = (p) => a[Math.ceil(a.length * p) - 1];
      return { p50: percentil(.50), p95: percentil(.95), p99: percentil(.99), acimaDe167: a.filter(ms => ms > 16.7).length };
    };
    const intervalos = medidos.map((q, i) => Math.round((q.agora - quadros[i].agora) * 1000) / 1000);
    assert.ok(intervalos.every((intervalo) => intervalo > 0), "Mais de um callback no mesmo quadro");
    const passos = ultimo.passos - primeiro.passos, carga = loadavg();
    let recriarMs = null;
    if (pista === "cima4") {
      await pagina.evaluate(() => {
        window.f4Quadros = null;
        const teste = window.testeDoEditor;
        window.pistaAntesDeRecomecar = teste.pista;
        window.simAntesDeRecomecar = teste.sim;
        window.motorAntesDeRecomecar = teste.motor;
        teste.pausado = true;
        window.cronometrarCriacaoF4();
        document.getElementById("teste-recomecar").click();
      });
      await pagina.waitForFunction(() => window.msParaTestar !== null);
      recriarMs = await pagina.evaluate(() => window.msParaTestar);
      assert.ok(recriarMs > 0);
      assert.equal(await pagina.evaluate(() => !!window.testeDoEditor.motor), worker);
      assert.ok(await pagina.evaluate(() =>
        window.testeDoEditor.pista === window.pistaAntesDeRecomecar &&
        window.testeDoEditor.sim !== window.simAntesDeRecomecar &&
        (!window.testeDoEditor.motor || window.testeDoEditor.motor !== window.motorAntesDeRecomecar)));
      assert.deepEqual(erros, []);
    }
    return { pista, quantas, visual, dpr: Number(dpr), versao, worker, rodada, inicio, fim: new Date().toISOString(), carga, criarMs, recriarMs, duracao,
      quadros: medidos.length, fps: medidos.length / duracao,
      intervalo: resumir(intervalos), trabalho: resumir(medidos.map(q => q.ms)), intervalosDe25: intervalos.filter(ms => ms >= 25).length, passos,
      tempoReal: passos / (60 * duracao) * 100 };
  } finally {
    await pagina.close();
  }
}

async function provar() {
  const pagina = await navegador.newPage();
  try {
    const origem = new URL(atual).origin;
    assert.equal(new URL(original).origin, origem);
    await pagina.route("**/*", (rota) => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
    await pagina.goto(atual);
    const canhoes = JSON.parse(readFileSync(new URL("./pistas-teste/canhoes-cruzados.json", import.meta.url), "utf8"));
    const portal = JSON.parse(readFileSync(new URL("./pistas-teste/portal-e-encontro.json", import.meta.url), "utf8"));
    const casos = [
      ...pistas.flatMap(pista => quantidades.map(quantas => ({ pista, quantas, passos: 600 }))),
      { pista: "canhoes-cruzados", definicao: canhoes, quantas: 1000, passos: 1800 },
      { pista: "portal-e-encontro", definicao: portal, quantas: 200, passos: 600 },
    ];
    for (const caso of casos) {
      const resultado = await pagina.evaluate(async ({ original, pista, definicao, quantas, passos, semente }) => {
        const { PISTAS_OFICIAIS, montarPista } = await import("./blocos.js");
        const F = await import("./fisica.js"), O = await import(new URL("fisica.js", original));
        const RAPIER = (await import("./rapier2d-compat-0.14.0.es.js")).default;
        const RAPIEROriginal = (await import(new URL("rapier2d-compat-0.14.0.es.js", original))).default;
        await Promise.all([RAPIER.init(), RAPIEROriginal.init()]);
        const geometria = montarPista(definicao ?? PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista, opcoes = { quantas, semente };
        const base = O.criarSimulacao(RAPIEROriginal, geometria, opcoes);
        const worker = new Worker(new URL("./teste-worker.js", location.href), { type: "module" });
        const pedir = (m, transferidos = []) => new Promise((resolver, rejeitar) => {
          worker.onmessage = ({ data }) => data.acao === "falhou" ? rejeitar(new Error(data.mensagem)) : resolver(data);
          worker.onerror = rejeitar;
          worker.postMessage(m, transferidos);
        });
        async function compararRetrato(rodada) {
          const local = F.criarSimulacao(RAPIER, geometria, opcoes);
          try {
            let retrato = await pedir({
              acao: "criar", rodada, opcoes,
              ...(rodada === 1 ? { pista: geometria } : { enviarGrade: false }),
            });
            if (rodada === 2 && "gradeDosPisos" in retrato) throw new Error("O Worker reenviou a grade no reinício.");
            F.largar(local);
            let listaEncolheu = false, retratosDePortal = 0, retratosDeChoque = 0;
            for (let k = 0; k < passos; k += 4) {
              const antes = retrato.choques?.length ?? 0;
              const { numeros } = retrato;
              retrato = await pedir({ acao: "avancar", rodada, passos: 4, largarDepois: k === 0 ? 0 : null, numeros }, [numeros.buffer]);
              for (let i = 0; i < 4; i++) F.passo(local);
              const choques = local.choques ?? [];
              const ativos = choques.filter(q => (local.passos - q.passo) / 60 <= 0.35);
              if ((retrato.totalDeChoques ?? 0) !== (local.totalDeChoques ?? choques.length) ||
                  JSON.stringify(retrato.choques ?? []) !== JSON.stringify(ativos)) {
                throw new Error('Clarões divergentes no passo ' + retrato.passos);
              }
              listaEncolheu ||= (retrato.choques?.length ?? 0) < antes;
              for (const { id, voo, v } of retrato.extras) {
                if (voo?.portal !== undefined) {
                  const real = local.bolinhas[id].voo;
                  if (geometria.saidasDePortal[voo.portal] !== real.portal || geometria.portais[voo.azul] !== real.azul)
                    throw new Error("Referência de portal divergente no retrato.");
                  retratosDePortal++;
                }
                if (v) {
                  const real = local.bolinhas[id].corpo.linvel();
                  if (v.x !== real.x || v.y !== real.y) throw new Error("Velocidade do choque divergente no retrato.");
                  retratosDeChoque++;
                }
              }
              // O desenho interpola a posição do passo anterior com a do atual.
              const campos = ["x", "y", "g", "ax", "ay", "ag"];
              for (const b of local.bolinhas) for (let i = 0; i < campos.length; i++) {
                if (b[campos[i]] !== retrato.numeros[b.id * 7 + i]) throw new Error(`Retrato divergente na rodada ${rodada}, passo ${retrato.passos}, bolinha ${b.id}, ${campos[i]}`);
              }
            }
            const resposta = await pedir({ acao: "assinatura", rodada });
            return { ...resposta, principal: F.assinatura(local), totalDeChoques: local.totalDeChoques ?? local.choques?.length ?? 0, listaEncolheu, retratosDePortal, retratosDeChoque };
          } finally {
            F.liberar(local);
          }
        }
        try {
          const resposta = await compararRetrato(1);
          let reinicio;
          if (pista === "cima4" && quantas === 1000) {
            worker.postMessage({ acao: "liberar", rodada: 1 });
            const outra = await compararRetrato(2);
            if (outra.passos !== passos || outra.assinatura !== resposta.assinatura || outra.assinatura !== outra.principal) {
              throw new Error("Assinatura divergente após reaproveitar a preparação no Worker.");
            }
            reinicio = outra.assinatura;
          }
          O.largar(base);
          for (let i = 0; i < resposta.passos; i++) O.passo(base);
          return { pista, quantas, passos: resposta.passos, original: O.assinatura(base), principal: resposta.principal, worker: resposta.assinatura, reinicio,
            choques: resposta.totalDeChoques, listaEncolheu: resposta.listaEncolheu,
            retratosDePortal: resposta.retratosDePortal, retratosDeChoque: resposta.retratosDeChoque };
        } finally {
          worker.terminate();
          O.liberar(base);
        }
      }, { original, ...caso, semente });
      assert.equal(resultado.passos, caso.passos);
      if (caso.pista === "canhoes-cruzados") {
        assert.ok(resultado.choques > 0 && resultado.retratosDeChoque > 0);
        assert.ok(resultado.listaEncolheu);
      }
      if (caso.pista === "portal-e-encontro") assert.ok(resultado.retratosDePortal > 0);
      assert.equal(resultado.worker, resultado.original);
      assert.equal(resultado.worker, resultado.principal);
      console.log(JSON.stringify(resultado));
    }
  } finally {
    await pagina.close();
  }
}

async function provarFalhas() {
  const url = new URL(atual);
  url.searchParams.set("worker", "1");
  for (const caso of ["abertura", "corrida"]) {
    const pagina = await navegador.newPage();
    try {
      await pagina.addInitScript(caso => {
        const Nativo = window.Worker;
        window.Worker = class extends Nativo {
          constructor(...args) {
            if (caso === "abertura") throw new Error("Worker indisponível na bancada");
            super(...args);
            window.workerDaProva = this;
          }
        };
      }, caso);
      await pagina.route("**/*", async rota => {
        const pedido = new URL(rota.request().url());
        if (pedido.origin !== url.origin) return rota.abort();
        if (!pedido.pathname.endsWith("/externo.js")) return rota.continue();
        const resposta = await rota.fetch();
        await rota.fulfill({ response: resposta, body: `${await resposta.text()}\nwindow.abrirTesteF4 = aoTestar;\n` });
      });
      await pagina.goto(url.href);
      await pagina.evaluate(async () => {
        const { PISTAS_OFICIAIS } = await import("./blocos.js");
        document.getElementById("teste-quantas").value = 200;
        const erro = window.abrirTesteF4(PISTAS_OFICIAIS.cima1, () => {});
        if (erro) throw new Error(erro);
      });
      await pagina.waitForFunction(() => window.testeDoEditor.sim);
      const tinhaWorker = await pagina.evaluate(() => Boolean(window.testeDoEditor.motor));
      assert.equal(tinhaWorker, caso === "corrida");
      let caminho = "principal na abertura";
      if (caso === "corrida") {
        await pagina.locator("#teste-largar").click();
        await pagina.waitForFunction(() => window.testeDoEditor.sim?.largou);
        await pagina.evaluate(() => window.workerDaProva.dispatchEvent(new Event("messageerror")));
        await pagina.waitForFunction(() => window.testeDoEditor.erro || !window.testeDoEditor.motor);
        const apresentouErro = await pagina.evaluate(() => window.testeDoEditor.erro);
        if (apresentouErro) {
          await pagina.locator("#teste-situacao").getByRole("button", { name: "Recomeçar" }).click();
        }
        caminho = apresentouErro ? "principal após Recomeçar" : "principal após recuperação automática";
      }
      await pagina.waitForFunction(() => window.testeDoEditor.sim && !window.testeDoEditor.motor);
      await pagina.locator("#teste-largar").click();
      await pagina.waitForFunction(() => window.testeDoEditor.sim?.largou && window.testeDoEditor.sim.passos > 0);
      console.log(JSON.stringify({ caso, caminho }));
    } finally {
      await pagina.close();
    }
  }
}

try {
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const { "2d_canvas": canvas, rasterization: raster, gpu_compositing: composicao } = gpu.featureStatus;
  const renderer = gpu.auxAttributes.glRenderer;
  console.log(JSON.stringify({ chromium: navegador.version(), canvas, raster, composicao, renderer }));
  if (process.env.CHROMIUM_GPU === "vulkan") {
    assert.equal(canvas, "enabled", "O Canvas 2D precisa estar acelerado para esta rodada");
    assert.equal(raster, "enabled");
    assert.equal(composicao, "enabled");
    assert.match(renderer, /vulkan/i);
    assert.doesNotMatch(renderer, /swiftshader|llvmpipe/i);
  }
  if (modo === "prova" || modo === "tudo") await provar();
  if (modo !== "quadros") await provarFalhas();
  const versoes = [["original", false], ["otimizado", false], ["otimizado", true]];
  const ordens = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [0, 2, 1], [2, 0, 1], [1, 0, 2]];
  if (modo === "quadros" || modo === "tudo") for (const pista of pistasAB) for (const quantas of quantidadesAB) {
    for (const visual of visuaisAB) for (let rodada = 1; rodada <= Number(repeticoes); rodada++) {
      for (const i of ordens[(rodada - 1) % ordens.length]) {
        const [versao, worker] = versoes[i];
        console.log(JSON.stringify(await medir(pista, quantas, visual, versao, worker, rodada)));
      }
    }
  }
} finally {
  await navegador.close();
}
