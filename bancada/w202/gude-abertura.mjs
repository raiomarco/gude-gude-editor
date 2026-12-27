// W202 — Prova de abertura (modulepreload, raiz e /gude-gude-editor/, sem e com ?worker=1, sem erro no console)
// Uso: node bancada/w202/gude-abertura.mjs <saida.jsonl> --motor <firefox|webkit>
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { BASE, CAND, abrirNavegador, abrirPagina, load1, servir } from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    motor: { type: "string", default: "firefox" },
  },
});
if (!saida) throw new Error("uso: node gude-abertura.mjs <saida.jsonl> --motor <firefox|webkit>");

const ESPERADOS = [
  "externo.js", "marca.js", "editor.js", "codigo.js", "versao.js", "blocos.js",
  "fisica.js", "desenho.js", "bolinhas.js", "temas.js", "tartaruga.js", "arte.js",
];

const srv = await servir({
  V: { ref: BASE, sonda: false },
  C: { ref: CAND, sonda: false },
  "gude-gude-editor": { ref: CAND, sonda: false },
  P: { ref: CAND, sonda: false, mutantes: ["P"] },
});
const { b, info } = await abrirNavegador(o.motor);
const resultados = [];

async function testarCaso(rotulo, lado, query = "") {
  const inicioPedidos = srv.pedidos.length;
  const p = await abrirPagina(b, srv, lado, { dpr: 1, query, relogio: false, esperarSonda: false });
  await p.page.waitForFunction(() => !document.getElementById("ed-lista").hidden, null, { timeout: 20000 });
  await p.page.waitForTimeout(300);
  const preloads = await p.page.evaluate(() =>
    [...document.querySelectorAll('link[rel="modulepreload"]')].map((el) => el.getAttribute("href"))
  );
  const pedidosDoCaso = srv.pedidos
    .slice(inicioPedidos)
    .filter(([c]) => c.startsWith(`/${lado}/`))
    .map(([c, s]) => [c.slice(`/${lado}/`.length), s]);
  const falhas404 = pedidosDoCaso.filter(([, s]) => s !== 200);
  const carregados200 = new Set(pedidosDoCaso.filter(([, s]) => s === 200).map(([n]) => n));
  const faltando = ESPERADOS.filter((n) => !carregados200.has(n));
  const avisosOuErros = p.console.filter((m) => m.startsWith("error:") || m.startsWith("warning:"));
  const ok =
    (lado === "V" || (preloads.length === 12 && ESPERADOS.every((n) => preloads.includes(`./${n}`)))) &&
    faltando.length === 0 &&
    falhas404.length === 0 &&
    p.erros.length === 0 &&
    avisosOuErros.length === 0;
  await p.ctx.close();
  return {
    rotulo, lado, query, preloads: preloads.length,
    faltando, falhas404, pageErrors: p.erros, console: p.console,
    totalPedidos: pedidosDoCaso.length, ok,
  };
}

try {
  resultados.push(await testarCaso("base-raiz", "V", ""));
  resultados.push(await testarCaso("cand-raiz", "C", ""));
  resultados.push(await testarCaso("cand-raiz-worker", "C", "?worker=1"));
  resultados.push(await testarCaso("cand-subpasta", "gude-gude-editor", ""));
  resultados.push(await testarCaso("cand-subpasta-worker", "gude-gude-editor", "?worker=1"));
  resultados.push(await testarCaso("controle-P-preload-quebrado", "P", ""));
} finally {
  await b.close();
  srv.fechar();
}

const normais = resultados.filter((r) => r.lado !== "P");
const ctrlP = resultados.find((r) => r.lado === "P");
const controleAcusado = !ctrlP.ok && ctrlP.falhas404.some(([n]) => n === "arte-inexistente.js");
const passou = normais.every((r) => r.ok) && controleAcusado;

const resumo = {
  prova: "abertura",
  base: BASE.slice(0, 8),
  candidata: CAND.slice(0, 8),
  ...info,
  load1: load1(),
  resultados,
  controleP: { acusado: controleAcusado, falhas404: ctrlP.falhas404, console: ctrlP.console },
  passou,
};
appendFileSync(saida, JSON.stringify(resumo) + "\n");
console.log(
  "abertura",
  o.motor,
  info.versao,
  JSON.stringify({
    normaisOk: `${normais.filter((r) => r.ok).length}/${normais.length}`,
    preloadsCand: resultados.find((r) => r.rotulo === "cand-raiz").preloads,
    controlePAcusado: controleAcusado,
  }),
  passou ? "PASSOU" : "REPROVOU"
);
process.exitCode = passou ? 0 : 1;
