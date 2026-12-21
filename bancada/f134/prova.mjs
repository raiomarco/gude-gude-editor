import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { capturarEditor, hashDoCanvas, medirTemasFrio, relogioFixo } from "./pagina.mjs";

const [modo, ...extras] = process.argv.slice(2);
assert(["imagem", "ganho"].includes(modo), "Uso: node bancada/f134/prova.mjs <imagem|ganho>");
const base = process.env.F134_BASE || "/tmp/gude-f134-base";
const alvo = process.env.F134_ALVO || "/tmp/gude-f134-impl";
const raizes = { antes: base, depois: alvo };
const log = (o) => console.log(JSON.stringify(o));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const chrome = process.env.CHROMIUM || "/usr/bin/chromium";
const pistas = {
  "tudo-caro": JSON.parse(readFileSync(new URL("../pistas-estresse/tudo-caro.json", import.meta.url))),
  cima4: null,
  "canhoes-198": JSON.parse(readFileSync(new URL("../pistas-estresse/canhoes-198.json", import.meta.url))),
};
const takes = Number(process.env.F134_TAKES || 5);

function argsDo(perfil) {
  const comum = ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"];
  return perfil === "rtx"
    ? [...comum, "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"]
  : [...comum, "--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
}

function injetarEditor(fonte) {
  return `${fonte}\nwindow.f134 = { abrirDefinicao, quadro, abrirTemas, fecharTemas };\n`;
}

async function servidor() {
  const cache = new Map();
  return new Promise((resolve) => {
    const s = createServer((req, res) => {
      const url = new URL(req.url, "http://127.0.0.1");
      const [, lado, ...partes] = url.pathname.split("/");
      const nome = partes.join("/");
      if (!raizes[lado] || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
      const chave = `${lado}/${nome}`;
      if (!cache.has(chave)) {
        const caminho = join(raizes[lado], nome);
        let corpo;
        if (nome.startsWith("bancada/")) {
          corpo = readFileSync(join("/tmp/gude-f134-aud", nome));
        } else if (nome === "editor.js") {
          corpo = injetarEditor(readFileSync(caminho, "utf8"));
        } else {
          corpo = readFileSync(caminho);
        }
        cache.set(chave, corpo);
      }
      const ext = nome.split(".").pop();
      res.setHeader("Content-Type", ({ html: "text/html", js: "text/javascript", css: "text/css", woff2: "font/woff2", mjs: "text/javascript" })[ext] || "application/octet-stream");
      res.end(cache.get(chave));
    });
    s.listen(0, "127.0.0.1", () => resolve({ s, porta: s.address().port }));
  });
}

async function confirmarRaster(browser, perfil) {
  const pagina = await browser.newPage();
  await pagina.goto("chrome://gpu");
  const canvas = pagina.locator("text=/^Canvas:/").first().locator("..");
  await canvas.locator(perfil === "rtx" ? ".feature-green" : ".feature-yellow").waitFor({ timeout: 15000 });
  await pagina.close();
}

async function sessao(browser, porta, lado, perfil, dpr) {
  const origem = `http://127.0.0.1:${porta}`;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: dpr });
  await ctx.route("**/*", (r) => r.request().url().startsWith(origem) ? r.continue() : r.abort());
  await ctx.addInitScript({ content: `${relogioFixo.toString()}; relogioFixo();` });
  const pagina = await ctx.newPage();
  await pagina.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await pagina.evaluate(async () => {
    window.B = await import("./blocos.js");
    await document.fonts.ready;
  });
  return { ctx, pagina };
}

async function pistaNaPagina(pagina, id) {
  return pagina.evaluate(async (id) => {
    const B = window.B;
    if (id === "cima4") return B.PISTAS_OFICIAIS.cima4;
    const lado = document.location.pathname.split("/")[1];
    return fetch(`/${lado}/bancada/pistas-estresse/${id}.json`).then((r) => r.json());
  }, id);
}

