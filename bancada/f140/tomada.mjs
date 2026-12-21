import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { loadavg } from "node:os";

const [raiz, etapa, pista, trio, lado, ramo] = process.argv.slice(2);
const { chromium } = createRequire(raiz + "/package.json")("playwright-core");
const def = JSON.parse(readFileSync("bancada/pistas-estresse/" + pista + ".json"));
const carga = loadavg()[0];
const navegador = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true });
try {
  const pagina = await navegador.newPage();
  await pagina.route("**/*", rota => {
    const url = new URL(rota.request().url());
    if (url.host !== "f140.test" || !/^\/[\w.-]+\.(html|js)$/.test(url.pathname)) return rota.abort();
    let body = readFileSync(raiz + "/" + ramo + url.pathname, "utf8");
    if (url.pathname === "/externo.js") body += "\nwindow.gerar = gerarCodigo;";
    return rota.fulfill({ body, contentType: url.pathname.endsWith(".js") ? "text/javascript" : "text/html" });
  });
  await pagina.goto("http://f140.test/index.html");
  const resultados = await pagina.evaluate(({ def, etapa }) => {
    function medir() {
      const inicio = performance.now();
      const erro = window.gerar(def, "Bancada");
      const ms = performance.now() - inicio;
      if (erro) throw new Error(erro);
      return { ms, codigo: document.getElementById("codigo-texto").value };
    }
    const primeira = medir();
    if (etapa.startsWith("A")) return { primeira };
    const identica = etapa === "B" ? medir() : primeira;
    if (primeira.codigo !== identica.codigo) throw new Error("Repetição diferente");
    def.blocos[0].x += 1;
    const edicao = medir();
    if (edicao.codigo === primeira.codigo) throw new Error("Edição sem efeito");
    return etapa === "B" ? { identica, edicao } : { edicao };
  }, { def, etapa });
  for (const [operacao, { ms, codigo }] of Object.entries(resultados)) {
    const hash = createHash("sha256").update(codigo).digest("hex");
    console.log(JSON.stringify({ etapa, pista, trio: +trio, lado, ramo, operacao, ms, carga, hash }));
  }
} finally {
  await navegador.close();
}
