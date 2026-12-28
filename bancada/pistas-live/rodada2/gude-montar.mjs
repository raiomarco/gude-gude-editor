import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PISTAS, IDS } from "./gude-catalogo.mjs";
import { AUTOR, gravarJson, montarECodificar } from "../gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ids = process.argv.slice(2);
const alvos = ids.length ? ids : IDS;
const saida = { autor: AUTOR, pistas: {} };

for (const id of alvos) {
  const receita = PISTAS[id];
  if (!receita) throw new Error(`pista desconhecida: ${id}`);
  const r = await montarECodificar(receita);
  const caixa = r.analise.pista && r.analise.pista.caixa;
  saida.pistas[id] = {
    nome: receita.nome,
    tema: receita.tema,
    ideia: receita.ideia,
    pecas: r.pecas,
    ok: r.ok,
    erros: r.erros,
    avisos: r.avisos,
    avisosDeEncaixe: r.avisosDeEncaixe,
    voltaIgual: r.voltaIgual,
    erroCodigo: r.erroCodigo,
    caixa,
    codigo: r.codigo,
  };
  mkdirSync(join(AQUI, "codigos"), { recursive: true });
  mkdirSync(join(AQUI, "dados"), { recursive: true });
  if (r.codigo) writeFileSync(join(AQUI, "codigos", `${id}.txt`), r.codigo + "\n");
  writeFileSync(join(AQUI, "dados", `${id}-definicao.json`), JSON.stringify(r.definicao, null, 2));
  console.log(JSON.stringify({
    id,
    ok: r.ok,
    pecas: r.pecas,
    erros: r.erros.map((e) => e.texto),
    avisos: r.avisos.map((a) => a.texto),
    voltaIgual: r.voltaIgual,
    erroCodigo: r.erroCodigo,
    caixa,
    letras: r.codigo ? r.codigo.length : 0,
  }));
}

gravarJson(join(AQUI, "dados", "montagem.json"), saida);
if (Object.values(saida.pistas).some((p) => !p.ok)) process.exit(1);
