// F121: primeiro quadro 3D do Testar, A = v2.97, B = sombras-direita. Um bloco de 4 tomadas, um Chrome novo por tomada.
// Uso: node bloco.mjs <saida.jsonl> <serie> <bloco> <software|placa> <taxa de CPU> <pista>
// Sonda e roteiro da página: os de origin/aud/f120:bancada/f120/clique.{js,py}. 3D já selecionado, 200 bolinhas, semente fixa,
// 1280x720, DPR 1, sem Worker. PRINCIPAL = do início do 3D (inicia3d) até a leitura de 1 pixel do primeiro quadro (lido).
import assert from "node:assert/strict";
import { appendFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ordemDoBloco, contasDoBloco } from "../unidade.mjs";
import { conferirPerfil } from "./dados.mjs";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
const [saida, serie, blocoArg, motor, cpuArg, pista] = process.argv.slice(2);
assert(["software", "placa"].includes(motor) && ["cima4", "tudo-caro"].includes(pista) && Number(cpuArg) >= 1, "Uso: node bloco.mjs <saida> <serie> <bloco> <software|placa> <cpu> <pista>");
const refs = { A: "d0b95eca", B: "217e8843" }, bloco = Number(blocoArg), cpu = Number(cpuArg), antigo = new URL("../../arc-2112/", import.meta.url);
const ps1 = (nome) => execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL(`m139/${nome}`, antigo)), "-Raiz", String(process.pid)], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });
const git = (...a) => execFileSync("git", a, { maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });

// ---------- Código das duas versões, lido antes da 1ª tomada (o Rapier é baixado DENTRO do trecho medido) ----------
const SONDAS = [["function aoTestar(def, aoVoltar) {", "$& window.marca120('entrada');"], ["teste.def = def;", "window.marca120('montada'); $&"], ["const sim = criarSimulacao", "window.marca120('iniciaSim'); $&"], ["teste.sim = sim;", "window.marca120('fimSim'); $&"],
  ["if (!teste.desenho) teste.desenho = criarDesenho", "window.marca120('inicia3d'); $&"], ["desenharQuadro(teste.desenho,", "window.marca120('preparado'); $&"], ["desenharBandeirasDoTeste(sim, dpr);", "$& window.fim120(teste,ctx);"]];
