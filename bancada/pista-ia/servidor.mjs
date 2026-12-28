#!/usr/bin/env node
import { respostaTexto, servir } from "./mcp-io.mjs";
import { RAIZ, carregarMotor } from "../pistas-live/gude-pista.mjs";
import { codigo, listarBlocos, montar, simular } from "./motor.mjs";

import { noEditor } from "./navegador.mjs";

const fonte = { pista: { type: "object" }, codigo: { type: "string" } };
const FERRAMENTAS = [
  {
    name: "imagem",
    description: "PNG da pista inteira vista de cima ou, com segundo, do pelotão em 3D (200 bolinhas, semente 1).",
    inputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        ...fonte,
        largura: { type: "integer", minimum: 480, maximum: 1920, default: 1280 },
        segundo: { type: "number", minimum: 0, maximum: 120 },
      },
    },
  },
  {
    name: "testar_no_editor",
    description: "Testa a pista ou código com 300 bolinhas no editor e compara o código gerado.",
    inputSchema: { type: "object", properties: fonte, additionalProperties: false },
  },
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
        bolinhas: { type: "integer", minimum: 1, maximum: 1000 },
        sementes: { type: "array", minItems: 1, maxItems: 5, items: { type: "number" } },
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

async function chamar(nome, args, signal) {
  const a = args && typeof args === "object" ? args : {};
  if ([a.codigo, a.pista, a.pecas, a.blocos].filter(x => x != null).length > 1 ||
      (a.pista?.pecas && a.pista?.blocos)) return { erro: "Envie só uma forma de pista por vez." };
  const receita = a.pista ?? a;
  const lista = receita.pecas ?? receita.blocos;
  if (lista != null) {
    if (!Array.isArray(lista)) return { erro: "A lista de peças precisa ser um array." };
    const { blocos, codigo: codec } = await carregarMotor(RAIZ);
    let total = 0;
    function conferir(item, onde, sequencia) {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error(onde + " precisa ser um objeto.");
      if (sequencia && item.ramo !== undefined) {
        if (!Array.isArray(item.ramo) || item.ramo.length !== 2 || !item.ramo.every(Array.isArray))
          throw new Error(onde + ": ramo precisa de duas listas.");
        item.ramo.forEach((lado, i) => lado.forEach((p, j) => conferir(p, onde + ", ramo " + (i+1) + ", peça " + (j+1), false)));
        return;
      }
      if (sequencia && item.pousar) return;
      if (++total > codec.MAXIMO_DE_BLOCOS) throw new Error("No máximo " + codec.MAXIMO_DE_BLOCOS + " blocos.");
      const tipo = sequencia ? item.solto ?? item.tipo : item.tipo;
      if (typeof tipo !== "string" || !Object.hasOwn(blocos.BLOCOS, tipo))
        throw new Error(onde + ": tipo inválido (" + tipo + "). Veja listar_blocos.");
    }
    lista.forEach((p, i) => conferir(p, "Peça " + (i+1), !!receita.pecas));
  }
  if (nome === "imagem" || nome === "testar_no_editor") return noEditor(nome, a, signal);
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

servir(async ({ method, params }, signal) => {
  if (method === "initialize") {
    const pedida = params?.protocolVersion;
    return {
      protocolVersion: VERSOES.includes(pedida) ? pedida : VERSOES[0],
      capabilities: { tools: {} },
      serverInfo: { name: "gude-pista-ia", version: "1.1.0" },
    };
  }
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: FERRAMENTAS };
  if (method === "tools/call") {
    let saida;
    try { saida = await chamar(params?.name, params?.arguments, signal); }
    catch (e) { saida = { erro: `Não deu para usar essa entrada: ${e.message || e}` }; }
    if (saida.content) return saida;
    return respostaTexto(saida, typeof saida?.erro === "string");
  }
  throw Object.assign(new Error(`Método não suportado: ${method}`), { code: -32601 });
});
