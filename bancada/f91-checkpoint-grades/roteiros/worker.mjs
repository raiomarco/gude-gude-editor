import { parentPort, workerData } from "node:worker_threads";
const F = await import(new URL("fisica.js", workerData));
globalThis.self = globalThis;
globalThis.postMessage = (m, transfer) => parentPort.postMessage(m, transfer);
await import(new URL("teste-worker-prova.js", workerData));
parentPort.on("message", async ({faixa, ...data}) => {
  if (faixa !== undefined) F.RAMPA.faixa = faixa;
  await self.onmessage({data});
});
parentPort.postMessage({acao: "carregado"});
