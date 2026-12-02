// 02/12 — Minuto inteiro da parede, com o desenho do editor. Cada chamada
// abre um Chromium e mede as duas câmeras, os dois modos e os dois DPRs.
import assert from "node:assert/strict";
import { readFile, rename, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const [url, pista, n, impl, r, saida, intervaloArg = "30", filtro = ".", arquivoFisica] = process.argv.slice(2);
const bolinhas = Number(n), repeticao = Number(r);
const intervalo = Number(intervaloArg);
assert.ok(url && pista && [0, 200, 1000].includes(bolinhas) && ["a", "b", "c", "d"].includes(impl) && repeticao && saida);
assert.equal(new URL(url).hostname, "127.0.0.1");
assert.ok(Number.isInteger(intervalo) && intervalo >= 1 && intervalo <= 60);
const fisicaMedida = arquivoFisica && JSON.parse(await readFile(arquivoFisica, "utf8"));
if (fisicaMedida) {
  const primeira = fisicaMedida.rows[0];
  assert.deepEqual([primeira.pista, primeira.bolinhas, primeira.impl, primeira.repeticao], [pista, bolinhas, impl, repeticao]);
}
const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium", headless: true,
  args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"],
});
try {
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer, recursos = gpu.featureStatus;
  assert.ok(!/swiftshader|llvmpipe|software/i.test(renderer) && /Vulkan/i.test(renderer), renderer);
  assert.ok(recursos["2d_canvas"] === "enabled" && recursos.gpu_compositing === "enabled" && recursos.rasterization === "enabled",
    JSON.stringify(recursos));
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  const raiz = new URL(url), fonte = await readFile(new URL("../../externo.js", import.meta.url), "utf8");
  const desenho = await readFile(new URL("../../desenho.js", import.meta.url), "utf8");
  const desenhoMedido = desenho.replace("export function desenharParedeDaMorte(", "function desenharParedeDaMorteInterna(") + `
export function desenharParedeDaMorte(...args) {
  const inicio = performance.now();
  desenharParedeDaMorteInterna(...args);
  window.f8ParedeMs = performance.now() - inicio;
}
`;
  await page.route("**/*", (route) => {
    const uri = new URL(route.request().url());
    if (uri.origin !== raiz.origin) return route.abort();
    if (uri.pathname === "/externo.js") return route.fulfill({ contentType: "text/javascript",
      body: fonte + "\nexport { desenharSimples };\n" });
    if (uri.pathname === "/desenho.js") return route.fulfill({ contentType: "text/javascript", body: desenhoMedido });
    return route.continue();
  });
  await page.goto(raiz.href);
  const { rows, assinatura, eliminadas, comprimento } = await page.evaluate(async ({ pista, bolinhas, impl, repeticao, intervalo, filtro, reaproveitar }) => {
    const F = await import("/fisica.js"), D = await import("/desenho.js");
    const { pontoDaParede } = await import("/parede.js");
    const { PISTAS_OFICIAIS, montarPista, distanciaNoCaminho } = await import("/blocos.js");
    const { desenharSimples } = await import("/externo.js");
    const { DURACAO_DA_FRENTE } = await import("/progresso.js");
    const { lugaresNaFrente } = await import("/bancada/parede/lugares.mjs");
    const R = (await import("/rapier2d-compat-0.14.0.es.js")).default;
    await R.init();
    const analise = montarPista(PISTAS_OFICIAIS[pista], { quantas: 1000 });
    if (!analise.ok) throw Error(JSON.stringify(analise.erros.slice(0, 2)));
    const geometria = analise.pista;
    const lugares = lugaresNaFrente(geometria, bolinhas);
    const sim = F.criarSimulacao(R, geometria, { quantas: bolinhas, lugares, semente: 123456789, parede: {
      // Nas vistas adicionais, os baldes exatos reconstituem a cena já
      // medida. A física da outra vista entra depois, com assinatura conferida.
      timerNaLargada: true, estrategia: impl === "a" && !reaproveitar ? "ingenua" : "baldes",
      rota: "indice", rastro: impl === "b" ? "inteiro" : impl === "d" ? "faixa-recortada" : "ladrilhos",
      consultaIngenua: (ponto) => distanciaNoCaminho(geometria, ponto),
    } });
    if (sim.bolinhas.length !== bolinhas) throw Error("A largada não comportou " + bolinhas);
    sim.bolinhas.forEach((b) => { b.skin = 1 + b.id % 5; });
    const { parede } = sim;
    // Cada câmera tem a própria superfície e o próprio cache de rastro.
    // Reusar a física entre elas evita medir a mesma colisão oito vezes.
    const largura = 1280, altura = 720, { x1, y1, x2, y2 } = geometria.caixa;
    document.querySelector("#editor").hidden = true;
    const gradeDeTelas = document.createElement("div");
    gradeDeTelas.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr)";
    document.body.append(gradeDeTelas);
    const incluir = new RegExp(filtro);
    const telas = [];
    for (const modo of ["simples", "3d"]) for (const camera of ["toda", "segue"]) for (const dpr of [1, 2]) {
      if (!incluir.test(`${modo}/${camera}/${dpr}`)) continue;
      const canvas = document.createElement("canvas");
      canvas.width = largura * dpr; canvas.height = altura * dpr;
      canvas.style.cssText = "width:320px;height:auto;display:block";
      gradeDeTelas.append(canvas);
      const ctx = canvas.getContext("2d"), cam = { x: (x1 + x2) / 2, y: (y1 + y2) / 2,
        zoom: camera === "segue" ? 0.55 : Math.min(largura / (x2 - x1 + 200), altura / (y2 - y1 + 200)) };
      const desenho = modo === "3d" ? D.criarDesenho(geometria, { ...D.VISUAL_PADRAO, tema: geometria.tema }) : null;
      const cacheDaParede = { ...parede, rastro: parede.rastro };
      const desenhar = (agora) => {
        if (modo === "simples") desenharSimples(sim, 0.5, dpr, agora, cam, ctx);
        else D.desenharQuadro(desenho, ctx, cam, canvas.width, canvas.height, dpr, sim, 0.5, agora,
          sim.parede?.visivel && ((g) => D.desenharParedeDaMorte(g, sim, cam, largura / cam.zoom, altura / cam.zoom, 0.5)));
      };
      telas.push({ modo, camera, dpr, cam, cacheDaParede, desenhar, desenhados: [], soParede: [], fisicaDosQuadros: [], acima: 0, somaAcima: 0 });
    }
    if (!telas.length) throw Error("Nenhuma vista passa no filtro");
    const paredeDaCamera = { ...parede, rota: "indice" }, rows = [];
    function resumo(amostras) {
      const ordem = [...amostras].sort((a, b) => a - b);
      const pct = (p) => ordem[Math.ceil(p * ordem.length) - 1];
      const arred = (n) => Math.round(n * 1000) / 1000;
      return { p50: arred(pct(0.5)), p95: arred(pct(0.95)), max: arred(ordem.at(-1)),
        media: arred(amostras.reduce((a, b) => a + b, 0) / amostras.length) };
    }
    const posicaoInicial = pontoDaParede(paredeDaCamera, 1);
    for (const t of telas) {
      if (t.camera === "segue") { t.cam.x = posicaoInicial.x; t.cam.y = posicaoInicial.y; }
    }
    for (let k = 0; k < 12; k++) {
      const agora = await new Promise(requestAnimationFrame);
      for (const t of telas) t.desenhar(agora);
    }
    F.largar(sim);
    sim.parede = null;
    const passosPorSegundo = Math.round(1 / F.PASSO);
    for (let segundo = -5; segundo <= DURACAO_DA_FRENTE; segundo++) {
      if (segundo === 0) continue;
      const ligada = segundo > 0;
      if (segundo === 1) { sim.parede = parede; sim.passoDaLargada = sim.passos; }
      const fisica = [];
      const vivasNoInicio = sim.bolinhas.filter((b) => b.viva).length, mortesNoInicio = sim.mortes?.length || 0;
      for (let k = 1; k <= passosPorSegundo; k++) {
        const inicio = performance.now();
        F.passo(sim);
        const ms = performance.now() - inicio;
        fisica.push(ms);
        if ((k - 1) % intervalo !== 0) continue;
        const agora = await new Promise(requestAnimationFrame);
        paredeDaCamera.atual = parede.atual;
        const p = pontoDaParede(paredeDaCamera, 1);
        for (const t of telas) {
          if (t.camera === "segue") { t.cam.x = p.x; t.cam.y = p.y; }
          Object.assign(t.cacheDaParede, { atual: parede.atual, anterior: parede.anterior, visivel: parede.visivel });
          sim.parede = ligada ? t.cacheDaParede : null;
          window.f8ParedeMs = 0;
          const td = performance.now();
          t.desenhar(agora);
          const desenhoMs = performance.now() - td;
          t.desenhados.push(desenhoMs);
          t.soParede.push(window.f8ParedeMs);
          t.fisicaDosQuadros.push(ms);
          if (desenhoMs > 16.7) t.acima++;
          if (ms + desenhoMs > 16.7) t.somaAcima++;
        }
        sim.parede = ligada ? parede : null;
      }
      const fisica_ms = resumo(fisica);
      const vivasNoFim = sim.bolinhas.filter((b) => b.viva).length;
      const mortesNoSegundo = (sim.mortes?.length || 0) - mortesNoInicio;
      if (ligada && segundo <= 5 && mortesNoSegundo) throw Error(`Contato antes de 5 s em ${pista}/${bolinhas}`);
      for (const t of telas) {
        const { modo, camera, dpr } = t;
        rows.push({ pista, bolinhas, modo, camera, dpr, impl, repeticao, segundo, fisica_ms,
          desenho_ms: resumo(t.desenhados), quadros_acima_16_7: t.acima, quadros_soma_acima_16_7: t.somaAcima,
          desenho_parede_ms: resumo(t.soParede),
          vivas_no_inicio: vivasNoInicio, vivas_no_fim: vivasNoFim, eliminadas_no_segundo: mortesNoSegundo,
          soma_ms: resumo(t.desenhados.map((ms, i) => ms + t.fisicaDosQuadros[i])),
          amostras_desenho_ms: t.desenhados.map((v) => Math.round(v * 1000) / 1000) });
        t.desenhados = []; t.soParede = []; t.fisicaDosQuadros = []; t.acima = t.somaAcima = 0;
      }
    }
    if (parede.atual !== parede.fim) throw Error("A parede não chegou ao fim do caminho");
    const assinatura = F.assinatura(sim), eliminadas = sim.mortes?.length || 0;
    F.liberar(sim);
    return { rows, assinatura, eliminadas, comprimento: parede.fim };
  }, { pista, bolinhas, impl, repeticao, intervalo, filtro, reaproveitar: Boolean(fisicaMedida) });
  assert.deepEqual(erros, []);
  if (fisicaMedida) {
    assert.equal(assinatura, fisicaMedida.assinatura);
    assert.equal(eliminadas, fisicaMedida.eliminadas);
    const referencia = new Map(fisicaMedida.rows.map((r) => [r.segundo, r]));
    for (const row of rows) {
      const ref = referencia.get(row.segundo);
      for (const chave of ["vivas_no_inicio", "vivas_no_fim", "eliminadas_no_segundo"]) assert.equal(row[chave], ref[chave]);
      row.fisica_ms = ref.fisica_ms;
      row.fisica_reutilizada = true;
      // O processo anterior guardou estatísticas por segundo, sem marcar
      // o tempo de cada passo que caiu num quadro desta vista.
      delete row.soma_ms;
      delete row.quadros_soma_acima_16_7;
    }
  }
  const temporario = saida + ".incompleto";
  await writeFile(temporario, JSON.stringify({ renderer, recursos, assinatura, eliminadas, comprimento, rows }) + "\n");
  await rename(temporario, saida);
  console.log(JSON.stringify({ pista, bolinhas, impl, repeticao, renderer, assinatura, eliminadas }));
} finally {
  await browser.close();
}
