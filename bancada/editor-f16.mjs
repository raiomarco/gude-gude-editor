// 02/12: A/B das versões do editor, no Chromium local. Ver bancada/README.md.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [modo, ...pastas] = process.argv.slice(2);
const medirIntegracao = modo === "medir-integracao";
const medirPar = modo === "medir-par";
const medirDados = modo === "medir-dados";
const medirCadencia = modo === "medir-cadencia";
assert(medirIntegracao || medirPar || medirDados || medirCadencia ? pastas.length === 2 : ["igualdade", "navegador"].includes(modo) && pastas.length >= 2,
  "Use editor-f16.mjs <igualdade|navegador|medir-integracao|medir-par|medir-dados|medir-cadencia> <base> <versão> [<versão>...]");
const raizes = pastas.map((p) => path.resolve(p));
const log = (dados) => console.log(JSON.stringify(dados));
const hash = (dados) => createHash("sha256").update(dados).digest("hex");

// O mesmo conjunto roda em Node (igualdade) e no browser (tempo).
function sintetica(B, n, tipo) {
  const blocos = Array.from({ length: n }, (_, i) => {
    const t = i === 0 ? "comeco" : i === n - 1 ? "final" : "reta";
    return B.blocoNovo(t, i + 1, (i % 20) * 1400 - 14000, Math.floor(i / 20) * 1400, 0);
  });
  if (tipo === "conectada") {
    for (const b of blocos) { delete b.params.giro; if (b.tipo === "reta") b.params.comprimento = 130; }
    return { nome: "Bancada", tema: "classico", blocos: B.encadear(blocos) };
  }
  if (tipo === "mista") {
    for (let i = 1; i < n; i++) {
      if (i % 5 < 3) B.encaixar(blocos[i], "entrada", 0, B.conexoesDoBloco(blocos[i - 1]).saida);
      if (i % 10 === 7) {
        blocos[i].x = blocos[i - 1].x + 170;
        blocos[i].y = blocos[i - 1].y - 190;
        blocos[i].params.giro = 90;
      }
    }
  }
  return { nome: "Bancada", tema: "classico", blocos };
}

function canonico(obj) {
  return JSON.stringify(obj, (k, v) => {
    if (k === "msDosEncontros") return undefined;   // tempo de montagem, varia entre execuções
    if (v instanceof Set) return { $set: [...v] };   // guarda a ordem dos cruzados
    if (typeof v === "number" && (!Number.isFinite(v) || Object.is(v, -0))) return { $numero: Object.is(v, -0) ? "-0" : String(v) };
    if (v && typeof v === "object" && !Array.isArray(v)) return Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]));
    return v;
  });
}
async function importar(raiz, nome) {
  return import(pathToFileURL(path.join(raiz, nome)).href);
}
function resultado(f) {
  try { return f(); } catch (e) { return { nome: e.name, texto: e.message }; }
}

