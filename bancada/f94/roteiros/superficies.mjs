import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { chromium } from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
import { conferirRenderer } from "./renderer.mjs";
import { flagsRTX, flagsSwiftShader } from "./editor/perfil.mjs";

const [perfil, dprArg] = process.argv.slice(2);
const rtx = perfil === "rtx", dpr = Number(dprArg);
const raiz = new URL("./src/", import.meta.url);
const origens = {b: "2723077", a: "a174470", aa: "a174470", anterior: "7097c4f"};
const tipos = {".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml"};
const instrumentar = {
  "desenho.js": s => s + "\nwindow.f94Rampas = () => [camadaDaRampa, camadaDoChao, camadaDasPontas];",
  "editor.js": s => s.replace(
    /const camadasDaPista = \(p, paleta, agora\) => (camadasDoEditor\([^;]+\));/,
    "const camadasDaPista = (p, paleta, agora) => window.f94Editor = $1;")
    + "\nwindow.f94Abrir = abrirDefinicao;",
  "externo.js": s => s.replace(
    /(const caminhos = caminhosDaPista\(p\), camadas = camadasDoTeste\([^;]+\);)/,
    "$1\n  if (camadas) window.f94Simples = camadas;"),
};
const server = createServer(async (req, res) => {
  try {
    const [, lado, arq] = new URL(req.url, "http://localhost").pathname.match(/^\/([a-z]+)\/([\w./-]+)$/) ?? [];
    const sha = origens[lado];
    assert(sha && arq && !arq.split("/").includes(".."));
    const dados = await readFile(new URL(sha + "/" + arq, raiz));
    res.writeHead(200, {"Content-Type": tipos[extname(arq)] ?? "application/octet-stream"});
    res.end(instrumentar[arq]?.(dados.toString()) ?? dados);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
let browser;
try {
  browser = await chromium.launch({executablePath: "/tmp/gude-f94-provas/chromium-scope.sh", headless:false,
    args: ["--ozone-platform=x11", ...(rtx ? flagsRTX : flagsSwiftShader)]});
  console.log(JSON.stringify({perfil, dpr, ...await conferirRenderer(browser, rtx)}));
  const resultados = {};
  const origem = "http://127.0.0.1:" + server.address().port;
  for (const lado of ["a", "aa", "anterior", "b"]) {
    const page = await browser.newPage({viewport:{width:960,height:640}, deviceScaleFactor:dpr});
    try {
      await page.route("**/*", rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
      await page.goto(origem + "/" + lado + "/index.html");
      const medido = await page.evaluate(async () => {
        const $ = id => document.getElementById(id);
        const B = await import("./blocos.js"), D = await import("./desenho.js");
        const def = B.PISTAS_OFICIAIS.cima1, pista = B.montarPista(def, {quantas: 200}).pista;
        const miniatura = async () => {
          const tela = document.createElement("canvas");
          tela.width = 240; tela.height = 160;
          const ctx = tela.getContext("2d");
          D.desenharPistaPequena(ctx, pista, 240, 160, 6);
          return new Uint8Array(await crypto.subtle.digest("SHA-256", ctx.getImageData(0, 0, 240, 160).data)).toHex();
        };
        const aguardar = async fn => {
          const fim = performance.now() + 30000;
          while (!fn()) {
            if (performance.now() >= fim || testeDoEditor.erro) throw Error("Canvases do Testar não ficaram prontos");
            await new Promise(requestAnimationFrame);
          }
        };
        const area = c => c ? c.width * c.height : 0;
        const miniAntes = await miniatura();
        f94Abrir(def);
        await aguardar(() => window.f94Editor?.chao);
        const editor = [f94Editor.chao, f94Editor.paredes];
        $("ed-testar").click();
        await aguardar(() => testeDoEditor.sim);
        const teste = testeDoEditor;
        // Um zoom cuja camada do Simples cabe em 2048 de cada lado.
        teste.cam.zoom = 0.24 / devicePixelRatio;
        await aguardar(() => window.f94Simples);
        const simples = [f94Simples.chao, f94Simples.paredes];
        document.querySelector('[data-modo="3d"]').click();
        const [x,y] = pista.turbos[0].origem;
        Object.assign(teste.cam, {x, y, zoom:0.6});
        const turbos = () => Array.from(teste.desenho?.turbosGuardados?.values() ?? []).flatMap(e => e.fases.filter(Boolean));
        await aguardar(() => f94Rampas().every(Boolean) && turbos().length);
        const buffers = {rampa: f94Rampas(), turbos: turbos(), simples, editor};
        const medir = () => Object.fromEntries(Object.entries(buffers).map(([nome, cs]) => [nome, cs.map(area)]));
        const antes = medir();
        $("teste-voltar").click();
        const depois = medir();
        const apagadas = f94Rampas().every(c => c === null);
        return {antes, depois, apagadas, miniAntes, miniDepois: await miniatura()};
      });
      assert.equal(medido.miniAntes, medido.miniDepois);
      assert(medido.antes.editor.every(x=>x>0));
      assert.deepEqual(medido.depois.editor, medido.antes.editor);
      for (const grupo of ["rampa", "turbos", "simples"]) {
        assert(medido.antes[grupo].length && medido.antes[grupo].every(x=>x>0));
        assert.deepEqual(medido.depois[grupo], lado === "b" ? medido.antes[grupo].map(()=>0) : medido.antes[grupo]);
      }
      assert.equal(medido.apagadas, lado === "b");
      resultados[lado] = medido;
      console.log(JSON.stringify({perfil, dpr, lado, sha: origens[lado], ...medido}));
    } finally { await page.close(); }
  }
  assert(new Set(Object.values(resultados).map(r => r.miniAntes)).size === 1, "Miniatura divergente entre revisões");
} finally {
  await browser?.close();
  await new Promise(ok => server.close(ok));
}
