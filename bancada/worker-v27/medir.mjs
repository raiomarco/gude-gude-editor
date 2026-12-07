import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instalarRelogio, provar, medir } from "./pagina.mjs";

const [modoExecucao, filtro] = process.argv.slice(2);
const etapa = modoExecucao === "aa" ? "pixel" : modoExecucao;
assert(["pixel", "tempo", "ciclo"].includes(etapa), "Uso: medir.mjs <aa|pixel|tempo|ciclo> [filtro]");
const raiz = process.env.F52_REPO;
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ||
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const revisao = process.env.F52_CANDIDATO;
const fonte = { original: "0741412", candidato: revisao, desligado: revisao, apoio: "bancada-2.7" };
const gpuAtiva = process.env.F52_PERFIL === "rtx";
const cdpTaxa = !gpuAtiva && etapa === "tempo" ? 4 : 1;
const fila = process.env.F52_FILA;
const cache = new Map();
const tipos = { html: "text/html", js: "text/javascript", svg: "image/svg+xml", json: "application/json" };
const anotar = dados => console.log(JSON.stringify(dados));
const chaveDePixel = caso => [caso.pista, caso.n, caso.modo, +caso.queda, caso.dpr].join("/");
const referencia = process.env.F74_CONTROLES && readFileSync(process.env.F74_CONTROLES, "utf8")
  .split("\n").filter(Boolean).map(linha => JSON.parse(linha));
const controles = referencia && new Map(referencia.filter(r => r.tipo === "pixel").map(r => [chaveDePixel(r), r]));
const perfilDosControles = referencia ? referencia.find(r => r.tipo === "perfil") : null;

class FilaOcupada extends Error {}
function conferirFilaDaRTX() {
  try {
    execFileSync("flock", ["-s", fila + ".lock", "rg", "-q", "^[^\\t]+\\tgude-f(51|53)-", fila]);
  } catch (erro) {
    if (erro.status === 1) return;
    throw erro;
  }
  throw new FilaOcupada("A F51 ou a F53 entrou na fila da RTX.");
}

