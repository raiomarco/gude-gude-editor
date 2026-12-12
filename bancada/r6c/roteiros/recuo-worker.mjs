import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Worker, isMainThread } from "node:worker_threads";
import { conferirEstado } from "./estado-f93.mjs";

if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url));
  const codigo = await new Promise((ok, falha) => {
    worker.once("error", falha);
    worker.once("exit", ok);
  });
  process.exitCode = codigo;
} else {
  const [B, base, candidata, { default: rapier }] = await Promise.all([
    import("./base/blocos.js"), import("./base/fisica.js"), import("./candidata/fisica.js"),
    import("./base/rapier2d-compat-0.14.0.es.js"),
  ]);
  await rapier.init();
  const def = JSON.parse(readFileSync(new URL("./portal-bumper-v295.json", import.meta.url)));
  const pista = B.montarPista(def, { quantas: 1000 }).pista;
  const parede = pista.paredes.findIndex(([x1, y1, x2, y2], i) => pista.blocoDaParede[i] === 5 &&
    Math.hypot(x2 - x1, y2 - y1) >= 900);
  assert(parede >= 0);
  const opcoes = { quantas: 30, semente: 123456789 };
  const passosAte = [26, 39, 52], cortes = [[17, 5], [31, 9]];
  let respostas = [], aoResponder;
  globalThis.self = globalThis;
  globalThis.postMessage = m => {
    if (m.acao === "falhou") throw Error(m.mensagem);
    if (m.acao !== "iniciou") {
      respostas.push(m);
      aoResponder?.();
    }
  };
  const arquivo = new URL("./candidata/teste-worker.js", import.meta.url);
  let fonte = readFileSync(arquivo, "utf8").replaceAll(/"(\.\/[^"]+\.js)"/g,
    (_, relativo) => JSON.stringify(new URL(relativo, arquivo).href));
  fonte += "\nexport const consultar = () => ({ sim, marcos });";
  const { consultar } = await import("data:text/javascript;base64," + Buffer.from(fonte).toString("base64"));
  let revisao = 0;
  const enviar = (acao, dados = {}) => self.onmessage({ data: { rodada: 1, revisao, acao, ...dados } });
  async function receber(acao, passo) {
    for (;;) {
      if (!respostas.length) await new Promise(ok => { aoResponder = ok; });
      aoResponder = null;
      const mensagem = respostas.shift();
      assert.equal(mensagem.acao, acao);
      if (passo === undefined || passo === mensagem.passos) return mensagem;
    }
  }
  const ref = base.criarSimulacao(rapier, pista, opcoes);
  try {
    await enviar("criar", { pista: structuredClone(pista), opcoes });
    await receber("pronto");
    revisao++;
    await enviar("largar", { passo: 0, enviados: {}, marcos: true });
    await receber("acao");
    base.largar(ref);
    for (const [i, [passo, bloco]] of cortes.entries()) {
      await enviar("produzir", { ate: passosAte[i] });
      await receber("passo", passosAte[i]);
      const marco = consultar().marcos.findLast(m => m.passos <= passo);
      assert(marco && marco.passos > 0 && marco.passos < passo);
      const partesAntes = consultar().sim.pecas[parede].partes.map(p => p.colisor);
      const enviados = Object.fromEntries(["chegaram", "sairam", "quedas", "mortes", "saltos", "toquesNoPino"]
        .map(k => [k, ref[k]?.length ?? 0]));
      revisao++;
      await enviar("corte", { passo, ids: [bloco], enviados });
      await receber("acao", passo);
      while (ref.passos < passo) base.passo(ref);
      base.derrubarBlocos(ref, new Set([bloco]));
      const { sim } = consultar();
      const p = sim.pecas[parede];
      assert(p.caida && p.partes.length >= 3);
      for (const [j, parte] of p.partes.entries()) {
        assert.notEqual(parte.colisor, partesAntes[j], "Colisor ainda se refere ao mundo anterior");
        assert.equal(parte.colisor, sim.mundo.getCollider(parte.colisor.handle));
        assert.equal(parte.colisor.isEnabled(), false);
      }
      conferirEstado(candidata, sim, conferirVetor(base, ref), true);
      console.log(JSON.stringify({ passo, marco: marco.passos, bloco, partes: p.partes.length, assinatura: candidata.assinatura(sim) }));
    }
    await enviar("produzir", { ate: passosAte.at(-1) });
    await receber("passo", passosAte.at(-1));
    while (ref.passos < passosAte.at(-1)) base.passo(ref);
    conferirEstado(candidata, consultar().sim, conferirVetor(base, ref), true);
    console.log(JSON.stringify({ passoFinal: ref.passos, assinatura: base.assinatura(ref) }));
    await enviar("liberar", { sair: true });
  } finally { base.liberar(ref); }
  process.exit(0);
}

function conferirVetor(F, sim) {
  const valores = [];
  conferirEstado(F, sim, valores);
  return valores;
}
