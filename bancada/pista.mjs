import { readFileSync } from "node:fs";

export const PISTAS_PADRAO = "cima1,cima2,cima3,cima4";
export const SEMENTE = 123456789;

export function montarPistaDaBancada(blocos, id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Identificador de pista inválido: ${id}`);
  const oficial = blocos.ehOficial(id);
  const definicao = oficial
    ? blocos.PISTAS_OFICIAIS[id]
    : JSON.parse(readFileSync(new URL(`pistas-teste/${id}.json`, import.meta.url), "utf8"));
  const analise = blocos.montarPista(definicao, { quantas: 1000 });
  if (!analise.ok) {
    throw new Error(`${id}: ${analise.erros.map((erro) => erro.texto).join(" ")}`);
  }
  return analise.pista;
}
