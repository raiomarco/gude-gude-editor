import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [modo, ...pastas] = process.argv.slice(2);
assert(["cadencia", "perfil", "pixels", "dados"].includes(modo) && pastas.length, "Uso: editor-setas.mjs <cadencia|perfil|pixels|dados> <raiz> [...]");
const raizes = pastas.map(p => realpathSync(p));
const perfil = modo === "perfil", pixels = modo === "pixels";
const repetir = Number(process.env.SETAS_RODADAS || (perfil ? 1 : 3));
const tipos = (process.env.SETAS_PISTAS || "grande,densa").split(",");
const taxas = (process.env.SETAS_CPU || "1,4").split(",").map(Number);
const estados = process.env.SETAS_LIGADAS === undefined ? [false, true] : [process.env.SETAS_LIGADAS === "1"];
const tempoAmostra = Number(process.env.SETAS_DURACAO || 2400);
const forcarEncontros = perfil && process.env.SETAS_FORCAR_ENCONTROS === "1";
const log = linha => console.log(JSON.stringify(linha));
const percentil = (xs, p) => xs.length ? [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * p) - 1] : null;
const sha = x => createHash("sha256").update(x).digest("hex");
const canonico = valor => JSON.stringify(valor, (k, v) => {
  if (k === "msDosEncontros") return undefined;
  if (v instanceof Set) return { lista: [...v] };
  if (typeof v === "number" && (Object.is(v, -0) || !Number.isFinite(v))) return { numero: Object.is(v, -0) ? "-0" : String(v) };
  if (v && typeof v === "object" && !Array.isArray(v)) return Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]]));
  return v;
});

function sintetica(B, tipo) {
  if (tipo === "grande") {
    const original = B.PISTAS_OFICIAIS.cima4;
    return { ...original, nome: "Maratona (200 peças)", blocos: [...original.blocos.slice(0, 199), original.blocos.at(-1)] };
  }
  const blocos = Array.from({ length: 200 }, (_, i) => {
    const grupo = Math.floor(i / 4), x = (grupo % 10 - 5) * 1800, y = (Math.floor(grupo / 10) - 2) * 1500;
    const j = i % 4;
    return B.blocoNovo(i === 0 ? "comeco" : i === 199 ? "final" : ["reta", "reta", "salao", "roleta"][j],
      i + 1, x + [0, 420, -420, -320][j], y + [0, -260, -20, 60][j], [0, 90, 0, 0][j]);
  });
  return { nome: "Encontros e sobreposições (200 peças)", tema: "classico", blocos };
}

function trocar(fonte, de, para) {
  assert(fonte.includes(de), de);
  return fonte.replace(de, para);
}

if (modo === "dados") {
  await provarDados();
  process.exit(0);
}

function editor(fonte) {
  if (!pixels) {
    fonte = trocar(fonte, "function quadro(agora = performance.now()) {",
      "function quadro(agora = performance.now()) { const inicioMedido = window.amostra ? performance.now() : 0;");
    fonte = trocar(fonte, "  requestAnimationFrame(quadro);\n}\n\n// O CANHÃO",
      "  if (window.amostra) window.amostra.quadros.push([agora, performance.now() - inicioMedido]);\n  requestAnimationFrame(quadro);\n}\n\n// O CANHÃO");
  }
  if (perfil) {
    fonte = trocar(fonte, "function prepararSetas() {", `function prepararSetas() {
      const inicio = performance.now();
      try { prepararSetasMedida(); }
      finally { window.amostra?.setas.push(performance.now() - inicio); }
    }
    function prepararSetasMedida() {`);
    fonte = trocar(fonte, "    if (setas.length) {", "    if (setas.length) { const inicioDasSetas = performance.now();");
    fonte = trocar(fonte, "    }\n    // A caixa do grupo e as alças",
      "      window.amostra?.pinturaSetas.push(performance.now() - inicioDasSetas);\n    }\n    // A caixa do grupo e as alças");
    if (forcarEncontros) fonte = trocar(fonte, "encontros: msDosEncontros < 8", "encontros: true");
  }
  return fonte + `
    window.spike = { abrirDefinicao, areaLivre, paraTela, blocoEm, quadro,
      get setas() { return setas; }, setasDoPulo, get arraste() { return arraste; },
      limite: ms => { msDosEncontros = ms; },
    };
  `;
}