async function provarDados() {
  const base = await importar(raizes[0], "blocos.js");
  const casos = Object.entries(base.PISTAS_OFICIAIS);
  for (const n of [50, 200, 500]) for (const tipo of ["conectada", "solta", "mista"]) casos.push([`${tipo}/${n}`, sintetica(base, n, tipo)]);
  // Saídas disputam entradas, em cima e logo fora da tolerância, junto a
  // limites de célula negativos. Inclui mudança de largura, cruzados e soltos.
  const p = (tipo, id, x, y, giro, outros) => {
    const b = base.blocoNovo(tipo, id, x, y, giro);
    Object.assign(b.params, outros);
    return b;
  };
  const disputa = { nome: "Disputa", tema: "neon", blocos: [
    p("comeco", 1, -2000, -200, 0), p("reta", 9, -416.2, -512, 0, { corredor: 240 }),
    p("reta", 8, -16, -512, 0), p("reta", 4, -16, -512, 0), p("reta", 5, -416.2, -512, 0),
    p("reta", 6, -14.7, -512, 1.5), p("reta", 7, -212, -768, 90), p("final", 10, -64, 1800, 90),
    p("turbo_solto", 11, -40, -20, 25), p("funil3d", 12, 1300, 120, 45, { pinos: 2, saida: 90 }),
  ] };
  casos.push(["disputa", disputa], ["ordem-invertida", { ...disputa, blocos: [...disputa.blocos].reverse() }],
    ["sem-final", { ...disputa, blocos: disputa.blocos.filter((b) => b.tipo !== "final") }]);
  const pistasDeTeste = ["bumper-e-caixa", "canhoes-cruzados", "funil-com-pinos"];
  if (base.BLOCOS.botao) pistasDeTeste.push("botao-e-porta");
  for (const arq of pistasDeTeste) {
    casos.push([arq, JSON.parse(readFileSync(new URL(`./pistas-teste/${arq}.json`, import.meta.url)))]);
  }
  if (base.BLOCOS.salao_pinos) {
    casos.push(["transicao-v29", { nome: "Transição de largura com Pinos", tema: "classico", blocos: base.encadear([
      p("comeco", 1, 0, 0, 0, { corredor: 400 }),
      p("curva", 2, 0, 0, 0, { corredor: 160, angulo: 25 }),
      p("reta", 3, 0, 0, 0, { corredor: 160, comprimento: 200 }),
      p("salao_pinos", 4, 0, 0, 0, { corredor: 160 }),
      p("final", 5, 0, 0, 0, { corredor: 160 }),
    ]) }]);
  }
  const funil = structuredClone(casos.find(([nome]) => nome === "funil-com-pinos")[1]);
  funil.nome = "Funil com pinos";
  funil.blocos[1].params.saida = 0;
  casos.push(["formato-2", funil]);
  for (const arq of ["portal-e-encontro", "apocalipse"]) casos.push([arq, JSON.parse(readFileSync(new URL(`./pistas-teste/${arq}.json`, import.meta.url)))]);
  const versoes = await Promise.all(raizes.map(async (raiz) => ({
    B: await importar(raiz, "blocos.js"), C: await importar(raiz, "codigo.js"),
  })));
  const aritmetico = versoes[0].C.FORMATO_ARITMETICO === 8;
  if (aritmetico) {
    casos.push(["pecas-v25", JSON.parse(readFileSync(new URL("./pistas-teste/pecas-v25.json", import.meta.url)))]);
    const codigo = readFileSync(new URL("./pistas-teste/codigo-fora-do-campo.txt", import.meta.url), "utf8");
    const edicao = versoes.map(({ C }) => {
      assert.throws(() => C.lerPista(codigo), /tamanho do campo/);
      const lida = C.lerPista(codigo, { paraEditar: true });
      assert.equal(lida.grande, true);
      assert.throws(() => C.codificar(lida.pista, "Bancada"), /tamanho do campo/);
      return canonico(lida);
    });
    for (const texto of edicao) assert.equal(texto, edicao[0]);
    log({ foraDoCampo: hash(edicao[0]) });
  }
  for (const [nome, pista] of casos) {
    const codigos = versoes.map(({ C }) => resultado(() => C.codificar(pista, "Bancada")));
    for (const codigo of codigos.slice(1)) assert.deepEqual(codigo, codigos[0], `codificar ${nome}`);
    if (pista.blocos.length <= 200 && !nome.startsWith("conectada/200") && nome !== "funil-com-pinos") assert.equal(typeof codigos[0], "string", `codificar ${nome}`);
    for (const so of ["antigo", "curto", ...(aritmetico ? ["aritmetico"] : [])]) {
      const variantes = versoes.map(({ C }) => resultado(() => C.codificar(pista, "Bancada", { so })));
      for (const codigo of variantes.slice(1)) assert.deepEqual(codigo, variantes[0], `codificar ${nome} formato ${so}`);
      if (aritmetico && nome === "pecas-v25") {
        assert.equal(typeof variantes[0], "string", `codificar ${nome} formato ${so}`);
        assert.doesNotMatch(variantes[0], /_/);
      }
    }
    const montagens = [];
    for (const opcoes of [{ quantas: 1000 }, { quantas: 1000, lados: false, encontros: false }, { quantas: 300, campo: 32000 }]) {
      const textos = versoes.map(({ B }) => canonico(B.montarPista(pista, opcoes)));
      for (const texto of textos.slice(1)) assert(texto === textos[0], `montar ${nome} ${JSON.stringify(opcoes)}`);
      montagens.push(hash(textos[0]));
    }
    let leitura;
    if (typeof codigos[0] === "string") {
      const textos = versoes.map(({ C }) => canonico(resultado(() => C.lerPista(codigos[0]))));
      leitura = hash(textos[0]);
      for (const texto of textos.slice(1)) assert(texto === textos[0], `lerPista ${nome}`);
      if (aritmetico) {
        const antigo = codigos[0].replaceAll(".", "_");
        for (const { C } of versoes) assert.equal(canonico(resultado(() => C.lerPista(antigo))), textos[0], `ler código com _ ${nome}`);
      }
    }
    log({ nome, codigo: typeof codigos[0] === "string" ? hash(codigos[0]) : codigos[0], montagens, leitura });
  }
  const pista = casos.find(([nome]) => nome === "canhoes-cruzados")[1];
  const { pisos, canhoes } = base.montarPista(pista, { lados: false }).pista;
  const projecao = canonico({ pisos, canhoes });
  for (const { B } of versoes) {
    if (B.chaoParaChoques) assert(canonico(B.chaoParaChoques(pista.blocos)) === projecao, "chão e tiros antes do ímã");
  }
  log({ chaoParaChoques: hash(projecao) });
}

