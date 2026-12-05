import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";

const { values: op } = parseArgs({ options: {
  saida: { type: "string" }, lista: { type: "string" }, lados: { type: "string", default: "ambos" }, portal: { type: "boolean" }, filtro: { type: "string", default: "." },
  repeticoes: { type: "string", default: "2" }, inicial: { type: "string", default: "0" },
  quadros: { type: "string", default: "36" }, aquecer: { type: "string", default: "12" },
  alvo: { type: "string", default: "5a789e8" }, perfil: { type: "boolean" }, vivo: { type: "boolean" }, prova: { type: "boolean" }, eventos: { type: "boolean" },
} });
assert(op.saida, "Informe --saida");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const raiz = fileURLToPath(new URL("../../..", import.meta.url));
const revisoes = { base: "0741412", alvo: op.alvo };
assert(["base", "alvo", "ambos"].includes(op.lados), "Use --lados base|alvo|ambos");
const lados = op.lados === "ambos" ? Object.keys(revisoes) : [op.lados];
const pasta = nome => fileURLToPath(new URL(nome, import.meta.url));
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", woff2: "font/woff2", json: "application/json" };
const fontes = new Map();
const instrumentar = op.perfil ? (await import("./partes.mjs")).instrumentar : (_, fonte) => fonte;
const servidor = createServer(async (req, res) => {
  const caminho = new URL(req.url, "http://127.0.0.1").pathname;
  const [, lado, nome] = caminho.match(/^\/(base|alvo)\/([\w./-]+)$/) || [];
  if (!nome || nome.split("/").includes("..")) return res.writeHead(404).end();
  try {
    if (!fontes.has(caminho)) {
      let fonte;
      if (nome === "a7.mjs") fonte = await readFile(pasta("pagina.mjs"));
      else if (nome.startsWith("bancada/")) fonte = await readFile(`${raiz}/${nome}`);
      else fonte = execFileSync("git", ["show", `${revisoes[lado]}:${nome}`], { cwd: raiz, maxBuffer: 8e6 });
      if (["desenho.js", "externo.js", "editor.js"].includes(nome)) fonte = instrumentar(nome, fonte.toString());
      // Abre o ponto de entrada do quadro sem iniciar um segundo laço de rAF.
      if (nome === "externo.js") fonte += `
        export { desenharQuadroDoTeste, verPistaToda };
        export function interfaceA7(nome) {
          $("teste-externo").hidden = false;
          $("teste-nome").textContent = \`TESTE · \${nome}\`;
          ajustarTela();
          verPistaToda();
        }
      `;
      fontes.set(caminho, fonte);
    }
    res.writeHead(200, { "Content-Type": tipos[nome.split(".").at(-1)] || "application/octet-stream" })
      .end(fontes.get(caminho));
  } catch (e) { console.error(caminho, e.message); res.writeHead(404).end(); }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const url = "http://127.0.0.1:" + servidor.address().port;
const emitir = dado => console.log(JSON.stringify(dado));
await mkdir(op.saida, { recursive: true });

async function casos() {
  const todos = [];
  const filtro = new RegExp(op.filtro);
  const lista = op.lista && new Set((await readFile(op.lista, "utf8")).trim().split("\n"));
  const pistas = op.portal ? ["portal-e-encontro"] : ["cima4", "cima1", "tudo-caro"];
  for (const dpr of [1, 2]) for (const pista of pistas)
    for (const n of [200, 1000]) for (const modo of ["3d", "simples"])
      for (const camera of ["toda", "perto", "arrasto", "zoom"]) for (const queda of [false, true]) {
        const id = [pista, n, modo, dpr, camera, queda ? "queda" : "normal"].join("/");
        if (filtro.test(id) && (!lista || lista.has(id)) && !(op.portal && queda)) todos.push({ id, dpr, pista, n, modo, camera, queda });
      }
  return todos;
}

const categorias = [
  "blink.user_timing", "devtools.timeline", "toplevel", "cc", "viz", "gpu", "skia",
  "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame",
  "disabled-by-default-gpu.service", "disabled-by-default-gpu.device",
];
async function gravarPerfil(cdp, sessao, executar) {
  const fim = new Promise(resolve => cdp.once("Tracing.tracingComplete", resolve));
  await cdp.send("Tracing.start", { transferMode: "ReturnAsStream", traceConfig: { includedCategories: categorias } });
  await sessao.send("Profiler.enable");
  await sessao.send("Profiler.setSamplingInterval", { interval: 500 });
  await sessao.send("Profiler.start");
  let dados, profile;
  try { dados = await executar(); }
  finally {
    await cdp.send("Tracing.end");
    ({ profile } = await sessao.send("Profiler.stop"));
    await sessao.send("Profiler.disable");
  }
  const { stream, dataLossOccurred } = await fim;
  assert(!dataLossOccurred, "O buffer do trace perdeu eventos");
  const blocos = [];
  try {
    for (;;) {
      const { data, base64Encoded, eof } = await cdp.send("IO.read", { handle: stream });
      blocos.push(Buffer.from(data, base64Encoded ? "base64" : "utf8"));
      if (eof) break;
    }
  } finally { await cdp.send("IO.close", { handle: stream }); }
  const eventos = JSON.parse(Buffer.concat(blocos)).traceEvents;
  const { resumirTrace } = await import("./trace.mjs");
  return { dados, profile, trace: resumirTrace(eventos), eventos };
}

let browser;
try {
  browser = await chromium.launch({
    headless: false, executablePath: pasta("chromium.sh"),
    args: ["--ozone-platform=x11", "--window-size=2600,1550", "--enable-gpu",
      "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
  });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert(gpu.featureStatus.gpu_compositing === "enabled" && gpu.featureStatus["2d_canvas"] === "enabled"
    && renderer.includes("Vulkan") && !/SwiftShader|llvmpipe/i.test(renderer), JSON.stringify(gpu.featureStatus));
  const matriz = await casos();
  emitir({ renderer, gpu: gpu.featureStatus, chromium: browser.version(), node: process.version,
    revisoes, lados, casos: matriz.length, inicio: new Date(), op });
  assert(matriz.length, "Filtro sem cenários");
  assert(!op.prova || !op.perfil, "Separe a leitura de pixels do perfil");
  async function abrir(lado, dpr) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
    p.on("pageerror", erro => console.error(lado, erro));
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await p.goto(`${url}/${lado}/index.html`);
    await p.evaluate(async () => { window.a7 = await import("./a7.mjs"); });
    return p;
  }
  const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.a7[m](...a), [metodo, args]);
  let paginas = {}, grupo;
  for (let r = Number(op.inicial); r < Number(op.inicial) + Number(op.repeticoes); r++) {
    for (const [i, caso] of matriz.entries()) {
      const faixa = `${r}/${caso.dpr}/${caso.pista}/${caso.n}`;
      if (grupo !== faixa) {
        for (const p of Object.values(paginas)) await p.close();
        paginas = {};
        for (const lado of lados) paginas[lado] = await abrir(lado, caso.dpr);
        grupo = faixa;
      }
      const ordem = (r + i) % 2 ? lados.toReversed() : lados;
      for (const lado of ordem) {
        const p = paginas[lado], carga1min = loadavg()[0];
        await p.bringToFront();
        const preparar = (pagina, vivo) => chamar(pagina, "preparar", caso, Number(op.aquecer),
          Number(op.quadros), vivo, Boolean(op.prova));
        if (op.prova) {
          const controle = await abrir(lado, caso.dpr);
          try {
            await preparar(controle, true);
            const vivo = await chamar(controle, "medir", Number(op.quadros), false, true);
            await p.bringToFront();
            await preparar(p, false);
            const replay = await chamar(p, "medir", Number(op.quadros), false, true);
            assert.deepEqual(replay.hashes, vivo.hashes, caso.id + "/" + lado);
            assert.equal(replay.assinatura, vivo.assinatura);
            emitir({ ...caso, lado, r, prova: replay.hashes, assinatura: replay.assinatura });
            await chamar(p, "liberar");
          } finally { await controle.close(); }
          continue;
        }
        const estado = await preparar(p, Boolean(op.vivo));
        let dados, trace;
        if (op.perfil) {
          const sessao = await p.context().newCDPSession(p);
          const perfil = await gravarPerfil(cdp, sessao, () => chamar(p, "medir", Number(op.quadros), true));
          await sessao.detach();
          ({ dados, trace } = perfil);
          const prefixo = `${op.saida}/${caso.id.replaceAll("/", "-")}-${lado}-${r}`;
          await writeFile(prefixo + ".cdp.json.gz", gzipSync(JSON.stringify({
            profile: perfil.profile, traceEvents: perfil.eventos,
          }), { level: 1 }));
        } else dados = await chamar(p, "medir", Number(op.quadros), false, false, Boolean(op.eventos));
        emitir({ ...caso, lado, r, carga1min, instante: new Date(), estado, ...dados, ...(trace && { trace }) });
        await chamar(p, "liberar");
      }
    }
  }
} finally {
  await browser?.close();
  servidor.close();
}
