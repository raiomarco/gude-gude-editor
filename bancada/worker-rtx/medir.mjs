import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instalarRelogio, provar, medir } from "./pagina.mjs";

const [modoExecucao, filtro] = process.argv.slice(2);
const etapa = modoExecucao === "aa" ? "pixel" : modoExecucao;
assert(["pixel", "tempo"].includes(etapa), "Uso: medir.mjs <pixel|tempo> [filtro]");
const raiz = fileURLToPath(new URL("../../", import.meta.url));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ||
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const fonte = { original: "0741412", anterior: "5047756", candidato: null, apoio: "bancada-2.7" };
if (process.env.F47_AAA) fonte.candidato = "0741412";
const cache = new Map();
const tipos = { html: "text/html", js: "text/javascript", svg: "image/svg+xml", json: "application/json" };
const anotar = dados => console.log(JSON.stringify(dados));

function gancho(codigo, padrao, trecho) {
  assert.match(codigo, padrao);
  return codigo.replace(padrao, trecho);
}
function instrumentar(arquivo, codigo, id) {
  if (arquivo === "desenho.js" && (process.env.F47_SEM_BOLINHAS || (process.env.F47_ETAPAS && (!process.env.F47_SO_CANDIDATO || id === "candidato")))) {
    if (process.env.F47_SEM_BOLINHAS) codigo = gancho(codigo, /if \(pula\.has\("bolinhas"\)\) vivas\.length = 0;/, 'vivas.length = 0;');
    if (process.env.F47_ETAPAS) {
      const etapa = nome => process.env.F47_ETAPAS === "1" || process.env.F47_ETAPAS === nome;
      if (etapa("fundo")) codigo = gancho(codigo, /ctx\.fillStyle = css\(d\.corDoCenario \|\| p\.terreno\); ctx\.fillRect\(0, 0, w, h\);/, '$&\n  window.f47Snapshot?.(ctx.canvas, "fundo");');
      if (etapa("sombra")) codigo = gancho(codigo, /if \(!pula\.has\("sombraPlataforma"\)\) ctx\.drawImage\(sp\.canvas, sp\.x0, sp\.y0, sp\.w, sp\.h\);/, '$&\n  window.f47Snapshot?.(ctx.canvas, "sombra");');
      if (etapa("ladrilhos")) codigo = gancho(codigo, /else desenharLadrilhos\(d, ctx, z, dpr, vis\);/, '$&\n  window.f47Snapshot?.(ctx.canvas, "ladrilhos");');
      if (etapa("antes-bolinhas")) codigo = gancho(codigo, /  const sc = d\.sombraDeContato;/, '  window.f47Snapshot?.(ctx.canvas, "antes-bolinhas");\n$&');
    }
  } else if (arquivo === "externo.js") {
    if (id === "candidato" && process.env.F47_PRE_FLUSH) {
      codigo = gancho(codigo, /^( +)desenharQuadro\(teste\.desenho, ctx,.+;$/m,
        '$1{ const c = new OffscreenCanvas(1, 1), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(ctx.canvas, 0, 0, 1, 1, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1); }\n$&');
    }
    if (id === "original" && process.env.F47_ASYNC_ORIGINAL) {
      codigo = gancho(codigo, /function quadro\(agora\) \{/, 'async function quadro(agora) {');
      codigo = gancho(codigo, /try \{ desenharQuadroDoTeste\(agora\);/, 'try { await desenharQuadroDoTeste(agora);');
      codigo = gancho(codigo, /function desenharQuadroDoTeste\(agora\) \{/, 'async function desenharQuadroDoTeste(agora) {');
      if (process.env.F47_POR_PASSO) {
        codigo = gancho(codigo, /if \(sim\.largou \|\| !noCheckpoint\(\)\) passo\(sim\);/, 'if (sim.largou || !noCheckpoint()) { passo(sim); await new Promise(ok => setTimeout(ok, 0)); }');
      } else codigo = gancho(codigo, /    medirLentidao\(performance\.now\(\) - inicio\);/, '$&\n    await new Promise(ok => setTimeout(ok, 0));');
    }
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
  const { dpr = 1 } = caso;
  const viewport = caso.extra ? { width: 800, height: 480 } : { width: 1280, height: 720 };
  const context = await browser.newContext({ viewport, deviceScaleFactor: dpr });
  const pagina = await context.newPage();
  const erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  const worker = id !== "original" && !process.env.F47_SYNC && !process.env.F47_AAA;
  try {
    await context.route("**/*", rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
    await context.addInitScript(instalarRelogio, etapa === "pixel");
    await pagina.goto(origem + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));
    const cdp = await context.newCDPSession(pagina);
    await pagina.evaluate(async () => {
      await document.fonts.ready;
      if (document.visibilityState !== "visible") throw Error("Janela invisível");
      window.f46.B = await import("./blocos.js");
      window.f46.F = await import("./fisica.js");
    });
    let r;
    if (etapa === "pixel") {
      if (process.env.F47_FONTES_NA_HORA) await pagina.evaluate(() => { window.f47FontesNaHora = true; });
      r = await pagina.evaluate(provar, { ...caso, worker, debug: Boolean(process.env.F47_DEBUG), intervaloReal: process.env.F47_SO_CANDIDATO && id !== "candidato" ? 0 : Number(process.env.F47_INTERVALO_REAL || 0) });
      if (r.pixelsDebug) writeFileSync(join(process.env.F46_TEMP, id + ".rgba"), Buffer.from(r.pixelsDebug, "base64"));
      if (r.traceDebug) writeFileSync(join(process.env.F46_TEMP, id + ".trace.json"), JSON.stringify(r.traceDebug));
      if (r.fontesDebug) writeFileSync(join(process.env.F46_TEMP, id + ".fontes.json"), JSON.stringify(r.fontesDebug));
      if (r.fontesNaHora) writeFileSync(join(process.env.F46_TEMP, id + ".fontes-na-hora.json"), JSON.stringify(r.fontesNaHora));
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
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      r = { abrir, ...await pagina.evaluate(medir, Number(process.env.F46_MS || 2200)) };
    }
    assert.deepEqual(erros, []);
    return r;
  } finally {
    await context.close();
  }
}

const digest = valor => createHash("sha256").update(JSON.stringify(valor)).digest("hex");
async function pixels(browser) {
  const casos = [];
  for (const pista of ["cima1", "cima4"]) for (const n of [200, 1000]) {
    for (const modo of ["simples", "3d"]) for (const queda of [false, true]) for (const dpr of [1, 2]) {
      casos.push({ pista, n, modo, queda, dpr });
    }
  }
  let falhas = 0, selecionados = 0;
  for (const caso of casos) {
    const chave = [caso.pista, caso.n, caso.modo, +caso.queda, caso.dpr].join("/");
    if (filtro && !new RegExp(filtro).test(chave)) continue;
    selecionados++;
    try {
      const tomar = id => tomada(browser, id, caso);
      const a = await tomar("original"), aa = await tomar("original");
      const b = modoExecucao === "aa" ? aa : await tomar("candidato");
      assert.equal(a.quadros.length, b.quadros.length);
      assert.equal(a.quadros.length, aa.quadros.length);
      if (caso.extra) assert(b.cobertura[caso.extra] > 0, `A fita não exercitou ${caso.extra}`);
      if (caso.queda && modoExecucao !== "aa") assert(b.cortes > 0 && b.recuos > 0 && b.cobertura.sairam > 0);
      if (caso.checkpoint) assert(b.cobertura.chegadas > 0, "O checkpoint não exercitou chegadas");
      const diferentes = (x, y) => x.flatMap((q, i) => JSON.stringify(q) === JSON.stringify(y[i]) ? [] : [{ i, a: q, b: y[i] }]);
      const descontrole = diferentes(a.quadros, aa.quadros), mudancas = diferentes(a.quadros, b.quadros);
      anotar({ tipo: modoExecucao, ...caso, quadros: a.quadros.length, aa: descontrole.length,
        rgba: mudancas.filter(({ a, b }) => a.rgba !== b.rgba).length, divergencias: mudancas.length,
        corte: b.cortes, esperas: b.esperas, recuos: b.recuos, passos: b.passos, cobertura: b.cobertura,
        hashes: [digest(a.quadros), digest(aa.quadros), digest(b.quadros)],
        ...(process.env.F47_DEBUG && { quadroDebug: [a.quadros[11], aa.quadros[11], b.quadros[11]] }),
        ...(process.env.F47_DEBUG && { fontes: [a.fontesDebug, aa.fontesDebug, b.fontesDebug], fontesNaHora: [a.fontesNaHora, aa.fontesNaHora, b.fontesNaHora] }),
        ...((descontrole.length || mudancas.length) && { detalhe: (descontrole.length ? descontrole : mudancas).slice(0, 4) }) });
      if (descontrole.length || mudancas.length) falhas++;
    } catch (erro) {
      falhas++;
      anotar({ tipo: "falha", ...caso, erro: erro.stack });
    }
  }
  assert(selecionados > 0, "Nenhum caso de pixels selecionado");
  assert.equal(falhas, 0, "Casos de pixels ou estado divergiram");
}

async function tempos(browser) {
  const comparacoes = {
    A: ["original", "original"], B: ["original", "candidato"], P: ["original", "anterior"],
  };
  let tomados = 0;
  for (const pista of ["cima4", "cima1"]) for (const modo of ["simples", "3d"]) {
    const caso = { pista, n: 1000, modo };
    if (filtro && !new RegExp(filtro).test(pista + "/" + modo)) continue;
    tomados++;
    for (let par = 1; par <= 5; par++) {
      const series = process.env.F46_PR ? ["A", "B", "P"] : ["A", "B"];
      if (par % 2 === 0) series.reverse();
      for (const tipo of series) {
        const lados = comparacoes[tipo].map((id, i) => ({ id, lado: i + 1 }));
        if (par % 2 === 0) lados.reverse();
        for (const { id, lado } of lados) {
          const r = await tomada(browser, id, caso);
          assert(r.quadros > 1 && r.passos > 0 && !r.erro && !r.pausou, JSON.stringify(r));
          anotar({ tipo: "tempo", pista, modo, par, serie: tipo, id, lado, carga: loadavg(), ...r });
        }
      }
    }
  }
  assert(tomados > 0, "Nenhum caso de tempo selecionado");
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: fileURLToPath(new URL("./chromium.sh", import.meta.url)), headless: false,
    args: ["--ozone-platform=x11", "--window-size=1366,800", "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
  });
  const { gpu } = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const { '2d_canvas': canvas, rasterization: raster } = gpu.featureStatus;
  const renderer = gpu.auxAttributes.glRenderer;
  const escopo = execFileSync("systemctl", ["--user", "show", process.env.F46_ESCOPO + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(escopo, "4294967296");
  assert.equal(canvas, "enabled");
  assert.equal(raster, "enabled");
  assert.match(renderer, /NVIDIA/i);
  anotar({ tipo: "perfil", etapa, canvas, raster, renderer, chromium: browser.version(), escopo, node: process.version,
    cpusChromium: "4-11", cpuNode: 2, cdp: etapa === "tempo" ? 4 : 1, data: new Date().toISOString() });
  await (etapa === "pixel" ? pixels(browser) : tempos(browser));
} finally {
  try { await browser?.close(); }
  finally { await new Promise(ok => servidor.close(ok)); }
}
