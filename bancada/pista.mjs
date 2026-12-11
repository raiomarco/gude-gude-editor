import { readFileSync } from "node:fs";
import { definicaoV295 } from "./casos-v295.mjs";

export const PISTAS_PADRAO = "cima1,cima2,cima3,cima4";
export const PISTAS_ESTRESSE = ["tudo-caro", "longa", "diagonal", "roletas", "funis"];
export const SEMENTE = 123456789;

export function definicaoDaPista(blocos, id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Identificador de pista inválido: ${id}`);
  const v295 = definicaoV295(id, original => definicaoDaPista(blocos, original));
  if (v295) return v295;
  const oficial = blocos.ehOficial(id);
  const pasta = (PISTAS_ESTRESSE.includes(id) || ["canhoes-4", "canhoes-8", "canhoes-16", "canhoes-198"].includes(id)) ? "pistas-estresse" : "pistas-teste";
  return oficial
    ? blocos.PISTAS_OFICIAIS[id]
    : JSON.parse(readFileSync(new URL(`${pasta}/${id}.json`, import.meta.url), "utf8"));
}

export function analisarPistaDaBancada(blocos, id) {
  const analise = blocos.montarPista(definicaoDaPista(blocos, id), { quantas: 1000 });
  if (!analise.ok) {
    throw new Error(`${id}: ${analise.erros.map((erro) => erro.texto).join(" ")}`);
  }
  return analise;
}

export function montarPistaDaBancada(blocos, id) {
  return analisarPistaDaBancada(blocos, id).pista;
}
