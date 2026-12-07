import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentar, usarWorkerNaFita } from "./instrumentar.mjs";
import { abrir, janela, malhaDoAtlas, provar, relogio } from "./pagina.mjs";

const [modo, perfil, candidata, filtro = process.env.F73_FILTRO] = process.argv.slice(2);
const base = process.env.F73_BASE ?? "2e26feb", v27 = "0741412";
const taxa = { b: 4, c: 6, rtx: 1 }[perfil];
const gpu = perfil === "rtx";
const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const escopo = process.env.F73_SCOPE;
const copias = { base, aa: base, candidata, v27 };
if (process.env.F73_COMPARAR) copias.extra = process.env.F73_COMPARAR;
const idsAbertura = process.env.F73_ISOLAR_ABERTURA === "1"
  ? ["base", "sem-sonda", "abertura-antes"]
  : (process.env.F73_IDS_ABERTURA ?? "v27,base,candidata").split(",");
if (idsAbertura.includes("sem-sonda")) copias["sem-sonda"] = copias["abertura-antes"] = base;
const sondas = (process.env.F73_SONDAS ?? "").split(",").filter(Boolean);
for (const sonda of sondas) copias["sonda-" + sonda] = base;
const tamanhos = (process.env.F73_TAMANHOS ?? "1280x720").split(",").map(t => t.split("x").map(Number));
const dprs = (process.env.F73_DPRS ?? "1,2").split(",").map(Number);
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", svg: "image/svg+xml", json: "application/json", woff2: "font/woff2" };
const cache = new Map();
const ler = (ref, caminho) => execFileSync("git", ["show", ref + ":" + caminho], {
  cwd: raiz, maxBuffer: 10 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
});
const emitir = d => console.log(JSON.stringify({ modo, perfil, ...d }));
const chaveDoCaso = ({ nome, w, h }) => `${nome}:${w}x${h}`;
const referenciaGravada = process.env.F73_REFERENCIA && new Map(readFileSync(process.env.F73_REFERENCIA, "utf8")
  .split("\n").filter(Boolean).map(linha => JSON.parse(linha))
  .filter(d => d.tipo === "tomada" && d.perfil === perfil).map(d => [chaveDoCaso(d.caso), d]));

