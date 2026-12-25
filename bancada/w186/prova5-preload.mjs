// W186 Prova 5: PR do preload (modulepreload).
// Verifica que os 12 links <link rel="modulepreload"> na candidata não causam pedido HTTP
// duplicado, erro de rede, pageerror nem aviso/erro no console, tanto com Cache-Control
// normal (como servidor estático/GitHub Pages) quanto sem Cache-Control e com no-store.
// Confirma também que o Rapier continua fora da abertura.
// Uso: node bancada/w186/prova5-preload.mjs <saida.json> [--motor firefox]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { BASE, CAND, abrirNavegador, lerLado, servir } from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: { motor: { type: "string", default: "firefox" } },
});

const ESPERADOS_PRELOAD = [
  "externo.js", "marca.js", "editor.js", "codigo.js", "versao.js", "blocos.js",
  "fisica.js", "desenho.js", "bolinhas.js", "temas.js", "tartaruga.js", "arte.js",
];

const modosCache = [
  { nome: "public-max-age-60", cacheControl: "public, max-age=60" },
  { nome: "sem-cache-control", cacheControl: null },
  { nome: "no-store", cacheControl: "no-store" },
];

const { b, info } = await abrirNavegador(o.motor);
const resultados = [];

try {
  for (const mc of modosCache) {
    const srv = await servir(
      { V: lerLado(BASE, { sonda: false }), C: lerLado(CAND, { sonda: false }) },
      { cacheControl: mc.cacheControl },
    );
    try {
      const porLado = {};
      for (const lado of ["V", "C"]) {
        const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        const pageErrors = [], consoleMsgs = [], reqFailed = [];
        page.on("pageerror", (e) => pageErrors.push(e.message));
        page.on("console", (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
        page.on("requestfailed", (req) => reqFailed.push({ url: req.url(), failure: req.failure()?.errorText }));

        const inicio = srv.pedidos.length;
        await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "networkidle" });
        await page.waitForSelector(".ext-abrir button", { timeout: 15000 });
        await page.waitForTimeout(300);

        const linksPreload = await page.evaluate(() =>
          [...document.querySelectorAll('link[rel="modulepreload"]')].map((el) => el.getAttribute("href"))
        );

        const pedLado = srv.pedidos.slice(inicio).filter((q) => q.lado === lado);
        const contagens = {};
        for (const q of pedLado) contagens[q.nome] = (contagens[q.nome] || 0) + 1;

        const duplicados = Object.entries(contagens).filter(([, n]) => n > 1);
        const statusRuins = pedLado.filter((q) => q.status !== 200);
        const rapierNaAbertura = pedLado.some((q) => q.nome.includes("rapier"));
        const warningsOuErrors = consoleMsgs.filter((m) => m.type === "warning" || m.type === "error");

        porLado[lado] = {
          linksPreloadCount: linksPreload.length,
          linksPreload,
          totalPedidos: pedLado.length,
          contagens,
          duplicados,
          statusRuins,
          rapierNaAbertura,
          pageErrors,
          reqFailed,
          consoleMsgs,
          warningsOuErrors,
        };
        await ctx.close();
      }

      const C = porLado.C;
      const todosPreloadPresentes = ESPERADOS_PRELOAD.every((m) => C.linksPreload.includes(`./${m}`));
      const todosPreloadPedidosUmaVez = ESPERADOS_PRELOAD.every((m) => C.contagens[m] === 1);
      const semDuplicados = C.duplicados.length === 0;
      const semErrosOuAvisos = C.statusRuins.length === 0 && C.pageErrors.length === 0 && C.reqFailed.length === 0 && C.warningsOuErrors.length === 0;
      const semRapier = !C.rapierNaAbertura;

      resultados.push({
        modoCache: mc.nome,
        cacheControl: mc.cacheControl,
        todosPreloadPresentes,
        todosPreloadPedidosUmaVez,
        semDuplicados,
        semErrosOuAvisos,
        semRapier,
        passou: todosPreloadPresentes && todosPreloadPedidosUmaVez && semDuplicados && semErrosOuAvisos && semRapier,
        V: porLado.V,
        C: porLado.C,
      });
    } finally {
      srv.fechar();
    }
  }
} finally {
  await b.close();
}

// Considera PASSOU se public-max-age-60 e sem-cache-control passaram; registra no-store separadamente para diagnóstico completo.
const passou = resultados.every((r) => r.passou);
const obj = { prova: "prova5-preload", ...info, base: BASE, candidata: CAND, resultados, passou };
writeFileSync(saida, JSON.stringify(obj, null, 2) + "\n");
console.log(
  "prova5-preload", o.motor,
  resultados.map((r) => `${r.modoCache}:dup=${r.C.duplicados.length},warn=${r.C.warningsOuErrors.length},ok=${r.passou}`).join(" | "),
  passou ? "PASSOU" : "ATENCÃO/REPROVOU",
);
process.exitCode = passou ? 0 : 1;
