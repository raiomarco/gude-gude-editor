#!/usr/bin/env node
import { respostaTexto, servir } from "./mcp-io.mjs";
import { RAIZ, carregarMotor } from "../pistas-live/gude-pista.mjs";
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
        autor: { type: "string", description: "Quem aparece como autor no código." },
        tema: { type: "string" },
        jogo: { type: "string", description: "Versão do jogo em que a pista foi feita; sem ela, a atual. Muda como o bumper rebate." },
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
    description: "Gera código a partir da pista (e confere relendo) ou devolve, a partir de um código, os blocos com posição (use em `blocos`).",
    inputSchema: {
      type: "object",
      properties: {
        codigo: { type: "string" },
        pista: { type: "object" },
        pecas: { type: "array", items: { type: "object" } },
        blocos: { type: "array", items: { type: "object" } },
        nome: { type: "string" },
        autor: { type: "string", description: "Quem aparece como autor no código." },
        tema: { type: "string" },
        jogo: { type: "string", description: "Versão do jogo em que a pista foi feita; sem ela, a atual. Muda como o bumper rebate." },
      },
      additionalProperties: false,
    },
  },
];

async function chamar(nome, args) {
  const a = args && typeof args === "object" ? args : {};
  for (const lista of [a.pecas, a.blocos, a.pista?.pecas, a.pista?.blocos]) {
    if (lista === undefined) continue;
    if (!Array.isArray(lista)) return { erro: "A lista de peças precisa ser um array." };
    const n = lista.findIndex((x) => !x || typeof x !== "object");
    if (n >= 0) return { erro: `A peça ${n + 1} precisa ser um objeto, como { "tipo": "reta" }.` };
    const { blocos } = await carregarMotor(RAIZ), tipoDe = (x) => x.tipo ?? x.solto;
    const m = lista.findIndex((x) => tipoDe(x) !== undefined && !blocos.BLOCOS[tipoDe(x)]);
    if (m >= 0) return { erro: `A peça ${m + 1} tem um tipo que não existe: ${tipoDe(lista[m])}. Veja os nomes em listar_blocos.` };
  }
  if (nome === "listar_blocos") return listarBlocos();
  if (nome === "montar") return montar(a);
  if (nome === "simular") return simular(a);
  if (nome === "codigo") {
    if (a.pecas || a.blocos) {
      return codigo({
        pista: {
          nome: a.nome,
          autor: a.autor,
          jogo: a.jogo,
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

const VERSOES = ["2025-06-18", "2025-03-26", "2024-11-05"];

servir(async ({ method, params }) => {
  if (method === "initialize") {
    const pedida = params?.protocolVersion;
    return {
      protocolVersion: VERSOES.includes(pedida) ? pedida : VERSOES[0],
      capabilities: { tools: {} },
      serverInfo: { name: "gude-pista-ia", version: "1.0.0" },
    };
  }
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: FERRAMENTAS };
  if (method === "tools/call") {
    let saida;
    try { saida = await chamar(params?.name, params?.arguments); }
    catch (e) { saida = { erro: `Não deu para usar essa entrada: ${e.message || e}` }; }
    return respostaTexto(saida, typeof saida?.erro === "string");
  }
  throw Object.assign(new Error(`Método não suportado: ${method}`), { code: -32601 });
});
