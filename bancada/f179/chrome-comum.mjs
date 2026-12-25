// F179: servidor HTTP local, Chrome sem janela (software), sonda e entrada real via CDP
// para as provas de ordem de eventos, imagem parada e tempo no Chrome.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { REFS } from "./arvores.mjs";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });

export const dormir = (ms) => new Promise((ok) => setTimeout(ok, Math.max(0, ms)));
export const load1 = () => +os.loadavg()[0].toFixed(1);

const ANTES = `
window.F = { teclas: [], eventos: [], quadros: [], montagens: [], solta: null, relogioFixo: null, pixel: false };
F.limpar = () => { F.teclas = []; F.eventos = []; F.quadros = []; F.montagens = []; F.solta = null; };
F.limpar();
window.addEventListener("keydown", (e) => {
  F.teclas.push({ key: e.key, ts: e.timeStamp, ini: performance.now(), fim: null, repete: e.repeat, real: e.isTrusted });
}, true);
window.addEventListener("keyup", (e) => {
  F.solta ??= { key: e.key, ts: e.timeStamp, ini: performance.now() };
}, true);
{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => f(F.relogioFixo ?? t)); }
`;

const SONDA = `
{
  window.addEventListener("keydown", () => { const t = F.teclas.at(-1); if (t && t.fim === null) t.fim = performance.now(); });
  const _quadro = quadro;
  quadro = function (agora) {
    const ini = performance.now(), antes = ultimoDesenho;
    _quadro(agora);
    if (ultimoDesenho !== antes) {
      F.quadros.push({ ini, fim: performance.now(), passos: historico.length });
      if (F.pixel) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = "#ff00ff"; ctx.fillRect(tela.width >> 1, tela.height >> 1, 1, 1);
        ctx.restore();
      }
    }
  };
  const resumo = (s) => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) + c.charCodeAt(0)) | 0; return h >>> 0; };
  window.f179 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    abrirBarra(tipoPreferido, paramPreferido, fracao = 0.15) {
      let alvo = null;
      if (tipoPreferido && paramPreferido) {
        const b = rascunho.blocos.find((x) => x.tipo === tipoPreferido);
        if (b) alvo = { b, param: paramPreferido };
      }
      if (!alvo) {
        for (const b of rascunho.blocos) {
          for (const c of BLOCOS[b.tipo].params) {
            if (c.fixo || c.botao || c.opcoes || c.degraus) continue;
            const n = (c.max - c.min) / c.passo;
            if (n >= 50 && (!alvo || n > alvo.n)) alvo = { b, param: c.id, n };
          }
        }
      }
      if (!alvo) {
        const b = rascunho.blocos.find((x) => !BLOCOS[x.tipo].semGiro);
        alvo = { b, param: "giro" };
      }
      marcados = new Set([alvo.b.id]);
      opcaoAberta = { bloco: alvo.b.id, param: alvo.param };
      mostrarPainel();
      const c = infoDe(alvo.b.id).caixa;
      cam.zoom = 0.45; cam.x = (c.x1 + c.x2) / 2 + 220; cam.y = (c.y1 + c.y2) / 2;
      posicionarOpcoesAoLado();
      const faixa = document.querySelector('#ed-opcoes-lado [data-param="' + alvo.param + '"] input[type=range]');
      const min = Number(faixa.min), max = Number(faixa.max), step = Number(faixa.step) || 1;
      const v = min + Math.round(((max - min) * fracao) / step) * step;
      faixa.value = String(v);
      faixa.dispatchEvent(new Event("input", { bubbles: true }));
      faixa.dispatchEvent(new Event("change", { bubbles: true }));
      faixa.focus();
      return {
        blocoId: alvo.b.id, tipo: alvo.b.tipo, param: alvo.param,
        min, max, step, valor: Number(faixa.value),
        foco: document.activeElement === faixa,
      };
    },
    estado() {
      const a = document.activeElement;
      const caixa = a && a.closest ? a.closest(".ed-parametro") : null;
      const valorTexto = caixa && caixa.querySelector(".ed-parametro-valor") ? caixa.querySelector(".ed-parametro-valor").textContent : null;
      return {
        passos: historico.length,
        refeitos: refeitos.length,
        foco: a ? { tag: a.tagName, type: a.type || "", param: caixa ? caixa.dataset.param : "", value: a.value ?? "" } : null,
        valorTexto,
        fim: resumo(JSON.stringify([rascunho.tema, rascunho.blocos, historico, refeitos, [...marcados], proximoId])),
        analise: resumo(JSON.stringify([analise.ok, analise.erros, analise.avisos, analise.ligacoes, analise.pista.paredes, analise.pista.ladoDasParedes])),
        situacao: document.getElementById("ed-situacao").textContent,
      };
    },
  };
}
`;

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff",
  ".svg": "image/svg+xml", ".png": "image/png",
};

