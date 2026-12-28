#!/usr/bin/env node
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { montar as montarLocal, provarSerpente, simular as simularLocal } from "./motor.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const SERVIDOR = join(AQUI, "servidor.mjs");

function criarCliente(proc) {
  let buffer = Buffer.alloc(0);
  const esperando = new Map();
  let seq = 1;
  const enviar = (method, params) => {
    const id = seq++;
    const obj = { jsonrpc: "2.0", id, method, params };
    const body = JSON.stringify(obj);
    const header = `Content-Length: ${Buffer.byteLength(body, "utf8")}\r\n\r\n`;
    proc.stdin.write(header + body);
    return new Promise((resolve, reject) => {
      esperando.set(id, { resolve, reject });
    });
  };
  const processar = () => {
    while (true) {
      const sep = buffer.indexOf("\r\n\r\n");
      if (sep < 0) return;
      const header = buffer.slice(0, sep).toString("utf8");
      const m = /Content-Length:\s*(\d+)/i.exec(header);
      if (!m) { buffer = buffer.slice(sep + 4); continue; }
      const len = Number(m[1]);
      const ini = sep + 4;
      if (buffer.length < ini + len) return;
      const raw = buffer.slice(ini, ini + len).toString("utf8");
      buffer = buffer.slice(ini + len);
      let msg;
      try { msg = JSON.parse(raw); } catch { continue; }
      if (msg.id != null && esperando.has(msg.id)) {
        const { resolve, reject } = esperando.get(msg.id);
        esperando.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    }
  };
  proc.stdout.on("data", (c) => { buffer = Buffer.concat([buffer, c]); processar(); });
  return { enviar };
}

async function chamarFerramenta(client, name, arguments_) {
  const r = await client.enviar("tools/call", { name, arguments: arguments_ });
  const text = r.content?.[0]?.text || "";
  try {
    return JSON.parse(text);
  } catch {
    return { texto: text, isError: r.isError };
  }
}

const pecasDemo = [
  { tipo: "comeco", comprimento: 500 },
  ...Array.from({ length: 10 }, (_, i) => ({ tipo: "reta", comprimento: 240 + (i % 4) * 20 })),
  { tipo: "curva", lado: 1, angulo: 90, raio: 220 },
  { tipo: "reta", comprimento: 200 },
  { tipo: "turbo", comprimento: 200, forca: 12 },
  { tipo: "reta", comprimento: 180 },
  { tipo: "final" },
];

const pecasErradas = [...pecasDemo.slice(0, 9), { tipo: "comeco", comprimento: 300 }, ...pecasDemo.slice(10)];

async function viaMcp() {
  const proc = spawn(process.execPath, [SERVIDOR], { stdio: ["pipe", "pipe", "inherit"] });
  const client = criarCliente(proc);
  await client.enviar("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "exemplo", version: "1" },
  });
  client.enviar("notifications/initialized", {}).catch(() => {});
  const base = { nome: "Demo", tema: "classico" };
  const ruim = await chamarFerramenta(client, "montar", { ...base, pecas: pecasErradas });
  const bom = await chamarFerramenta(client, "montar", { ...base, pecas: pecasDemo });
  const sim = await chamarFerramenta(client, "simular", {
    pista: { ...base, pecas: pecasDemo },
    bolinhas: 80,
    sementes: [1, 2],
  });
  const cod = await chamarFerramenta(client, "codigo", { ...base, pecas: pecasDemo });
  proc.stdin.end();
  proc.kill();
  return { ruim, bom, sim, cod };
}

async function provasLocais() {
  const erros = [];
  const e1 = await montarLocal({});
  const e2 = await montarLocal({ pecas: [{ tipo: "reta", comprimento: 100 }] });
  const e3 = await simularLocal({ bolinhas: 50 });
  const claro = (r) => r.erro || (r.ok === false && r.erros?.length);
  for (const [nome, r] of [["vazio", e1], ["sem-comeco", e2], ["sem-pista", e3]]) {
    if (!claro(r)) erros.push(`${nome}: esperava erro`);
  }
  const serp = await provarSerpente();
  if (!serp.ok) erros.push(`serpente: ${JSON.stringify(serp)}`);
  return {
    erros,
    serpente: serp,
    amostras: {
      vazio: e1.erro,
      semComeco: e2.erros?.[0] || e2.erro,
      semPista: e3.erro,
    },
  };
}

const t0 = Date.now();
const provas = await provasLocais();
const mcp = await viaMcp();
console.log(JSON.stringify({
  quando: new Date().toISOString(),
  ms: Date.now() - t0,
  montagemErrada: { erros: mcp.ruim.erros || mcp.ruim.erro },
  montagemOk: { ok: mcp.bom.ok, pecas: mcp.bom.pecas, tamanho: mcp.bom.tamanho },
  simulacao: {
    corridas: mcp.sim.corridas?.map((c) => ({
      semente: c.semente,
      chegaram: c.chegaram,
      quedas: c.quedas,
      trocas: c.trocasDeLider,
    })),
  },
  codigo: {
    letras: mcp.cod.codigo?.length,
    conferenciaOk: mcp.cod.conferenciaOk,
    inicio: mcp.cod.codigo?.slice(0, 24),
  },
  provas,
}, null, 2));
if (provas.erros.length) process.exit(1);
if (!mcp.bom.ok || !mcp.cod.conferenciaOk) process.exit(1);