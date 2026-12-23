// Chrome falso para o teste da fila: não abre nada; responde a cada evaluate pelo formato do argumento e segue o cenário.
import { existsSync, readFileSync, statSync, truncateSync, writeFileSync } from "node:fs";
const dir = process.env.ARC_TESTE_DIR, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
function acao() {
  const arq = `${dir}/tomada.n`, n = 1 + (existsSync(arq) ? Number(readFileSync(arq, "utf8")) : 0);
  writeFileSync(arq, String(n));
  return JSON.parse(readFileSync(`${dir}/cenario.json`, "utf8")).tomada?.[n] || {};
}
const quadro = () => ({ total: 30 + Math.random(), evento: 1, ima: 0.2, montagem: 20, setas: 1, desenho: 8, reanalises: 1, portao: true, msAntes: 3, msEncontros: 3 });
export const chromium = { async launch() {
  const a = acao(); let feito = false;
  const cortar = () => { const arq = process.argv[3]; truncateSync(arq, statSync(arq).size - 25); };   // (saída do bloco.mjs)
  if (a.truncaNoFim) process.on("exit", cortar);
  if (a.sobraMotivo) process.on("exit", () => writeFileSync(process.env.ARC_MOTIVO, "JOGO_DETECTADO"));
  const agir = async () => {
    if (feito) return; feito = true;
    if (a.erro) throw new Error("tomada simulada com erro");
    if (a.truncaJa) cortar();
    if (a.trava) await dormir(120000);
    if (a.carga) { const de = Date.now(); await dormir(2500); writeFileSync(`${dir}/carga.json`, JSON.stringify({ de, ate: Date.now() })); }
  };
  let rota = null;
  // (busca de verdade o que a página pediria: confere que cada versão é servida, com a sonda no fim)
  const pegar = async (url) => {
    if (!rota) { const r = await fetch(url, { headers: { connection: "close" } }); if (!r.ok) throw new Error(`${r.status} em ${url}`); return r.text(); }
    let corpo = null; await rota({ request: () => ({ url: () => url }), abort() {}, fulfill: (x) => { corpo = x.body; } });
    if (!corpo) throw new Error(`rota recusou ${url}`); return corpo;
  };
  const page = { on() {}, async route(_, f) { rota = f; }, async addInitScript() {}, async goto(url) {
    const de = (nome) => pegar(new URL(nome, url).href);
    await de("index.html"); await de("blocos.js");
    if (rota) { if (!(await de("externo.js")).includes("window.gerar = gerarCodigo")) throw new Error("sem a sonda"); return; }
    const ed = await de("editor.js"); if (!/window\.(f138|__f136) = /.test(ed)) throw new Error("sem a sonda");
    if (ed.includes("window.f138 =")) for (const p of ["tudo-caro", "canhoes-198"]) JSON.parse(await de(`bancada/pistas-estresse/${p}.json`));
  }, async waitForFunction() {}, async evaluate(f, x) {
    if (x === undefined) return;
    if (typeof x === "string") return { pista: x };
    if (x.pista && !x.caso) return { caixa: { x1: 0, y1: 0, x2: 1000, y2: 1000 }, pontoBloco: [1, 1], blocosIds: [1, 2], telaCss: { w: 1280, h: 800 } };
    if (x.caso) return {};
    await agir();
    if (x.def) return { ms: 120 + Math.random(), codigo: "igual" };
    if (x.aquecer) return 1 + Math.random();
    if (x.repsQuadro) return { msIma: 0.2, msQuadro: 30, quadros: Array.from({ length: x.repsQuadro }, quadro) };
    if (x.medidos) return { aquecimento: 60, estavel: true, isolada: true, quadros: Array.from({ length: 60 + x.medidos }, quadro) };
    throw new Error("evaluate desconhecido");
  } };
  const ctx = { async route() {}, async addInitScript() {}, async newPage() { return page; } };
  return { version: () => a.chrome || "159.0.8154.113", newContext: async () => ctx, newPage: async () => page, close: async () => {},
    newBrowserCDPSession: async () => ({ send: async (m) => (m === "SystemInfo.getInfo" ? { gpu: { auxAttributes: { glRenderer: "RTX simulada" }, featureStatus: { "2d_canvas": "enabled" } } } : { processInfo: [{ cpuTime: 0 }] }) }) };
} };
