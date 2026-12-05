import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdir, open, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: op } = parseArgs({ options: {
  lado: { type: "string" },
  sonda: { type: "boolean" },
  oclusao: { type: "boolean" },
  testar: { type: "boolean" },
  pareado: { type: "boolean" },
  parearRecorte: { type: "boolean" },
  trace: { type: "boolean" },
  janela: { type: "boolean" },
  semFoto: { type: "boolean" },
  variante: { type: "string" },
  passos: { type: "string", default: "90" },
  gpuQuadros: { type: "string", default: "25" },
  saida: { type: "string" },
  quadros: { type: "string", default: "60" },
  aquecer: { type: "string", default: "35" },
  repeticoes: { type: "string", default: "1" },
  dpr: { type: "string", default: "1,2" },
  pistas: { type: "string", default: "cima4,cima1" },
  bolinhas: { type: "string", default: "1000,5000" },
  modos: { type: "string", default: "simples,3d" },
  cameras: { type: "string", default: "toda,perto" },
} });
assert(["2d", "v27", "gl6", "gl"].includes(op.lado) && op.saida, "Informe --lado 2d|v27|gl6|gl e --saida");
const pasta = fileURLToPath(new URL(".", import.meta.url));
const raiz = fileURLToPath(new URL("../..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const revisao = { "2d": "40fba21", v27: "0741412", gl6: "4394849" }[op.lado];
const webglAtivo = op.lado.startsWith("gl");
const fonteBase = nome => execFileSync("git", ["show", revisao + ":" + nome], { cwd: raiz, maxBuffer: 8e6 });
function trocar(fonte, de, para) {
  assert(fonte.includes(de), "Marco de instrumentação ausente: " + de);
  return fonte.replace(de, para);
}
const inicio = "const inicioDasBolinhas = performance.now();\n  ";
const fim = "globalThis.medirBolinhasDoSpike?.(performance.now() - inicioDasBolinhas);\n  ";
const variantes = new Set(["frente-1x", "sem-instancias", "compor-2d"]);
assert(!op.variante || op.lado === "gl6" && variantes.has(op.variante), "Variante desconhecida ou fora do lado gl6");
assert(!op.parearRecorte || op.lado === "gl" && !op.pareado, "Use --lado gl com --parearRecorte");
function instrumentar(nome, fonte) {
  if (nome === "desenho.js") {
    fonte = trocar(fonte, "for (const b of sim.bolinhas) {\n    if (!b.viva) continue;\n    const x = b.ax", inicio + "$&");
    fonte = trocar(fonte, "// (o topo das paredes e das pedras", fim + "$&");
    if (op.oclusao && webglAtivo) {
      fonte = trocar(fonte, "ctx = camada.primeiroPlano;", "if (!globalThis.provarSemPrimeiroPlano) $&");
    }
    if (op.parearRecorte) {
      fonte = trocar(fonte, "camada.iniciar(cam, z, true, true);",
        "camada.iniciar(cam, z, true, globalThis.provarComRecorte);");
    }
    if (op.variante === "frente-1x") {
      fonte = trocar(fonte, "ctx.setTransform(transformacao);", "ctx.setTransform(transformacao.preMultiplySelf(new DOMMatrix().scaleSelf(1 / dpr)));");
    }
    if (op.variante === "compor-2d") {
      fonte = trocar(fonte, "ctx = camada.primeiroPlano;", 'ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(camada.canvas, 0, 0);');
    }
  }
  if (nome === "externo.js") {
    fonte = trocar(fonte, "const voando = [], pulando = [], porCor = new Map();", inicio + "$&");
    fonte = trocar(fonte, "\n}\n\n// ---------- Começar ----------", "\n  " + fim.trimEnd() + "$&");
    fonte += "\nexport { aoTestar, desenharSimples, verPistaToda };\n";
    if (op.pareado) fonte += `
      export function alternarBolinhasDoSpike(ativo) {
        usarWebGL = ativo;
        camadaBolinhas?.ocultar();
      }
    `;
    if (!webglAtivo) fonte += `
      export function desenharVistaDoTeste(sim, fracao, dpr, agora) {
        if (teste.modo === "3d") desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);
        else desenharSimples(sim, fracao, dpr, agora);
      }
    `;
  }
  if (nome === "bolinhas-webgl.js") {
    fonte = trocar(fonte, "gl.bufferSubData(gl.ARRAY_BUFFER", "const fecharSonda = globalThis.sondarGpuDasBolinhas?.(gl);\n      $&");
    fonte = trocar(fonte, "gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, usados / CAMPOS);", "$&\n      fecharSonda?.();");
    if (op.variante === "frente-1x") {
      fonte = trocar(fonte, "canvas.width = frente.width = w;\n        canvas.height = frente.height = h;", `
        const fator = Math.min(2, devicePixelRatio);
        canvas.width = w;
        canvas.height = h;
        frente.width = Math.round(w / fator);
        frente.height = Math.round(h / fator);`);
    }
    if (op.variante === "compor-2d") {
      fonte = trocar(fonte, "canvas.hidden = false;", "canvas.hidden = true;");
      fonte = trocar(fonte, "frente.hidden = !usarFrente;", "frente.hidden = true;");
    }
    if (op.variante === "sem-instancias") fonte = trocar(fonte, "if (!usados) return;", "return;");
  }
  return fonte;
}

const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", woff2: "font/woff2", json: "application/json" };
const fontes = new Map();
const servidor = createServer(async (req, res) => {
  const nome = new URL(req.url, "http://127.0.0.1").pathname.slice(1);
  if (!/^[\w./-]+$/.test(nome) || nome.split("/").includes("..")) return res.writeHead(404).end();
  try {
    if (!fontes.has(nome)) {
      const fonte = nome === "pagina.mjs" ? await readFile(join(pasta, nome))
        : revisao && !nome.startsWith("bancada/") ? fonteBase(nome) : await readFile(join(raiz, nome));
      fontes.set(nome, instrumentar(nome, fonte.toString()));
      if (nome.endsWith(".woff2")) fontes.set(nome, fonte);
    }
    res.writeHead(200, { "Content-Type": tipos[nome.split(".").at(-1)] || "application/octet-stream" }).end(fontes.get(nome));
  } catch (e) { res.writeHead(404).end(); console.error(nome, e.message); }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const url = "http://127.0.0.1:" + servidor.address().port;
const emitir = r => console.log(JSON.stringify(r));
await mkdir(op.saida, { recursive: true });
let browser;
try {
  browser = await chromium.launch({
    headless: !op.janela,
    executablePath: join(pasta, "chromium.sh"),
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface",
      ...(op.janela ? ["--ozone-platform=x11", "--window-size=2600,1550"] : [])],
  });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  emitir({ renderer, chromium: browser.version(), node: process.version, gpu: gpu.featureStatus });
  assert(gpu.featureStatus.webgl === "enabled" && gpu.featureStatus["2d_canvas"] === "enabled"
    && renderer.includes("Vulkan") && !/SwiftShader|llvmpipe/i.test(renderer), JSON.stringify(gpu.featureStatus));
  const sonda = await browser.newPage();
  const webgl = await sonda.evaluate(() => {
    const tela = document.createElement("canvas");
    let erro;
    tela.addEventListener("webglcontextcreationerror", e => { erro = e.statusMessage; });
    const gl = tela.getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return { erro, versao: gl?.getParameter(gl.VERSION), gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      timer: !!gl?.getExtension("EXT_disjoint_timer_query_webgl2"), atributos: gl?.getContextAttributes() };
  });
  await sonda.close();
  emitir({ webgl });
  assert(webgl.versao && webgl.gpu?.includes("Vulkan") && !/SwiftShader|llvmpipe/i.test(webgl.gpu), JSON.stringify(webgl));
  const abrir = async dpr => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
    p.on("pageerror", e => console.error(e));
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await p.goto(url + "/index.html?bolinhas=" + (webglAtivo ? "gl" : "2d") + "&spike5000=1");
    await p.evaluate(async () => { window.bancada = await import("/pagina.mjs"); });
    return p;
  };
  const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
  async function gravarTrace(p, nome) {
    const fim = new Promise(resolve => cdp.once("Tracing.tracingComplete", resolve));
    await cdp.send("Tracing.start", {
      transferMode: "ReturnAsStream",
      traceConfig: {
        includedCategories: [
          "blink.user_timing", "devtools.timeline", "toplevel", "cc", "viz", "gpu", "skia",
          "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame",
          "disabled-by-default-gpu.service", "disabled-by-default-gpu.device",
        ],
      },
    });
    await chamar(p, "medir", 12, 0, true);
    await cdp.send("Tracing.end");
    const { stream, dataLossOccurred } = await fim;
    assert(!dataLossOccurred, "O buffer do trace perdeu eventos");
    const arquivo = await open(join(op.saida, nome + ".trace.json"), "w");
    try {
      for (;;) {
        const { data, base64Encoded, eof } = await cdp.send("IO.read", { handle: stream });
        await arquivo.write(base64Encoded ? Buffer.from(data, "base64") : data);
        if (eof) break;
      }
    } finally {
      await arquivo.close();
      await cdp.send("IO.close", { handle: stream });
    }
  }
  if (op.testar) {
    assert(op.lado === "gl", "Use --lado gl com --testar");
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await p.goto(url + "/index.html?bolinhas=gl&spike5000=1");
    const pistas = op.pistas.split(",");
    for (const pista of pistas) {
      await p.evaluate(async pista => {
        const { PISTAS_OFICIAIS } = await import("/blocos.js");
        const { aoTestar } = await import("/externo.js");
        document.getElementById("teste-quantas").value = 5000;
        const erro = aoTestar(PISTAS_OFICIAIS[pista], null);
        if (erro) throw new Error(erro);
      }, pista);
      await p.waitForFunction(() => testeDoEditor.sim?.bolinhas.length === 5000 && !testeDoEditor.erro);
      await p.locator('[data-modo="3d"]').click();
      await p.locator("#teste-largar").click();
      await p.waitForFunction(() => testeDoEditor.sim.passos >= 30 || testeDoEditor.pausouSozinho);
      const pausaAutomatica = await p.evaluate(() => !!testeDoEditor.pausouSozinho);
      if (pausaAutomatica) await p.getByRole("button", { name: "Continuar devagar" }).click();
      await p.waitForFunction(() => {
        const camada = document.getElementById("teste-bolinhas-webgl");
        return testeDoEditor.sim.passos >= 30 && testeDoEditor.modo === "3d" &&
          !testeDoEditor.erro && camada?.width > 0 && camada.width <= 2560 && !camada.hidden;
      });
      const resultado = await p.evaluate(() => ({
        passos: testeDoEditor.sim.passos, bolinhas: testeDoEditor.sim.bolinhas.length,
        faltaram: testeDoEditor.sim.faltaram,
        atributos: document.getElementById("teste-bolinhas-webgl").getContext("webgl2").getContextAttributes(),
      }));
      emitir({ Testar: pista, ...resultado, pausaAutomatica });
      if (pista === pistas.at(-1)) {
        await p.setViewportSize({ width: 960, height: 540 });
        await p.locator("#teste-centralizar").click();
        await p.waitForFunction(() => {
          const base = document.getElementById("teste-tela");
          const camada = document.getElementById("teste-bolinhas-webgl");
          const frente = document.getElementById("teste-bolinhas-frente");
          return base.width === 1920 && frente.width === base.width && frente.height === base.height &&
            !camada.hidden && camada.width > 0 && camada.width < base.width && camada.height < base.height;
        });
        emitir({ redimensionou: await p.locator("#teste-bolinhas-webgl").evaluate(t => [t.width, t.height]) });
        await p.evaluate(() => {
          const gl = document.getElementById("teste-bolinhas-webgl").getContext("webgl2");
          gl.getExtension("WEBGL_lose_context").loseContext();
        });
        await p.waitForFunction(() => document.getElementById("teste-bolinhas-webgl").hidden &&
          !testeDoEditor.erro && testeDoEditor.modo === "3d");
        emitir({ fallback: "Canvas 2D em modo 3d após perda de contexto WebGL2" });
      }
      await p.locator("#teste-voltar").click();
    }
    await p.reload();
    assert.equal(await p.locator("#teste-quantas").getAttribute("max"), "5000");
    await p.goto(url + "/index.html");
    assert.equal(await p.locator("#teste-quantas").getAttribute("max"), "1000");
    await p.close();
  } else if (op.oclusao) {
    const p = await abrir(2);
    for (const peca of ["pinos", "canhao", "portal"]) {
      await chamar(p, "prepararOclusao", peca);
      await p.screenshot({ path: join(op.saida, peca + ".png") });
      if (webglAtivo) {
        await p.evaluate(() => { window.provarSemPrimeiroPlano = true; });
        await chamar(p, "fotoOclusao", 3);
        await p.screenshot({ path: join(op.saida, peca + "-sobreposto.png") });
        await p.evaluate(() => { window.provarSemPrimeiroPlano = false; });
      }
    }
    await p.close();
  } else if (!op.sonda) for (const dpr of op.dpr.split(",").map(Number)) {
    for (const pista of op.pistas.split(",")) for (const bolinhas of op.bolinhas.split(",").map(Number)) {
      const p = await abrir(dpr);
      for (const modo of op.modos.split(",")) for (const camera of op.cameras.split(",")) {
        const caso = { pista, bolinhas, camera, modo, passos: Number(op.passos), dpr };
        const estado = await chamar(p, "preparar", caso);
        if (op.parearRecorte) {
          for (const recortar of [false, true, true, false]) {
            await p.evaluate(ativo => { globalThis.provarComRecorte = ativo; }, recortar);
            const medidas = await chamar(p, "medir", Number(op.quadros), Number(op.aquecer));
            const superficie = await p.locator("#teste-bolinhas-webgl").evaluate(t => [t.width, t.height]);
            emitir({ lado: op.lado, recortar, carga1min: loadavg()[0], superficie, ...caso, ...estado, ...medidas });
          }
          continue;
        }
        if (op.pareado) {
          assert(op.lado === "gl", "Use --lado gl com --pareado");
          for (const lado of ["2d", "gl", "gl", "2d"]) {
            await chamar(p, "alternar", lado === "gl");
            const medidas = await chamar(p, "medir", Number(op.quadros), Number(op.aquecer));
            assert.equal(await p.locator("#teste-bolinhas-webgl").isVisible(), lado === "gl");
            emitir({ lado, carga1min: loadavg()[0], ...caso, ...estado, ...medidas });
          }
          continue;
        }
        for (let rep = 0; rep < Number(op.repeticoes); rep++) {
          const medidas = await chamar(p, "medir", Number(op.quadros), Number(op.aquecer));
          if (!rep) {
            const nome = [pista, bolinhas, camera, modo, dpr].join("-");
            if (webglAtivo) {
              assert.equal(await p.locator("#teste-bolinhas-webgl").isVisible(), op.variante !== "compor-2d");
              assert.equal(await p.locator("#teste-bolinhas-webgl").count(), 1);
            }
            if (!op.semFoto) await p.screenshot({ path: join(op.saida, nome + ".png") });
            if (op.trace) await gravarTrace(p, nome);
          }
          const superficie = webglAtivo ? await p.locator("#teste-bolinhas-webgl").evaluate(t => [t.width, t.height]) : null;
          const gpuBolinhas = webglAtivo ? await chamar(p, "medirGpu", Number(op.gpuQuadros)) : null;
          emitir({ lado: op.lado, variante: op.variante, ...caso, rep, ...estado, ...medidas, superficie, gpuBolinhas });
        }
      }
      await p.close();
    }
  }
} finally {
  try { await browser?.close(); }
  finally { servidor.close(); }
}