function gancho(codigo, padrao, trecho) {
  assert.match(codigo, padrao);
  return codigo.replace(padrao, trecho);
}
function instrumentar(arquivo, codigo, id) {
  if (arquivo === "externo.js") {
    codigo += "\nwindow.f46 = { aoTestar };\n";
    codigo = gancho(codigo, /^( +)\$\("teste-tempo"\)\.textContent = .+;$/m, "$&\n$1window.f46.quadro?.(agora, sim, fracao);");
    if (etapa === "pixel") {
      codigo = gancho(codigo, /^( +)desenharQuadro\(teste\.desenho, ctx,.+;$/m, "$1teste.desenho.queda = window.f46.queda?.(sim) || null;\n$&");
      codigo = codigo.replace(/(const espera = motor\.avancar\(\);)/, "$1\n          if (espera) window.f46.esperas++;");
    }
  } else if (etapa === "pixel" && arquivo === "teste-worker.js") {
    codigo = gancho(codigo, /numeros, extras, eventos, pedacos,/, "$& prova: assinatura(sim),");
    codigo = codigo.replace(/retrato\("acao", m\.enviarGrade \|\| cortou \|\| recuou, cortou \|\| recuou\);/, "retrato(\"acao\", cortou || recuou, cortou || recuou, recuou);");
    codigo = codigo.replace(/function retrato\(acao, enviarGrade = false, cortou = false\)/, "function retrato(acao, enviarGrade = false, cortou = false, recuou = false)");
    codigo = codigo.replace("prova: assinatura(sim),", "prova: assinatura(sim), recuou,");
  } else if (etapa === "pixel" && arquivo === "teste-no-worker.js") {
    codigo = gancho(codigo, /function aplicarRetrato\(sim, m\) \{/, "$&\n  sim.prova = m.prova;\n  if (m.recuou) window.f46.recuos++;");
  }
  return codigo;
}

const servidor = createServer((req, res) => {
  try {
    const [, id, ...resto] = new URL(req.url, "http://localhost").pathname.split("/");
    const arquivo = resto.join("/");
    if (!Object.hasOwn(fonte, id) || !/^[\w./-]+$/.test(arquivo) || resto.includes("..")) return res.writeHead(404).end();
    const chave = id + "/" + arquivo;
    if (!cache.has(chave)) {
      const dado = fonte[id] ? execFileSync("git", ["show", fonte[id] + ":" + arquivo], { cwd: raiz, maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }) : readFileSync(join(raiz, arquivo));
      cache.set(chave, arquivo.endsWith(".js") && ["externo.js", "teste-worker.js", "teste-no-worker.js", "desenho.js"].includes(arquivo) ? instrumentar(arquivo, dado.toString(), id) : dado);
    }
    res.setHeader("Content-Type", tipos[arquivo.split(".").at(-1)] || "application/octet-stream").end(cache.get(chave));
  } catch (erro) {
    if (erro.code !== "ENOENT" && erro.status !== 128) console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + servidor.address().port;

async function tomada(browser, id, caso) {
  if (gpuAtiva) conferirFilaDaRTX();
  const { dpr = 1 } = caso;
  const viewport = caso.extra ? { width: 800, height: 480 } : { width: 1280, height: 720 };
  const context = await browser.newContext({ viewport, deviceScaleFactor: dpr });
  const pagina = await context.newPage();
  const erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  const worker = id === "candidato";
  let abriuWorker = 0;
  pagina.on("worker", () => { abriuWorker++; });
  const intervaloReal = gpuAtiva && etapa === "pixel" ? Number(process.env.F52_INTERVALO_RTX || 200) : 0;
  try {
    await context.route("**/*", rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
    await context.addInitScript(instalarRelogio, etapa === "pixel");
    await pagina.goto(origem + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));
    await pagina.waitForFunction(() => window.f46 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });
    const cdp = await context.newCDPSession(pagina);
    await pagina.evaluate(async () => {
      await document.fonts.ready;
      if (document.visibilityState !== "visible") throw Error("Janela invisível");
      window.f46.B = await import("./blocos.js");
      window.f46.F = await import("./fisica.js");
    });
    let r;
    if (etapa === "pixel") {
      r = await pagina.evaluate(provar, { ...caso, worker, intervaloReal });
    } else {
      const abrir = await pagina.evaluate(async ({ pista, n, modo, worker }) => {
        const $ = id => document.getElementById(id);
        $("editor").hidden = true;
        $("teste-quantas").value = n;
        const erro = window.f46.aoTestar(window.f46.B.PISTAS_OFICIAIS[pista], () => {});
        if (erro) throw Error(erro);
        const teste = window.testeDoEditor;
        const antes = performance.now();
        while (!teste.sim || $("teste-largar").disabled) {
          if (teste.erro || performance.now() - antes > 90000) throw Error($("teste-situacao").textContent || "A física não abriu");
          await new Promise(ok => setTimeout(ok, 5));
        }
        if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== n) throw Error("Abertura em modo diferente");
        teste.pausado = true;
        document.querySelector(`[data-modo="${modo}"]`).click();
        $("teste-aviso-fechar").click();
        return { n: teste.sim.bolinhas.length };
      }, { ...caso, worker });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: cdpTaxa });
      r = { abrir, ...await pagina.evaluate(medir, Number(process.env.F52_MS || 5000)) };
    }
    assert.deepEqual(erros, []);
    assert.equal(abriuWorker, Number(worker));
    return { ...r, intervaloReal };
  } finally {
    await context.close();
  }
}

const digest = valor => createHash("sha256").update(JSON.stringify(valor)).digest("hex");
async function guardarTomada(browser, id, caso, nome) {
  if (!gpuAtiva) return tomada(browser, id, caso);
  const pasta = join(process.env.F46_TEMP, "tomadas");
  mkdirSync(pasta, { recursive: true });
  const arquivo = join(pasta, [revisao, caso.pista, caso.n, caso.modo, +caso.queda, caso.dpr, nome].join("-") + ".json");
  try {
    const salvo = JSON.parse(readFileSync(arquivo, "utf8"));
    if (salvo.intervaloReal === Number(process.env.F52_INTERVALO_RTX || 200)) return salvo;
  } catch (erro) {
    if (erro.code !== "ENOENT") throw erro;
  }
  const resultado = await tomada(browser, id, caso);
  writeFileSync(arquivo + ".tmp", JSON.stringify(resultado));
  renameSync(arquivo + ".tmp", arquivo);
  return resultado;
}
async function pixels(browser) {
  const casos = [];
  if (process.env.F52_CHECKPOINTS === "1") {
    for (const modo of ["simples", "3d"]) for (const dpr of [1, 2]) {
      casos.push({ pista: "cima1", n: 30, modo, queda: false, dpr, checkpoint: true });
    }
  } else {
    for (const pista of ["cima1", "cima4"]) for (const n of [200, 1000]) {
      for (const modo of ["simples", "3d"]) for (const queda of [false, true]) for (const dpr of [1, 2]) {
        casos.push({ pista, n, modo, queda, dpr });
      }
    }
  }
  let falhas = 0, selecionados = 0;
  for (const caso of casos) {
    const chave = chaveDePixel(caso);
    if (filtro && !new RegExp(filtro).test(chave)) continue;
    selecionados++;
    try {
      const tomar = (id, nome = id) => guardarTomada(browser, id, caso, nome);
      if (controles?.has(chave)) {
        // A v2.7 é a mesma revisão e a limpeza continua inativa sem Worker.
        // Rejoga a candidata ligada e compara a série inteira com as três tomadas já validadas.
        const { hashes: [a, aa, , off], detalhe, ...anterior } = controles.get(chave);
        assert(anterior.controle && anterior.aa === 0 && anterior.off === 0 && a === aa && a === off);
        const b = await tomar("candidato");
        assert.equal(b.intervaloReal, anterior.intervaloReal);
        assert.equal(b.quadros.length, anterior.quadros);
        if (caso.queda) assert(b.cortes > 0 && b.recuos > 0 && b.cobertura.sairam > 0);
        const hash = digest(b.quadros);
        const igual = a === hash;
        anotar({ ...anterior, corte: b.cortes, esperas: b.esperas, recuos: b.recuos,
          passos: b.passos, cobertura: b.cobertura, hashes: [a, aa, hash, off],
          rgba: igual ? 0 : null, divergencias: igual ? 0 : null, igual, revisaoControles: perfilDosControles.revisao });
        if (!igual) falhas++;
        continue;
      }
      const a = await tomar("original", "a"), aa = await tomar("original", "aa");
      const haControle = JSON.stringify(a.quadros) === JSON.stringify(aa.quadros);
      const b = modoExecucao === "aa" || !haControle ? aa : await tomar("candidato");
      const off = modoExecucao === "aa" || !haControle ? aa : await tomar("desligado");
      assert.equal(a.quadros.length, b.quadros.length);
      assert.equal(a.quadros.length, aa.quadros.length);
      if (caso.extra) assert(b.cobertura[caso.extra] > 0, `A fita não exercitou ${caso.extra}`);
      if (caso.queda && modoExecucao !== "aa" && haControle) assert(b.cortes > 0 && b.recuos > 0 && b.cobertura.sairam > 0);
      if (caso.checkpoint) assert(b.cobertura.chegadas > 0, "O checkpoint não exercitou chegadas");
      const diferentes = (x, y) => x.flatMap((q, i) => JSON.stringify(q) === JSON.stringify(y[i]) ? [] : [{ i, a: q, b: y[i] }]);
      const descontrole = diferentes(a.quadros, aa.quadros), mudancas = diferentes(a.quadros, b.quadros);
      assert.equal(a.quadros.length, off.quadros.length);
      const mudancasOff = diferentes(a.quadros, off.quadros);
      anotar({ tipo: modoExecucao, ...caso, quadros: a.quadros.length, aa: descontrole.length, intervaloReal: b.intervaloReal, controle: haControle,
        rgba: mudancas.filter(({ a, b }) => a.rgba !== b.rgba).length, divergencias: mudancas.length, off: mudancasOff.length,
        corte: b.cortes, esperas: b.esperas, recuos: b.recuos, passos: b.passos, cobertura: b.cobertura,
        hashes: [digest(a.quadros), digest(aa.quadros), digest(b.quadros), digest(off.quadros)],
        ...((descontrole.length || mudancas.length) && { detalhe: (descontrole.length ? descontrole : mudancas).slice(0, 4) }) });
      if (descontrole.length || mudancas.length || mudancasOff.length) falhas++;
    } catch (erro) {
      if (erro instanceof FilaOcupada) throw erro;
      falhas++;
      anotar({ tipo: "falha", ...caso, erro: erro.stack });
    }
  }
  assert(selecionados > 0, "Nenhum caso de pixels selecionado");
  assert.equal(falhas, 0, "Casos de pixels ou estado divergiram");
}

async function tempos(browser) {
  const comparacoes = { A: ["original", "original"], B: ["original", "candidato"] };
  const casos = gpuAtiva ? [{ modo: "3d", dpr: 1 }, { modo: "3d", dpr: 2 }]
    : [{ modo: "simples", dpr: 1 }, { modo: "3d", dpr: 1 }];
  let tomados = 0;
  for (const { modo, dpr } of casos) {
    const pista = "cima4", caso = { pista, n: 1000, modo, dpr };
    if (filtro && !new RegExp(filtro).test(pista + "/" + modo + "/" + dpr)) continue;
    tomados++;
    for (let par = 1; par <= 5; par++) {
      const series = ["A", "B"];
      if (par % 2 === 0) series.reverse();
      for (const tipo of series) {
        const lados = comparacoes[tipo].map((id, i) => ({ id, lado: i + 1 }));
        if (par % 2 === 0) lados.reverse();
        for (const { id, lado } of lados) {
          const r = await tomada(browser, id, caso);
          assert(r.quadros > 1 && r.passos > 0 && !r.erro && !r.pausou, JSON.stringify(r));
          anotar({ tipo: "tempo", pista, modo, dpr, par, serie: tipo, id, lado, carga: loadavg(), ...r });
        }
      }
    }
  }
  assert(tomados > 0, "Nenhum caso de tempo selecionado");
}

async function ciclo(browser) {
  for (const caso of ["abertura", "corrida", "recomeçar pendente", "voltar pendente"]) {
    const context = await browser.newContext();
    try {
      await context.route("**/*", rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
      await context.addInitScript(caso => {
        window.Worker = class extends Worker {
          constructor(...args) {
            if (caso === "abertura") throw new Error("Falha de abertura induzida");
            super(...args);
            window.f52Worker = this;
          }
          postMessage(m, ...args) {
            if (window.f52Reter && m.acao === "produzir") {
              window.f52Retido = true;
              return;
            }
            super.postMessage(m, ...args);
          }
        };
      }, caso);
      const pagina = await context.newPage();
      const erros = [];
      pagina.on("pageerror", e => erros.push(e.message));
      await pagina.goto(origem + "/candidato/index.html?worker=1");
      await pagina.evaluate(async () => {
        const { PISTAS_OFICIAIS } = await import("./blocos.js");
        document.getElementById("editor").hidden = true;
        window.f52Abrir = () => {
          const erro = window.f46.aoTestar(PISTAS_OFICIAIS.cima1, () => {});
          if (erro) throw new Error(erro);
        };
        window.f52Abrir();
      });
      await pagina.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled);
      assert.equal(await pagina.evaluate(() => Boolean(window.testeDoEditor.motor)), caso !== "abertura");
      if (caso === "corrida") {
        await pagina.locator("#teste-largar").click();
        await pagina.waitForFunction(() => window.testeDoEditor.sim?.largou);
        await pagina.evaluate(() => window.f52Worker.dispatchEvent(new Event("messageerror")));
        await pagina.locator("#teste-situacao").getByRole("button", { name: "Recomeçar" }).click();
        await pagina.waitForFunction(() => window.testeDoEditor.sim && !window.testeDoEditor.motor);
      } else if (caso.endsWith("pendente")) {
        await pagina.evaluate(() => { window.f52Reter = true; });
        await pagina.waitForFunction(() => window.f52Retido && Boolean(window.testeDoEditor.quadroPendente));
        await pagina.evaluate(voltar => {
          const teste = window.testeDoEditor;
          window.f52SimAnterior = teste.sim;
          if (voltar) {
            document.getElementById("teste-voltar").click();
            if (teste.sim || teste.motor || !document.getElementById("teste-externo").hidden) {
              throw new Error("Voltar deixou a rodada anterior ativa");
            }
            window.f52Abrir();
          } else document.getElementById("teste-recomecar").click();
          window.f52Reter = false;
        }, caso.startsWith("voltar"));
        await pagina.waitForFunction(() => {
          const teste = window.testeDoEditor;
          return teste.sim && teste.sim !== window.f52SimAnterior && teste.motor &&
            !document.getElementById("teste-largar").disabled;
        });
      }
      await pagina.locator("#teste-largar").click();
      await pagina.waitForFunction(() => window.testeDoEditor.sim?.largou && window.testeDoEditor.sim.passos > 0);
      assert.deepEqual(erros, []);
      anotar({ tipo: "ciclo", caso, passou: true });
    } finally {
      await context.close();
    }
  }
}

let browser;
try {
  if (gpuAtiva) conferirFilaDaRTX();
  browser = await chromium.launch({
    executablePath: fileURLToPath(new URL("./chromium.sh", import.meta.url)), headless: false,
    args: ["--ozone-platform=x11", "--window-size=1366,800", ...(gpuAtiva
      ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
      : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])],
  });
  const { gpu } = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const { '2d_canvas': canvas, rasterization: raster } = gpu.featureStatus;
  const renderer = gpu.auxAttributes.glRenderer;
  const escopo = execFileSync("systemctl", ["--user", "show", process.env.F46_ESCOPO + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(escopo, "4294967296");
  const recurso = gpuAtiva ? "enabled" : "disabled_software";
  assert.equal(canvas, recurso);
  assert.equal(raster, recurso);
  assert.match(renderer, gpuAtiva ? /NVIDIA/i : /SwiftShader/i);
  if (controles) {
    assert.equal(perfilDosControles.base, fonte.original);
    assert.equal(perfilDosControles.canvas, canvas);
    assert.equal(perfilDosControles.raster, raster);
    assert.equal(perfilDosControles.renderer, renderer);
    assert.equal(perfilDosControles.chromium, browser.version());
    assert.equal(perfilDosControles.cpusChromium, process.env.F52_BROWSER_CPUS);
    assert.equal(perfilDosControles.cdp, cdpTaxa);
  }
  anotar({ tipo: "perfil", etapa, canvas, raster, renderer, chromium: browser.version(), escopo, node: process.version,
    base: fonte.original, revisao, cpusChromium: process.env.F52_BROWSER_CPUS, cpuNode: 19, cdp: cdpTaxa, data: new Date().toISOString() });
  await { pixel: pixels, tempo: tempos, ciclo }[etapa](browser);
} catch (erro) {
  if (!(erro instanceof FilaOcupada)) throw erro;
  anotar({ tipo: "fila", caminho: fila, motivo: erro.message });
  process.exitCode = 75;
} finally {
  try { await browser?.close(); }
  finally { await new Promise(ok => servidor.close(ok)); }
}
