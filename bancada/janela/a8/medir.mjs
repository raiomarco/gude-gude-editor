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
  "repetir-cenario": { type: "boolean" },
  quadros: { type: "string", default: "36" }, aquecer: { type: "string", default: "12" },
  "intervalo-corte": { type: "string", default: "8" },
  "fixar-zoom-apos": { type: "string" },
  base: { type: "string", default: "96ccda2" }, antiga: { type: "string" }, headless: { type: "boolean" },
  variante: { type: "string", multiple: true, default: [] },
  alvo: { type: "string", default: "96ccda2" }, perfil: { type: "boolean" }, vivo: { type: "boolean" }, prova: { type: "boolean" }, eventos: { type: "boolean" },
} });
assert(op.saida, "Informe --saida");
const intervalo = Number(op["intervalo-corte"]);
assert(Number.isSafeInteger(intervalo) && intervalo > 0, "Use um intervalo inteiro positivo entre cortes");
const fixarZoomApos = op["fixar-zoom-apos"] === undefined ? null : Number(op["fixar-zoom-apos"]);
assert(fixarZoomApos === null || (Number.isSafeInteger(fixarZoomApos) && fixarZoomApos >= 0),
  "Use um número de quadro inteiro e não negativo para fixar o zoom");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const raiz = fileURLToPath(new URL("../../..", import.meta.url));
