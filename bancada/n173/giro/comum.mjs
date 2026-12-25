// N173, giro. Cópia de aud/janela-2412-dados:bancada/f144-navegador/comum.mjs; mudou: as versões I e A, a régua em ../regua, o atraso e o ensaio em Linux.
// Comum aos roteiros de navegador da F144: as versões (lidas do git), as sondas, o servidor local, o Chrome novo por tomada e os gestos reais.
// Servidor, Chrome e régua vêm de aud/f143-navegador:bancada/f143-navegador (que não muda).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import os from "node:os";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// V = v2.97; P = os dois PRs de base; C = F144. Controles: I = P outra vez (igual); A = P com ATRASO_MS a mais em cada reanálise.
export const REFS = { V: "d0b95eca", P: "d3f4d27f", C: "ba4cb599", I: "d3f4d27f", A: "d3f4d27f" };
export const ATRASO_MS = (process.platform !== "win32" && Number(process.env.N173_ATRASO_MS)) || 17;   // (a menor piora que o T1 viu no ponto 1: é o que a prova tem de enxergar)
const git = (...a) => execFileSync("git", a, { maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
export const pistaDeEstresse = (id) => (id.startsWith("cima") ? null : JSON.parse(git("show", `42702a83:bancada/pistas-estresse/${id}.json`)));
// (Linux: só o ensaio do roteiro; a régua é do Windows)
export const ps1 = (nome) => process.platform !== "win32" ? JSON.stringify({ regua: "nenhuma: ensaio fora do Windows" }) : execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`../regua/${nome}`, import.meta.url)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });
export function trocar(s, de, para) { assert.equal(s.split(de).length - 1, 1, `sonda: "${de}" deveria aparecer 1x`); return s.replace(de, () => para); }
// (as mesmas em todas as versões; S é o objeto que cada roteiro põe na página antes de tudo)
const SONDA_DO_EDITOR = `
{
  const _re = reanalisar, _quadro = quadro;
  reanalisar = function () { const t = S.relogio(); try { if (window.ATRASO_MS) while (S.relogio() - t < window.ATRASO_MS); return _re(); } finally { S.reanalisou(t, S.relogio()); } };
  quadro = function (agora) { const antes = ultimoDesenho; _quadro(agora); if (ultimoDesenho !== antes) S.pintou(ctx, analise); };
  const anda = (b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro;   // (o Bumper não gira: a tecla não faria nada)
  window.bancada = {
    abrir: abrirDefinicao, quadro: () => quadro(performance.now()), get analise() { return analise; }, get blocos() { return rascunho.blocos; }, get arraste() { return arraste; },
    marcar(ids) { marcados = new Set(ids); mostrarPainel(); },
    // a peça arrastada saiu mesmo do lugar? (perto demais, o ímã devolve ao encaixe de antes: a edição não mudaria nada)
    saiu() { return [...arraste.origens].some(([id, q]) => { const b = rascunho.blocos.find((x) => x.id === id); return b.x !== q.x || b.y !== q.y; }); },
    // ids que andam: n seguidos a partir de i, sem Começo, Final, Portal, Botão, Porta nem Bumper (os que levam outra peça junto ou não andam livres)
    escolher(i, n) { const l = rascunho.blocos.filter((b) => anda(b)), de = Math.max(0, Math.min(l.length - n, i)); return l.slice(de, de + n).map((b) => b.id); },
    quantos() { return rascunho.blocos.filter((b) => anda(b)).length; },
    // põe a câmera na peça e devolve um ponto da tela em que o clique pega nela, e não num botão, alça, junta ou painel
    mirar(id) {
      const q = analise.pista.blocos.find((b) => b.id === id), r = tela.getBoundingClientRect(); cam.zoom = 0.45;
      for (const f of q.formas) { const m = f.reduce((t, v) => [t[0] + v[0] / f.length, t[1] + v[1] / f.length], [0, 0]);
        for (const p of [m, ...f.map((v) => [m[0] * 0.3 + v[0] * 0.7, m[1] * 0.3 + v[1] * 0.7])]) {
          if (blocoEm(p[0], p[1]) !== id) continue;
          cam.x = p[0] + 100; cam.y = p[1] + 60; const [x, y] = paraTela(p[0], p[1]);
          if (lixeiraEm(x, y) >= 0 || bandeiraEm(x, y) >= 0 || juntaEm(x, y) || botaoDoBlocoEm(x, y) || numeroEm(x, y) || alcaEm(x, y)) continue;
          return [r.left + x, r.top + y];
        } }
      return null;
    },
  };
}
`;
function sondar(nome, s, lado) {
  if (nome === "editor.js") {
    // (igual em todos os lados: o Testar recusa pista fora do campo; aqui só esse erro é dispensado)
    const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);";
    s = trocar(s, de, "  analise.erros = analise.erros.filter((e) => !e.campo);\n" + de);
    return s + (lado === "A" ? `\nwindow.ATRASO_MS = ${ATRASO_MS};` : "") + SONDA_DO_EDITOR;
  }
  if (nome === "externo.js") return trocar(trocar(s, "teste.sim = sim; teste.largou = false;", "teste.sim = sim; S.montou(sim); teste.largou = false;"), "desenharQuadroDoTeste(agora); }", "desenharQuadroDoTeste(agora); S.testou(teste, ctx); }");
  return s;
}
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
// (mais: outra sonda por cima, só do roteiro que pedir)
export async function servir(lados, receber, mais = (nome, s) => s) {
  const arquivos = new Map();
  for (const lado of lados) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[lado]).toString().split("\n").filter((n) => /\.(html|js|css|woff2?|svg|png)$/.test(n) && !n.startsWith("bancada/"))) {
    const corpo = git("show", `${REFS[lado]}:${nome}`);
    arquivos.set(`${lado}/${nome}`, /^(editor|externo|blocos)\.js$/.test(nome) ? Buffer.from(mais(nome, sondar(nome, corpo.toString("utf8"), lado), lado)) : corpo);
  }
  const s = createServer((req, res) => {
    const url = new URL(req.url, "http://x"), corpo = arquivos.get(decodeURIComponent(url.pathname).slice(1));
    if (req.method === "POST" && receber) { const p = []; req.on("data", (x) => p.push(x)); req.on("end", () => { receber(Buffer.concat(p)); res.writeHead(200).end("ok"); }); return; }
    if (!corpo) { res.writeHead(404).end(); return; }
    // (página isolada: performance.now com 5 µs)
    res.writeHead(200, { "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }); res.end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
export async function navegador(motor) {
  assert(["software", "placa"].includes(motor), "motor: software ou placa");
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM,
    args: ["--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", ...(motor === "placa" ? ["--enable-gpu"] : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])] });
  try {
    const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo"), renderer = gpu.auxAttributes?.glRenderer || "", canvas = gpu.featureStatus?.["2d_canvas"];
    assert(motor === "placa" ? /RTX/.test(renderer) && /^enabled/.test(canvas) : /SwiftShader/.test(renderer) && canvas === "disabled_software", `renderizador errado para "${motor}": ${renderer}, canvas ${canvas}`);
    return { b, info: { chrome: b.version(), renderer, canvas } };
  } catch (e) { await b.close(); throw e; }
}
export async function abrir(b, origem, lado, { pista, modo = "2d", dpr = 1 }, antes) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr }), erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  await ctx.addInitScript(antes);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push("página: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.location().url)) erros.push("console: " + m.text() + " " + m.location().url); });
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ({ def, pista, modo }) => {
    await document.fonts.ready;
    window.bancada.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[pista]);
    const atalhos = document.getElementById("ed-atalhos"); if (atalhos) atalhos.hidden = true;
    document.querySelector(`[data-modo="${modo === "3d" ? "3d" : "simples"}"]`).click();
    document.getElementById("teste-quantas").value = 200;
  }, { def: pistaDeEstresse(pista), pista, modo });
  return { page, ctx, erros };
}
// S mínimo: cada roteiro troca o que precisa. O sorteio é fixo.
export const BASE_DA_SONDA = `
window.S = { relogio: performance.now.bind(performance), reanalisou() {}, pintou() {}, montou() {}, testou() {} };
Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
`;
// O k-ésimo sítio de n, espalhados pela pista: uma peça e o grupo de 20 em volta dela, os dois clicáveis já com a escolha feita
export const sitio = (page, k, n) => page.evaluate(([k, n]) => {
  const t = bancada.quantos(), i = Math.floor((k + 0.5) * t / n), pega = (ids, id) => { bancada.marcar(ids); const p = bancada.mirar(id); bancada.marcar([]); return !!p; };
  for (let d = 0; d < t; d++) { const j = (i + d) % t, [id] = bancada.escolher(j, 1), grupo = bancada.escolher(j - 10, 20); if (pega([id], id) && pega(grupo, id)) return { id, grupo }; }
  throw new Error("nenhuma peça clicável");
}, [k, n]);
// Arrasto com o mouse de verdade (eventos do Chrome, não da página), até antes de soltar; `quadro` espera a tela andar
export async function arrastar(page, { id, ids }, quadro) {
  await page.evaluate((ids) => bancada.marcar(ids), ids); await quadro();
  const p = await page.evaluate((id) => bancada.mirar(id), id); if (!p) throw new Error("a peça " + id + " não é clicável");
  await quadro();
  if (!(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id === "ed-tela", p))) throw new Error("tem um painel em cima da peça " + id);
  await page.mouse.move(...p); if (ids.length === 1) await page.keyboard.down("Shift");   // (Shift: só a escolhida, sem as encaixadas depois)
  await page.mouse.down(); if (ids.length === 1) await page.keyboard.up("Shift");
  for (const [k, [dx, dy]] of [[12, 7], [24, 14], [37, 21], [80, 45], [130, 75], [190, 110], [-150, -90], [150, -120]].entries()) {   // (3 passos; mais, só enquanto o ímã segurar a peça no lugar)
    await page.mouse.move(p[0] + dx, p[1] + dy); await quadro();
    if (k >= 2 && await page.evaluate(() => bancada.saiu())) break;
  }
  const a = await page.evaluate(() => ({ tipo: bancada.arraste?.tipo, moveu: bancada.arraste?.moveu, ids: bancada.arraste?.ids?.length, saiu: bancada.arraste?.tipo === "mover" && bancada.saiu() }));
  if (a.tipo !== "mover" || !a.moveu || !a.saiu) throw new Error("o arrasto não pegou: " + JSON.stringify(a));
  return a.ids;
}
