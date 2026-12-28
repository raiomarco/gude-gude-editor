#!/usr/bin/env node
import { stdin } from "node:process";
import { criarTransporte, respostaTexto } from "./mcp-io.mjs";
import { codigo, listarBlocos, montar, simular } from "./motor.mjs";

const FERRAMENTAS = [
  {
    name: "listar_blocos",
    description: "Lista tipos de bloco do GUDE (nome, descrição e parâmetros com faixa e passo).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "montar",
    description: "Monta uma pista a partir de pecas (sequência) ou blocos (posições). Devolve erros, avisos, quantidade de peças e tamanho no campo.",
    inputSchema: {
      type: "object",
      properties: {
        nome: { type: "string" },
        tema: { type: "string" },
        pecas: { type: "array", items: { type: "object" } },
        blocos: { type: "array", items: { type: "object" } },
      },
      additionalProperties: false,
    },
  },
  {
    name: "simular",
    description: "Simula corridas na pista ou no código. Até 1.000 bolinhas e 5 sementes por chamada.",
    inputSchema: {
      type: "object",
      properties: {
        pista: { type: "object" },
        codigo: { type: "string" },
        bolinhas: { type: "number" },
        sementes: { type: "array", items: { type: "number" } },
      },
      additionalProperties: false,
    },
  },
  {
    name: "codigo",
    description: "Gera código a partir da pista (e confere relendo) ou devolve a lista de peças a partir de um código.",
    inputSchema: {
      type: "object",
      properties: {
        codigo: { type: "string" },
        pista: { type: "object" },
        pecas: { type: "array", items: { type: "object" } },
        blocos: { type: "array", items: { type: "object" } },
        nome: { type: "string" },
        tema: { type: "string" },
      },
      additionalProperties: false,
    },
  },
];

async function chamar(nome, args) {
  const a = args && typeof args === "object" ? args : {};
  if (nome === "listar_blocos") return listarBlocos();
  if (nome === "montar") return montar(a);
  if (nome === "simular") return simular(a);
  if (nome === "codigo") {
    if (a.pecas || a.blocos) {
      return codigo({
        pista: {
          nome: a.nome,
          tema: a.tema,
          pecas: a.pecas,
          blocos: a.blocos,
        },
      });
    }
    return codigo(a);
  }
  return { erro: `Ferramenta desconhecida: ${nome}` };
}

const io = criarTransporte();
let iniciado = false;

async function loop() {
  const msg = await io.proxima();
  if (!msg || typeof msg !== "object") {
    loop().catch(console.error);
    return;
  }
  if (msg.method === "notifications/initialized") {
    loop().catch(console.error);
    return;
  }
  const responder = (result, error = null) => {
    if (msg.id === undefined) {
      loop().catch(console.error);
      return;
    }
    if (error) {
      io.enviar({ jsonrpc: "2.0", id: msg.id, error });
    } else {
      io.enviar({ jsonrpc: "2.0", id: msg.id, result });
    }
    loop().catch(console.error);
  };
  try {
    if (msg.method === "initialize") {
      iniciado = true;
      responder({
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "gude-pista-ia", version: "1.0.0" },
      });
      return;
    }
    if (msg.method === "ping") {
      responder({});
      return;
    }
    if (msg.method === "tools/list") {
      responder({ tools: FERRAMENTAS });
      return;
    }
    if (msg.method === "tools/call") {
      const nome = msg.params?.name;
      const args = msg.params?.arguments;
      const saida = await chamar(nome, args);
      const falha = saida && typeof saida.erro === "string";
      responder(respostaTexto(saida, falha));
      return;
    }
    if (msg.id !== undefined) {
      responder(null, { code: -32601, message: `Método não suportado: ${msg.method}` });
      return;
    }
  } catch (e) {
    if (msg.id !== undefined) {
      responder(null, { code: -32603, message: e.message || String(e) });
      return;
    }
  }
  loop().catch(console.error);
}

stdin.resume();
loop().catch((e) => {
  console.error(e);
  process.exit(1);
});