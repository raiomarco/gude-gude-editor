import { readFileSync } from "node:fs";

export const PISTAS_PADRAO = "cima1,cima2,cima3,cima4";
export const PISTAS_ESTRESSE = ["tudo-caro", "longa", "diagonal", "roletas", "funis"];
export const SEMENTE = 123456789;

export function montarPistaDaBancada(blocos, id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Identificador de pista inválido: ${id}`);
  const oficial = blocos.ehOficial(id);
  const pasta = PISTAS_ESTRESSE.includes(id) ? "pistas-estresse" : "pistas-teste";
  const definicao = oficial
    ? blocos.PISTAS_OFICIAIS[id]
    : JSON.parse(readFileSync(new URL(`${pasta}/${id}.json`, import.meta.url), "utf8"));
  const analise = blocos.montarPista(definicao, { quantas: 1000 });
  if (!analise.ok) {
    throw new Error(`${id}: ${analise.erros.map((erro) => erro.texto).join(" ")}`);
  }
  return analise.pista;
}