function blocos(fonte) {
  fonte = fonte.replace(/^(export function montarPista\(.*?\) \{)$/m, "$1\n  const inicioDaMontagem = performance.now();");
  fonte = trocar(fonte, "  // Trechos que se cruzam sem estar encaixados (ainda não há pontes)",
    "  const inicioDosCruzados = performance.now();\n  // Trechos que se cruzam sem estar encaixados (ainda não há pontes)");
  return trocar(fonte, "  pista.ladoDasParedes = lados ?",
    "  window.amostra?.montagens.push([pista.msDosEncontros, performance.now() - inicioDosCruzados, inicioDosCruzados - inicioDaMontagem]);\n  pista.ladoDasParedes = lados ?");
}

const tiposMime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const servidor = createServer((req, res) => {
  try {
    const [, i, arquivo] = new URL(req.url, "http://127.0.0.1").pathname.match(/^\/(\d+)\/(.+)$/) || [];
    if (!arquivo || arquivo.includes("..") || !raizes[i]) return res.writeHead(404).end();
    const conteudo = readFileSync(path.join(raizes[i], arquivo));
    res.setHeader("Content-Type", tiposMime[path.extname(arquivo)] || "application/octet-stream");
    res.end(arquivo === "editor.js" ? editor(conteudo.toString()) : perfil && arquivo === "blocos.js" ? blocos(conteudo.toString()) : conteudo);
  } catch (erro) {
    if (erro.code !== "ENOENT") console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(resolve => servidor.listen(0, "127.0.0.1", resolve));
const origem = `http://127.0.0.1:${servidor.address().port}`;
const core = process.env.PLAYWRIGHT_CORE || path.join(homedir(),
  ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const { chromium } = await import(pathToFileURL(core));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    headless: pixels,
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE",
      "--disable-vulkan-surface", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  });
  const { gpu } = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert.equal(gpu.featureStatus["2d_canvas"], "enabled");
  assert.match(renderer, /Vulkan/i);
  assert.doesNotMatch(renderer, /swiftshader|llvmpipe/i);
  log({ modo, forcarEncontros, chromium: browser.version(), renderer, raizes });
  if (pixels) await provarPixels();
  else {
    for (let rodada = 0; rodada < repetir; rodada++) {
      for (const tipo of tipos) for (const taxa of taxas) for (const ligadas of estados) {
        for (const i of raizes.map((_, i) => (i + rodada) % raizes.length)) {
          const cargaAntes = loadavg();
          const { c, pagina, cdp } = await abrir(i);
          try {
            await cdp.send("Emulation.setCPUThrottlingRate", { rate: taxa });
            log({ rodada, versao: i, tipo, taxa, ligadas, cargaAntes, ...await arrastar(pagina, tipo, ligadas), cargaDepois: loadavg() });
          } finally { await c.close(); }
        }
      }
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => servidor.close(resolve));
}

async function abrir(i) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await c.route("**/*", r => r.request().url().startsWith(origem + "/") ? r.continue() : r.abort());
  await c.addInitScript({ content: `${pixels ? "window.requestAnimationFrame = () => 0;" : ""}window.sintetica = ${sintetica};` });
  const pagina = await c.newPage(), cdp = await c.newCDPSession(pagina);
  pagina.on("pageerror", erro => console.error(erro));
  pagina.on("response", r => {
    if (r.status() >= 400 && /\.(?:js|html)$/.test(r.url())) console.error(r.status(), r.url());
  });
  await pagina.goto(`${origem}/${i}/index.html`, { waitUntil: "load" });
  await pagina.waitForFunction(() => !!window.spike, undefined, { polling: 25 });
  await pagina.evaluate(async () => {
    window.B = await import("./blocos.js");
    await document.fonts.ready;
  });
  return { c, pagina, cdp };
}

async function arrastar(pagina, tipo, ligadas) {
  const inicio = await pagina.evaluate(({ tipo, ligadas }) => {
    const ed = window.editorDeCima, { spike, B } = window;
    document.querySelector("#ed-setas").checked = ligadas;
    spike.abrirDefinicao(sintetica(B, tipo));
    document.querySelector("#ed-atalhos").hidden = true;
    const r = document.querySelector("#ed-tela").getBoundingClientRect(), area = spike.areaLivre();
    const { pista, cruzados } = ed.analise;
    for (const b of pista.blocos) {
      const { x1, y1, x2, y2 } = b.caixa, wx = (x1 + x2) / 2, wy = (y1 + y2) / 2;
      const [sx, sy] = spike.paraTela(wx, wy);
      if (sx > area.x1 + 130 && sx < area.x2 - 130 && sy > area.y1 + 80 && sy < area.y2 - 80 && spike.blocoEm(wx, wy) === b.id) {
        return { id: b.id, x: r.x + sx, y: r.y + sy, posicao: ed.rascunho.blocos.find(p => p.id === b.id).x,
          blocos: pista.blocos.length, pisos: pista.pisos.length, paredes: pista.paredes.length, cruzados: cruzados.size,
          tiradas: pista.paredesTiradas.length, msEncontrosInicial: pista.msDosEncontros, zoom: ed.cam.zoom };
      }
    }
    throw new Error("Nenhuma peça acessível por clique");
  }, { tipo, ligadas });
  const { id, x, y, posicao } = inicio;
  await pagina.mouse.move(x, y);
  await pagina.keyboard.down("Shift");
  await pagina.mouse.down();
  const amostras = await pagina.evaluate(async ({ id, x, y, posicao, perfil, tempoAmostra }) => {
    const tela = document.querySelector("#ed-tela");
    let eventos = 0, ponteiro = 0;
    const intervalo = setInterval(() => {
      const k = eventos++, t = perfil ? performance.now() : 0;
      tela.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, pointerType: "mouse", buttons: 1, shiftKey: true, bubbles: true,
        clientX: x + Math.round(120 * Math.sin(k / 20)), clientY: y + Math.round(70 * Math.cos(k / 20)) }));
      if (perfil && window.amostra) ponteiro += performance.now() - t;
    }, 16);
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      if (spike.arraste?.tipo !== "mover") throw new Error("O gesto não arrastou uma peça");
      eventos = 0;
      window.amostra = { quadros: [], montagens: [], setas: [], pinturaSetas: [] };
      const t = performance.now();
      await new Promise(resolve => setTimeout(resolve, tempoAmostra));
      const mudou = editorDeCima.rascunho.blocos.find(p => p.id === id).x !== posicao;
      return { ...amostra, ms: performance.now() - t, eventos, ponteiro, mudou };
    } finally { clearInterval(intervalo); window.amostra = null; }
  }, { id, x, y, posicao, perfil, tempoAmostra });
  await pagina.mouse.up();
  await pagina.keyboard.up("Shift");
  const { quadros, ms, eventos, mudou } = amostras;
  assert(mudou && quadros.length > 1 && eventos > 1, JSON.stringify(inicio));
  const intervalos = quadros.slice(1).map(([t], i) => t - quadros[i][0]);
  const resultado = { inicio, fps: quadros.length * 1000 / ms, p95: percentil(intervalos, .95), quadros: quadros.length, eventos,
    jsP95: percentil(quadros.map(([, t]) => t), .95), ms };
  if (perfil) {
    const soma = xs => xs.reduce((a, b) => a + b, 0);
    const { montagens, setas, pinturaSetas, ponteiro } = amostras;
    const encontros = montagens.map(([e]) => e), cruzados = montagens.map(([, c]) => c);
    const outrasMontagens = montagens.map(([e, , total]) => total - e);
    const partes = [soma(setas), soma(pinturaSetas), soma(encontros), soma(cruzados)];
    const total = soma(quadros.map(([, t]) => t)) + ponteiro;
    Object.assign(resultado, { montagens: montagens.length, encontrosExecutados: encontros.filter(x => x > 0).length,
      restoPorQuadro: { montagemSemChecagens: soma(outrasMontagens) / quadros.length, ponteiro: ponteiro / quadros.length,
        desenhoEOutros: (total - soma(partes) - soma(outrasMontagens) - ponteiro) / quadros.length },
      msPorQuadro: Object.fromEntries(["prepararSetas", "pintarSetas", "encontros", "sobreposicoes", "resto"].map((nome, i) =>
        [nome, [...partes, total - soma(partes)][i] / quadros.length])) });
  }
  return resultado;
}

