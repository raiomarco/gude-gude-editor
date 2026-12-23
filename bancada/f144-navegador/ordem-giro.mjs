// A ordem dos sítios em cada bloco do lote do giro. Sorteio restrito: a cada 4 blocos, cada sítio passa uma vez por cada posição e cada um vem depois
// de cada outro uma vez (quadrado de Williams); a semente sorteia os nomes e a ordem dos blocos. O que vale é o gravado em ordem-giro.json.
// uso: node ordem-giro.mjs        mostra o sorteio (tem de ser igual ao gravado; o teste confere)
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const SEMENTE = 20261224, SITIOS = 4;
const QUADRADO = [[0, 1, 3, 2], [1, 2, 0, 3], [2, 3, 1, 0], [3, 0, 2, 1]];
export function sortear(semente = SEMENTE, blocos = 16) {
  let a = semente >>> 0;   // (mulberry32)
  const acaso = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const embaralhar = (v) => { const r = [...v]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(acaso() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const ordens = [];
  while (ordens.length < blocos) { const nomes = embaralhar([0, 1, 2, 3]); ordens.push(...embaralhar(QUADRADO).map((l) => l.map((x) => nomes[x]))); }
  return ordens;
}
export const gravada = () => JSON.parse(readFileSync(new URL("ordem-giro.json", import.meta.url), "utf8"));
// As tomadas, espelhadas; a versão que abre o bloco se alterna.
export const tomadasDoBloco = (n) => (n % 2 ? ["P1", "C1", "C2", "P2"] : ["C1", "P1", "P2", "C2"]);
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify({ semente: SEMENTE, ordens: sortear() }));
