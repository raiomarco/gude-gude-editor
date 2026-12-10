import assert from "node:assert/strict";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";
import path from "node:path";

if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url), { workerData: process.argv.slice(2) });
  worker.on("message", value => { process.exitCode = value; });
} else {
  const [repositorio, conferir, referencia] = workerData;
  const raiz = arquivo => pathToFileURL(path.join(repositorio, arquivo)).href;
  globalThis.self = globalThis;
  let resposta, falha, rodada = 0;
  globalThis.postMessage = mensagem => {
    resposta = mensagem;
    if (mensagem.acao === "falhou") falha = mensagem.mensagem;
  };
  const { mundoDaProva } = await import(raiz("teste-worker-prova.js"));
  function enviar(acao, campos = {}) {
    resposta = null;
    falha = null;
    const enviado = self.onmessage({ data: { acao, rodada, ...campos } });
    assert.ifError(falha && new Error(falha));
    return enviado;
  }
  globalThis.ponteDaProva = {
    async criar(pista, opcoes) {
      rodada++;
      await enviar("criar", { pista: structuredClone(pista), opcoes });
      assert.ifError(falha && new Error(falha));
      assert.equal(resposta.acao, "pronto");
      return mundoDaProva();
    },
    largar() {
      enviar("largar", { revisao: 1 });
      assert.equal(resposta.acao, "acao");
    },
    passo(sim) {
      const ate = sim.passos + 1;
      enviar("produzir", { revisao: 1, ate });
      assert.equal(resposta.acao, "passo");
      assert.equal(resposta.passos, ate);
    },
    assinatura(sim) {
      enviar("assinatura");
      assert.equal(resposta.acao, "assinatura");
      assert.equal(resposta.passos, sim.passos);
      return resposta.assinatura;
    },
    liberar() {
      enviar("liberar");
      assert.equal(mundoDaProva(), null);
    },
  };
  process.argv = [process.execPath, conferir, "comparar", repositorio, referencia];
  await import(pathToFileURL(conferir).href);
  parentPort.postMessage(0);
}
