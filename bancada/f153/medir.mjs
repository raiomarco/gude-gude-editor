// node medir.mjs <saida.jsonl> <http1|http2> <controles|pares> <atraso> [rodadas]
// controles: base × base e base × base com 30 ms plantados no arte.js (o último degrau), e preload × preload com 30 ms plantados.
// pares: em cada rodada, um par base × preload e um par base × base, com a ordem alternada.
import { appendFileSync, readFileSync } from "node:fs";
import { abrirChrome, carga, naTomada } from "./cdp.mjs";
import { arquivosDe, servir } from "./servidor.mjs";

const [saida, protocolo, etapa, atrasoTexto, rodadas = "15"] = process.argv.slice(2), atraso = +atrasoTexto;
const lados = { base: arquivosDe("d0b95eca"), preload: arquivosDe("v297/preload") };
const tls = protocolo === "http2" ? { key: readFileSync(process.env.CHAVE), cert: readFileSync(process.env.CERT) } : undefined;
const servidor = await servir({ tls });
const MODULOS = ["arte", "blocos", "bolinhas", "codigo", "desenho", "editor", "externo", "fisica", "marca", "tartaruga", "temas", "versao"].map((n) => n + ".js");
const SONDA = `(() => {
  const m = window.__m = {};
  const olhar = () => {
    const b = document.querySelector(".ext-inicio .ext-botoes button");
    if (!b || !b.textContent.includes("Nova pista")) return false;
    m.botao = performance.now(); obs.disconnect();
    requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => { m.quadro = performance.now(); }; c.port2.postMessage(0); });
    return true;
  };
  const obs = new MutationObserver(olhar);
  obs.observe(document, { childList: true, subtree: true });
})()`;
async function tomada(lado, plantado) {
  const chrome = await abrirChrome(tls ? ["--ignore-certificate-errors"] : []);
  try {
    await chrome.pagina("Page.addScriptToEvaluateOnNewDocument", { source: SONDA });
    const estado = servidor.preparar(lados[lado], atraso, plantado);
    await chrome.pagina("Page.navigate", { url: servidor.url });
    const m = await chrome.avaliar(`new Promise((ok, erro) => { const t0 = performance.now(); (function ver() {
      const p = Object.fromEntries(performance.getEntriesByType("paint").map((e) => [e.name, e.startTime]));
      if (window.__m && __m.quadro && p["first-contentful-paint"] && document.readyState === "complete") ok({ ...__m, fp: p["first-paint"], fcp: p["first-contentful-paint"],
        dcl: performance.getEntriesByType("navigation")[0].domContentLoadedEventStart, protocolo: performance.getEntriesByType("navigation")[0].nextHopProtocol });
      else if (performance.now() - t0 > 15000) erro(Error("a tela inicial não ficou pronta")); else setTimeout(ver, 20); })(); })`);
    await new Promise((ok) => setTimeout(ok, 150));   // (pedido atrasado ou repetido também conta)
    const js = Object.keys(estado.pedidos).filter((n) => n.endsWith(".js")).sort();
    const repetidos = Object.entries(estado.pedidos).filter(([, n]) => n !== 1);
    if (js.join() !== MODULOS.join() || repetidos.length) throw Error("pedidos errados: " + JSON.stringify(estado.pedidos));
    if (chrome.erros.length) throw Error(chrome.erros.join("\n"));
    for (const k of ["botao", "quadro", "fp", "fcp", "dcl"]) m[k] = +m[k].toFixed(2);
    return { lado, plantado, ...m, pedidos: estado.pedidos, ordem: estado.ordem, chrome: chrome.versao };
  } finally { await chrome.fechar(); }
}
async function par(tipo, rodada, a, b) {
  if (!naTomada()) { console.error("SAIU DA TOMADA: parei"); process.exit(3); }
  const antes = carga(), invertido = rodada % 2 === 1, r = {};
  for (const k of invertido ? ["b", "a"] : ["a", "b"]) r[k] = await tomada(...(k === "a" ? a : b));
  appendFileSync(saida, JSON.stringify({ tipo, protocolo, atraso, rodada, ordem: invertido ? "ba" : "ab", carga: antes, hora: new Date().toISOString(), ...r }) + "\n");
}
try {
  await tomada("base");   // (aquecimento: descartada)
  for (let i = 0; i < +rodadas; i++) {
    if (etapa === "controles") {
      await par("base-base", i, ["base"], ["base"]);
      await par("plantado-base", i, ["base"], ["base", { "arte.js": 30 }]);
      await par("plantado-preload", i, ["preload"], ["preload", { "arte.js": 30 }]);
    } else {
      const passos = [() => par("base-preload", i, ["base"], ["preload"]), () => par("base-base", i, ["base"], ["base"])];
      if (i % 4 > 1) passos.reverse();
      for (const p of passos) await p();
    }
  }
} finally { servidor.fechar(); }
