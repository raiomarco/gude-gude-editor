import { gestosEditor } from "./gestos.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentar } from "./3d/instrumentar.mjs";
import { relogio } from "./3d/pagina.mjs";

const [modo, perfil, candidata, filtro = ".*"] = process.argv.slice(2);
assert(["pixels", "ganho"].includes(modo) && ["a", "b", "c"].includes(perfil) && candidata);
const pixels = modo === "pixels", gpu = perfil === "a";
const amostras = Number(process.env.F82_QUADROS ?? 72);
assert(Number.isInteger(amostras) && amostras >= 24 && amostras % 24 === 0);
const base = process.env.F81_BASE ?? (pixels ? "a174470" : "0e88584");
const referenciaOriginal = base === "a174470";
const pasta = dirname(fileURLToPath(import.meta.url));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const tipos = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png",
};
const cache = new Map();
const servidor = createServer((req, res) => {
  const [, lado, ...segmentos] = new URL(req.url, "http://localhost").pathname.split("/");
  const arquivo = segmentos.join("/") || "index.html";
  const ref = lado === "candidata" ? candidata : lado === "base" || lado === "aa" ? base : null;
  if (!ref) return res.writeHead(404).end();
  const chave = ref + ":" + arquivo;
  try {
    if (!cache.has(chave)) {
      let fonte = ref === "WORKTREE" ? readFileSync(arquivo) :
        execFileSync("git", ["show", chave], { maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
      if (extname(arquivo) === ".js") {
        fonte = instrumentar(arquivo, fonte.toString(), pixels ? "prova" : modo);

        if (arquivo === "blocos.js" && pixels) {
          const alvo = "pista.msDosEncontros = encontros ? performance.now() - t0 : 0;";
          assert(fonte.includes(alvo));
          fonte = fonte.replace(alvo, "pista.msDosEncontros = encontros ? (window.r5Custo ?? 0) : 0;");
        }
        if (arquivo === "editor.js") fonte += `
window.f81Editor = { abrirDefinicao };
window.f82Editor = {
  areaLivre, centroDaArea, paraTela, blocoEm, arraste: () => arraste,
  limparSelecao: () => { marcados.clear(); mostrarPainel(); },
};
`;

      }
      cache.set(chave, fonte);
    }
    res.setHeader("Content-Type", tipos[extname(arquivo)] ?? "application/octet-stream").end(cache.get(chave));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(resolve => servidor.listen(0, "127.0.0.1", resolve));
const origem = "http://127.0.0.1:" + servidor.address().port;
const flags = gpu
  ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
const emitir = dado => console.log(JSON.stringify({ modo, perfil, ...dado }));

async function abrirPista() {
  await document.fonts.ready;
  const B = await import("./blocos.js");
  const tipos = ["curva", "turbo", "roleta", "bumper", "caixa", "funil3d", "canhao", "bifurcacao", "portal", "portal_saida"];
  const canais = { portal: 0, portal_saida: 0 };
  const blocos = Array.from({ length: 200 }, (_, i) => {
    const tipo = i === 0 ? "comeco" : i === 199 ? "final" :
      i % 3 === 0 && i > 25 ? tipos[Math.floor(i / 3) % tipos.length] : "reta";
    const x = (i % 14 - 7) * 2150 + 1000, y = (Math.floor(i / 14) - 7) * 2050;
    const bloco = B.blocoNovo(B.BLOCOS[tipo] ? tipo : "reta", i + 1, x, y, (i % 8) * 45);
    if (tipo in canais) bloco.params.canal = ++canais[tipo];
    return bloco;
  });
  const pares = Math.min(canais.portal, canais.portal_saida);
  for (const [i, bloco] of blocos.entries()) {
    if (bloco.tipo in canais && bloco.params.canal > pares) {
      blocos[i] = B.blocoNovo("reta", bloco.id, bloco.x, bloco.y, bloco.params.giro);
    }
  }
  window.f81Editor.abrirDefinicao({ nome: "Grande 200 mista", autor: "Bancada", tema: "classico", blocos });
}

async function provar({ custo, worker, gestos }) {
  const $ = id => document.getElementById(id);
  const teste = window.testeDoEditor, f69 = window.f69;
  const tela = $("teste-tela"), ed = $("ed-tela");
  const copia = new OffscreenCanvas(1, 1);
  const ctx = copia.getContext("2d", { willReadFrequently: true });
  const quadros = gestos;
  const esperar = async condicao => {
    const limite = Date.now() + 60000;
    while (!condicao()) {
      if (teste.erro || Date.now() > limite) throw Error($("teste-situacao").textContent || "A espera expirou");
      await new Promise(ok => setTimeout(ok, 4));
    }
  };
  const quadro = async (fase, canvas = tela, dt = 17) => {
    await window.f69Quadro(dt);
    if (teste.erro || (fase !== "testar-carregando-simples" && teste.sim && teste.modo !== "3d")) throw Error("Falha no Testar 3D");
    if (copia.width !== canvas.width || copia.height !== canvas.height) {
      copia.width = canvas.width; copia.height = canvas.height;
    }
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(canvas, 0, 0);
    const bytes = ctx.getImageData(0, 0, copia.width, copia.height).data;
    const passos = teste.sim?.passos ?? null;
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
    quadros.push({ fase, hash, w: copia.width, h: copia.height, passos });
  };
  f69.gastoDosLadrilhos = custo;

  $("teste-quantas").value = 1000;
  $("ed-testar").click();
  if ($("teste-externo").hidden) throw Error("O botão Testar não abriu a pista");

  await quadro("testar-carregando-simples");
  await esperar(() => teste.sim && !$("teste-largar").disabled);
  if (!!teste.motor !== worker || teste.def.blocos.length !== 200 || teste.sim.bolinhas.length !== 1000) {
    throw Error(JSON.stringify({ worker: !!teste.motor, esperado: worker, blocos: teste.def.blocos.length, n: teste.sim.bolinhas.length }));
  }
  teste.aceitouLento = true;
  document.querySelector('[data-modo="3d"]').click();
  await quadro("testar-primeiro-3d");
  for (let i = 0; i < 60; i++) {
    await quadro("abertura-3d");
    if (!teste.desenho) throw Error("A abertura não pintou o 3D");
  }
  $("teste-largar").click();
  await esperar(() => teste.sim.largou);
  for (let i = 0; i < 12; i++) {
    const alvo = teste.sim.bolinhas.find(b => b.viva) ?? teste.sim.bolinhas[0];
    Object.assign(teste.cam, { x: alvo.x, y: alvo.y, zoom: 0.45 });
    await quadro("seguindo");
  }
  const { x1, x2, y1, y2 } = teste.pista.caixa;
  const bordas = [[x1 + 900, y1 + 900], [x2 - 900, y1 + 900], [x2 - 900, y2 - 900], [x1 + 900, y2 - 900]];
  const cx = innerWidth / 2, cy = innerHeight / 2;
  // A captura de ponteiro exige um evento nativo; os handlers recebem
  // os mesmos deslocamentos da fita nas duas revisões.
  tela.setPointerCapture = () => {};
  const mover = (tipo, clientX, clientY) => tela.dispatchEvent(new PointerEvent(tipo, {
    pointerId: 1, pointerType: "mouse", clientX, clientY,
  }));
  for (const [x, y] of bordas) {
    teste.cam.zoom = 0.28;
    const mx = cx + (teste.cam.x - x) * teste.cam.zoom, my = cy + (teste.cam.y - y) * teste.cam.zoom;
    mover("pointerdown", cx, cy);
    mover("pointermove", mx, my);
    mover("pointerup", mx, my);
    await quadro("borda");
    for (let i = 0; i < 3; i++) {
      tela.dispatchEvent(new WheelEvent("wheel", { cancelable: true, deltaY: -100, clientX: innerWidth / 2, clientY: innerHeight / 2 }));
      await quadro("zoom");
    }
  }
  const sim = teste.sim;
  $("teste-recomecar").click();
  await esperar(() => teste.sim && teste.sim !== sim && !$("teste-largar").disabled);
  if (teste.sim.largou || !!teste.motor !== worker) throw Error("Recomeçar não repôs a simulação");
  for (let i = 0; i < 3; i++) await quadro("recomecar");
  $("teste-voltar").click();
  if (!$("teste-externo").hidden || $("editor").hidden) throw Error("O botão Editor não voltou ao editor");
  await quadro("voltar", ed);
  return quadros;
}

async function tomada(navegador, lado, caso) {
  if (referenciaOriginal && lado !== "candidata") caso = { ...caso, worker: false };
  const context = await navegador.newContext({ viewport: { width: caso.w, height: caso.h }, deviceScaleFactor: caso.dpr });
  const pagina = await context.newPage();
  const erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await context.addInitScript(relogio, pixels);
    await pagina.goto(origem + "/" + lado + "/index.html" + (caso.worker ? "?worker=1" : ""));
    await pagina.waitForFunction(() => window.f81Editor && window.f69, undefined, { polling: 20, timeout: 15000 });
    await pagina.evaluate(abrirPista);
    if (!pixels) {
      await pagina.evaluate(() => new Promise(requestAnimationFrame));
      await pagina.waitForTimeout(250);
      await pagina.evaluate(() => new Promise(requestAnimationFrame));
      const CDP = await context.newCDPSession(pagina);
      await CDP.send("Emulation.setCPUThrottlingRate", { rate: perfil === "c" ? 6 : 4 });
    }

    const gestos = await pagina.evaluate(gestosEditor, { pixel: pixels, acao: caso.acao, custo: caso.custo, amostras });
    const resultado = pixels && process.env.F82_SO_GESTOS !== "1"
      ? await pagina.evaluate(provar, { ...caso, gestos })
      : gestos;
    assert.deepEqual(erros, []);
    return resultado;
  } finally {
    await context.close();
  }
}

let navegador;
try {
  navegador = await chromium.launch({ executablePath: join(pasta, "f79/chromium.sh"), headless: false,
    args: [...flags, "--ozone-platform=x11", "--window-size=2048,1160"] });
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu: info } = await cdp.send("SystemInfo.getInfo");
  const renderer = info.auxAttributes.glRenderer;
  const canvas = info.featureStatus["2d_canvas"], raster = info.featureStatus.rasterization;
  assert.match(renderer, gpu ? /NVIDIA/i : /SwiftShader/i);
  assert.equal(canvas, gpu ? "enabled" : "disabled_software");
  assert.equal(raster, canvas);
  const escopo = process.env.F79_SCOPE + ".scope";
  const memory = execFileSync("systemctl", ["--user", "show", escopo, "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(memory, "4294967296");
  emitir({ tipo: "ambiente", renderer, canvas, raster, memory, chromium: navegador.version(), base, candidata });
  const tamanhos = pixels ? [[1280, 720], [911, 697]] : [[1280, 720]];
  for (const [w, h] of tamanhos) for (const dpr of pixels ? [1, 2] : [1]) for (const worker of pixels ? [false, true] : [false]) {
    for (const custo of pixels ? [2, 9] : [null]) for (const acao of pixels ? ["fluxo"] : ["arrasto", "zoom"]) {
      const nome = (pixels ? "" : acao + "-") + w + "x" + h + "-dpr" + dpr + "-w" + Number(worker) + "-" + custo;
      if (!new RegExp(filtro).test(nome)) continue;
      const caso = { nome, w, h, dpr, worker, custo, acao };
      try {
        if (pixels) {
          const controles = [await tomada(navegador, "base", caso), await tomada(navegador, "aa", caso)];
          const candidato = await tomada(navegador, "candidata", caso);
          if (controles.some(q => q.some((quadro, i) => quadro.hash !== candidato[i]?.hash))) {
            for (let i = 0; i < 3; i++) controles.push(await tomada(navegador, "base", caso));
          }
          assert(controles.every(q => q.length === candidato.length));
          const instaveis = [], diffs = [];
          for (const [i, quadro] of candidato.entries()) {
            const variantes = new Set(controles.map(q => JSON.stringify(q[i])));
            if (variantes.size > 1) instaveis.push(i);
            if (!variantes.has(JSON.stringify(quadro))) diffs.push(i);
          }
          if (instaveis.some(i => candidato[i].fase !== "testar-carregando-simples") || diffs.length) process.exitCode = 1;
          emitir({ tipo: "imagem", caso, total: candidato.length, instaveis, diffs, controles, candidato });
        } else {
          const pares = Number(process.env.F81_PARES ?? 3);
          for (let par = 0; par < pares; par++) {
            const lados = par % 2 ? ["aa", "candidata", "base"] : ["base", "candidata", "aa"];
            for (const lado of lados) emitir({ tipo: "tempo", caso, par, lado, carga: loadavg()[0], ...await tomada(navegador, lado, caso) });
          }
        }
      } catch (erro) {
        process.exitCode = 1;
        emitir({ tipo: "erro", caso, erro: erro.stack });
      }
    }
  }
} finally {
  await navegador?.close();
  await new Promise(ok => servidor.close(ok));
}
