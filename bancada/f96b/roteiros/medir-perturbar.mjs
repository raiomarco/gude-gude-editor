import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentar } from "./instrumentar.mjs";
import { abrir, provar, relogio } from "./pagina-perturbar.mjs";

const modo = "prova", perfil = "rtx", base = "ad3970f";
const tratamento = process.env.F96B_PERTURBACAO;
const atraso = Number(process.env.F96B_ATRASO ?? 0);
const limite = Number(process.env.F96B_REPETICOES ?? 300);
const tamanhoLote = Number(process.env.F96B_LOTE ?? 2);
const worker = process.env.F93_WORKER === "1";
const enxugar = process.env.F96B_ENXUGAR === "1";
const confirmados = new Set((process.env.F96B_JA_CONFIRMADOS ?? "").split(",").filter(Boolean).map(Number));
const alvos = new Map([
  [33, "8a2d5e240c9e210fa3cc432788e2132954100fb1fe6356d71bbf6b618e28c417"],
  [35, "e61dda097c74ce53917b5e19f8ec7e38b91b468722a6bea3fbed7b73400fb811"],
  [36, "06af7466b4fc3a570fc1e23f03db1cd1aa7898a08272ff77109477f0353b87c9"],
]);
assert([...confirmados].every(i => alvos.has(i)));
const cortesEsperados = [{ id: 279, passo: 9 }, { id: 278, passo: 24 }, { id: 241, passo: 40 }, { id: 277, passo: 95 }];
const overlay = tratamento === "preload";
assert(["controle", "rede40", "rede80", "cpu", "preload"].includes(tratamento));
assert.equal(atraso, tratamento === "rede40" ? 40 : tratamento === "rede80" ? 80 : 0);
assert(Number.isInteger(limite) && limite >= 1 && limite <= 300);
assert([1, 2].includes(tamanhoLote));

const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const escopo = process.env.F73_SCOPE;
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", svg: "image/svg+xml", json: "application/json", woff2: "font/woff2" };
const cache = new Map();
const ler = (ref, caminho) => execFileSync("git", ["show", ref + ":" + caminho], {
  cwd: raiz, maxBuffer: 10 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
});
const emitir = d => console.log(JSON.stringify({ modo, perfil, ...d }));
const htmlBase = ler(base, "index.html").toString();
const htmlPreload = ler("3096e50", "index.html").toString();
const links = htmlPreload.match(/^<link rel="modulepreload" href="[^"]+">$/gm);
assert.equal(links.length, 13);
const css = '<link rel="stylesheet" href="./icones/tabler-icons.min.css">';
assert.equal(htmlBase.replace(css, [css, ...links].join("\n")), htmlPreload);
const pedidosPorCaso = new Map();
const temposDeRede = [];
const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  const [, id, ...partes] = url.split("/");
  const arquivo = partes.join("/");
  if (!/^[\w./-]+$/.test(arquivo) || partes.includes("..") || !["v27", "apoio"].includes(id)) {
    return res.writeHead(404).end();
  }
  try {
    if (!cache.has(url)) {
      let corpo;
      if (id === "apoio") {
        corpo = arquivo === "camera.mjs" ? readFileSync(new URL("./camera.mjs", import.meta.url)) :
          ler("240b787", "bancada/" + arquivo);
        if (arquivo === "queda/queda.mjs") corpo = corpo.toString() + "\nexport { lugaresEspalhados };\n";
      } else {
        corpo = ler(base, arquivo);
        if (overlay && arquivo === "index.html") corpo = Buffer.from(htmlBase.replace(css, [css, ...links].join("\n")));
        if (["externo.js", "desenho.js", "teste-no-worker.js", "teste-worker.js", "bolinhas.js"].includes(arquivo)) {
          corpo = instrumentar(arquivo, corpo.toString(), modo);
        }
      }
      cache.set(url, corpo);
    }

    if (arquivo !== "index.html") {
      pedidosPorCaso.set(url, (pedidosPorCaso.get(url) ?? 0) + 1);
      if (atraso) {
        const antes = performance.now();
        await new Promise(ok => setTimeout(ok, atraso));
        temposDeRede.push(performance.now() - antes);
      }
    }
    res.setHeader("Content-Type", tipos[arquivo.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(url));
  } catch (erro) {
    if (erro.status !== 128) console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + servidor.address().port;
const launcher = fileURLToPath(new URL("chromium.sh", import.meta.url));

const caso = { pista: "cima4", queda: true, dpr: 2, nome: "cima4-queda-2", w: 1920, h: 1080 };

async function emPagina(browser, completo = false) {
  const context = await browser.newContext({ viewport: { width: caso.w, height: caso.h }, deviceScaleFactor: caso.dpr });
  const pagina = await context.newPage();
  const erros = [];
  let workers = 0;
  pagina.on("pageerror", erro => erros.push(erro.message));
  pagina.on("worker", () => workers++);
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await context.addInitScript(relogio, true);
    const endereco = origem + "/v27/index.html" + (worker ? "?worker=1" : "");
    for (let tentativa = 0; ; tentativa++) {
      try {
        await pagina.goto(endereco);
        await pagina.waitForFunction(() => window.f69 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });
        break;
      } catch (erro) {
        if (tentativa) throw new Error(`O módulo do Testar não inicializou em base (${caso.nome}). ${erros.join(" ")}`, { cause: erro });
        emitir({ tipo: "repeticao", caso, motivo: "O módulo do Testar ainda não inicializou", erros: [...erros] });
        erros.length = 0;
        workers = 0;
      }
    }
    await pagina.evaluate(abrir, { ...caso, worker, espalhar: true, somenteAbertura: false });
    assert.equal(workers, Number(worker));
    const cdp = await context.newCDPSession(pagina);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const tomada = await pagina.evaluate(provar, { ...caso, worker, corteOcupado: true,
      limitePrefixo: completo ? null : 36,
      alvos: [...alvos].filter(([i]) => !enxugar || !confirmados.has(i)) });
    assert.deepEqual(erros, []);
    return tomada;
  } finally {
    await context.close();
  }
}

