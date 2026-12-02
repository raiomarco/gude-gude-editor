// 02/12 — A/B em ordem alternada. Cada tomada de desenho usa um Chromium novo.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, appendFile } from "node:fs/promises";
import { resolve, join, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { corrida } from "./cenario.mjs";

const [tipo, a, b, saida, repeticoes = "5", camada = "node", filtro = ".", maxPassos] = process.argv.slice(2);
assert(["parede", "mapa"].includes(tipo) && a && b && saida,
  "Uso: medir.mjs parede|mapa BASE OUTRA|- SAÍDA [REPETIÇÕES] [CAMADA] [FILTRO] [PASSOS]");
const incluir = new RegExp(filtro);
const perfil = camada.startsWith("perfil"), browser = camada.includes("chromium"), verificar = camada === "verificar";
const origens = [["antes", resolve(a)]];
if (b !== "-") origens.push(["depois", resolve(b)]);
const hash = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const reter = (v) => +v.toFixed(3);
const campos = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".ico": "image/x-icon" };
const cenario = await readFile(new URL("./cenario.mjs", import.meta.url), "utf8");
const navegador = browser && (await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright")).chromium;
const modos = browser ? ["3d/toda", "simples/toda", "3d/segue", "simples/segue"] : [null];
const esperados = new Map();

async function noChromium(raiz, opcoes) {
  const chromium = await navegador.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", headless: true,
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"] });
  try {
    const cdp = await chromium.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo"), renderer = gpu.auxAttributes.glRenderer;
    assert(/Vulkan/i.test(renderer) && !/swiftshader|llvmpipe|software/i.test(renderer), renderer);
    for (const k of ["2d_canvas", "gpu_compositing", "rasterization"]) assert.equal(gpu.featureStatus[k], "enabled", k);
    const page = await chromium.newPage({ viewport: { width: 1280, height: 720 } });
    const erros = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url()), caminho = url.pathname.slice(1) || "index.html";
      if (url.hostname !== "gude-f20.test") return route.abort();
      const tipo = campos[extname(caminho)] || "application/octet-stream";
      if (caminho === "f20.mjs") return route.fulfill({ contentType: tipo, body: cenario });
      try {
        const dados = await readFile(join(raiz, caminho));
        const body = caminho === "externo.js" && !dados.includes("export function desenharSimples")
          ? dados.toString() + "\nexport { desenharSimples };\n" : dados;
        return route.fulfill({ contentType: tipo, body });
      } catch (erro) {
        if (erro.code !== "ENOENT") throw erro;
        return route.fulfill({ status: 404, body: "" });
      }
    });
    await page.goto("http://gude-f20.test/");
    const resultado = await page.evaluate(async (opcoes) => (await import("/f20.mjs")).corrida((f) => import("/" + f), opcoes), opcoes);
    assert.deepEqual(erros, []);
    return { ...resultado, renderer, chromium: chromium.version() };
  } finally {
    await chromium.close();
  }
}

for (const id of ["cima4", "cima1"]) for (const n of [0, 200, 1000]) for (const modo of modos)
  for (const gatilho of verificar && n ? ["forcado", "ganhador", "largada"] : ["forcado"]) {
    const chave = [id, n, modo, gatilho].filter((v) => v !== null).join("/");
    if (!incluir.test(chave)) continue;
    for (let r = 1; r <= +repeticoes; r++) for (const [variante, raiz] of r % 2 ? origens : [...origens].reverse()) {
      const opcoes = { tipo, id, n, modo, perfil, verificar, gatilho, passos: +(maxPassos || (browser ? 60 : 3600)) };
      const v = browser ? await noChromium(raiz, opcoes)
        : await corrida((f) => import(pathToFileURL(join(raiz, f)).href), opcoes);
      const resultado = { tipo, id, n, modo, gatilho, variante, r,
        assinatura: v.assinatura, primeiroCorte: v.primeiroCorte, ganhador: v.ganhador };
      if (verificar) {
        resultado.hash = hash([v.assinaturas, v.eventos]);
        resultado.passosVerificados = v.assinaturas.length;
      } else Object.assign(resultado, {
        preparo: reter(v.preparo), piorFisica: reter(Math.max(...v.fisica.slice(0, 60))), t0: reter(v.fisica[0]),
        mediaFisica: reter(v.fisica.reduce((a, b) => a + b, 0) / v.fisica.length), passos: v.fisica.length,
        primeiros: v.fisica.slice(0, 60).map(reter),
      });
      if (v.desenho.length) {
        resultado.preparoRastro = reter(v.preparoRastro || 0);
        resultado.piorDesenho = reter(Math.max(...v.desenho));
        resultado.desenhoT0 = reter(v.desenho[0]);
        resultado.desenho = v.desenho.map(reter);
        resultado.renderer = v.renderer;
        resultado.chromium = v.chromium;
      }
      if (perfil) { resultado.partes = v.partes; resultado.aquecimento = v.aquecimento.map(reter); }
      const assinatura = resultado.hash || resultado.assinatura, anterior = esperados.get(chave);
      assert.equal(assinatura, anterior || assinatura, chave);
      esperados.set(chave, assinatura);
      await appendFile(saida, JSON.stringify(resultado) + "\n");
      console.log(chave, r, variante, assinatura, ...(verificar ? [] :
        [resultado.t0, resultado.piorFisica, resultado.piorDesenho ?? ""]));
    }
  }