function substituirTrechoDoDesenho(texto, sonda) {
  const original = ler(v27, "desenho.js").toString();
  function trocar(fonte, inicio, fim) {
    const de = fonte.indexOf(inicio), ate = fonte.indexOf(fim, de);
    const a = original.indexOf(inicio), b = original.indexOf(fim, a);
    assert(de >= 0 && ate > de && a >= 0 && b > a, sonda);
    return fonte.slice(0, de) + original.slice(a, b) + fonte.slice(ate);
  }
  if (sonda === "desenho-v27") return original;
  if (sonda === "piso-v27") {
    const trecho = "const caminho = caminhoDoPisoDoLadrilho(cacheDoPiso, pisos);";
    assert(texto.includes(trecho), sonda);
    return texto.replace(trecho, "const caminho = null;");
  }
  if (sonda === "postes-tudo-v27") {
    return substituirTrechoDoDesenho(substituirTrechoDoDesenho(texto, "postes-v27"), "postes-laco-v27");
  }
  if (["canhao-v27", "quadro-v27"].includes(sonda) && !texto.includes("function pincelCego(")) {
    const cego = original.slice(original.indexOf("const SO_PINTA"), original.indexOf("function recorteDaTela("));
    texto = texto.replace("function recorteDaTela(", cego + "function recorteDaTela(");
  }
  if (sonda === "canhao-pouso-v27") {
    texto = substituirTrechoDoDesenho(texto, "canhao-v27");
    return trocar(texto, "  for (const c of pista.canhoes || []) {", "// PORTAL: o lado de trás");
  }
  if (["pincel-v27", "quadro-v27", "canhao-rotores-v27"].includes(sonda)) {
    texto = trocar(texto, "function desenharRotor(", "// CANHÃO (refeito em 28/11");
    if (sonda === "quadro-v27") return trocar(texto, "export function desenharQuadro(", "// A PLATAFORMA (tudo o que");
    texto = substituirTrechoDoDesenho(texto, "canhao-v27");
    if (sonda === "pincel-v27") texto = trocar(texto, "  for (const c of pista.canhoes || []) {", "// PORTAL: o lado de trás");
    texto = trocar(texto, "const rotores = sim.rotores || []", "// BUMPER e CAIXA: as laterais");
    const topo = /^  rotores\.forEach\(.*"topo".*$/m;
    assert.match(texto, topo); assert.match(original, topo);
    return texto.replace(topo, original.match(topo)[0]);
  }
  const [inicio, fim] = {
    "atlas-v27": ["function atlasDasBolinhas(", "// TURBO: o mesmo visual"],
    "turbo-v27": ["function turboNoChao(", "// AS SETAS DO TURBO"],
    "postes-v27": ["function topoDoPoste(", "// ---------- Um quadro"],
    "postes-laco-v27": ["const [qx, qy] = alto(v.poste)", "rotores.forEach((r, i)"],
    "plataforma-v27": ["function desenharPlataforma(", "// ---------- LADRILHOS"],
    "canhao-v27": ["// CANHÃO: o cano por cima", "// CHOQUE NO AR: o pulso leve"],
  }[sonda];
  return trocar(texto, inicio, fim);
}

const servidor = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/") return res.setHeader("Content-Type", "text/html").end("<!doctype html><body>");
  const [, id, ...partes] = url.split("/");
  const arquivo = partes.join("/");
  if (!/^[\w./-]+$/.test(arquivo) || partes.includes("..") || (id !== "apoio" && !copias[id])) {
    return res.writeHead(404).end();
  }
  try {
    if (!cache.has(url)) {
      let corpo;
      if (id === "apoio") {
        const nome = arquivo === "quadros.mjs" ? "desenho-deterministico/quadros.mjs" : arquivo;
        corpo = arquivo === "camera.mjs" ? readFileSync(new URL("./camera.mjs", import.meta.url)) :
          arquivo === "quadros.mjs" ? usarWorkerNaFita(readFileSync(join(process.env.TMPDIR, "quadros.mjs"), "utf8")) :
          ler(base, "bancada/" + nome);
        if (arquivo === "queda/queda.mjs") corpo = corpo.toString() + "\nexport { lugaresEspalhados };\n";
      } else {
        corpo = ler(copias[id], arquivo);
        if (["externo.js", "desenho.js", "teste-no-worker.js", "teste-worker.js", "bolinhas.js"].includes(arquivo)) {
          let sonda = id.startsWith("sonda-") ? id.slice(6) : id === "candidata" ? process.env.F73_SONDA :
            id === "extra" ? process.env.F73_SONDA_EXTRA : id === "base" && modo === "perfil" ? process.env.F73_SONDA_BASE : undefined;
          if (arquivo === "desenho.js" && sonda?.endsWith("-v27")) {
            corpo = substituirTrechoDoDesenho(corpo.toString(), sonda);
            sonda = undefined;
          }
          corpo = instrumentar(arquivo, corpo.toString(), modo === "pixel" ? "fita" : modo, sonda);
          if (arquivo === "desenho.js" && process.env.F73_OMITIR_CANHAO) {
            const bloco = Number(process.env.F73_OMITIR_CANHAO);
            const laco = /^  for \(const c of \[\.\.\.\(pista\.canhoes .*\.sort\(.+\) \{$/m;
            assert(Number.isInteger(bloco));
            assert.match(corpo, laco);
            corpo = corpo.replace(laco, `$&\n    if (c.bloco === ${bloco}) continue;`);
          }
          if (arquivo === "desenho.js" && process.env.F73_CANHAO_ESTADO) {
            const bloco = Number(process.env.F73_CANHAO_ESTADO);
            const ponto = "const cobre = (d.visual.larguraParede || 18) / 2 + 3, P = c.ateAsParedes2;";
            assert(Number.isInteger(bloco) && corpo.includes(ponto));
            corpo = corpo.replace(ponto, `$&\n  if (c.bloco === ${bloco}) window.f73Canhao = {
              de: c.de, dir: c.dir, dimensoes: P, matriz: ctx.getTransform().toFloat64Array().toString(),
              alfa: ctx.globalAlpha, composicao: ctx.globalCompositeOperation, ponta: ctx.lineCap,
              juncao: ctx.lineJoin, largura: ctx.lineWidth, limiteDeJuncao: ctx.miterLimit,
              filtro: ctx.filter, borrado: ctx.shadowBlur, sombra: ctx.shadowColor,
            };`);
          }
          if (modo === "abertura" && arquivo === "externo.js" && id !== "v27" && process.env.F73_ABERTURA_SEM_SONDA !== "1") {
            const leitura = "usaRasterDeCobertura(tela.ownerDocument)";
            if (id === "sem-sonda") corpo = corpo.replace(leitura, "false");
            else {
              corpo = corpo.replace(leitura, `(window.f69.assinaturaRaster = ${leitura})`);
              if (id === "abertura-antes") corpo = corpo.replace("desenharSimples(SIM_VAZIO,",
                `${leitura}; desenharSimples(SIM_VAZIO,`);
            }
          }
        }
      }
      cache.set(url, corpo);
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

const casos = [];
for (const [w, h] of tamanhos) for (const pista of ["cima4", "tudo-caro"]) {
  for (const queda of [false, true]) {
    for (const dpr of ["prova", "pixel", "abertura"].includes(modo) ? dprs : [1]) {
      const nome = [pista, queda ? "queda" : "normal", dpr].join("-");
      if (!filtro || new RegExp(filtro).test(nome)) casos.push({ pista, queda, dpr, nome, w, h });
    }
  }
}
assert(casos.length, "Sem cenários selecionados");

async function emPagina(browser, id, caso, medir, somenteAbertura = modo === "abertura") {
  const context = await browser.newContext({ viewport: { width: caso.w, height: caso.h }, deviceScaleFactor: caso.dpr });
  const pagina = await context.newPage();
  const erros = [];
  let workers = 0;
  pagina.on("pageerror", erro => erros.push(erro.message));
  pagina.on("worker", () => workers++);
  const worker = !id.startsWith("v27") && !process.env.F73_SEM_WORKER?.split(",").includes(id);
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await context.addInitScript(relogio, { fixo: modo === "prova" || somenteAbertura,
      caminhos: process.env.F73_DIAGNOSTICO_CAMINHOS === "1" });
    const endereco = origem + "/" + id + "/index.html" + (worker ? "?worker=1" : "");
    for (let tentativa = 0; ; tentativa++) {
      try {
        await pagina.goto(endereco);
        await pagina.waitForFunction(() => window.f69 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });
        break;
      } catch (erro) {
        if (tentativa) throw new Error(`O módulo do Testar não inicializou em ${id} (${caso.nome}). ${erros.join(" ")}`, { cause: erro });
        emitir({ tipo: "repeticao", caso, id, motivo: "O módulo do Testar ainda não inicializou", erros: [...erros] });
        erros.length = 0;
        workers = 0;
      }
    }
    const config = await pagina.evaluate(abrir, { ...caso, worker, espalhar: process.env.F73_DENSO !== "1", somenteAbertura });
    if (somenteAbertura) {
      assert.deepEqual(erros, []);
      return config;
    }
    assert.equal(workers, Number(worker));
    const cdp = await context.newCDPSession(pagina);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: modo === "prova" ? 1 : taxa });
    let completo;
    if (modo === "perfil") {
      completo = new Promise(ok => cdp.once("Tracing.tracingComplete", ok));
      await cdp.send("Tracing.start", { categories: "devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,benchmark" +
        (process.env.F73_SKIA ? ",disabled-by-default-skia,disabled-by-default-blink.graphics" : ""), transferMode: "ReturnAsStream" });
    }
    const r = await pagina.evaluate(medir, { ...caso, worker, perfil: modo === "perfil", ms: Number(process.env.F73_MS ?? 6200),
      corteOcupado: process.env.F73_PROVA_PISO_OCUPADO === "1", dt: Number(process.env.F73_PROVA_DT) || undefined,
      capturar: process.env.F73_CAPTURAR ? Number(process.env.F73_CAPTURAR) : undefined,
      diagnostico: process.env.F73_DIAGNOSTICO_QUADRO ? Number(process.env.F73_DIAGNOSTICO_QUADRO) : undefined,
      imagens: process.env.F73_DIAGNOSTICO_IMAGENS === "1",
      leituras: process.env.F73_LEITURAS_QUADRO ? Number(process.env.F73_LEITURAS_QUADRO) : undefined,
      limparQuadro: process.env.F73_LIMPAR_QUADRO ? Number(process.env.F73_LIMPAR_QUADRO) : undefined });
    if (r.captura) {
      writeFileSync(join(process.env.TMPDIR, `${id}-${copias[id]}-${worker ? "worker" : "pagina"}-${caso.nome}-${caso.w}x${caso.h}.png`), Buffer.from(r.captura, "base64"));
      delete r.captura;
    }
    if (completo) {
      await cdp.send("Tracing.end");
      const { stream } = await completo;
      const pedacos = [];
      while (true) {
        const p = await cdp.send("IO.read", { handle: stream });
        pedacos.push(Buffer.from(p.data, p.base64Encoded ? "base64" : "utf8"));
        if (p.eof) break;
      }
      await cdp.send("IO.close", { handle: stream });
      writeFileSync(join(process.env.TMPDIR, "trace-" + caso.nome + ".json"), Buffer.concat(pedacos));
    }
    assert.deepEqual(erros, []);
    assert(!r.erro && !r.pausou);
    return { config, carga: loadavg()[0], ...r };
  } finally {
    await context.close();
  }
}

async function fita(browser, caso) {
  const context = await browser.newContext({ viewport: { width: caso.w, height: caso.h }, deviceScaleFactor: caso.dpr });
  const pagina = await context.newPage();
  const erros = [];
  pagina.on("pageerror", erro => erros.push(erro.message));
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await pagina.goto(origem);
    const ids = ["base", "aa", ...(sondas.length ? sondas.map(s => "sonda-" + s) : ["candidata"])];
    const quadros = modo === "pixel" || sondas.length || process.env.F73_SONDA ? 24 : 18;
    const opcoes = { base: "base", ids, w: caso.w, h: caso.h, dpr: caso.dpr, n: 1000,
      quadros: Number(process.env.F73_QUADROS ?? quadros), flush: "pixel", modo: "3d",
      cena: caso.pista === "cima4" ? "f35" : "a8",
      vista: caso.queda ? "toda" : "toda-normal", pista: caso.pista };
    const config = await pagina.evaluate(async opcoes => (await import("/apoio/quadros.mjs")).preparar(opcoes), opcoes);
    assert.match(config.assinatura, /^[a-f0-9]{8}$/);
    assert(caso.queda ? config.cobertura.cortes >= 2 : config.cobertura.cortes === 0);
    const contarAtlas = () => sondas.includes("contagem") ? pagina.evaluate(() => globalThis.f73Atlas.splice(0)) : undefined;
    if (modo === "pixel") {
      const hashes = {};
      for (const id of ids) hashes[id] = await pagina.evaluate(id => f40Prova(id), id);
      const diffs = Object.fromEntries(ids.slice(1).map(id => [id, hashes.base.flatMap(
        (hash, i) => hashes[id][i] === hash ? [] : [i - config.cobertura.aquecimento])]));
      assert.deepEqual(erros, []);
      const exemplo = diffs.candidata?.length && process.env.F73_AMOSTRAR === "1"
        ? await pagina.evaluate(i => f71PrimeiroDiff("candidata", i), diffs.candidata[0] + config.cobertura.aquecimento)
        : undefined;
      emitir({ tipo: "tomada", caso, config, diffs, hashes, exemplo });
      return Object.values(diffs).every(quadros => !quadros.length);
    }
    const cdp = await context.newCDPSession(pagina);
    const sistema = await browser.newBrowserCDPSession();
    const { processInfo } = await sistema.send("SystemInfo.getProcessInfo");
    const cpu = gpu ? "8" : "24";
    for (const { id, type } of processInfo) {
      if (type === "renderer") execFileSync("taskset", ["-pc", cpu, String(id)]);
    }
    const desacelerar = rate => cdp.send("Emulation.setCPUThrottlingRate", { rate });
    if (perfil !== "c") await desacelerar(taxa);
    for (let par = sondas.length ? 1 : 0; par <= Number(process.env.F73_PARES ?? 5); par++) {
      const aquecerCurto = par === 0 && perfil === "c";
      let tomadas;
      if (perfil === "c") {
        await pagina.evaluate(ids => f40MontarGrupo(ids), ids);
        await desacelerar(taxa);
        try {
          tomadas = await pagina.evaluate(({ par, aquecerCurto }) =>
            f40RodarGrupo(par, aquecerCurto), { par, aquecerCurto });
        } finally {
          await desacelerar(1);
          await pagina.evaluate(() => f40LimparGrupo());
        }
      } else tomadas = await pagina.evaluate(({ ids, par }) => f40Entrelaçar(ids, par), { ids, par });
      for (const medida of tomadas) assert.equal(medida.quadrosMs.length, aquecerCurto ? 3 : opcoes.quadros);
      assert.deepEqual(erros, []);
      if (par) emitir({ tipo: "tomada", caso, par, config, ids, tomadas, atlas: await contarAtlas(), carga: loadavg()[0] });
    }
  } finally {
    await context.close();
  }
}

async function prova(browser, caso) {
  const originais = [await emPagina(browser, "v27", caso, provar), await emPagina(browser, "v27", caso, provar)];
  const aberturas = originais.map(r => r.abertura);
  // A F65 encontrou variação só na abertura da Maratona na RTX.
  // Repete a corrida inteira para o A/A e coleta as aberturas extras à parte.
  let minimo = Math.max(Number(process.env.F73_REPRODUCOES_V27 ?? 2),
    gpu && caso.pista === "cima4" ? 5 : 2);
  if (aberturas[0] !== aberturas[1]) minimo = Math.max(5, minimo);
  while (aberturas.length < minimo) {
    aberturas.push((await emPagina(browser, "v27", caso, null, true)).rgba);
    if (aberturas.at(-1) !== aberturas[0]) minimo = Math.max(5, minimo);
  }
  const controle = await emPagina(browser, "base", caso, provar);
  const alvo = await emPagina(browser, "candidata", caso, provar);
  const extra = copias.extra ? await emPagina(browser, "extra", caso, provar) : null;
  const esperado = originais[0];
  const variantesPrimeiro = new Set(aberturas);
  const comparar = amostra => {
    assert.equal(amostra.quadros.length, esperado.quadros.length);
    assert.deepEqual(amostra.cortes, esperado.cortes);
    const diffs = [], rgba = [], estados = [];
    for (const [i, ref] of esperado.quadros.entries()) {
      const { rgba: a, ...fisicaA } = ref;
      const { rgba: b, ...fisicaB } = amostra.quadros[i];
      if (a !== b) rgba.push(i);
      if (JSON.stringify(fisicaA) !== JSON.stringify(fisicaB)) estados.push(i);
      if (rgba.at(-1) === i || estados.at(-1) === i) diffs.push({ i, ref, alvo: amostra.quadros[i] });
    }
    return { rgba, estados, primeira: amostra.abertura, aberturaIgual: variantesPrimeiro.has(amostra.abertura), diffs };
  };
  const aa = originais.slice(1).map(comparar), b = comparar(controle), cand = comparar(alvo);
  emitir({ tipo: "tomada", caso, reproducoes: originais.length, aberturasV27: aberturas.length, quadros: esperado.quadros.length,
    variantesPrimeiro: [...variantesPrimeiro], aa, base: b, candidata: cand, cortes: alvo.cortes,
    final: alvo.quadros.at(-1), ...(extra && { extra: comparar(extra) }),
    cobertura: Object.fromEntries(["voos", "pulos", "vivos", "quedas"].map(k =>
      [k, Math.max(...alvo.quadros.map(q => q[k]))])),
    estadoDoCanhao: process.env.F73_CANHAO_ESTADO && { v27: esperado.canhao, base: controle.canhao,
      candidata: alvo.canhao, extra: extra?.canhao },
    hashes: Object.fromEntries([["v27", esperado], ["base", controle], ["candidata", alvo]].map(([id, r]) =>
      [id, r.quadros.map(({ rgba, assinatura, fisica }) => [rgba, assinatura, fisica])])) });
  // A abertura é no Simples, antes de o atlas existir. A referência e a
  // candidata precisam coincidir. A variação do controle fica no registro.
  return [...aa, cand].every(r => r.aberturaIgual && !r.rgba.length && !r.estados.length) &&
    !b.rgba.length && !b.estados.length;
}

async function revalidar(browser, caso) {
  const ref = referenciaGravada.get(chaveDoCaso(caso));
  assert(ref && ref.aa.every(r => !r.rgba.length && !r.estados.length));
  const alvo = await emPagina(browser, "candidata", caso, provar);
  const hashes = alvo.quadros.map(({ rgba, assinatura, fisica }) => [rgba, assinatura, fisica]);
  assert.equal(hashes.length, ref.quadros);
  assert.deepEqual(alvo.cortes, ref.cortes);
  const rgba = [], fisica = [];
  for (const [i, [imagem, assinatura, poses]] of hashes.entries()) {
    const [imagemRef, assinaturaRef, posesRef] = ref.hashes.v27[i];
    if (imagem !== imagemRef) rgba.push(i);
    if (assinatura !== assinaturaRef || poses !== posesRef) fisica.push(i);
  }
  const aberturaIgual = ref.variantesPrimeiro.includes(alvo.abertura);
  if (alvo.diagnostico) {
    const nome = `${copias.candidata}-${caso.nome}-${process.env.F73_SEM_WORKER?.includes("candidata") ? "pagina" : "worker"}`;
    writeFileSync(join(process.env.TMPDIR, `diagnostico-${nome}.json`), JSON.stringify(alvo.diagnostico));
  }
  emitir({ tipo: "revalidacao", caso, quadros: hashes.length, abertura: alvo.abertura, aberturaIgual, rgba, fisica, hashes,
    leituras: alvo.leituras });
  return aberturaIgual && !rgba.length && !fisica.length;
}

async function janelaComControlesAdjacentes(browser, caso, pares) {
  let anterior = await emPagina(browser, "base", caso, janela);
  for (let par = 1; par <= pares; par++) {
    const alvo = await emPagina(browser, "candidata", caso, janela);
    const posterior = await emPagina(browser, "base", caso, janela);
    emitir({ tipo: "tomada", caso, par, id: "base", controle: par - 1, ...anterior });
    emitir({ tipo: "tomada", caso, par, id: "candidata", ...alvo });
    emitir({ tipo: "tomada", caso, par, id: "aa", controle: par, ...posterior });
    anterior = posterior;
  }
}

let browser;
try {
  const args = gpu
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
    : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  args.push("--ozone-platform=x11", "--window-size=1366,800");
  browser = await chromium.launch({ executablePath: launcher, headless: false, args });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu: info } = await cdp.send("SystemInfo.getInfo");
  const canvas = info.featureStatus["2d_canvas"], raster = info.featureStatus.rasterization;
  const renderer = info.auxAttributes.glRenderer;
  const esperado = gpu ? "enabled" : "disabled_software";
  assert.equal(canvas, esperado);
  assert.equal(raster, esperado);
  assert.match(renderer, gpu ? /NVIDIA/i : /SwiftShader/i);
  const memory = execFileSync("systemctl", ["--user", "show", escopo + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(memory, "4294967296");
  emitir({ tipo: "ambiente", taxa, canvas, raster, renderer, memory, base, v27, candidata,
    cpus: process.env.F73_CPUS, cpuNode: 28, chromium: browser.version(), node: process.version, data: new Date().toISOString() });
  if (modo === "malha") {
    const pagina = await browser.newPage();
    await pagina.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await pagina.goto(origem);
    const malha = await pagina.evaluate(malhaDoAtlas);
    emitir({ tipo: "malha", ...malha });
    if (malha.divergencias.length || (gpu ? malha.parciais !== 0 : !malha.parciais)) process.exitCode = 1;
  } else if (modo === "abertura") {
    for (const caso of casos) {
      for (let repeticao = 1; repeticao <= Number(process.env.F73_REPRODUCOES_V27 ?? 5); repeticao++) {
        for (const id of idsAbertura) {
          emitir({ tipo: "tomada", caso, id, repeticao, ...await emPagina(browser, id, caso) });
        }
      }
    }
  } else if (modo === "perfil") {
    for (const caso of casos) emitir({ tipo: "tomada", caso, ...await emPagina(browser, "base", caso, janela) });
  } else if (modo === "janela") {
    assert(candidata);
    const pares = Number(process.env.F73_PARES ?? 5);
    for (const caso of casos) {
      if (perfil === "c") {
        await janelaComControlesAdjacentes(browser, caso, pares);
        continue;
      }
      for (let par = 1; par <= pares; par++) {
        const ordem = par % 2 ? ["base", "candidata", "aa"] : ["aa", "candidata", "base"];
        for (const id of ordem) {
          emitir({ tipo: "tomada", caso, par, id, ...await emPagina(browser, id, caso, janela) });
        }
      }
    }
  } else if (modo === "pixel") {
    assert(candidata);
    for (const caso of casos) if (!await fita(browser, caso)) process.exitCode = 1;
  } else if (modo === "fita") {
    assert(candidata);
    for (const caso of casos) await fita(browser, caso);
  } else if (modo === "prova") {
    assert(candidata);
    const inicio = Number(process.env.F73_INICIO_CASO ?? 1);
    assert(Number.isInteger(inicio) && inicio >= 1 && inicio <= casos.length);
    const lista = process.env.F73_CANDIDATAS?.split(",") ?? [candidata];
    for (const ref of lista) {
      copias.candidata = ref.replace(/:pagina$/, "");
      const semWorker = process.env.F73_SEM_WORKER;
      if (ref !== candidata || lista.length > 1) {
        for (const url of cache.keys()) if (url.startsWith("/candidata/")) cache.delete(url);
        let temWorker = true;
        try { ler(copias.candidata, "teste-no-worker.js"); } catch { temWorker = false; }
        if (ref.endsWith(":pagina") || !temWorker) process.env.F73_SEM_WORKER = [semWorker, "candidata"].filter(Boolean).join(",");
      }
      emitir({ tipo: "candidata", ref, semWorker: process.env.F73_SEM_WORKER });
      try {
        for (const caso of casos.slice(inicio - 1)) {
          try {
            if (await (referenciaGravada ? revalidar : prova)(browser, caso)) continue;
          } catch (erro) {
            if (!process.env.F73_CANDIDATAS) throw erro;
            emitir({ tipo: "erro", caso, ref, erro: String(erro), causa: String(erro.cause ?? "") });
          }
          process.exitCode = 1;
          if (process.env.F73_PARAR_PROVA === "1") break;
        }
      } finally {
        if (semWorker === undefined) delete process.env.F73_SEM_WORKER;
        else process.env.F73_SEM_WORKER = semWorker;
      }
    }
  } else throw Error("Modo desconhecido: " + modo);
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
