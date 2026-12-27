// W202 — Prova complementar (FALHA DO WORKER): falha simulada na abertura e no meio da corrida (passo 60)
// volta para a página sem travar, sem pageerror e com assinatura física idêntica à v3.0 pura.
// Uso: node bancada/w202/gude-worker-falha.mjs <saida.jsonl> --motor <firefox|webkit>
import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  BASE, CAND, abrirNavegador, abrirPagina, definicao, lerLado, load1, MIME,
} from "./gude-comum.mjs";
import { createServer } from "node:http";
import { extname } from "node:path";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: { motor: { type: "string", default: "firefox" } },
});
if (!saida) throw new Error("uso: node gude-worker-falha.mjs <saida.jsonl> --motor <firefox|webkit>");

const SO_SEMENTE = `
{
  let s = 123456789;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
`;

function mutarWorkerFalha(mapa, tipo) {
  const m = new Map(mapa);
  let t = m.get("teste-worker.js").toString("utf8");
  if (tipo === "abertura") {
    t = 'throw new Error("falha simulada na abertura do worker");\n';
  } else {
    const alvo = "      while (sim.passos < m.ate) {\n        passo(sim);";
    assert.equal(t.split(alvo).length, 2, "âncora falhaWorker meio ausente");
    t = t.replace(
      alvo,
      '      while (sim.passos < m.ate) {\n        passo(sim);\n        if (sim.passos === 60) throw new Error("falha simulada no meio da corrida");'
    );
  }
  m.set("teste-worker.js", Buffer.from(t));
  return m;
}

const baseArv = lerLado(BASE);
const candArv = lerLado(CAND);
const arvores = {
  V: baseArv,
  FA: mutarWorkerFalha(candArv, "abertura"),
  FM: mutarWorkerFalha(candArv, "meio"),
};

