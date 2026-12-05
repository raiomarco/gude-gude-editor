import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdir, readFile } from "node:fs/promises";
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
assert(["2d", "gl"].includes(op.lado) && op.saida, "Informe --lado 2d|gl e --saida");
const pasta = fileURLToPath(new URL(".", import.meta.url));
const raiz = fileURLToPath(new URL("../..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = "40fba21a71bf6023a144a3a6938f09a077a18446";
const fonteBase = nome => execFileSync("git", ["show", base + ":" + nome], { cwd: raiz, maxBuffer: 8e6 });
function trocar(fonte, de, para) {
  assert(fonte.includes(de), "Marco de instrumentação ausente: " + de);
  return fonte.replace(de, para);
}
const inicio = "const inicioDasBolinhas = performance.now();\n  ";
const fim = "globalThis.medirBolinhasDoSpike?.(performance.now() - inicioDasBolinhas);\n  ";
function instrumentar(nome, fonte) {
  if (nome === "desenho.js") {
    fonte = trocar(fonte, "for (const b of sim.bolinhas) {\n    if (!b.viva) continue;\n    const x = b.ax", inicio + "$&");
    fonte = trocar(fonte, "// (o topo das paredes e das pedras", fim + "$&");
    if (op.oclusao && op.lado === "gl") {
      fonte = trocar(fonte, "ctx = camada.primeiroPlano;", "if (!globalThis.provarSemPrimeiroPlano) $&");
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
    if (op.lado === "2d") fonte += `
      export function desenharVistaDoTeste(sim, fracao, dpr, agora) {
        if (teste.modo === "3d") desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);
        else desenharSimples(sim, fracao, dpr, agora);
      }
    `;
  }
  if (nome === "bolinhas-webgl.js") {
    fonte = trocar(fonte, "gl.bufferSubData(gl.ARRAY_BUFFER", "const fecharSonda = globalThis.sondarGpuDasBolinhas?.(gl);\n      $&");
    fonte = trocar(fonte, "gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, usados / CAMPOS);", "$&\n      fecharSonda?.();");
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
        : op.lado === "2d" ? fonteBase(nome) : await readFile(join(raiz, nome));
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
    executablePath: join(pasta, "chromium.sh"),
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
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
      timer: !!gl?.getExtension("EXT_disjoint_timer_query_webgl2") };
  });
  await sonda.close();
  emitir({ webgl });
  assert(webgl.versao && webgl.gpu?.includes("Vulkan") && !/SwiftShader|llvmpipe/i.test(webgl.gpu), JSON.stringify(webgl));
  const abrir = async dpr => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
    p.on("pageerror", e => console.error(e));
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await p.goto(url + "/index.html?bolinhas=" + op.lado + "&spike5000=1");
    await p.evaluate(async () => { window.bancada = await import("/pagina.mjs"); });
    return p;
  };
  const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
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
          !testeDoEditor.erro && camada?.width === 2560 && !camada.hidden;
      });
      const resultado = await p.evaluate(() => ({
        passos: testeDoEditor.sim.passos, bolinhas: testeDoEditor.sim.bolinhas.length,
        faltaram: testeDoEditor.sim.faltaram,
      }));
      emitir({ Testar: pista, ...resultado, pausaAutomatica });
      if (pista === pistas.at(-1)) {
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
      if (op.lado === "gl") {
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
        const caso = { pista, bolinhas, camera, modo, passos: 90, dpr };
        const estado = await chamar(p, "preparar", caso);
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
            if (op.lado === "gl") assert(await p.locator("#teste-bolinhas-webgl").isVisible(), "Fallback para Canvas 2D");
            await p.screenshot({ path: join(op.saida, [pista, bolinhas, camera, modo, dpr].join("-") + ".png") });
          }
          const gpuBolinhas = op.lado === "gl" ? await chamar(p, "medirGpu") : null;
          emitir({ lado: op.lado, ...caso, rep, ...estado, ...medidas, gpuBolinhas });
        }
      }
      await p.close();
    }
  }
} finally {
  try { await browser?.close(); }
  finally { servidor.close(); }
}
