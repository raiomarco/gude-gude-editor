// F18 (02/12): mesma câmera, mesmos tempos e mesmos passos nos pares.
import { strict as assert } from "node:assert";
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resumir } from "./mapa-caindo.mjs";

const [url, modo = "medir", filtro = ".", versoes = "base,f18", rep = "3", intervalo = "30"] = process.argv.slice(2);
const raiz = new URL(url);
assert.equal(raiz.hostname, "127.0.0.1");
assert(["medir", "pares", "pixels", "pixels-pares", "perfil"].includes(modo));
assert(Number.isInteger(Number(intervalo)) && Number(intervalo) > 0);
const compararPixels = modo.startsWith("pixels"), agrupar = modo.endsWith("pares");
if (compararPixels) assert.equal(versoes.split(",").length, 2);
if (agrupar) assert(!versoes.includes(":"), "As vistas agrupadas compartilham a mesma simulação.");
const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", headless: true, args: [
  "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface",
] });

try {
  const sessao = await browser.newBrowserCDPSession();
  const { gpu } = await sessao.send("SystemInfo.getInfo");
  for (const k of ["2d_canvas", "gpu_compositing", "rasterization"]) assert.equal(gpu.featureStatus[k], "enabled", k);
  assert(!/swiftshader|llvmpipe|software adapter/i.test(gpu.auxAttributes.glRenderer));
  console.log(JSON.stringify({ chromium: browser.version(), renderer: gpu.auxAttributes.glRenderer, recursos: gpu.featureStatus }));
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const erros = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.route("**/*", (route) => new URL(route.request().url()).origin === raiz.origin ? route.continue() : route.abort());
  const cdp = modo === "perfil" ? await page.context().newCDPSession(page) : null;
  const incluir = new RegExp(filtro);
  let casos = ["cima4", "cima1"].flatMap((pista) => [0, 1000].flatMap((bolinhas) =>
    ["segue", "toda", "parada"].flatMap((camera) => ["desligada", "otimizada", "ingenua", "sem-cortes"].map((queda) => ({ pista, bolinhas, camera, queda })))))
    .filter((c) => incluir.test(Object.values(c).join("/")));
  assert(casos.length, "Nenhum cenário selecionado");
  if (agrupar) {
    const porCorrida = new Map();
    for (const { pista, bolinhas, camera, queda } of casos) {
      const chave = `${pista}/${bolinhas}/${queda}`;
      if (!porCorrida.has(chave)) porCorrida.set(chave, { pista, bolinhas, cameras: [], queda });
      porCorrida.get(chave).cameras.push(camera);
    }
    casos = [...porCorrida.values()];
  }
  const assinaturas = new Map();
  for (let repeticao = 1; repeticao <= (compararPixels ? 1 : Number(rep)); repeticao++) for (const caso of casos) {
    const lista = versoes.split(",");
    if (!compararPixels && repeticao % 2 === 0) lista.reverse();
    for (const alvo of compararPixels || agrupar ? [lista] : lista.map((v) => [v])) {
      await page.goto(raiz.href, { waitUntil: "load" });
      if (cdp) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.start"); }
      const resultado = await page.evaluate(async ({ caso, alvo, modo, intervalo, compararPixels, agrupar }) => {
        const { pista, bolinhas, camera, queda } = caso;
        const base = await import("/base/blocos.js");
        const { prepararMapaCaindo, frenteDoMapa } = await import("/base/mapa-caindo.js");
        const { lugaresNaFrente } = await import("/base/bancada/lugares-na-frente.mjs");
        const p = base.montarPista(base.PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista;
        // O relógio da câmera existe até quando a simulação está sem a queda.
        const m = prepararMapaCaindo(p, 60);
        m.inicio = 300;
        const largura = 1280, altura = 720;
        const { x1, x2, y1, y2 } = p.caixa;
        const criarCamera = (tipo) => tipo === "toda"
          ? { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: Math.min(largura / (x2 - x1 + 200), altura / (y2 - y1 + 200)) }
          : { x: p.caminho[0][0], y: p.caminho[0][1], zoom: 0.55 };
        document.body.replaceChildren();
        document.body.style.margin = "0";
        const relogio = performance.now.bind(performance);
        const versoes = [], simulacoes = [];
        for (const alvoVersao of alvo) {
          const [pasta, variante = queda] = alvoVersao.split(":");
          let corrida = agrupar ? simulacoes[0] : null;
          if (!corrida) {
            const fonte = agrupar ? "base" : pasta;
            const F = await import(`/${fonte}/fisica.js`);
            const B = await import(`/${fonte}/blocos.js`);
            const RAPIER = (await import(`/${fonte}/rapier2d-compat-0.14.0.es.js`)).default;
            await RAPIER.init();
            const pistaDoDesenho = alvo.length === 1 && B === base ? p : B.montarPista(B.PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista;
            const sim = F.criarSimulacao(RAPIER, pistaDoDesenho, { quantas: bolinhas, lugares: lugaresNaFrente(pistaDoDesenho, bolinhas), semente: 123456789,
              mapaCaindo: variante === "desligada" ? null : { versao: variante === "sem-cortes" ? "otimizada" : variante } });
            if (variante === "sem-cortes") sim.mapaCaindo.cortes.fill(Infinity);
            if (sim.faltaram) throw Error("Largada incompleta.");
            sim.bolinhas.forEach((b) => { b.skin = 1 + b.id % 5; });
            F.largar(sim);
            corrida = { F, sim, pistaDoDesenho };
            simulacoes.push(corrida);
          }
          const { sim, pistaDoDesenho } = corrida;
          for (const tipo of caso.cameras || [camera]) {
            // Cada câmera tem suas próprias telas auxiliares e seu cache.
            const desenho = await import(`/${pasta}/desenho.js${agrupar ? `?camera=${tipo}` : ""}`);
            const d = desenho.criarDesenho(pistaDoDesenho, { ...desenho.VISUAL_PADRAO, tema: pistaDoDesenho.tema });
            const canvas = document.createElement("canvas");
            canvas.width = largura; canvas.height = altura;
            if (alvo.length > 1 || agrupar) canvas.style.width = "33%";
            document.body.append(canvas);
            const ctx = canvas.getContext("2d", { willReadFrequently: false });
            versoes.push({ alvoVersao, tipo, cam: criarCamera(tipo), desenho, sim, d, ctx, ms: [], intervalos: [] });
          }
        }
        const medirPerfil = (modo === "perfil");
        if (medirPerfil) globalThis.f18Perfil = {};
        if (medirPerfil) for (const { ctx } of versoes) {
          const desenharImagem = ctx.drawImage.bind(ctx);
          ctx.drawImage = (...args) => {
            const t = relogio();
            desenharImagem(...args);
            const quadro = globalThis.f18Quadro;
            if (quadro) {
              const medida = quadro.drawImage ||= [0, 0];
              medida[0]++;
              medida[1] += relogio() - t;
            }
          };
        }
        function simDaVista(v) {
          if (!agrupar) return v.sim;
          // A física é a mesma. As duas rotinas que memoizam durante o
          // desenho (pista visível e lado das quedas) têm dados por vista.
          v.simDaVista ||= {};
          v.quedas ||= [];
          const { mapaCaindo, quedas } = v.sim;
          for (let i = v.quedas.length; i < quedas.length; i++) v.quedas.push({ ...quedas[i] });
          if (mapaCaindo) {
            v.mapa ||= {};
            Object.assign(v.mapa, mapaCaindo, { vista: v.mapa.vista });
          }
          return Object.assign(v.simDaVista, v.sim, { mapaCaindo: v.mapa, quedas: v.quedas });
        }
        const pintar = (v, agora, sim) => v.desenho.desenharQuadro(v.d, v.ctx, v.cam, largura, altura, 1, sim, 0.5, agora);
        if (compararPixels) performance.now = () => 0;
        for (const v of versoes) pintar(v, 0, simDaVista(v));
        const esperarQuadro = () => new Promise(requestAnimationFrame);
        const pixels = Object.fromEntries((caso.cameras || [camera]).map((tipo) =>
          [tipo, { quadros: 0, diferentes: 0, maior: 0, soma: 0, primeiro: null }]));
        for (let passo = 1; passo <= 3900; passo++) {
          for (const v of simulacoes) {
            if (passo === 301) v.F.iniciarMapaCaindo?.(v.sim);
            v.F.passo(v.sim);
          }
          if ((passo - 1) % intervalo !== 0) continue;
          const frente = passo > 300 ? frenteDoMapa({ mapaCaindo: m, passos: passo }) : null;
          const agora = passo * 1000 / 60;
          if (compararPixels) performance.now = () => agora;
          const instanteDoPar = modo === "pares" ? null : await esperarQuadro();
          for (const v of versoes) {
            const instante = instanteDoPar ?? await esperarQuadro();
            if (v.tipo === "segue" && frente) Object.assign(v.cam, frente);
            if (passo > 300 && v.quadroAnterior !== undefined) v.intervalos.push(instante - v.quadroAnterior);
            v.quadroAnterior = instante;
            if (medirPerfil) globalThis.f18Quadro = passo > 300 ? {} : null;
            const sim = simDaVista(v);
            const t = relogio();
            pintar(v, agora, sim);
            if (passo > 300) v.ms.push(relogio() - t);
            if (globalThis.f18Quadro && medirPerfil) {
              for (const [nome, dados] of Object.entries(globalThis.f18Quadro)) (globalThis.f18Perfil[nome] ||= []).push(dados);
            }
          }
          if (!compararPixels || !agrupar && (passo - 1) / intervalo % 5 !== 0) continue;
          for (const [tipo, comparacao] of Object.entries(pixels)) {
            const [a, b] = versoes.filter((v) => v.tipo === tipo)
              .map(({ ctx }) => new Uint32Array(ctx.getImageData(0, 0, largura, altura).data.buffer));
            let diferentes = 0;
            for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diferentes++;
            comparacao.quadros++;
            comparacao.maior = Math.max(comparacao.maior, diferentes);
            comparacao.soma += diferentes;
            if (diferentes) { comparacao.diferentes++; comparacao.primeiro ??= passo; }
          }
        }
        if (compararPixels) performance.now = relogio;
        const assinaturas = simulacoes.map(({ F, sim }) => {
          const assinatura = F.assinatura(sim);
          F.liberar(sim);
          return assinatura;
        });
        return {
          vistas: versoes.map(({ alvoVersao, tipo, ms, intervalos }) => ({ alvoVersao, tipo, ms, intervalos })),
          pixels, assinaturas, perfil: globalThis.f18Perfil, antecipados: globalThis.f18Antecipados,
        };
      }, { caso, alvo, modo, intervalo: Number(intervalo), compararPixels, agrupar });
      assert.deepEqual(erros, []);
      const chave = `${caso.pista}/${caso.bolinhas}/${caso.queda}`;
      if (compararPixels && !agrupar) assert.equal(resultado.assinaturas[0], resultado.assinaturas[1], chave);
      if (assinaturas.has(chave)) assert.equal(resultado.assinaturas[0], assinaturas.get(chave), chave);
      assinaturas.set(chave, resultado.assinaturas[0]);
      if (cdp) {
        const { profile } = await cdp.send("Profiler.stop");
        if (process.env.PERFIL) await writeFile(`${process.env.PERFIL}-${caso.queda}-${repeticao}.cpuprofile`, JSON.stringify(profile));
      }
      for (const v of resultado.vistas) {
        if (compararPixels && v.alvoVersao !== alvo[0]) continue;
        const { pista, bolinhas, queda } = caso;
        const pixels = compararPixels ? resultado.pixels[v.tipo] : undefined;
        if (pixels && process.env.PIXELS_EXATOS === "1") assert.equal(pixels.diferentes, 0, `${chave}/${v.tipo}`);
        console.log(JSON.stringify({ pista, bolinhas, camera: v.tipo, queda, alvo: compararPixels ? alvo : [v.alvoVersao],
          repeticao, ...resumir(v.ms, []), assinatura: resultado.assinaturas[0],
          pixels, perfil: resultado.perfil,
          intervalo_raf: resumir(v.intervalos, []), antecipados: resultado.antecipados }));
      }
    }
  }
} finally {
  await browser.close();
}
