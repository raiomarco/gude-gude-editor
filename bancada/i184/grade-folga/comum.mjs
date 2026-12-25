// Comum aos roteiros da prova I182 (adaptado de origin/aud/f143b:bancada/f143b/navegador/comum.mjs).
// Compara v2.97 (d0b95eca) contra v297/grade-magra (c7f8fc07) no Chrome headless em software.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";

export const SHA_BASE = "d0b95eca";
export const SHA_CANDIDATA = process.env.CANDIDATA || "d9377623";

// V = v2.97 (referência)
// N = candidata sem folga (grade nunca enche pela folga; só confirmação sob demanda)
// S = candidata com folga em pedaços sorteados
// T = candidata com folga tudo de uma vez
// C = candidata com relógio e folga reais do Chrome (comportamento)
// F = candidata sem requestIdleCallback (Safari)
// X = controle: 1 pixel plantado no canvas (sobre a candidata)
// Z = controle: célula errada na grade (preencherLinha + confirmarCelula, sobre a candidata)
// K = controle: cancelamento (pararDePreencher) removido (com requestIdleCallback)
// KS = controle: cancelamento (pararDePreencher) removido (sem requestIdleCallback)
export const REFS = {
  V: SHA_BASE,
  N: SHA_CANDIDATA,
  S: SHA_CANDIDATA,
  T: SHA_CANDIDATA,
  C: SHA_CANDIDATA,
  F: SHA_CANDIDATA,
  X: SHA_CANDIDATA,
  Z: SHA_CANDIDATA,
  K: SHA_CANDIDATA,
  KS: SHA_CANDIDATA,
};

export const PONTOS = JSON.parse(readFileSync(new URL("pontos.json", import.meta.url), "utf8"));
const git = (...a) => execFileSync("git", a, { maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });

export const pistaDeEstresse = (id) =>
  id.startsWith("cima") ? null : JSON.parse(git("show", `origin/bancada-2.97:bancada/pistas-estresse/${id}.json`));

function resolverPlaywright() {
  if (process.env.PLAYWRIGHT_CORE && existsSync(process.env.PLAYWRIGHT_CORE)) return process.env.PLAYWRIGHT_CORE;
  const candidatos = [
    "/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs",
  ];
  for (const c of candidatos) if (existsSync(c)) return c;
  throw new Error("playwright-core não encontrado; defina PLAYWRIGHT_CORE");
}

function resolverChromium() {
  if (process.env.CHROMIUM && existsSync(process.env.CHROMIUM)) return process.env.CHROMIUM;
  const candidatos = [
    "/usr/bin/chromium",
    "/home/raiomarco/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
  ];
  for (const c of candidatos) if (existsSync(c)) return c;
  throw new Error("Chromium não encontrado; defina CHROMIUM");
}

function trocar(s, de, para, vezes = 1) {
  assert.equal(s.split(de).length - 1, vezes, `sonda: "${de}" deveria aparecer ${vezes}x`);
  return s.replaceAll(de, () => para);
}