async function medirDadosNoNode() {
  const nome = process.env.F16_CASOS;
  assert(["codigo", "rapida"].includes(nome), "Use F16_CASOS=codigo ou F16_CASOS=rapida");
  const versoes = await Promise.all(raizes.map(async raiz => ({ B: await importar(raiz, "blocos.js"), C: await importar(raiz, "codigo.js") })));
  const pista = sintetica(versoes[0].B, 200, "solta"), pares = [];
  for (let rodada = -2; rodada < 7; rodada++) {
    const par = [];
    for (const lado of rodada % 2 ? [1, 0] : [0, 1]) {
      const { B, C } = versoes[lado];
      const carga = loadavg(), inicio = performance.now();
      const valor = nome === "codigo" ? C.codificar(pista, "Bancada") : B.montarPista(pista, { quantas: 1000, lados: false });
      par[lado] = { ms: performance.now() - inicio, carga, hash: hash(canonico(valor)) };
    }
    assert.equal(par[0].hash, par[1].hash);
    if (rodada >= 0) pares.push(par);
  }
  log({ nome, n: 200, tipo: "solta", pares });
}

const cdps = [];
async function provarNavegador() {
  const core = process.env.PLAYWRIGHT_CORE || path.join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
  const { chromium } = await importar(path.dirname(core), path.basename(core));
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM ||
    path.join(homedir(), ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome"),
  args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
  const server = createServer((req, res) => {
    const [referencia, ...partes] = new URL(req.url, "http://127.0.0.1").pathname.slice(1).split("/");
    const raiz = raizes[Number(referencia)], nome = partes.join("/");
    if (!raiz || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
    const ext = path.extname(nome);
    res.setHeader("Content-Type", ({ ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" })[ext] || "application/octet-stream");
    const arquivo = path.join(raiz, nome);
    if (nome === "editor.js") {
      let fonte = readFileSync(arquivo, "utf8");
      if (medirCadencia) fonte = fonte.replace("  requestAnimationFrame(quadro);\n}\n\n// O CANHÃO", "  window.f16Quadros?.push(agora);\n  requestAnimationFrame(quadro);\n}\n\n// O CANHÃO");
      res.end(fonte + "\nwindow.f16 = { quadro, precisaDesenhar, abrirDefinicao, mostrarLista, areaLivre, paraTela, alcasAgora, blocoEm, marcar: id => { marcados = new Set([id]); } };\n");
    } else if (nome === "blocos.js" && process.env.F16_SO_FLUXOS) {
      res.end(readFileSync(arquivo, "utf8").replace(
        /^(export function montarPista\(.*?\) \{)$/m, "$1\n  window.f16Montagens = (window.f16Montagens || 0) + 1;"));
    } else createReadStream(arquivo).on("error", () => res.writeHead(404).end()).pipe(res);
  });
  try {
    await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
    const origem = `http://127.0.0.1:${server.address().port}`;
    async function abrir(i) {
      const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      await c.route("**/*", (r) => r.request().url().startsWith(origem + "/") ? r.continue() : r.abort());
      // Um quadro manual inclui o desenho e a montagem adiada. Os pontos
      // capturados ficam no mesmo tempo, mesmo que o computador atrase.
      await c.addInitScript({ content: `${medirCadencia ? "" : "window.requestAnimationFrame = () => 0;"} window.sintetica = ${sintetica.toString()};` });
      const page = await c.newPage();
      const cdp = await c.newCDPSession(page);
      cdps[i] = cdp;
      await page.goto(`${origem}/${i}/index.html`, { waitUntil: "load" });
      await page.evaluate(async (comPistaVazia) => {
        window.B = await import("./blocos.js");
        window.C = await import("./codigo.js");
        window.ed = window.editorDeCima;
        await document.fonts.ready;
        if (comPistaVazia) document.querySelector(".ext-botoes button").click();
      }, !medirCadencia);
      return page;
    }
    if (medirCadencia) {
      const { gpu } = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
      const renderer = gpu.auxAttributes.glRenderer;
      assert.equal(gpu.featureStatus["2d_canvas"], "enabled");
      assert.match(renderer, /Vulkan/i);
      assert.doesNotMatch(renderer, /swiftshader|llvmpipe/i);
      log({ chromium: browser.version(), renderer });
      for (const caso of ["arrastar-mapa", "arrastar-peca", "rodinha"]) {
        for (let rodada = 1; rodada <= 3; rodada++) {
          for (const i of rodada % 2 ? [0, 1] : [1, 0]) {
            const p = await abrir(i), cargaAntes = loadavg();
            try {
              log({ caso, rodada, lado: i, ...await cadencia(p, caso), cargaAntes, cargaDepois: loadavg() });
            } finally { await p.context().close(); }
          }
        }
      }
      return;
    }
    if (process.env.F16_SO_FLUXOS) {
      let base;
      for (const i of raizes.keys()) {
        const page = await abrir(i);
        const { estado, montagens } = await provarFluxos(page);
        if (i === 0) base = estado; else assert(canonico(estado) === canonico(base), "ímas e fluxos de Testar/gerar/ler");
        log({ fluxos: i, estado: hash(canonico(estado)), montagens });
        await page.context().close();
      }
      return;
    }
    if (!medirIntegracao && !medirPar && !process.env.F16_SO_MEDIR) {
      const imgs = [];
      for (const i of raizes.keys()) {
        const page = await abrir(i);
        imgs.push(await fotosDoArrasto(page, cdps[i], i));
        await page.context().close();
      }
      for (const atual of imgs.slice(1)) assert.deepEqual(atual, imgs[0], "arrasto, encaixe e avisos (PNG e estado)");
      if (process.env.F16_REFERENCIA) assert.deepEqual(imgs[0], JSON.parse(readFileSync(process.env.F16_REFERENCIA, "utf8")));
      log({ visual: imgs[0] });
    }
    if (process.env.F16_SO_FOTOS) return;
    const selecao = process.env.F16_CASOS?.split(",");
    const medidas = (medirPar ? (selecao || ["ima", "ler"]).map(nome => [nome, 0, 1, [200]]) : medirIntegracao ? [
      ["arrasto", 0, 1, [200]], ["codigo", 0, 1, [200]], ["montar", 0, 1, [200]],
    ] : [
      ["arrasto", 0, 1, [50, 200]], ["ima", 0, 1, [50, 200]],
      ["codigo", 1, 2, [50, 200]], ["montar", 2, 3, [50, 200, 500]], ["rapida", 2, 3, [50, 200, 500]],
      ["testar", 3, 4, [50, 200]], ["gerar", 3, 4, [50, 200]], ["ler", 3, 4, [50, 200]],
      ["quadro", 4, 5, [50, 200]], ["arrasto-total", 0, 5, [50, 200]],
    ]).filter(([nome, , b]) => b < raizes.length && (!selecao || selecao.includes(nome)));
    for (const rate of medirPar ? [1] : [1, 4]) {
      const pags = [];
      for (const [, a, b] of medidas) for (const i of [a, b]) if (!pags[i]) pags[i] = await abrir(i);
      for (const [nome, a, b, ns] of medidas) {
        for (const n of ns) {
          const tipos = nome === "codigo" || nome === "montar" ? ["conectada", "solta", "mista"] : [nome === "ler" || nome === "testar" || nome === "gerar" ? "conectada" : "solta"];
          for (const tipo of tipos) {
            const amostras = [[], []];
            const cargaAntes = loadavg();
            for (let rodada = -2; rodada < 5; rodada++) {
              for (const lado of rodada % 2 ? [1, 0] : [0, 1]) {
                const i = [a, b][lado], pagina = pags[i];
                // Só um renderizador em 4× por vez nas duas CPUs da bancada.
                if (rate !== 1) await cdps[i].send("Emulation.setCPUThrottlingRate", { rate });
                const ms = await medir(pagina, { nome: nome === "arrasto-total" ? "arrasto" : nome, n, tipo });
                if (rate !== 1) await cdps[i].send("Emulation.setCPUThrottlingRate", { rate: 1 });
                if (rodada >= 0) amostras[lado].push(ms);
              }
            }
            log({ nome, n, tipo, rate, amostras, cargaAntes, cargaDepois: loadavg() });
          }
        }
      }
      for (const p of pags) await p?.context().close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function cadencia(page, caso) {
  const { x, y, pista, peca } = await page.evaluate(caso => {
    const def = B.PISTAS_OFICIAIS.cima4;
    f16.abrirDefinicao(def);
    document.querySelector("#ed-atalhos").hidden = true;
    const r = document.querySelector("#ed-tela").getBoundingClientRect();
    const { blocos, pisos, paredes } = ed.analise.pista;
    let peca = null;
    if (caso === "arrastar-peca") {
      const area = f16.areaLivre();
      for (const b of blocos) {
        const { x1, y1, x2, y2 } = b.caixa, wx = (x1 + x2) / 2, wy = (y1 + y2) / 2;
        const [sx, sy] = f16.paraTela(wx, wy);
        if (sx > area.x1 + 130 && sx < area.x2 - 130 && sy > area.y1 + 80 && sy < area.y2 - 80 && f16.blocoEm(wx, wy) === b.id) {
          peca = { id: b.id, x: r.x + sx, y: r.y + sy, posicao: ed.rascunho.blocos.find(p => p.id === b.id).x };
          break;
        }
      }
    }
    return { x: peca?.x ?? r.x + r.width / 2, y: peca?.y ?? r.y + r.height / 2, peca, pista: {
      blocos: blocos.length, pisos: pisos.length, paredes: paredes.length, zoomInicial: ed.cam.zoom,
    } };
  }, caso);
  if (caso === "arrastar-peca") assert(peca, "Peça acessível no centro da pista");
  const botao = peca ? "left" : "right";
  if (caso !== "rodinha") {
    await page.mouse.move(x, y);
    if (peca) await page.keyboard.down("Shift");
    await page.mouse.down({ button: botao });
  }
  const amostras = await page.evaluate(async ({ caso, x, y, peca }) => {
    const tela = document.querySelector("#ed-tela");
    let eventos = 0;
    const intervalo = setInterval(() => {
      const k = eventos++;
      if (caso === "rodinha") {
        tela.dispatchEvent(new WheelEvent("wheel", { deltaY: k % 2 ? 100 : -100, clientX: x, clientY: y, cancelable: true }));
      } else {
        const clientX = x + Math.round(120 * Math.sin(k / 20)), clientY = y + Math.round(70 * Math.cos(k / 20));
        tela.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1,
          pointerType: "mouse", buttons: peca ? 1 : 2, shiftKey: !!peca, clientX, clientY, bubbles: true }));
      }
    }, 16);
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      eventos = 0;
      window.f16Quadros = [];
      const inicio = performance.now();
      await new Promise(resolve => setTimeout(resolve, 2400));
      const mudouPeca = peca && ed.rascunho.blocos.find(p => p.id === peca.id).x !== peca.posicao;
      return { ms: performance.now() - inicio, quadros: [...new Set(window.f16Quadros)], eventos, mudouPeca };
    } finally {
      clearInterval(intervalo);
      window.f16Quadros = null;
    }
  }, { caso, x, y, peca });
  if (caso !== "rodinha") await page.mouse.up({ button: botao });
  if (peca) await page.keyboard.up("Shift");
  assert(amostras.quadros.length > 1 && amostras.eventos > 1, caso);
  if (peca) assert(amostras.mudouPeca, "A peça precisa se mover durante o ensaio");
  const intervalos = amostras.quadros.slice(1).map((t, i) => t - amostras.quadros[i]).sort((a, b) => a - b);
  return { pista, fps: amostras.quadros.length * 1000 / amostras.ms, p95: intervalos[Math.ceil(intervalos.length * .95) - 1],
    quadros: amostras.quadros.length, eventos: amostras.eventos, ms: amostras.ms };
}

async function fotosDoArrasto(page, cdp, i) {
  const pontos = await page.evaluate(() => {
    const { B, ed, f16 } = window;
    f16.abrirDefinicao({ nome: "Encaixe", tema: "classico", blocos: [
      B.blocoNovo("comeco", 1, -950, 300, 0), B.blocoNovo("reta", 2, -450, 0, 0),
      B.blocoNovo("reta", 3, 150, -240, 90), B.blocoNovo("final", 4, 520, 300, 0),
    ] });
    Object.assign(ed.cam, { x: 60, y: 0, zoom: 0.7 });
    document.querySelector("#ed-atalhos").hidden = true;
    [...document.querySelectorAll(".ed-aba")].find((e) => e.textContent === "Pista").click();
    f16.quadro(500);
    const r = document.querySelector("#ed-tela").getBoundingClientRect();
    const c = B.geometriaDoBloco("reta", {}).caixa;
    const m = B.transformacao(B.blocoNovo("reta", 0, -50, 0, B.GIRO_PADRAO))
      .ponto([(c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2]);
    return [[100, -220], m].map((p) => f16.paraTela(...p).map((v, i) => Math.round(v + (i ? r.top : r.left))));
  });
  const cartao = await page.locator('.ed-peca-h[data-tipo="reta"]').boundingBox();
  assert(cartao, "reta da biblioteca");
  await page.mouse.move(cartao.x + cartao.width / 2, cartao.y + cartao.height / 2);
  await page.mouse.down();
  const quadros = [];
  async function capturar(tempo) {
    const estado = await page.evaluate((t) => {
      f16.quadro(t);
      const a = ed.analise;
      return { ligacoes: a.ligacoes, cruzados: [...a.cruzados], avisos: a.avisos, paredesTiradas: a.pista.paredesTiradas, novo: ed.rascunho.blocos.at(-1) };
    }, tempo);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    const png = Buffer.from(data, "base64");
    if (process.env.F16_FOTOS) {
      mkdirSync(process.env.F16_FOTOS, { recursive: true });
      writeFileSync(path.join(process.env.F16_FOTOS, `${i}-${tempo}.png`), png);
    }
    quadros.push({ png: hash(png), estado });
  }
  await page.mouse.move(...pontos[0]);
  await capturar(800);
  await page.mouse.move(...pontos[1]);
  await capturar(1100);
  assert(quadros[1].estado.ligacoes.some(([a, b]) => a === 2 && b === 5), "a reta entrou no ímã");
  assert(quadros[1].estado.paredesTiradas.length > 0, "o encontro abriu as paredes");
  await page.mouse.up();
  await page.locator("#ed-situacao").click();
  await capturar(1400);
  assert(quadros[2].estado.avisos.length, "lista de avisos do editor exercitada");
  return quadros.map(({ png, estado }) => ({ png, estado: hash(canonico(estado)) }));
}

async function provarFluxos(page) {
  const codigoAntigo = readFileSync(new URL("./pistas-teste/codigo-fora-do-campo.txt", import.meta.url), "utf8");
  const prova = await page.evaluate(async (codigoAntigo) => {
    const { B, C, ed, f16, sintetica } = window;
    const $ = (id) => document.getElementById(id);
    const contagem = (f) => {
      const antes = window.f16Montagens;
      f();
      return window.f16Montagens - antes;
    };
    const pista = sintetica(B, 50, "conectada"), codigo = C.codificar(pista, "Bancada");
    f16.mostrarLista();
    const abrir = (texto) => {
      document.querySelector(".ext-campo").value = texto;
      return contagem(() => document.querySelector(".ext-abrir button").click());
    };
    if (C.FORMATO_ARITMETICO === 8) {
      abrir(codigoAntigo);
      if ($("ed-construcao").hidden || !ed.analise.erros.some(e => e.campo)) throw new Error("Não abriu a pista antiga fora do campo para edição");
      f16.mostrarLista();
    }
    abrir(codigo.slice(0, -1) + (codigo.endsWith("a") ? "b" : "a"));
    const recusa = document.querySelector(".ext-erro").textContent;
    if (!recusa) throw new Error("Aceitou código corrompido");
    const ler = abrir(codigo);
    const gerar = contagem(() => $("ed-salvar").click());
    $("nomes-ok").click();
    const gerado = $("codigo-texto").value;
    if (gerado !== codigo) throw new Error("Gerou outro código ao abrir e salvar");
    $("codigo-fechar").click();
    const testar = contagem(() => $("ed-testar").click());
    if ($("teste-externo").hidden) throw new Error("Não abriu Testar");
    return { estado: { recusa, gerado, pista: window.testeDoEditor.pista }, montagens: { ler, gerar, testar } };
  }, codigoAntigo);
  await page.waitForFunction(() => !!window.testeDoEditor.sim, null, { polling: 20 });
  const detalhes = await page.evaluate(() => {
    const { B, ed, f16 } = window;
    const $ = (id) => document.getElementById(id);
    $("teste-voltar").click();
    // Muda a definição antes da ação, sem avisar a análise. Deve remontar.
    $("ed-nome").value = "Nome novo";
    ed.rascunho.tema = "neon";
    ed.rascunho.blocos.pop();
    const antes = window.f16Montagens;
    $("ed-testar").click();
    const testeMudado = window.f16Montagens - antes, mudada = window.testeDoEditor.pista;
    if (mudada.nome !== "Nome novo" || mudada.tema !== "neon" || mudada.chegada) throw new Error("Usou análise antiga no Testar");
    return { mudada, testeMudado };
  });
  await page.waitForFunction(() => !!window.testeDoEditor.sim, null, { polling: 20 });
  const imas = await page.evaluate(() => {
    const { B, ed, f16 } = window;
    document.getElementById("teste-voltar").click();
    f16.abrirDefinicao({ nome: "Ímã duplo", tema: "classico", blocos: [
      B.blocoNovo("reta", 1, 0, 0, 0), B.blocoNovo("reta", 2, 0, 240, 0),
      B.blocoNovo("reta", 3, -460, 0, 0), B.blocoNovo("reta", 4, -510, 240, 0),
    ] });
    ed.cam.zoom = 0.7;
    const movendo = new Set([1, 2]), guardado = {};
    const ajuste = ed.imaPara(movendo, guardado);
    ed.rascunho.blocos[3].params.giro = 8;
    const falta = ed.imaPara(movendo, guardado);
    if (!ajuste?.ajuste || !falta?.falta) throw new Error("Encaixe duplo não exercitado");
    return [ajuste, falta];
  });
  const extras = await page.evaluate(() => {
    const { B, ed, f16, sintetica } = window;
    f16.abrirDefinicao(sintetica(B, 50, "solta"));
    f16.precisaDesenhar(5000);
    const bandeira = { bloco: 2, x: 10, y: 0 };
    ed.rascunho.checkpoints = [bandeira];
    const marcou = f16.precisaDesenhar(5001), parada = f16.precisaDesenhar(5002);
    ed.rascunho.checkpoints = [{ ...bandeira, x: 20 }];
    const moveu = f16.precisaDesenhar(5003);
    ed.rascunho.checkpoints = [];
    const tirou = f16.precisaDesenhar(5004);
    if (!marcou || parada || !moveu || !tirou) throw new Error("Bandeira deixou de invalidar o quadro");
    [...document.querySelectorAll(".ed-aba")].find((e) => e.textContent === "Pista").click();
    const reta = document.querySelector('.ed-peca-h[data-tipo="reta"]'), r = reta.getBoundingClientRect();
    const evento = (tipo, x, y) => new PointerEvent(tipo, { clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", bubbles: true });
    const antes = window.f16Montagens;
    reta.dispatchEvent(evento("pointerdown", r.x + 5, r.y + 5));
    for (let i = 0; i < 4; i++) window.dispatchEvent(evento("pointermove", 500 + i * 17, 300));
    f16.quadro(6000);
    const arrasto = window.f16Montagens - antes;
    const depois = window.f16Montagens;
    window.dispatchEvent(evento("pointermove", 551, 300));
    f16.quadro(6001);
    const repetiu = window.f16Montagens - depois;
    window.dispatchEvent(evento("pointercancel", 551, 300));
    if (ed.rascunho.blocos.length !== 50) throw new Error("Cancelamento deixou peça na pista");
    return { arrasto, repetiu };
  });
  const porta = await provarPorta(page);
  return { estado: { ...prova.estado, mudada: detalhes.mudada, imas, porta },
    montagens: { ...prova.montagens, testeMudado: detalhes.testeMudado, ...extras } };
}

async function provarPorta(page) {
  const pontos = await page.evaluate(() => {
    const { B, C, ed, f16 } = window;
    if (C.FORMATO_ARITMETICO !== 8) return null;
    const b = B.blocoNovo("funil3d", 1, -300, -200, 0);
    f16.abrirDefinicao({ nome: "Alça de saída", tema: "classico", blocos: [b] });
    f16.marcar(1);
    Object.assign(ed.cam, { x: 400, y: 0, zoom: 0.28 });
    f16.quadro(7000);
    const a = f16.alcasAgora().find(alca => alca.tipo === "porta" && alca.qual === "saida");
    if (!a) throw new Error("Alça laranja de saída ausente");
    const saida = B.conexoesDoBloco({ ...b, params: { ...b.params, saida: 45 } }).saida.p;
    const r = document.getElementById("ed-tela").getBoundingClientRect();
    const naTela = p => f16.paraTela(...p).map((v, i) => v + (i ? r.top : r.left));
    const origem = naTela(a.p);
    if (document.elementFromPoint(...origem)?.id !== "ed-tela") throw new Error(`A alça de saída ficou fora da área interativa: ${origem}`);
    return [origem, naTela(saida.map((v, i) => v - a.desvio[i]))];
  });
  if (!pontos) return null;
  await page.mouse.move(...pontos[0]);
  await page.mouse.down();
  await page.mouse.move(...pontos[1], { steps: 4 });
  await page.mouse.up();
  const b = await page.evaluate(() => window.ed.rascunho.blocos[0]);
  assert.equal(b.params.saida, 45, "A alça laranja deve girar a saída do Funil 3D");
  assert.deepEqual([b.x, b.y], [-300, -200], "A entrada permanece no lugar ao arrastar a saída");
  return b;
}

async function medir(page, args) {
  const ms = await page.evaluate(async ({ nome, n, tipo }) => {
    const { B, C, ed, f16, sintetica } = window;
    const pista = sintetica(B, n, tipo);
    const $ = (id) => document.getElementById(id);
    const medir = (f) => { const t = performance.now(); f(); return performance.now() - t; };
    if (nome === "codigo") return medir(() => C.codificar(pista, "Bancada"));
    if (nome === "montar" || nome === "rapida") return medir(() => B.montarPista(pista, { quantas: 1000, lados: nome === "montar" }));
    if (nome === "ler") {
      const texto = C.codificar(pista, "Bancada");
      f16.mostrarLista();
      document.querySelector(".ext-campo").value = texto;
      const ms = medir(() => document.querySelector(".ext-abrir button").click());
      if ($("ed-construcao").hidden) throw new Error(document.querySelector(".ext-erro").textContent);
      return ms;
    }
    if (nome === "arrasto") pista.blocos.pop();
    if (nome === "ima") {
      pista.blocos[1].x = 0; pista.blocos[1].y = 0;
      pista.blocos[2].x = 510; pista.blocos[2].y = 0;
    }
    f16.abrirDefinicao(pista);
    if (nome === "gerar") {
      const ms = medir(() => $("ed-salvar").click()); // validação até pedir os nomes
      if ($("nomes-externo").hidden) throw new Error("Não abriu Gerar código");
      $("nomes-voltar").click();
      return ms;
    }
    if (nome === "testar") {
      const ms = medir(() => $("ed-testar").click()); // preparação síncrona até iniciar Rapier
      if ($("teste-externo").hidden) throw new Error("Não abriu Testar");
      return ms;
    }
    if (nome === "quadro") {
      ed.rascunho.checkpoints = [1, 2, 3].map((bloco) => ({ bloco, x: 18, y: 0 }));
      f16.precisaDesenhar(2000);
      return medir(() => { for (let i = 0; i < 1000; i++) f16.precisaDesenhar(2001); }) / 1000;
    }
    if (nome === "ima") {
      const movendo = new Set([2]), guardado = {};
      if (!ed.imaPara(movendo, guardado)) throw new Error("Sem encaixe no ensaio do ímã");
      return medir(() => { for (let i = 0; i < 20; i++) ed.imaPara(movendo, guardado); }) / 20;
    }
    const b = [...document.querySelectorAll(".ed-aba")].find((e) => e.textContent === "Pista");
    b.click();
    const r = document.querySelector('.ed-peca-h[data-tipo="reta"]').getBoundingClientRect();
    const e = (t, x, y) => new PointerEvent(t, { clientX: x, clientY: y, button: 0, pointerId: 1, pointerType: "mouse", bubbles: true });
    document.querySelector('.ed-peca-h[data-tipo="reta"]').dispatchEvent(e("pointerdown", r.x + 5, r.y + 5));
    f16.quadro(1000);
    const ms = medir(() => {
      for (let i = 0; i < 4; i++) window.dispatchEvent(e("pointermove", 500 + i * 17, 300));
      f16.quadro(1020);
    });
    if (ed.rascunho.blocos.length !== n) throw new Error("Arrasto não começou");
    window.dispatchEvent(e("pointerup", 551, 300));
    return ms;
  }, args);
  if (args.nome === "testar") {
    await page.waitForFunction(() => !!window.testeDoEditor.sim, null, { polling: 20 });
    await page.evaluate(() => document.getElementById("teste-voltar").click());
  }
  return ms;
}

if (modo === "igualdade") await provarDados();
else if (medirDados) await medirDadosNoNode();
else await provarNavegador();