export async function servir(lados) {
  const arquivos = new Map();
  for (const l of new Set(lados)) {
    const ref = REFS[l];
    assert.ok(ref, `lado desconhecido: ${l}`);
    for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", ref).toString().split("\n").filter((x) => MIME[extname(x)] && !x.startsWith("bancada/"))) {
      const corpo = git("show", `${ref}:${nome}`);
      if (nome === "editor.js") {
        const s = corpo.toString("utf8");
        const t = s.replace(/^(import \{[^;]*?)\bmontarPista\b(?=[^;]*from "\.\/blocos\.js";)/m, "$1montarPista as _montarDeVerdade");
        assert.notEqual(s, t, `${l}: import de montarPista`);
        const wrap = `\nfunction montarPista(d, o) { const t = performance.now(), r = _montarDeVerdade(d, o); F.montagens.push({ ini: t, fim: performance.now(), ms: performance.now() - t, completa: o.lados !== false }); return r; }\n`;
        arquivos.set(`${l}/${nome}`, Buffer.from(t + wrap + SONDA));
      } else {
        arquivos.set(`${l}/${nome}`, corpo);
      }
    }
  }
  const s = createServer((req, res) => {
    const nome = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1);
    const corpo = arquivos.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, {
      "Content-Type": MIME[extname(nome)],
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cache-Control": "no-store",
    }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}

export async function chrome() {
  const pw = process.env.PLAYWRIGHT_CORE || "/home/raiomarco/.local/share/busbar-mcp/node_modules/playwright-core/index.mjs";
  const bin = process.env.CHROMIUM || "/usr/bin/chromium";
  const { chromium } = await import(pathToFileURL(pw).href);
  const b = await chromium.launch({
    headless: true,
    executablePath: bin,
    args: ["--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"],
  });
  const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo");
  return { b, info: { chrome: b.version(), renderer: gpu.auxAttributes?.glRenderer || "", canvas: gpu.featureStatus?.["2d_canvas"] || "" } };
}

export async function abrir(b, origem, lado, { def, pista, dpr = 1 }) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  const erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  await ctx.addInitScript(ANTES);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ([d, id]) => {
    await document.fonts.ready;
    f179.abrir(d || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
  }, [def, pista]);
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros };
}

export const TECLAS = {
  ArrowLeft: ["ArrowLeft", 37],
  ArrowUp: ["ArrowUp", 38],
  ArrowRight: ["ArrowRight", 39],
  ArrowDown: ["ArrowDown", 40],
  PageUp: ["PageUp", 33],
  PageDown: ["PageDown", 34],
  End: ["End", 35],
  Home: ["Home", 36],
};

// Segura a tecla enviando pelo CDP sem aguardar cada resposta (expondo a fila real da página).
export async function segurar(cdp, key, { atraso = 400, vezes = 30, passo = 1000 / 30 } = {}) {
  const [code, vk] = TECLAS[key];
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  const respostas = [], envios = [], t0 = performance.now();
  const mandar = (x) => { envios.push(performance.now() - t0); respostas.push(cdp.send("Input.dispatchKeyEvent", { ...base, ...x })); };
  mandar({ type: "rawKeyDown" });
  for (let k = 0; k < vezes; k++) {
    await dormir(t0 + atraso + k * passo - performance.now());
    mandar({ type: "rawKeyDown", autoRepeat: true });
  }
  await dormir(t0 + atraso + vezes * passo - performance.now());
  const soltaHost = performance.now();
  mandar({ type: "keyUp" });
  await Promise.all(respostas);
  return { mandados: vezes + 1, soltaHost };
}