function sondarExterno(s, lado) {
  s = trocar(s, lado === "V" ? "function aoTestar(def, aoVoltar) {" : "function aoTestar(def, aoVoltar, montada) {", (lado === "V" ? "function aoTestar(def, aoVoltar) {" : "function aoTestar(def, aoVoltar, montada) {") + " S.marca('entrada');");
  s = trocar(s, "const sim = criarSimulacao", "S.marca('montagem'); const sim = criarSimulacao");
  s = trocar(s, "teste.sim = sim; teste.largou = false;", "teste.sim = sim; S.montou(sim); teste.largou = false;");
  s = trocar(s, "if (sim.largou || !noCheckpoint()) passo(sim);", "if (sim.largou || !noCheckpoint()) { passo(sim); S.passos++; }");
  s = trocar(s, "medirLentidao(performance.now() - inicio);", "const msS = performance.now() - inicio; S.fisica = msS; medirLentidao(msS);", lado === "V" ? 1 : 2);
  s = trocar(s, "if (!teste.rodando) return;", "if (!teste.rodando) return; S.inicio(agora);");
  s = trocar(s, "desenharQuadroDoTeste(agora); }", "desenharQuadroDoTeste(agora); S.fim(teste, ctx, agora); }");
  s = trocar(s, "if (teste.sim) { liberar(teste.sim); teste.sim = null; }", "if (teste.sim) { S.troca(teste.sim); liberar(teste.sim); teste.sim = null; }", 2);
  s = trocar(s, "desenharQuadro(teste.desenho, ctx,", "S.camera(teste.cam); desenharQuadro(teste.desenho, ctx,");
  s = trocar(s, 'if (teste.modo === "simples") desenharSimples(', 'if (teste.modo === "simples") S.camera(teste.cam); if (teste.modo === "simples") desenharSimples(');
  s = trocar(s, "  if (voltar) voltar();\n}", "  S.saiu();\n  if (voltar) voltar();\n}");
  if (lado !== "V") {
    s = trocar(s, "  const adiantar = (prazo) => {", "  const adiantar = (prazo) => { S.entrouAdiantar(sim, prazo);");
    s = trocar(s, "  const pedir = () => {", "  const pedir = () => { S.entrouPedir(sim);");
    s = trocar(
      s,
      "if (prazo.timeRemaining() > 2) sim.completarCelulas(() => prazo.timeRemaining() < 1);",
      "S.folga(sim, prazo); if (prazo.timeRemaining() > 2) { const iniS = S.relogio(); sim.completarCelulas(() => prazo.timeRemaining() < 1); S.fatia(sim, iniS); }",
    );
    if (lado === "K" || lado === "KS") {
      // Controle: remove o cancelamento de preencherNaFolga ao montar nova simulação e ao sair do Testar
      s = trocar(s, "  pararDePreencher?.();\n", "  /* controle: cancelamento removido */\n", 2);
    }
  }
  return s;
}

function sondarEditor(s) {
  const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);";
  s = trocar(s, de, "  analise.erros = analise.erros.filter((e) => !e.campo);\n" + de);
  s = trocar(s, "checkpoints: checkpointsNoMundo()", "checkpoints: window.checkpointsDaBancada || checkpointsNoMundo()");
  return s + "\nwindow.abrirNaBancada = abrirDefinicao;";
}

const PREENCHER_LINHA = "  function preencherLinha(by, linha, n) {   // (n: qual das 8 linhas de células do bloco)\n";
const CELULA_LINHA = "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;";
const CONFIRMA = "function confirmarCelula(sim, c, k, i, j) {\n  const valor = refazerCelula(sim, c, i, j);\n  c.valores[k] = valor;\n  c.feitas[k] = 1;\n  return valor;\n}";

function sondarFisica(s, lado) {
  if (lado === "V") return s;
  s = trocar(s, PREENCHER_LINHA, PREENCHER_LINHA + "    globalThis.S?.linha?.();\n");
  s = trocar(
    s,
    CONFIRMA,
    "function confirmarCelula(sim, c, k, i, j) {\n  globalThis.S?.confirmou?.();\n  const valor = refazerCelula(sim, c, i, j);\n  c.valores[k] = valor;\n  c.feitas[k] = 1;\n  return valor;\n}",
  );
  if (lado === "Z") {
    // Controle: corrompe 1 a cada 97 células com zona > 0 tanto no preenchimento em fatias quanto na confirmação sob demanda
    s = trocar(
      s,
      CELULA_LINHA,
      CELULA_LINHA + " if (achada > 0 && (i * 31 + j) % 97 === 0) valores[base + deslocamento + i - i0] -= 2;",
    );
    s = trocar(
      s,
      "  c.valores[k] = valor;\n  c.feitas[k] = 1;\n  return valor;",
      "  const vZ = (valor >= 4 && (i * 31 + j) % 97 === 0) ? valor - 2 : valor;\n  c.valores[k] = vZ;\n  c.feitas[k] = 1;\n  return vZ;",
    );
  }
  return s;
}