async function provarDados() {
  const versoes = await Promise.all(raizes.map(async raiz => ({
    B: await import(pathToFileURL(path.join(raiz, "blocos.js"))),
    C: await import(pathToFileURL(path.join(raiz, "codigo.js"))),
  })));
  const { B } = versoes[0];
  const base = sintetica(B, "densa");
  const mover = (pista, alterar) => {
    const nova = structuredClone(pista);
    alterar(nova.blocos);
    return nova;
  };
  const casos = [
    ["densa", base],
    ["densa/mover", mover(base, bs => { bs[3].x += 470; bs[3].params.giro = 35; })],
    ["densa/retirar", mover(base, bs => bs.splice(5, 1))],
    ["densa/reordenar", mover(base, bs => bs.reverse())],
    ["densa/encaixe-largo", mover(base, bs => {
      bs[4].params.corredor = 240;
      B.encaixar(bs[5], "entrada", 0, B.conexoesDoBloco(bs[4]).saida);
    })],
    ["grande", sintetica(B, "grande")],
    ["oficial", B.PISTAS_OFICIAIS.cima1],
    ["pecas-v25", JSON.parse(readFileSync(new URL("./pistas-teste/pecas-v25.json", import.meta.url)))],
  ];
  const caches = versoes.map(() => ({}));
  let codigos = 0;
  for (const [nome, pista] of casos) {
    const montagens = [];
    for (const opcoes of [{}, { lados: false }, { lados: false, encontros: false }]) {
      const textos = versoes.map(({ B }, i) => canonico(B.montarPista(pista, { ...opcoes, cacheCruzados: caches[i] })));
      for (const atual of textos.slice(1)) assert(atual === textos[0], `${nome} / ${JSON.stringify(opcoes)}`);
      montagens.push(sha(textos[0]));
    }
    const textos = versoes.map(({ C }) => {
      assert.equal(C.FORMATO_ARITMETICO, 8);
      try { return C.codificar(pista, "Bancada", { so: "aritmetico" }); }
      catch (erro) { return { nome: erro.name, mensagem: erro.message }; }
    });
    for (const atual of textos.slice(1)) assert.deepEqual(atual, textos[0], nome);
    const codigo = typeof textos[0] === "string" ? sha(textos[0]) : textos[0];
    if (typeof textos[0] === "string") codigos++;
    log({ nome, montagens, codigo });
  }
  assert(codigos >= 2, "O formato 8 precisa produzir códigos reais, além de comparar erros");
}

