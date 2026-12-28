import { stdin, stdout } from "node:process";

const enc = new TextEncoder();
const dec = new TextDecoder();

export function criarTransporte() {
  let buffer = Buffer.alloc(0);
  const esperando = [];
  const enviar = (obj) => {
    const body = JSON.stringify(obj);
    const header = `Content-Length: ${enc.encode(body).length}\r\n\r\n`;
    stdout.write(header + body);
  };
  const processar = () => {
    while (true) {
      const sep = buffer.indexOf("\r\n\r\n");
      if (sep < 0) return;
      const header = buffer.slice(0, sep).toString("utf8");
      const m = /Content-Length:\s*(\d+)/i.exec(header);
      if (!m) {
        buffer = buffer.slice(sep + 4);
        continue;
      }
      const len = Number(m[1]);
      const ini = sep + 4;
      if (buffer.length < ini + len) return;
      const raw = buffer.slice(ini, ini + len).toString("utf8");
      buffer = buffer.slice(ini + len);
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        continue;
      }
      for (const fn of esperando.splice(0)) fn(msg);
    }
  };
  stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    processar();
  });
  return {
    enviar,
    proxima() {
      return new Promise((resolve) => {
        esperando.push(resolve);
        processar();
      });
    },
  };
}

export function respostaTexto(obj, isError = false) {
  const text = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
  return {
    content: [{ type: "text", text }],
    isError,
  };
}