const srv = createServer((req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (caminho === "/favicon.ico") { res.writeHead(204).end(); return; }
  const [, lado, ...resto] = caminho.split("/");
  const nome = resto.join("/") || "index.html";
  const corpo = arvores[lado]?.get(nome);
  if (!corpo) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cache-Control": "no-store" }).end(corpo);
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const srvObj = { origem: `http://127.0.0.1:${srv.address().port}` };

const { b, info } = await abrirNavegador(o.motor);

async function assinaturaBase(pista, passosAlvo, sementeAlvo, tempoDaLargada, quantas) {
  const p = await abrirPagina(b, srvObj, "V", { relogio: false, esperarSonda: false });
  const hash = await p.page.evaluate(async ([def, id, passosAlvo, sementeAlvo, tempoDaLargada, quantas]) => {
    const { montarPista, PISTAS_OFICIAIS } = await import("./blocos.js");
    const { PASSO, criarSimulacao, largar, passo, assinatura, liberar } = await import("./fisica.js");
    const { default: RAPIER } = await import("./rapier2d-compat-0.14.0.es.js");
    await RAPIER.init();
    const analise = montarPista(def || PISTAS_OFICIAIS[id], { quantas: 1000 });
    const sim = criarSimulacao(RAPIER, analise.pista, { quantas, semente: sementeAlvo, lugares: null });
    const partida = tempoDaLargada === null ? -1 : Math.round(tempoDaLargada / PASSO);
    for (let i = 0; i < passosAlvo; i++) {
      if (i === partida) largar(sim);
      passo(sim);
    }
    const h = assinatura(sim);
    liberar(sim);
    return h;
  }, [definicao(pista), pista, passosAlvo, sementeAlvo, tempoDaLargada, quantas]);
  await p.ctx.close();
  return hash;
}

const casos = [];
try {
  for (const pista of ["freio-e-barreira", "tudo-caro"]) {
    // 1) Falha na abertura
    {
      const p = await abrirPagina(b, srvObj, "FA", { query: "?worker=1", relogio: false, initExtra: SO_SEMENTE });
      await p.page.evaluate(async ([def, id]) => { v300.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
      await p.page.click("#ed-testar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const antes = await p.page.evaluate(() => ({
        motor: !!testeDoEditor.motor,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        semente: testeDoEditor.sim.semente,
        quantas: testeDoEditor.sim.bolinhas.length,
      }));
      await p.page.click("#teste-largar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && window.testeDoEditor.sim.passos >= 180, null, { timeout: 30000 });
      await p.page.evaluate(() => document.querySelector('[data-teste="pausar"]').click());
      await p.page.waitForTimeout(100);
      const apos = await p.page.evaluate(async () => {
        const s = testeDoEditor.sim;
        const { assinatura } = await import("./fisica.js");
        return { passos: s.passos, tempoDaLargada: s.tempoDaLargada, assinatura: assinatura(s), semente: s.semente, quantas: s.bolinhas.length, motor: !!testeDoEditor.motor };
      });
      await p.page.click("#teste-voltar");
      await p.page.waitForSelector("#ed-barra", { state: "visible", timeout: 10000 });
      await p.page.click("#ed-testar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const segundaVez = await p.page.evaluate(() => ({ motor: !!testeDoEditor.motor, workerIndisponivel: !!testeDoEditor.workerIndisponivel }));
      await p.page.click("#teste-voltar");
      const erros = [...p.erros];
      await p.ctx.close();

      const hashV = await assinaturaBase(pista, apos.passos, apos.semente, apos.tempoDaLargada, apos.quantas);
      const passou = !antes.motor && antes.workerIndisponivel && !apos.motor &&
        apos.passos >= 180 && apos.assinatura === hashV && !segundaVez.motor && segundaVez.workerIndisponivel && erros.length === 0;
      casos.push({ caso: "falha-abertura", pista, antes, apos, hashV, assinaturaIgual: apos.assinatura === hashV, segundaVez, erros, passou });
    }

    // 2) Falha no meio (passo 60)
    {
      const p = await abrirPagina(b, srvObj, "FM", { query: "?worker=1", relogio: false, initExtra: SO_SEMENTE });
      await p.page.evaluate(async ([def, id]) => { v300.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
      await p.page.click("#ed-testar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const iniciouComWorker = await p.page.evaluate(() => !!testeDoEditor.motor);
      await p.page.click("#teste-largar");
      await p.page.waitForFunction(() => {
        const av = document.getElementById("teste-situacao");
        return av && !av.hidden && av.textContent.includes("segundo plano parou");
      }, null, { timeout: 30000 });
      const naFalha = await p.page.evaluate(() => ({
        aviso: document.getElementById("teste-situacao").textContent,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        erro: !!testeDoEditor.erro,
      }));
      await p.page.click("#teste-recomecar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !testeDoEditor.motor && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const aposRecomecar = await p.page.evaluate(() => ({
        motor: !!testeDoEditor.motor,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        avisoOculto: document.getElementById("teste-situacao").hidden,
      }));
      await p.page.click("#teste-largar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && window.testeDoEditor.sim.passos >= 180, null, { timeout: 30000 });
      await p.page.evaluate(() => document.querySelector('[data-teste="pausar"]').click());
      await p.page.waitForTimeout(100);
      const apos = await p.page.evaluate(async () => {
        const s = testeDoEditor.sim;
        const { assinatura } = await import("./fisica.js");
        return { passos: s.passos, tempoDaLargada: s.tempoDaLargada, assinatura: assinatura(s), semente: s.semente, quantas: s.bolinhas.length, motor: !!testeDoEditor.motor };
      });
      await p.page.click("#teste-voltar");
      const erros = [...p.erros];
      await p.ctx.close();

      const hashV = await assinaturaBase(pista, apos.passos, apos.semente, apos.tempoDaLargada, apos.quantas);
      const passou = iniciouComWorker && naFalha.workerIndisponivel && naFalha.erro &&
        !aposRecomecar.motor && aposRecomecar.workerIndisponivel && aposRecomecar.avisoOculto &&
        !apos.motor && apos.passos >= 180 && apos.assinatura === hashV && erros.length === 0;
      casos.push({ caso: "falha-meio", pista, iniciouComWorker, naFalha, aposRecomecar, apos, hashV, assinaturaIgual: apos.assinatura === hashV, erros, passou });
    }
  }
} finally {
  await b.close();
  srv.closeAllConnections();
  srv.close();
}

const passou = casos.every((c) => c.passou);
appendFileSync(saida, JSON.stringify({ prova: "worker-falha", motor: o.motor, ...info, load1: load1(), casos, passou }) + "\n");
console.log("worker-falha", o.motor, `${casos.filter((c) => c.passou).length}/${casos.length}`, passou ? "PASSOU" : "REPROVOU");
process.exitCode = passou ? 0 : 1;
