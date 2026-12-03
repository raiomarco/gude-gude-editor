// Captura o RGBA do desenho 3D com o relógio e a câmera fixados.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { PISTAS_DE_QUEDA } from "./casos.mjs";
import { PISTAS_PADRAO } from "../pista.mjs";

const { positionals: [acao, repo, arquivo], values } = parseArgs({
  allowPositionals: true,
  options: { worker: { type: "boolean" }, pista: { type: "string" }, fase: { type: "string" } },
});
assert(["gravar", "comparar"].includes(acao) && repo && arquivo && !(acao === "gravar" && values.worker) &&
    (!values.fase || ["tremor", "fade", "fim-do-fade"].includes(values.fase)),
  "Uso: pixels.mjs gravar|comparar REPO REFERÊNCIA.json [--pista ID] [--fase tremor|fade|fim-do-fade] [--worker]");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || process.env.PLAYWRIGHT || "playwright");
const fonte = resolve(repo), ref = acao === "comparar" ? JSON.parse(await readFile(arquivo, "utf8")) : null;
const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"];
const modulos = new Set(["pixels-pagina.mjs", "agendador.mjs", "casos.mjs"]);
const servidor = createServer(async (req, res) => {
  if (req.url === "/") return res.writeHead(200, { "Content-Type": "text/html" }).end("<!doctype html><meta charset=utf-8>");
  const [, pasta, nome] = req.url.split("/");
  try {
    let caminho;
    if (pasta === "prova" && modulos.has(nome)) caminho = new URL(nome, import.meta.url);
    if (pasta === "alvo" && /^[\w.-]+\.js$/.test(nome)) caminho = join(fonte, nome);
    if (!caminho) return res.writeHead(404).end();
    const js = await readFile(caminho);
    res.writeHead(200, { "Content-Type": "text/javascript" }).end(js);
  } catch (erro) {
    res.writeHead(erro.code === "ENOENT" ? 404 : 500).end();
  }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
let navegador;
try {
  navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args });
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer, versao = navegador.version();
  assert.match(renderer, /vulkan/i);
  assert.doesNotMatch(renderer, /swiftshader|llvmpipe/i);
  assert.equal(gpu.featureStatus["2d_canvas"], "enabled");
  console.log(JSON.stringify({ chromium: versao, renderer }));
  assert(!ref || ref.versao === 1, "Versão desconhecida da referência de pixels");
  const fase = values.fase ?? ref?.fase;
  assert(!ref || fase === ref.fase, "Grave uma referência com a mesma fase para comparar a sequência de ladrilhos");
  const url = `http://127.0.0.1:${servidor.address().port}`;
  const casos = {};
  let diferentes = 0, testados = 0;
  for (const id of PISTAS_DE_QUEDA) {
    if (values.pista && values.pista !== id) continue;
    if (values.worker && !values.pista && !["portal-e-encontro", "canhoes-cruzados", "funil-com-pinos", "apocalipse"].includes(id)) continue;
    const def = PISTAS_PADRAO.split(",").includes(id) ? null
      : JSON.parse(await readFile(new URL(`../pistas-teste/${id}.json`, import.meta.url), "utf8"));
    // Os dois extremos aparecem no conjunto. A física exercita ambos em
    // todas as pistas, sem repetir a rasterização em toda a matriz.
    const n = id === "cima4" || id === "canhoes-cruzados" ? 1000 : 200;
    const chave = `${id}/${n}`;
    const pagina = await navegador.newPage();
    const erros = [];
    pagina.on("pageerror", erro => erros.push(erro.message));
    try {
      await pagina.goto(url);
      const quadros = await pagina.evaluate(async ({ id, def, n, worker, fase }) =>
        (await import("/prova/pixels-pagina.mjs")).renderizarCaso(id, def, n, worker, fase),
      { id, def, n, worker: !!values.worker, fase });
      assert.deepEqual(erros, []);
      assert(quadros.length, "O filtro precisa selecionar ao menos um quadro");
      testados += quadros.length;
      if (!ref) {
        casos[chave] = quadros;
        console.log(`${chave}: ${quadros.length} quadros gravados`);
        continue;
      }
      const originais = ref.casos[chave];
      assert.equal(quadros.length, originais?.length, `${chave}: número de quadros`);
      const falhas = quadros.flatMap((q, i) => isDeepStrictEqual(q, originais[i]) ? [] : [{ original: originais[i], alvo: q }]);
      diferentes += falhas.length;
      console.log(`${chave}: ${quadros.length - falhas.length}/${quadros.length} quadros idênticos`);
      if (falhas.length) console.error(JSON.stringify(falhas));
    } finally {
      await pagina.close();
    }
  }
  assert(testados, "Nenhum quadro selecionado");
  if (!ref) await writeFile(arquivo, JSON.stringify({ versao: 1, chromium: versao, fase, casos }, null, 2) + "\n");
  console.log(`${testados - diferentes}/${testados} quadros ${ref ? "idênticos" : "gravados"}`);
  process.exitCode = diferentes ? 1 : 0;
} finally {
  await navegador?.close();
  servidor.close();
}
