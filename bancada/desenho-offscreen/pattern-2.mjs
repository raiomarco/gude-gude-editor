import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { comNavegador } from "./navegador.mjs";

const pasta = "/bancada/desenho-offscreen/";
const rotas = new Map([
  ...["pattern-2.html", "primitivas.js"].map(arquivo => [pasta + arquivo, new URL(arquivo, import.meta.url)]),
  ["/icones/fonts/tabler-icons.woff2", new URL("../../icones/fonts/tabler-icons.woff2", import.meta.url)],
]);
const tipos = { html: "text/html", js: "text/javascript", woff2: "font/woff2" };
const servidor = createServer(async (req, res) => {
  try {
    const url = rotas.get(req.url);
    if (!url) return res.writeHead(404).end();
    res.setHeader("Content-Type", tipos[url.pathname.split(".").at(-1)]).end(await readFile(url));
  } catch {
    res.writeHead(500).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));

try {
  await comNavegador(async browser => {
    for (const dpr of [1, 2]) {
      const contexto = await browser.newContext({ viewport: { width: 800, height: 540 }, deviceScaleFactor: dpr });
      const pagina = await contexto.newPage();
      pagina.on("pageerror", erro => console.error(erro));
      await pagina.goto("http://127.0.0.1:" + servidor.address().port + pasta + "pattern-2.html");
      await pagina.waitForFunction(() => window.prova);
      const resultados = await pagina.evaluate(() => prova());
      assert.equal(resultados[0].pixels, 0);
      for (const resultado of resultados) console.log(JSON.stringify(resultado));
      await contexto.close();
    }
  });
} finally {
  servidor.close();
}