const revisoes = { base: op.base, ...(op.antiga && { antiga: op.antiga }), alvo: op.alvo };
for (const variante of op.variante) {
  const [, nome, sha] = variante.match(/^([a-z][a-z0-9-]*)=([a-f0-9]{7,40})$/) || [];
  assert(sha && !Object.hasOwn(revisoes, nome), "Use --variante nome=SHA com um nome novo");
  revisoes[nome] = sha;
}
assert(["base", "alvo", "ambos"].includes(op.lados), "Use --lados base|alvo|ambos");
const ordemDosLados = Object.keys(revisoes).filter(nome => nome !== "antiga");
if (op.antiga) ordemDosLados.splice(Math.ceil(ordemDosLados.length / 2), 0, "antiga");
const lados = op.lados === "ambos" ? ordemDosLados : [op.lados];
const pasta = nome => fileURLToPath(new URL(nome, import.meta.url));
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", woff2: "font/woff2", json: "application/json" };
const fontes = new Map();
const instrumentar = op.perfil ? (await import("./partes.mjs")).instrumentar : (_, fonte) => fonte;
const servidor = createServer(async (req, res) => {
  const caminho = new URL(req.url, "http://127.0.0.1").pathname;
  const [, lado, nome] = caminho.match(/^\/([\w-]+)\/([\w./-]+)$/) || [];
  if (!nome || !Object.hasOwn(revisoes, lado) || nome.split("/").includes("..")) return res.writeHead(404).end();
  try {
    if (!fontes.has(caminho)) {
      let fonte;
      if (nome === "a7.mjs") fonte = await readFile(pasta("pagina.mjs"));
      else if (nome.startsWith("bancada/")) fonte = await readFile(`${raiz}/${nome}`);
      else fonte = execFileSync("git", ["show", `${revisoes[lado]}:${nome}`], { cwd: raiz, maxBuffer: 8e6 });
      if (["desenho.js", "externo.js", "editor.js"].includes(nome)) fonte = instrumentar(nome, fonte.toString());
      if (op.prova && nome === "externo.js") {
        const trecho = "if (camadas) { ctx.drawImage(camadas.chao";
        assert(fonte.includes(trecho));
        fonte = fonte.replace(trecho, "globalThis.f31Camada = camadas?.escala ?? null;\n  " + trecho);
      }
      if (op.prova && nome === "desenho.js") {
        const trecho = "ctx.drawImage(e.fases[f],";
        assert(fonte.includes(trecho));
        fonte = fonte.replace(trecho, "globalThis.f31Turbos?.push([t.bloco, f, e.kz, e.esc]);\n  " + trecho);
      }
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
        if (filtro.test(id) && (!lista || lista.has(id)) && !(op.portal && queda)) {
          todos.push({ id, dpr, pista, n, modo, camera, queda, intervalo, fixarZoomApos });
        }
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
let divergencias = 0;
try {
  browser = await chromium.launch({
    headless: Boolean(op.headless), executablePath: pasta("chromium.sh"),
    args: ["--ozone-platform=x11", "--window-size=2600,1550", "--enable-gpu",
      "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
  });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert(gpu.featureStatus.gpu_compositing === "enabled" && gpu.featureStatus["2d_canvas"] === "enabled"
    && gpu.featureStatus.rasterization === "enabled"
    && renderer.includes("Vulkan") && !/SwiftShader|llvmpipe/i.test(renderer), JSON.stringify(gpu.featureStatus));
  const matriz = await casos();
  emitir({ renderer, gpu: gpu.featureStatus, chromium: browser.version(), node: process.version,
    revisoes, lados, casos: matriz.length, inicio: new Date(), op });
  assert(matriz.length, "Filtro sem cenários");
  assert(!op.prova || !op.perfil, "Separe a leitura de pixels do perfil");
  assert(!op.headless || op.prova, "Use --headless só para provar pixels");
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
  const repeticoes = Array.from({ length: Number(op.repeticoes) }, (_, i) => Number(op.inicial) + i);
  const roteiro = op["repetir-cenario"]
    ? matriz.flatMap((caso, i) => repeticoes.map(r => ({ caso, i, r })))
    : repeticoes.flatMap(r => matriz.map((caso, i) => ({ caso, i, r })));
  for (const { caso, i, r } of roteiro) {
    const faixa = `${op["repetir-cenario"] ? "" : r}/${caso.dpr}/${caso.pista}/${caso.n}`;
    if (grupo !== faixa) {
      for (const p of Object.values(paginas)) await p.close();
      paginas = {};
      for (const lado of lados) paginas[lado] = await abrir(lado, caso.dpr);
      grupo = faixa;
    }
    const giro = (r + i) % lados.length;
    const ordem = [...lados.slice(giro), ...lados.slice(0, giro)];
    let referencia;
    for (const lado of ordem) {
      const p = paginas[lado], carga1min = loadavg()[0];
      await p.bringToFront();
      const preparar = (pagina, vivo) => chamar(pagina, "preparar", caso, Number(op.aquecer),
        Number(op.quadros), vivo, Boolean(op.prova));
      if (op.prova) {
        const controle = op.headless ? null : await abrir(lado, caso.dpr);
        try {
          let vivo;
          if (controle) {
            await preparar(controle, true);
            vivo = await chamar(controle, "medir", Number(op.quadros), false, true);
          }
          await p.bringToFront();
          await preparar(p, false);
          const replay = await chamar(p, "medir", Number(op.quadros), false, true);
          if (vivo) {
            assert.deepEqual(replay.hashes, vivo.hashes, caso.id + "/" + lado);
            assert.equal(replay.assinatura, vivo.assinatura);
          }
          const caminhosConferidos = await chamar(p, "conferirCaminhos");
          const prova = { hashes: replay.hashes, estadosVisuais: replay.estadosVisuais, assinatura: replay.assinatura };
          referencia ||= prova;
          const quadrosDiferentes = prova.hashes.flatMap((hash, i) => hash === referencia.hashes[i] ? [] : [i + 1]);
          const estadosIguais = prova.assinatura === referencia.assinatura &&
            JSON.stringify(prova.estadosVisuais) === JSON.stringify(referencia.estadosVisuais);
          if (quadrosDiferentes.length || !estadosIguais) divergencias++;
          emitir({ ...caso, lado, r, prova, caminhosConferidos, quadrosDiferentes, estadosIguais });
          await chamar(p, "liberar");
        } finally { await controle?.close(); }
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
  assert.equal(divergencias, 0, "Houve divergência visual ou de estado na prova");
} finally {
  await browser?.close();
  servidor.close();
}
