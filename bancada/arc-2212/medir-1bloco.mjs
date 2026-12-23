// Quadro de arrasto com poucos blocos: controle A/A/A/B, ordem sorteada e equilibrada, quadro a quadro.
// Uso: node medir-1bloco.mjs <saida.jsonl> <semente> <rodadas> <pista:blocos:encaixe> <lado=ref> [lado=ref...]
// Cada tomada abre um Chrome novo e tem duas fases:
//   curta: o protocolo da bateria de 21-22/12 (2 quadros de aquecimento, 4 cronometrados), quadro a quadro;
//   longa: na mesma página, aquece até estabilizar (60 a 240 quadros) e cronometra 120, cedendo a vez entre quadros.
// Um lado pode forçar o portão dos encontros: F=ref@fechado ou F=ref@aberto.
// Retoma pelo arquivo: rodada validada é pulada; as outras são refeitas inteiras, com outra `tentativa`.
// Carga: a mesma régua (ambiente.ps1) antes de cada tomada e no fim da rodada, e CPU de terceiros DURANTE a
// tomada até 20%. Se passar em qualquer ponto depois da 1ª tomada, a rodada inteira é descartada e refeita.
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { cpus } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { prepararCaso, tomadaCurta } from "./caso.mjs";
import { abrirParaContinuar } from "./serie.mjs";