export function arquivosDe(lados) {
  const arquivos = new Map();
  for (const lado of lados) {
    assert(REFS[lado], `lado desconhecido: ${lado}`);
    const ref = REFS[lado];
    const nomes = git("ls-tree", "-r", "--full-tree", "--name-only", ref)
      .toString()
      .split("\n")
      .filter((n) => /\.(html|js|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"));
    for (const nome of nomes) {
      let corpo = git("show", `${ref}:${nome}`);
      if (nome === "externo.js") corpo = Buffer.from(sondarExterno(corpo.toString("utf8"), lado));
      if (nome === "editor.js") corpo = Buffer.from(sondarEditor(corpo.toString("utf8")));
      if (nome === "fisica.js") corpo = Buffer.from(sondarFisica(corpo.toString("utf8"), lado));
      arquivos.set(`${lado}/${nome}`, corpo);
    }
  }
  return arquivos;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export async function servir(lados, receber) {
  const arquivos = arquivosDe(lados);
  const s = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (req.method === "POST" && receber) {
      const p = [];
      req.on("data", (d) => p.push(d));
      req.on("end", () => {
        receber(url, Buffer.concat(p));
        res.writeHead(200).end("ok");
      });
      return;
    }
    const corpo = arquivos.get(decodeURIComponent(url.pathname).slice(1));
    if (!corpo) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cache-Control": "no-store",
    });
    res.end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}

export async function navegador() {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const { chromium } = await import(pathToFileURL(resolverPlaywright()).href);
  const exe = resolverChromium();
  const b = await chromium.launch({
    headless: true,
    executablePath: exe,
    args: ["--mute-audio", "--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"],
  });
  try {
    const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo");
    const renderer = gpu.auxAttributes?.glRenderer || "";
    const canvas = gpu.featureStatus?.["2d_canvas"];
    assert(/SwiftShader/.test(renderer) && canvas === "disabled_software", `renderizador errado para software: ${renderer}, canvas ${canvas}`);
    return { b, info: { chrome: b.version(), renderer, canvas, executavel: exe } };
  } catch (e) {
    await b.close();
    throw e;
  }
}

export async function abrir(b, origem, lado, { pista, modo, largada, dpr = 1, bolinhas = 200 }, antes) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  const erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  const semIdle = lado === "F" || lado === "KS" ? "delete window.requestIdleCallback; delete window.cancelIdleCallback;\n" : "";
  await ctx.addInitScript(semIdle + antes);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push("página: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon/.test(m.location().url)) erros.push("console: " + m.text() + " " + m.location().url);
  });
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(
    async ({ def, pista, modo, checkpoints, bolinhas }) => {
      await document.fonts.ready;
      window.checkpointsDaBancada = checkpoints;
      window.abrirNaBancada(def || (await import("./blocos.js")).PISTAS_OFICIAIS[pista]);
      document.querySelector(`[data-modo="${modo === "3d" ? "3d" : "simples"}"]`).click();
      document.getElementById("teste-quantas").value = bolinhas;
    },
    {
      def: pistaDeEstresse(pista),
      pista,
      modo,
      bolinhas,
      checkpoints: largada === "checkpoint" ? PONTOS[pista].checkpoints : [],
    },
  );
  return { page, ctx, erros };
}

export const BASE_DA_SONDA = `
window.S = {
  passos: 0,
  fisica: 0,
  relogio: performance.now.bind(performance),
  marca() {},
  montou() {},
  inicio() {},
  fim() {},
  troca() {},
  camera() {},
  fatia() {},
  folga() {},
  entrouAdiantar() {},
  entrouPedir() {},
  saiu() {},
  linha() {},
  confirmou() {},
};
Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
`;
