import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gravarJson, resumirCorridas } from "../gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ids = ["serpente", "fliperama", "ultima"];
const saida = { quando: new Date().toISOString(), pistas: {} };

for (const id of ids) {
  const bruto = JSON.parse(readFileSync(join(AQUI, "dados", `sim-${id}.json`), "utf8"));
  saida.pistas[id] = {};
  for (const n of [200, 500, 1000]) {
    const lista = bruto.corridas.filter((c) => c.quantas === n);
    saida.pistas[id][n] = resumirCorridas(lista);
  }
}

gravarJson(join(AQUI, "dados", "resumo.json"), saida);
console.log(JSON.stringify(saida, null, 2));
