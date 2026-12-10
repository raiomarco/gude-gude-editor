import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";

let seq = 0;
const pendentes = new Map();
globalThis.setTimeout = (callback, ms) => {
  assert.equal(ms, 20_000);
  const id = ++seq;
  pendentes.set(id, callback);
  return id;
};
globalThis.clearTimeout = id => pendentes.delete(id);
class WorkerFalso {
  static todos = [];
  eventos = new Map();
  pedidos = [];
  terminou = false;
  constructor() { WorkerFalso.todos.push(this); }
  addEventListener(evento, callback) { this.eventos.set(evento, callback); }
  postMessage(mensagem) { this.pedidos.push(mensagem); }
  terminate() { this.terminou = true; }
  responder(data) { this.eventos.get("message")({ data }); }
}
globalThis.Worker = WorkerFalso;
const modulo = pathToFileURL(path.join(process.argv[2], "teste-no-worker.js"));
const { abrirMotorDoTeste } = await import(modulo.href);
const pista = {};
const falhaDepoisDePronto = () => assert.fail("A abertura falhou ao invés de usar o caminho esperado");

const atrasado = abrirMotorDoTeste(pista, {}, falhaDepoisDePronto);
const aguardandoErro = assert.rejects(atrasado.pronto, /não ficou pronta em 20 segundos/);
pendentes.get(seq)();
await aguardandoErro;
assert.equal(WorkerFalso.todos[0].terminou, true);
assert.equal(pendentes.size, 0);
console.log("OK: o prazo encerra o Worker e rejeita pronto com mensagem clara");

const fechado = abrirMotorDoTeste(pista, {}, falhaDepoisDePronto);
fechado.fechar();
await fechado.pronto;
const worker = WorkerFalso.todos[1];
assert.deepEqual(worker.pedidos.at(-1), { acao: "liberar", rodada: 1 });
assert.equal(worker.terminou, false);
assert.equal(pendentes.size, 0);
console.log("OK: sair durante a abertura cancela o prazo e libera a rodada");

const pronto = abrirMotorDoTeste(pista, {}, falhaDepoisDePronto);
const mensagem = { acao: "pronto", revisao: 0, numeros: [], extras: [], eventos: {}, passos: 0 };
worker.responder({ ...mensagem, rodada: 1 });
assert.equal(pendentes.size, 1);
worker.responder({ ...mensagem, rodada: 2 });
await pronto.pronto;
assert.equal(pendentes.size, 0);
assert.equal(WorkerFalso.todos.length, 2);
assert.equal(pronto.sim.passos, 0);
pronto.fechar();
console.log("OK: a resposta certa cancela o prazo e o Worker vivo é reutilizado");