const arquivos = new Map(), blobs = {};
for (const [lado, ref] of Object.entries(refs)) for (const nome of git("ls-tree", "--name-only", ref).toString().split("\n").filter((n) => /\.(html|js)$/.test(n))) {
  let corpo = git("show", `${ref}:${nome}`);
  if (nome === "desenho.js") blobs[lado] = createHash("sha1").update(`blob ${corpo.length}\0`).update(corpo).digest("hex");
  if (nome === "editor.js") {
    // A cima4 (37.399 x 51.950) passa do campo de 32.000 e o editor recusa o Testar. A sonda dispensa SÓ esse erro, igual nos
    // dois lados e nas duas pistas (na tudo-caro não há o que dispensar). O resto do clique é o do editor.
    const de = "  const outroErro = analise.erros.find((e) => !e.semFinal);", s = corpo.toString("utf8");
    assert.equal(s.split(de).length, 2, "sonda do editor");
    corpo = Buffer.from(s.replace(de, "  window.dispensados120 = analise.erros.filter((e) => e.campo).length; analise.erros = analise.erros.filter((e) => !e.campo);\n" + de) + "\nwindow.abrir120=abrirDefinicao;");
  }
  if (nome === "externo.js") {
    let s = corpo.toString("utf8");
    for (const [de, para] of SONDAS) { assert.equal(s.split(de).length, 2, `sonda: "${de}" não é única`); s = s.replace(de, para); }
    corpo = Buffer.from(s);
  }
  arquivos.set(`${lado}/${nome}`, corpo);
}
const definicao = readFileSync(new URL("pistas-estresse/tudo-caro.json", antigo));
const pedidos = new Set(), mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
const server = createServer((req, res) => {
  const [, lado, nome] = new URL(req.url, "http://127.0.0.1").pathname.split("/"), corpo = nome === "tudo-caro.json" ? definicao : arquivos.get(`${lado}/${nome}`);
  if (!corpo) { res.writeHead(404).end(); return; }
  pedidos.add(`${lado}/${nome}`);
  // (página isolada: performance.now com 5 µs)
  res.writeHead(200, { "Content-Type": mime[extname(nome)] || "application/json", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" }); res.end(corpo);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const origem = `http://127.0.0.1:${server.address().port}`;
const args = motor === "placa" ? ["--enable-gpu"] : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];

async function medir(navegador, lado) {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }), page = await ctx.newPage(), erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.route("**/*", (r) => (new URL(r.request().url()).origin === origem ? r.continue() : r.abort()));
  pedidos.clear();
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async (pista) => {
    await document.fonts.ready;
    window.abrir120(pista === "cima4" ? (await import("./blocos.js")).PISTAS_OFICIAIS.cima4 : await (await fetch("./tudo-caro.json")).json());
    document.querySelector('[data-modo="3d"]').click();
    document.getElementById("teste-quantas").value = 200;
    Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  }, pista);
  ps1("verificar-processos.ps1");
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  const inicioMedida = new Date().toISOString();
  const r = await page.evaluate(({ limite }) => new Promise((ok, erro) => {
    const marcas = {}, ini = performance.now();
    window.marca120 = (k) => { marcas[k] ??= performance.now() - ini; };
    window.fim120 = (teste, ctx) => {
      if (teste.modo !== "3d" || !teste.desenho) return erro(Error("o teste não está em 3D"));
      marca120("fim3d");
      ctx.getImageData(0, 0, 1, 1);
      marca120("lido");
      teste.rodando = false;
      ok({ marcas, cam: { ...teste.cam }, bolinhas: teste.sim.bolinhas.length, pedras: (teste.pista.obstaculos || []).length, tela: [ctx.canvas.width, ctx.canvas.height], isolada: crossOriginIsolated, foraDoCampo: window.dispensados120 > 0 });
    };
    document.getElementById("ed-testar").click();
    if (!window.testeDoEditor.rodando) return erro(Error(`o editor recusou o teste: ${document.body.innerText.match(/Para testar:.*/)?.[0] || "sem motivo"}`));
    setTimeout(() => erro(Error("tempo esgotado")), limite);
  }), { limite: 180000 });
  const fimMedida = new Date().toISOString();
  assert.deepEqual(erros, []);
  assert(pedidos.has(`${lado}/desenho.js`), "o navegador não pediu o desenho.js deste lado");
  const m = r.marcas;
  return { inicioMedida, fimMedida, ...r, res: { "PRINCIPAL início do 3D até lido": m.lido - m.inicia3d, "clique até lido": m.lido, "criarDesenho": m.preparado - m.inicia3d, "desenho e pintura": m.lido - m.preparado } };
}

try {
  const tomadas = [];
  for (const [i, tomada] of ordemDoBloco(bloco).entries()) {
    const amb = JSON.parse(ps1("ambiente.ps1")), navegador = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM, args });
    try {
      ps1("verificar-processos.ps1");
      const { gpu } = await (await navegador.newBrowserCDPSession()).send("SystemInfo.getInfo"), lado = tomada[0];
      const placa = { renderer: gpu.auxAttributes?.glRenderer, canvas: gpu.featureStatus?.["2d_canvas"], raster: gpu.featureStatus?.rasterization };
      conferirPerfil(motor, placa);
      const linha = { tipo: "tomada", serie, motor, cpu, pista, bloco, posicao: i + 1, tomada, lado, sha: refs[lado], desenho: blobs[lado], ...amb, ...placa, chrome: navegador.version(), ...(await medir(navegador, lado)) };
      appendFileSync(saida, JSON.stringify(linha) + "\n"); tomadas.push(linha);
    } finally { await navegador.close(); }
  }
  appendFileSync(saida, JSON.stringify({ tipo: "bloco", serie, motor, cpu, pista, bloco, ordem: tomadas.map((t) => t.tomada), contas: contasDoBloco(tomadas) }) + "\n");
} finally { server.closeAllConnections(); server.close(); }
