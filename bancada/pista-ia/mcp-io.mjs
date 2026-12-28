import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";

// MCP por stdio: uma mensagem JSON por linha. Só o protocolo sai no stdout.
console.log = console.error;

export function servir(tratar) {
  const cliente = new AbortController();
  const encerrar = () => {
    cliente.abort();
    stdin.destroy();
  };
  stdin.once("end", encerrar);
  stdout.once("error", encerrar);
  process.once("SIGTERM", encerrar);
  process.once("SIGINT", encerrar);
  const enviar = (msg) => !cliente.signal.aborted && stdout.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
  let fila = Promise.resolve();
  createInterface({ input: stdin }).on("line", (linha) => {
    if (!linha.trim()) return;
    let msg;
    try { msg = JSON.parse(linha); } catch { enviar({ id: null, error: { code: -32700, message: "Mensagem não é JSON." } }); return; }
    fila = fila.then(async () => {
      if (cliente.signal.aborted || !msg || typeof msg !== "object" || msg.id === undefined || msg.method === undefined) return;   // (aviso ou resposta: sem retorno)
      try { enviar({ id: msg.id, result: await tratar(msg, cliente.signal) }); }
      catch (e) { enviar({ id: msg.id, error: { code: e.code ?? -32603, message: e.message || String(e) } }); }
    });
  });
}

export function respostaTexto(obj, isError = false) {
  const text = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
  return { content: [{ type: "text", text }], isError };
}
