// Um bloco de 4 tomadas, A/B/B/A nos ímpares e B/A/A/B nos pares, com um Chrome novo por tomada.
// Uso: node bloco.mjs <pr34|pr35> <saida.jsonl> <bloco> <base> <candidata> <pista>
// A medição de cada tomada é a mesma de arc-2112/pr34/medir.mjs e arc-2112/pr35/provar.mjs (modo ganho, perfil nativo, DPR 1).
import assert from "node:assert/strict";
import { appendFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { iniciar, medirQuadro, prepararPista } from "../arc-2112/pr35/pagina.mjs";
import { ordemDoBloco, contasDoBloco } from "./unidade.mjs";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
const [pr, saida, blocoArg, base, candidata, pista] = process.argv.slice(2);
assert(["pr34", "pr35"].includes(pr) && pista, "Uso: node bloco.mjs <pr34|pr35> <saida> <bloco> <base> <candidata> <pista>");
const bloco = Number(blocoArg), refs = { A: base, B: candidata }, antigo = new URL("../arc-2112/", import.meta.url);
const gravar = (o) => appendFileSync(saida, JSON.stringify(o) + "\n");
const ps1 = (nome) => execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`m139/${nome}`, antigo)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });
const blobs = new Map(), pedidos = new Set();   // (o que o navegador pediu nesta tomada, pelo hash de blob do git)
const doGit = (ref, nome) => {
  const corpo = execFileSync("git", ["show", `${ref}:${nome}`], { maxBuffer: 32 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  blobs.set(`${ref}:${nome}`, createHash("sha1").update(`blob ${corpo.length}\0`).update(corpo).digest("hex"));
  return corpo;
};
const fontes = (ref) => Object.fromEntries(["editor.js", "codigo.js", "blocos.js"].filter((n) => pedidos.has(n) && blobs.has(`${ref}:${n}`)).map((n) => [n, blobs.get(`${ref}:${n}`)]));
const cache = new Map();
const guardado = (chave, ler) => { if (!cache.has(chave)) cache.set(chave, ler()); return cache.get(chave); };
const pistaDeEstresse = (id) => readFileSync(new URL(`pistas-estresse/${id}.json`, antigo));

// ---------- PR 34: a primeira geração do código ----------
async function tomadaPr34(navegador, lado) {
  const def = JSON.parse(pistaDeEstresse(pista)), pagina = await navegador.newPage();
  await pagina.route("**/*", (rota) => {
    const url = new URL(rota.request().url());
    if (url.host !== "f140.test" || !/^\/[\w.-]+\.(html|js)$/.test(url.pathname)) return rota.abort();
    pedidos.add(url.pathname.slice(1));
    const body = guardado(`${lado}:${url.pathname}`, () => doGit(refs[lado], url.pathname.slice(1)).toString("utf8") + (url.pathname === "/externo.js" ? "\nwindow.gerar = gerarCodigo;" : ""));
    return rota.fulfill({ body, contentType: url.pathname.endsWith(".js") ? "text/javascript" : "text/html" });
  });
  await pagina.goto("http://f140.test/index.html");
  ps1("verificar-processos.ps1");
  const inicioMedida = new Date().toISOString();
  const r = await pagina.evaluate(({ def }) => {
    const inicio = performance.now();
    const erro = window.gerar(def, "Bancada");
    const ms = performance.now() - inicio;
    if (erro) throw new Error(erro);
    return { ms, codigo: document.getElementById("codigo-texto").value };
  }, { def });
  return { inicioMedida, fimMedida: new Date().toISOString(), res: { [`${pista}|primeira`]: r.ms }, hash: createHash("sha256").update(r.codigo).digest("hex") };
}

// ---------- PR 35: quadro() em 4 pistas, 3 vistas, sem seleção e com Ctrl+A ----------
const PISTAS = ["tudo-caro", "cima4", "canhoes-198", "cima1"];
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json" };
let baseUrl = "";
const server = createServer((req, res) => {
  const [, lado, ...partes] = new URL(req.url, "http://127.0.0.1").pathname.split("/"), nome = partes.join("/");
  if (!refs[lado] || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
  try {
    pedidos.add(nome);
    const corpo = guardado(`${lado}:${nome}`, () => nome.startsWith("bancada/pistas-estresse/") ? pistaDeEstresse(nome.split("/").at(-1).replace(/\.json$/, "")) : nome !== "editor.js" ? doGit(refs[lado], nome)
      : `${doGit(refs[lado], nome).toString("utf8")}\nwindow.f138 = { abrirDefinicao, quadro, ajustarTela, mostrarPainel, get arraste() { return arraste; }, get pairando() { return pairando; }, set pairando(v) { pairando = v; } };\n`);
    res.writeHead(200, { "Content-Type": mime[extname(nome)] || "application/octet-stream" }); res.end(corpo);
  } catch { res.writeHead(404).end(); }
});
async function tomadaPr35(navegador, lado, { renderer, canvas }) {
  assert(/RTX/.test(renderer) && canvas.startsWith("enabled"), JSON.stringify({ renderer, canvas }));
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(baseUrl) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.addInitScript(iniciar, false);
  await page.goto(`${baseUrl}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => window.editorDeCima && window.f138, null, { polling: 50 });
  await page.evaluate(async () => { window.B = await import("./blocos.js"); await document.fonts.ready; });
  ps1("verificar-processos.ps1");
  const inicioMedida = new Date().toISOString(), res = {};
  for (const id of PISTAS) {
    const def = await page.evaluate(async (id) => {
      if (id.startsWith("cima")) return window.B.PISTAS_OFICIAIS[id];
      return fetch(`/${location.pathname.split("/")[1]}/bancada/pistas-estresse/${id}.json`).then((r) => r.json());
    }, id);
    const info = await page.evaluate(prepararPista, def), W = info.telaCss.w, H = info.telaCss.h;
    const cx = (info.caixa.x1 + info.caixa.x2) / 2, cy = (info.caixa.y1 + info.caixa.y2) / 2;
    const zLonge = Math.max(0.02, Math.min(3, Math.min((W - 40) / (info.caixa.x2 - info.caixa.x1 + 300), (H - 120) / (info.caixa.y2 - info.caixa.y1 + 300))));
    for (const [zNome, zoom, x, y] of [["perto", 0.8, ...info.pontoBloco], ["medio", 0.35, ...info.pontoBloco], ["longe", zLonge, cx, cy]]) {
      for (const [selNome, sel] of [["sem", []], ["todos", info.blocosIds]]) {
        res[`${id}|${zNome}|${selNome}`] = await page.evaluate(medirQuadro, { x, y, zoom, sel, aquecer: 5, quadros: id === "cima1" ? 80 : 30 });
      }
    }
  }
  assert.deepEqual(erros, []);
  return { inicioMedida, fimMedida: new Date().toISOString(), res };
}

await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
baseUrl = `http://127.0.0.1:${server.address().port}`;
try {
  const tomadas = [];
  for (const [i, tomada] of ordemDoBloco(bloco).entries()) {
    pedidos.clear();
    const amb = JSON.parse(ps1("ambiente.ps1"));
    const navegador = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM, args: pr === "pr35" ? ["--enable-gpu", "--window-size=1440,900"] : [] });
    try {
      ps1("verificar-processos.ps1");
      const cdp = await navegador.newBrowserCDPSession(), { gpu } = await cdp.send("SystemInfo.getInfo");
      const placa = { renderer: gpu.auxAttributes?.glRenderer, canvas: gpu.featureStatus?.["2d_canvas"] }, lado = tomada[0];
      const r = await (pr === "pr34" ? tomadaPr34 : tomadaPr35)(navegador, lado, placa);
      const linha = { tipo: "tomada", pr, bloco, posicao: i + 1, tomada, lado, sha: refs[lado], ...amb, ...placa, chrome: navegador.version(), fontes: fontes(refs[lado]), ...r };
      gravar(linha); tomadas.push(linha);
    } finally { await navegador.close(); }
  }
  if (pr === "pr34" && new Set(tomadas.map((t) => t.hash)).size !== 1) throw new Error("O código gerado divergiu entre a base e a candidata");
  gravar({ tipo: "bloco", pr, bloco, ordem: tomadas.map((t) => t.tomada), contas: contasDoBloco(tomadas) });
} finally { server.closeAllConnections(); server.close(); }