const [saida, sementeArg, rodadasArg, casoArg, ...ladosArg] = process.argv.slice(2);
if (ladosArg.length < 2) { console.error("Uso: node medir-1bloco.mjs <saida> <semente> <rodadas> <pista:blocos:encaixe> <lado=ref>..."); process.exit(2); }
const semente = Number(sementeArg), rodadas = Number(rodadasArg);
const [pista, blocos, enc] = casoArg.split(":");
const caso = { pista, blocos: Number(blocos), encaixe: enc === "com" };
const lados = Object.fromEntries(ladosArg.map((s) => s.split("=")));
const nomes = Object.keys(lados);
// ARC_PORTAO: natural (padrão), aberto ou fechado. Forçado, todos os lados fazem o mesmo trabalho no quadro.
const portaoForcado = process.env.ARC_PORTAO || "natural";
const LONGA = { minimo: 60, maximo: 240, janela: 20, tolerancia: 0.03, medidos: 120 };
const gravar = (obj) => appendFileSync(saida, JSON.stringify(obj) + "\n");
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Ordem: blocos de N rodadas em quadrado latino embaralhado (cada lado passa por cada posição) ----------
function sorteador(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const sorte = sorteador(semente);
const embaralhar = (v) => { const a = [...v]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ordens = [];
while (ordens.length < rodadas) {
  const n = nomes.length, simbolos = embaralhar(nomes), colunas = embaralhar([...Array(n).keys()]);
  for (const l of embaralhar([...Array(n).keys()])) ordens.push(colunas.map((c) => simbolos[(l + c) % n]));
}

// ---------- O que já foi medido ----------
const feitas = new Map();
let temPlano = false;
for (const r of abrirParaContinuar(saida)) {
  if (r.tipo === "plano") temPlano = true;
  if (r.tipo === "plano" && (r.semente !== semente || r.caso !== casoArg || (r.portao || "natural") !== portaoForcado || JSON.stringify(r.lados) !== JSON.stringify(lados))) throw new Error("O arquivo é de outro plano.");
  if (r.tipo === "tomada") feitas.set(r.rodada, { ...feitas.get(r.rodada), ultima: r.tentativa });
  if (r.tipo === "rodada") feitas.set(r.rodada, { ...feitas.get(r.rodada), ok: true });
}

// ---------- Servidor: lê as refs do git e acrescenta a sonda (igual em todos os lados) ----------
const SONDA = `
;{
  const t = { ima: 0, montagem: 0, setas: 0, reanalises: 0, portao: null, msAntes: null, msEncontros: null };
  const _ima = imaPara, _rap = reanalisarRapido, _setas = prepararSetas;
  imaPara = function (m) { const t0 = performance.now(), r = _ima(m); t.ima += performance.now() - t0; return r; };
  prepararSetas = function () { const t0 = performance.now(); _setas(); t.setas += performance.now() - t0; };
  reanalisarRapido = function () {
    if (PORTAO !== "natural") msDosEncontros = PORTAO === "aberto" ? 0 : 99;
    t.msAntes = msDosEncontros; t.portao = msDosEncontros < 8; t.reanalises++;
    const t0 = performance.now(); _rap(); t.montagem += performance.now() - t0;
    t.msEncontros = analise.pista.msDosEncontros;
  };
  const umQuadro = (tela, ev, x, y, k) => {
    t.ima = t.montagem = t.setas = t.reanalises = 0; t.portao = t.msAntes = t.msEncontros = null;
    const osc = (k % 2) * 1.5, t0 = performance.now();
    tela.dispatchEvent(ev("pointermove", x + osc, y - osc, 1));
    const t1 = performance.now();
    quadro(performance.now());
    const t2 = performance.now();
    return { total: t2 - t0, evento: t1 - t0, ima: t.ima, montagem: t.montagem, setas: t.setas, desenho: t2 - t1 - t.montagem - t.setas, reanalises: t.reanalises, portao: t.portao, msAntes: t.msAntes, msEncontros: t.msEncontros };
  };
  window.__f136 = { quadro, abrirDefinicao, reanalisar, reanalisarRapido: () => reanalisarRapido(), paraTela, blocoEm, estadoArraste: () => arraste, marcar: (ids) => { marcados = new Set(ids); }, umQuadro };
}
`;
const recursos = new Map();
const server = createServer((req, res) => {
  const [lado, ...partes] = new URL(req.url, "http://127.0.0.1").pathname.slice(1).split("/");
  const [ref, portaoDoLado] = (lados[lado] || "").split("@"), nome = partes.join("/");
  if (!ref || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
  res.setHeader("Content-Type", ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2" })[path.extname(nome)] || "application/octet-stream");
  // (página isolada: performance.now passa de 0,1 ms para 5 µs)
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin"); res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  try {
    const objeto = `${ref}:${nome}`, chave = `${lado}:${nome}`;
    if (!recursos.has(chave)) {
      let fonte = execFileSync("git", ["show", objeto], { maxBuffer: 32 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
      if (nome === "editor.js") fonte = Buffer.from(fonte.toString("utf8") + SONDA.replaceAll("PORTAO", JSON.stringify(portaoDoLado || portaoForcado)));
      recursos.set(chave, fonte);
    }
    res.end(recursos.get(chave));
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok, erro) => server.once("error", erro).listen(0, "127.0.0.1", ok));
const origem = `http://127.0.0.1:${server.address().port}`;

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
const dirAntigo = new URL("../arc-2112/", import.meta.url);
const pistasExtras = { "tudo-caro": JSON.parse(readFileSync(new URL("pistas-estresse/tudo-caro.json", dirAntigo), "utf8")) };
const ps1 = (nome, erros = "inherit") => execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`m139/${nome}`, dirAntigo)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", erros] });

// Espera a máquina ficar livre (carga: o próprio ambiente.ps1 espera; jogo: pausa de 2 min e tenta de novo)
async function ambiente() {
  const t0 = Date.now(), motivo = process.env.ARC_MOTIVO;
  for (;;) {
    if (existsSync(motivo)) rmSync(motivo);
    try { return { ...JSON.parse(ps1("ambiente.ps1")), esperaMs: Date.now() - t0 }; }
    catch (e) {
      if (!existsSync(motivo)) throw e;
      gravar({ tipo: "pausa", motivo: "jogo", hora: new Date().toISOString() });
      await dormir(120000);
    }
  }
}

function faseLonga(page) {
  return page.evaluate(async (cfg) => {
    const { ed, __f136, __casoF136 } = window;
    const { ids, origens, dxAlvo, dyAlvo, encaixe, pegaW0, camAlvo, zoom } = __casoF136;
    const canal = new MessageChannel(); let acordar = null; canal.port1.onmessage = () => acordar();
    const ceder = () => new Promise((r) => { acordar = r; canal.port2.postMessage(0); });
    const porId = new Map(ed.rascunho.blocos.map((b) => [b.id, b]));
    for (const o of origens) { const b = porId.get(o.id); b.x = o.x; b.y = o.y; b.params.giro = o.giro; }
    __f136.reanalisarRapido(); __f136.marcar(ids);
    ed.cam.x = pegaW0[0]; ed.cam.y = pegaW0[1] + 100; ed.cam.zoom = zoom;
    __f136.quadro(performance.now());
    const tela = document.getElementById("ed-tela"), rect = tela.getBoundingClientRect();
    const ev = (tipo, x, y, buttons = 1) => new PointerEvent(tipo, { pointerId: 1, pointerType: "mouse", button: 0, buttons, shiftKey: true, clientX: x, clientY: y, bubbles: true });
    const [px0, py0] = __f136.paraTela(pegaW0[0], pegaW0[1]);
    tela.dispatchEvent(ev("pointerdown", rect.left + px0, rect.top + py0));
    ed.cam.x = camAlvo[0]; ed.cam.y = camAlvo[1];
    const [px1, py1] = __f136.paraTela(pegaW0[0] + dxAlvo, pegaW0[1] + dyAlvo), x = rect.left + px1, y = rect.top + py1;
    const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const quadros = []; let estavel = false, k = 0;
    const um = async () => { quadros.push(__f136.umQuadro(tela, ev, x, y, k++)); await ceder(); };
    while (k < cfg.maximo && !estavel) {
      await um();
      if (k >= cfg.minimo) {
        const tot = quadros.map((q) => q.total), a = med(tot.slice(-2 * cfg.janela, -cfg.janela)), b = med(tot.slice(-cfg.janela));
        estavel = Math.abs(a - b) / a <= cfg.tolerancia;
      }
    }
    const aquecimento = k;
    for (let n = 0; n < cfg.medidos; n++) await um();
    const arr = __f136.estadoArraste();
    if (!arr || arr.tipo !== "mover" || !arr.moveu || Boolean(arr.encaixou) !== encaixe) throw new Error("Arrasto inválido na fase longa");
    tela.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, pointerType: "mouse", bubbles: true }));
    return { aquecimento, estavel, isolada: crossOriginIsolated, quadros };
  }, LONGA);
}

const COLUNAS = ["total", "evento", "ima", "montagem", "setas", "desenho", "msEncontros", "msAntes", "portao", "reanalises"];
const compacto = (qs) => Object.fromEntries(COLUNAS.map((c) => [c, qs.map((q) => (typeof q[c] === "number" ? +q[c].toFixed(4) : q[c] === true ? 1 : q[c] === false ? 0 : q[c]))]));

// (uma leitura limpa leva ~10 s; acima de 16 s a régua esperou, ou seja, a carga passou do limite)
const passou = (amb) => amb.esperaMs > 16000;
const lerCpu = () => cpus().reduce((s, c) => { const t = c.times; return { uso: s.uso + t.user + t.sys + t.irq, tudo: s.tudo + t.user + t.sys + t.irq + t.idle }; }, { uso: 0, tudo: 0 });
const cpuDoChrome = async (cdp) => (await cdp.send("SystemInfo.getProcessInfo")).processInfo.reduce((s, p) => s + p.cpuTime * 1000, 0);

async function tomada(lado, amb) {
  let esperaRepeticao = 0;   // (a maior espera entre repetições: uma releitura limpa não apaga a carga que passou antes dela)
  for (let falha = 1; ; falha++) {
    if (falha > 1) { amb = await ambiente(); esperaRepeticao = Math.max(esperaRepeticao, amb.esperaMs); }   // (a leitura de antes da falha já não vale)
    const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM, args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
    try {
      const cdp = await browser.newBrowserCDPSession(), { gpu } = await cdp.send("SystemInfo.getInfo");
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
      await ctx.addInitScript({ content: "window.requestAnimationFrame = () => 0;" });
      const page = await ctx.newPage();
      await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
      await page.evaluate(async () => {
        window.B = await import("./blocos.js"); window.ed = window.editorDeCima;
        await document.fonts.ready;
        document.querySelector(".ext-botoes button").click();
        document.querySelector("#ed-atalhos").hidden = true;
      });
      await prepararCaso(page, caso, pistasExtras);
      ps1("verificar-processos.ps1");
      const inicio = new Date().toISOString(), c0 = lerCpu(), b0 = await cpuDoChrome(cdp);
      const frio = await tomadaCurta(page, 3, 2), curta = await tomadaCurta(page, 25, 4), longa = await faseLonga(page);
      const c1 = lerCpu(), b1 = await cpuDoChrome(cdp), cpuOutrosDurante = +((100 * (c1.uso - c0.uso - (b1 - b0))) / (c1.tudo - c0.tudo)).toFixed(2);
      return { ...amb, esperaRepeticao, cpuOutrosDurante, inicio, fim: new Date().toISOString(), renderer: gpu.auxAttributes?.glRenderer, canvas: gpu.featureStatus?.["2d_canvas"], versao: browser.version(),
        curta: { msIma: curta.msIma, msQuadro: curta.msQuadro, frio: compacto(frio.quadros), quadros: compacto(curta.quadros) },
        longa: { aquecimento: longa.aquecimento, estavel: longa.estavel, isolada: longa.isolada, quadros: compacto(longa.quadros) } };
    } catch (e) {
      if (falha === 3) throw e;
      gravar({ tipo: "falha", lado, erro: String(e).slice(0, 400), hora: new Date().toISOString() });
    } finally { await browser.close(); }
  }
}

try {
  if (!temPlano) gravar({ tipo: "plano", semente, rodadas, caso: casoArg, portao: portaoForcado, lados, ordens, longa: LONGA, hora: new Date().toISOString() });
  let amb = null;
  for (let r = 1; r <= rodadas; r++) {
    if (feitas.get(r)?.ok) continue;
    const ordem = ordens[r - 1];
    for (let tentativa = (feitas.get(r)?.ultima || 0) + 1; ; tentativa++) {
      let motivo = null;
      if (!amb) amb = await ambiente();
      for (let pos = 0; pos < ordem.length && !motivo; pos++) {
        const m = await tomada(ordem[pos], amb);
        gravar({ tipo: "tomada", ...caso, rodada: r, tentativa, posicao: pos + 1, lado: ordem[pos], ref: lados[ordem[pos]], ...m });
        // (a leitura depois da tomada vale como a de antes da próxima)
        amb = await ambiente();
        if (m.cpuOutrosDurante > 20) motivo = `CPU de terceiros durante a tomada: ${m.cpuOutrosDurante}%`;
        else if (pos > 0 && passou({ esperaMs: m.esperaRepeticao })) motivo = `carga acima do limite ao repetir a tomada ${pos + 1} (a régua esperou ${Math.round(m.esperaRepeticao / 1000)} s)`;
        else if (passou(amb)) motivo = `carga acima do limite depois da tomada (a régua esperou ${Math.round(amb.esperaMs / 1000)} s; o normal é 10)`;
      }
      const hora = new Date().toISOString();
      if (!motivo) { gravar({ tipo: "rodada", rodada: r, tentativa, hora }); console.log(`${hora} rodada ${r}/${rodadas}`); break; }
      gravar({ tipo: "descartada", rodada: r, tentativa, motivo, hora }); console.log(`${hora} rodada ${r} descartada: ${motivo}`);
    }
  }
} finally { server.closeAllConnections(); await new Promise((r) => server.close(r)); }