async function rodadaImagem(perfil, dpr) {
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: argsDo(perfil) });
  const { s, porta } = await servidor();
  const resultados = { antes: {}, depois: {} };
  try {
    await confirmarRaster(browser, perfil);
    for (const aquecimento of [false, true]) {
      for (const id of Object.keys(pistas)) {
        for (const lado of ["antes", "depois"]) {
          const chave = `${id}/${aquecimento ? "quente" : "frio"}`;
          resultados[lado][chave] ||= [];
          for (let t = 0; t < takes; t++) {
            while (loadavg()[0] > 60) await new Promise((r) => setTimeout(r, 20000));
            const { ctx, pagina } = await sessao(browser, porta, lado, perfil, dpr);
            await pagina.evaluate(async () => { window.f134Pagina = await import(`/${location.pathname.split("/")[1]}/bancada/f134/pagina.mjs`); });
            const def = await pistaNaPagina(pagina, id);
            const captura = await pagina.evaluate(async ({ def, aquecimento }) => window.f134Pagina.capturarEditor({ pista: def, aquecimento }), { def, aquecimento });
            resultados[lado][chave].push(captura);
            log({ tipo: "imagem", perfil, dpr, lado, id, aquecimento, t, load1: loadavg()[0], captura });
            await ctx.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
    await new Promise((r) => s.close(r));
  }
  const falhas = [];
  for (const id of Object.keys(pistas)) for (const temp of ["frio", "quente"]) {
    const chave = `${id}/${temp}`;
    for (const lado of ["antes", "depois"]) {
      const runs = resultados[lado][chave];
      const conjuntos = { abertura: new Set(), mini: runs.map((r) => JSON.stringify(r.miniaturas.map((m) => m.hash).sort())) };
      runs.forEach((r) => conjuntos.abertura.add(r.abertura));
      if (lado === "depois") {
        const baseAb = new Set(resultados.antes[chave].map((r) => r.abertura));
        const baseMini = new Set(resultados.antes[chave].map((r) => JSON.stringify(r.miniaturas.map((m) => m.hash).sort())));
        for (const r of runs) {
          if (!baseAb.has(r.abertura)) falhas.push({ chave, campo: "abertura", hash: r.abertura });
          const mh = JSON.stringify(r.miniaturas.map((m) => m.hash).sort());
          if (!baseMini.has(mh)) falhas.push({ chave, campo: "miniaturas", hash: mh });
        }
      }
    }
  }
  assert.equal(falhas.length, 0, JSON.stringify(falhas, null, 2));
  log({ tipo: "imagem-ok", perfil, dpr, falhas: 0 });
}

async function medirGanhoTomada(porta, lado, perfil, dpr, id) {
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: argsDo(perfil) });
  try {
    await confirmarRaster(browser, perfil);
    const { ctx, pagina } = await sessao(browser, porta, lado, perfil, dpr);
    await pagina.evaluate(async () => { window.f134Pagina = await import(`/${location.pathname.split("/")[1]}/bancada/f134/pagina.mjs`); });
    const def = await pistaNaPagina(pagina, id);
    const tempo = await pagina.evaluate(async (def) => {
      window.f134.abrirDefinicao(def);
      return window.f134Pagina.medirTemasFrio();
    }, def);
    await ctx.close();
    return tempo;
  } finally {
    await browser.close();
  }
}

async function rodadaGanho(perfil, dpr) {
  const { s, porta } = await servidor();
  const trios = [];
  try {
    for (const id of Object.keys(pistas)) {
      for (let trio = 0; trio < 7; trio++) {
        const par = trio % 2 ? ["depois", "antes", "depois"] : ["antes", "depois", "antes"];
        const ms = [];
        for (const lado of par) {
          while (loadavg()[0] > 60) await new Promise((r) => setTimeout(r, 20000));
          ms.push(await medirGanhoTomada(porta, lado, perfil, dpr, id));
        }
        const [A, B, Ap] = ms, M = (A + Ap) / 2;
        const linha = { perfil, dpr, id, trio, A, B, Ap, M, ganho: M ? 100 * (M - B) / M : 0, ruido: M ? 100 * Math.abs(A - Ap) / M : 0, load1: loadavg()[0] };
        trios.push(linha);
        log({ tipo: "ganho", ...linha });
      }
    }
  } finally {
    await new Promise((r) => s.close(r));
  }
  return trios;
}

if (modo === "imagem") {
  for (const perfil of ["software", "rtx"]) for (const dpr of [1, 2]) await rodadaImagem(perfil, dpr);
} else {
  const tabela = [];
  for (const perfil of ["software", "rtx"]) for (const dpr of [1, 2]) tabela.push(...await rodadaGanho(perfil, dpr));
  log({ tipo: "ganho-resumo", trios: tabela.length });
}