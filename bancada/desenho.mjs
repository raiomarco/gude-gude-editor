// Bancada F2 (02/12): servidor só no loopback e Chromium novo por backend.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: op } = parseArgs({ options: {
  base: { type: "string", default: "c482f3f" },
  alvo: { type: "string", default: "." },
  acao: { type: "string", default: "medir" },
  raster: { type: "string", default: "gpu,software" },
  pistas: { type: "string", default: "cima1,cima2,cima3,cima4" },
  bolinhas: { type: "string", default: "200,1000" },
  cameras: { type: "string", default: "toda,perto" },
  modos: { type: "string", default: "simples,3d" },
  "so-alvo": { type: "boolean" },
  mover: { type: "boolean" },
  "zoom-alternado": { type: "boolean" },
  quadros: { type: "string", default: "300" },
  aquecer: { type: "string", default: "45" },
  passos: { type: "string", default: "180" },
  repeticoes: { type: "string", default: "1" },
  dpr: { type: "string", default: "1" },
  saida: { type: "string" },
  referencia: { type: "string" },
}});
const raiz = fileURLToPath(new URL("..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const janela = process.env.GUDE_JANELA === "1";
const fontes = new Map();
const versoes = { antes: op.base, depois: op.alvo };
for (const [lado, ref] of Object.entries(versoes)) {
  if (ref !== ".") versoes[lado] = execFileSync("git", ["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"], { cwd: raiz, encoding: "utf8" }).trim();
}
const emitir = r => console.log(JSON.stringify(r));
const menu = chave => op[chave].split(",");
const fotos = ["pixels", "gravar-pixels", "conferir-pixels"].includes(op.acao);
if (!["medir", "perfil", "pixels", "miniaturas", "fontes", "gravar-pixels", "conferir-pixels", "preparo"].includes(op.acao)) throw new Error("Ação desconhecida: " + op.acao);
if (["pixels", "miniaturas"].includes(op.acao) && op["so-alvo"]) throw new Error("A comparação de pixels precisa das duas versões.");
if (fotos && op.acao !== "pixels" && !op.referencia) throw new Error("Informe o arquivo com --referencia.");
if (op.acao === "fontes" && op.modos !== "3d") throw new Error("Use --modos 3d para medir as fontes de drawImage.");
if (!menu("raster").every(r => r === "gpu" || r === "software")) throw new Error("Use --raster gpu,software.");
if (op["zoom-alternado"] && (op.acao !== "medir" || op.modos !== "3d")) {
  throw new Error("Use --zoom-alternado com --acao medir --modos 3d.");
}
const quadros = Number(op.quadros), aquecer = Number(op.aquecer), passos = Number(op.passos), repeticoes = Number(op.repeticoes);
if (![quadros, aquecer, passos, repeticoes].every(Number.isSafeInteger) || quadros < 1 || aquecer < 0 || passos < 0 || repeticoes < 1) {
  throw new Error("O número de quadros deve ser positivo. Aquecimento e passos podem ser zero.");
}
const definicoes = new Map();
for (const id of menu("pistas")) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Identificador de pista inválido: ${id}`);
  if (!/^cima[1-4]$/.test(id)) definicoes.set(id, JSON.parse(await readFile(new URL(`./pistas-teste/${id}.json`, import.meta.url), "utf8")));
}
const servidor = createServer(async (req, res) => {
  const [, lado, nome] = req.url.split("/");
  if (!(lado === "antes" || lado === "depois") || !/^[\w.-]+\.(?:html|js|mjs)$/.test(nome || "")) {
    res.writeHead(404).end(); return;
  }
  try {
    const chave = lado + "/" + nome;
    if (!fontes.has(chave)) {
      const ponte = nome === "desenho-pagina.mjs";
      const ref = versoes[lado];
      let fonte = ponte || ref === "." ? await readFile(join(raiz, ponte ? "bancada" : "", nome), "utf8")
        : execFileSync("git", ["show", ref + ":" + nome], { cwd: raiz, encoding: "utf8", maxBuffer: 8e6 });
      if (nome === "externo.js") fonte += "\nexport { desenharSimples, verPistaToda };\n";
      fontes.set(chave, fonte);
    }
    res.writeHead(200, { "Content-Type": nome.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8",
      "Content-Security-Policy": "default-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'" });
    res.end(fontes.get(chave));
  } catch {
    res.writeHead(404).end();
  }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const url = "http://127.0.0.1:" + servidor.address().port;

const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
const resumo = a => {
  const s = [...a].sort((x, y) => x - y);
  const pct = p => s[Math.ceil(p * s.length) - 1];
  const arred = n => +n.toFixed(3);
  return { media: arred(a.reduce((x, y) => x + y, 0) / a.length), p95: arred(pct(.95)), p99: arred(pct(.99)),
    acima25ms: a.filter(x => x > 25).length };
};

async function abrir(browser, lado, dpr) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
  await p.goto(url + "/" + lado + "/index.html");
  await p.evaluate(async () => { window.bancada = await import("./desenho-pagina.mjs"); });
  return p;
}

async function rasterizacao(browser, raster) {
  const pagina = await browser.newPage();
  const cdp = await browser.newBrowserCDPSession();
  try {
    await pagina.goto("chrome://gpu");
    const canvasNaPagina = pagina.locator("text=/^Canvas:/").first().locator("..");
    const rasterNaPagina = pagina.locator("text=/^Rasterization:/").first().locator("..");
    await canvasNaPagina.locator(raster === "gpu" ? ".feature-green" : ".feature-yellow").waitFor({ timeout: 10000 });
    const chromeGpu = await Promise.all([canvasNaPagina, rasterNaPagina].map(l => l.innerText()));
    const { gpu } = await cdp.send("SystemInfo.getInfo");
    const canvas = gpu.featureStatus["2d_canvas"], rasterizacao = gpu.featureStatus.rasterization;
    if (!chromeGpu.length || (raster === "gpu" ? canvas !== "enabled" : canvas === "enabled")) {
      throw new Error("Backend inesperado: " + JSON.stringify({ raster, canvas, chromeGpu }));
    }
    return { canvas, rasterizacao, chromeGpu, renderer: gpu.auxAttributes.glRenderer };
  } finally {
    await cdp.detach();
    await pagina.close();
  }
}

async function perfilar(p, id) {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  const fim = new Promise(resolve => cdp.once("Tracing.tracingComplete", resolve));
  await cdp.send("Tracing.start", {
    categories: "blink,cc,gpu,skia,devtools.timeline,disabled-by-default-devtools.timeline.frame",
    transferMode: "ReturnAsStream",
  });
  await cdp.send("Profiler.start");
  const r = await chamar(p, "medir", quadros, 0, op.mover);
  const { profile } = await cdp.send("Profiler.stop");
  await cdp.send("Tracing.end");
  const { stream } = await fim;
  let trace = "";
  while (true) {
    const { data, eof } = await cdp.send("IO.read", { handle: stream });
    trace += data;
    if (eof) break;
  }
  await cdp.send("IO.close", { handle: stream });
  await cdp.detach();
  if (op.saida) {
    await writeFile(join(op.saida, id + ".cpuprofile"), JSON.stringify(profile));
    await writeFile(join(op.saida, id + ".trace.json"), trace);
  }
  const nome = new Map(profile.nodes.map(n => [n.id, n.callFrame]));
  const amostras = new Map();
  profile.samples.forEach((id, i) => {
    const n = nome.get(id), f = n.functionName || "(anônima)";
    if (f === "(idle)" || f === "(program)") return;
    const chave = n.url ? f + " · " + n.url.split("/").at(-1) + ":" + (n.lineNumber + 1) : f;
    amostras.set(chave, (amostras.get(chave) || 0) + profile.timeDeltas[i] / 1000);
  });
  const eventos = new Map();
  const top = lista => [...lista].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([n, ms]) => [n, +ms.toFixed(2)]);
  for (const e of JSON.parse(trace).traceEvents) if (e.ph === "X" && /RasterTask|Paint|Composite|DrawFrame|SwapBuffers|Flush|SubmitCompositorFrame|FireAnimationFrame|Canvas/.test(e.name)) {
    eventos.set(e.name, (eventos.get(e.name) || 0) + e.dur / 1000);
  }
  return { cpu: resumo(r.cpu), raf: resumo(r.raf), js: top(amostras), trace: top(eventos) };
}

const cenas = [
  [0, 1400, 0, 0, 1, 1], [.375, 1517, 0, 0, 1, 28], [.875, 1760, 0, 0, 1, 1],
  [.1, 1890, 13.25, -8.4, 1, 1], [.65, 2000, -31.4, 9.2, 1.125, 1], [.375, 2200, -31.4, 9.2, 1.125, 28],
  [.375, 2300, 0, 0, 1, 1],
];
async function comparar(antes, depois, caso, id) {
  const a = await chamar(antes, "preparar", caso), b = await chamar(depois, "preparar", caso);
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error("A sim ou a câmera diferiu: " + id);
  const diferencas = [];
  for (const [i, args] of cenas.entries()) {
    const ha = await chamar(antes, "imagem", ...args), hb = await chamar(depois, "imagem", ...args);
    if (ha === hb) continue;
    const pa = await chamar(antes, "png");
    const pb = await chamar(depois, "png");
    diferencas.push({ cena: i, antes: ha, depois: hb, ...await chamar(depois, "diferenca", pa, pb) });
    if (op.saida) for (const [lado, png] of [["antes", pa], ["depois", pb]]) {
      await writeFile(join(op.saida, id + "-" + i + "-" + lado + ".png"), Buffer.from(png.split(",")[1], "base64"));
    }
  }
  return { ...a, imagens: cenas.length, diferencas };
}

let falhouPixels = false;
const referencia = op.acao === "conferir-pixels" ? JSON.parse(await readFile(op.referencia, "utf8")) : {};
let casosDaReferencia = 0;
try {
  if (op.saida) await mkdir(op.saida, { recursive: true });
  for (const raster of menu("raster")) {
    const args = raster === "gpu"
      ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
      : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
    if (janela) args.push("--ozone-platform=x11", "--window-size=2600,1550");
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", headless: !janela, args });
    try {
      emitir({ raster, chromium: browser.version(), ...await rasterizacao(browser, raster), versoes });
      for (const dpr of menu("dpr").map(Number)) {
        const lados = op["so-alvo"] || (fotos && op.acao !== "pixels") ? ["depois"] : Object.keys(versoes);
        const paginas = {};
        for (const lado of lados) paginas[lado] = await abrir(browser, lado, dpr);
        try {
          if (op.acao === "miniaturas") {
            const antes = await chamar(paginas.antes, "miniaturas"), depois = await chamar(paginas.depois, "miniaturas");
            assert.deepEqual(depois, antes, "RGBA das miniaturas no cache frio e quente");
            emitir({ raster, dpr, imagens: antes.length, miniaturas: antes });
            continue;
          }
          for (const pista of menu("pistas")) for (const bolinhas of menu("bolinhas").map(Number))
            for (const camera of menu("cameras")) for (const modo of menu("modos")) {
              const caso = { pista, bolinhas, camera, modo, passos }, entrada = { ...caso, definicao: definicoes.get(pista) };
              const id = [raster, dpr, pista, bolinhas, camera, modo].join("-");
              if (op.acao === "pixels") {
                const r = await comparar(paginas.antes, paginas.depois, entrada, id);
                if (r.diferencas.length) falhouPixels = true;
                emitir({ raster, dpr, ...caso, ...r });
                continue;
              }
              if (fotos) {
                const p = paginas.depois, imagens = [];
                const pose = await chamar(p, "preparar", entrada);
                for (const args of cenas) imagens.push(await chamar(p, "imagem", ...args));
                const resultado = { ...pose, imagens };
                if (op.acao === "gravar-pixels") referencia[id] = resultado;
                else assert.deepEqual(resultado, referencia[id], id);
                casosDaReferencia++;
                emitir({ id, imagens: imagens.length });
                continue;
              }
              for (let rodada = 1; rodada <= repeticoes; rodada++) for (const lado of rodada % 2 ? lados : [...lados].reverse()) {
                const cargaAntes = loadavg();
                const p = paginas[lado]; await p.bringToFront();
                const s = await chamar(p, "preparar", entrada);
                let r;
                if (op.acao === "fontes") {
                  await chamar(p, "medir", 0, aquecer);
                  r = { fontes: await chamar(p, "fontes", quadros) };
                } else if (op.acao === "preparo") {
                  const amostras = await chamar(p, "medirPreparo", quadros, aquecer);
                  r = Object.fromEntries(Object.entries(amostras).map(([nome, valores]) => [nome, resumo(valores)]));
                } else if (op.acao === "perfil") {
                  await chamar(p, "medir", 0, aquecer, op.mover);
                  r = await perfilar(p, id + "-" + lado);
                } else {
                  const amostras = await chamar(p, "medir", quadros, aquecer, op.mover, op["zoom-alternado"]);
                  r = { cpu: resumo(amostras.cpu), raf: resumo(amostras.raf) };
                }
                emitir({ raster, dpr, lado, rodada, ...caso, ...s, ...r, cargaAntes, cargaDepois: loadavg() });
              }
            }
        } finally {
          for (const p of Object.values(paginas)) await p.close();
        }
      }
    } finally { await browser.close(); }
  }
} finally { servidor.close(); }
if (fotos && op.acao !== "pixels") {
  assert(casosDaReferencia, "Nenhum caso de pixels executado");
  if (op.acao === "gravar-pixels") await writeFile(op.referencia, JSON.stringify(referencia, null, 2) + "\n");
}
if (falhouPixels) process.exitCode = 1;
