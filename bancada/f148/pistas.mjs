// F148: as definições das pistas do acervo (oficiais, de estresse e de teste).
import { existsSync, readFileSync } from "node:fs";
export function definicao(oficiais, id) {
  if (oficiais[id]) return oficiais[id];
  for (const p of ["pistas-estresse", "pistas-teste"]) { const f = new URL(`../${p}/${id}.json`, import.meta.url); if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8")); }
  throw new Error(`pista desconhecida: ${id}`);
}