async function provarPixels() {
  let referencia;
  if (process.env.SETAS_PNG) mkdirSync(process.env.SETAS_PNG, { recursive: true });
  for (const i of raizes.keys()) {
    const { c, pagina, cdp } = await abrir(i);
    const provas = [];
    async function captura(nome, tempo, limite) {
      const estado = await pagina.evaluate(({ tempo, limite }) => {
        if (limite !== null) spike.limite(limite);
        spike.quadro(tempo);
        const a = editorDeCima.analise;
        return { ligacoes: a.ligacoes, cruzados: [...a.cruzados], avisos: a.avisos,
          tiradas: a.pista.paredesTiradas, paredes: a.pista.paredes, pecas: editorDeCima.rascunho.blocos,
          setas: [1, 2, 8, 32].map(spike.setasDoPulo) };
      }, { tempo, limite: limite ?? null }).then(canonico);
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
      const png = Buffer.from(data, "base64");
      if (process.env.SETAS_PNG) writeFileSync(path.join(process.env.SETAS_PNG, `${i}-${nome}.png`), png);
      provas.push({ nome, png: sha(png), estado: sha(estado) });
    }
    try {
      const pontos = await pagina.evaluate(() => {
        const { B, spike, editorDeCima: ed } = window;
        spike.abrirDefinicao({ nome: "Encaixe", tema: "classico", blocos: [
          B.blocoNovo("comeco", 1, -950, 300, 0), B.blocoNovo("reta", 2, -450, 0, 0),
          B.blocoNovo("reta", 3, 150, -240, 90), B.blocoNovo("final", 4, 520, 300, 0),
        ] });
        Object.assign(ed.cam, { x: 60, y: 0, zoom: .7 });
        document.querySelector("#ed-atalhos").hidden = true;
        [...document.querySelectorAll(".ed-aba")].find(e => e.textContent === "Pista").click();
        document.querySelector("#ed-setas").click();
        const r = document.querySelector("#ed-tela").getBoundingClientRect();
        const c = B.geometriaDoBloco("reta", {}).caixa;
        const m = B.transformacao(B.blocoNovo("reta", 0, -50, 0, B.GIRO_PADRAO))
          .ponto([(c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2]);
        if (!spike.setas.length) throw new Error("Setas ligadas, mas sem amostras");
        return [[100, -220], m].map(p => spike.paraTela(...p).map((v, i) => Math.round(v + (i ? r.top : r.left))));
      });
      await captura("inicial", 500);
      const cartao = await pagina.locator('.ed-peca-h[data-tipo="reta"]').boundingBox();
      await pagina.mouse.move(cartao.x + cartao.width / 2, cartao.y + cartao.height / 2);
      await pagina.mouse.down();
      await pagina.mouse.move(...pontos[0]);
      await captura("arrasto-biblioteca", 800, 0);
      await pagina.mouse.move(...pontos[1]);
      await captura("encaixe", 1100, 0);
      assert(await pagina.evaluate(() => editorDeCima.analise.ligacoes.some(([a, b]) => a === 2 && b === 5) &&
        editorDeCima.analise.pista.paredesTiradas.length > 0), "O ímã e a abertura precisam acontecer");
      await pagina.mouse.up();
      await pagina.locator("#ed-situacao").click();
      await captura("avisos", 1400);
      assert(await pagina.evaluate(() => editorDeCima.analise.avisos.length), "A lista precisa conter avisos");

      const origemDaPeca = await pagina.evaluate(() => {
        const { B, spike, editorDeCima: ed } = window;
        spike.abrirDefinicao(sintetica(B, "densa"));
        document.querySelector("#ed-atalhos").hidden = true;
        const b = ed.analise.pista.blocos[23];
        const wx = (b.caixa.x1 + b.caixa.x2) / 2, wy = (b.caixa.y1 + b.caixa.y2) / 2;
        Object.assign(ed.cam, { x: wx, y: wy, zoom: .36 });
        const r = document.querySelector("#ed-tela").getBoundingClientRect();
        const [sx, sy] = spike.paraTela(wx, wy);
        if (spike.blocoEm(wx, wy) !== b.id || !spike.setas.length) throw new Error("Peça sobreposta fora do ponto de teste");
        return [r.x + sx, r.y + sy];
      });
      await captura("densa-inicial", 1700);
      const [x, y] = origemDaPeca;
      await pagina.mouse.move(x, y);
      await pagina.keyboard.down("Shift");
      await pagina.mouse.down();
      await pagina.mouse.move(x + 70, y - 37);
      await captura("densa-arrasto-sem-abertura", 1950);
      assert(await pagina.evaluate(() => editorDeCima.analise.pista.paredesTiradas.length === 0),
        "A pista densa precisa exercitar o limite adaptativo de abertura durante o arrasto");
      await pagina.mouse.move(x + 78, y - 41);
      await captura("densa-arrasto-com-abertura", 2200, 0);
      await pagina.mouse.up();
      await pagina.keyboard.up("Shift");
      await captura("densa-soltar", 2450);
      await pagina.locator("#ed-setas").evaluate(e => e.click());
      await captura("densa-setas-desligadas", 2700);
      await pagina.locator("#ed-setas").evaluate(e => e.click());
      await captura("densa-setas-religadas", 2950);
    } finally {
      await c.close();
    }
    log({ versao: i, provas });
    if (referencia) assert.deepEqual(provas, referencia, `PNG e estado da versão ${i}`);
    else referencia = provas;
  }
}