let browser;
try {
  const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE",
    "--disable-vulkan-surface", "--ozone-platform=x11", "--window-size=1366,800"];
  browser = await chromium.launch({ executablePath: launcher, headless: false, args });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu: info } = await cdp.send("SystemInfo.getInfo");
  const canvas = info.featureStatus["2d_canvas"], raster = info.featureStatus.rasterization;
  const renderer = info.auxAttributes.glRenderer;
  assert.equal(canvas, "enabled");
  assert.equal(raster, "enabled");
  assert.match(renderer, /^ANGLE \(NVIDIA, Vulkan /);
  const memory = execFileSync("systemctl", ["--user", "show", escopo + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(memory, "4294967296");
  const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
  const processo = processInfo.find(p => p.type.toLowerCase() === "browser");
  assert(processo);
  const afinidade = readFileSync(`/proc/${processo.id}/status`, "utf8").match(/^Cpus_allowed_list:\s+(.+)$/m);
  assert.equal(afinidade?.[1], process.env.F73_CPUS);
  emitir({ tipo: "ambiente", canvas, raster, renderer, memory, base, cpus: afinidade[1],
    chromium: browser.version(), node: process.version, data: new Date().toISOString() });
  emitir({ tipo: "tratamento", caso, tratamento, atraso, overlay, worker, limite, tamanhoLote,
    enxugar, confirmadosAntes: [...confirmados],
    base: execFileSync("git", ["rev-parse", base], { encoding: "utf8" }).trim(),
    html: execFileSync("git", ["rev-parse", (overlay ? "3096e50" : base) + ":index.html"], { encoding: "utf8" }).trim() });

  const historico = JSON.parse(readFileSync(process.env.F96B_CAMERA, "utf8"));
  assert.deepEqual(historico.caso, caso);
  assert.deepEqual(historico.cortes, cortesEsperados);
  const estadoDe = t => t.quadros.map(({ rgba, ...estado }) => estado);
  const referencia = await emPagina(browser, true);
  assert.deepEqual(referencia.quadros.map(q => q.cam), historico.cameras, "Câmera da F73 mudou");
  assert.deepEqual(referencia.cortes, cortesEsperados, "Agenda da F73 mudou");
  const estado = estadoDe(referencia);
  const ocorrencias = new Map([...alvos].map(([i]) => [i, 0]));

  function registrar(tomada, ordem) {
    const { quadros, cortes } = tomada;
    assert(quadros.length === 36 || quadros.length === estado.length);
    assert.deepEqual(estadoDe(tomada), estado.slice(0, quadros.length));
    assert.deepEqual(cortes, cortesEsperados.slice(0, quadros.length === 36 ? 2 : 4));
    const hashes = Object.fromEntries([...alvos].map(([i, esperado]) => {
      const atual = quadros[i - 1].rgba;
      if (atual === esperado) ocorrencias.set(i, ocorrencias.get(i) + 1);
      return [i, atual];
    }));
    const bateu = [...alvos].filter(([i, esperado]) => hashes[i] === esperado).map(([i]) => i);
    assert(!bateu.some(i => !enxugar || !confirmados.has(i)) || quadros.length === estado.length);
    if (enxugar) bateu.forEach(i => confirmados.add(i));
    emitir({ tipo: "perturbada", ordem, tratamento, worker, hashes, bateu, quadros: quadros.length, cortes,
      checagens: Object.fromEntries([...alvos].map(([i]) => {
        const q = quadros[i - 1];
        return [i, { camera: q.cam, assinatura: q.assinatura, poses: q.fisica }];
      })) });
  }

  let feitas = 1;
  registrar(referencia, feitas);
  while (feitas < limite && [...ocorrencias.values()].some(n => n === 0)) {
    const n = Math.min(tamanhoLote, limite - feitas);
    const lote = await Promise.allSettled(Array.from({ length: n }, () => emPagina(browser)));
    for (const resultado of lote) {
      if (resultado.status === "rejected") {
        emitir({ tipo: "erro", tratamento, worker, erro: resultado.reason.stack });
        throw resultado.reason;
      }
      registrar(resultado.value, ++feitas);
    }
  }
  const atrasos = temposDeRede.sort((a,b) => a-b);
  emitir({ tipo: "resumo-perturbacao", tratamento, worker, feitas, ocorrencias: Object.fromEntries(ocorrencias),
    pedidos: Object.fromEntries(pedidosPorCaso),
    atrasoObservado: atrasos.length ? { n: atrasos.length, minimo: atrasos[0], mediana: atrasos[atrasos.length >> 1], maximo: atrasos.at(-1) } : null });
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
