// Controles da prova: cópias da candidata com UM erro de propósito. O fuzz tem de acusar todas (menos as inofensivas).
// uso: node mutantes.mjs <cand> <pasta de saída>
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const [cand, saida] = process.argv.slice(2);
const M = {
  "sem-g": ["ja.g === g && ", ""], "sem-id": ["ja.id === b.id && ", ""], "sem-x": ["ja.x === T.x && ", ""], "sem-y": ["ja.y === T.y && ", ""], "sem-giro": [" && ja.angulo === T.angulo", ""],
  "com-estado": ["if (reuso && !temEstado(b, g)) {", "if (reuso) {"], "caixa-sem-paredes": ["for (const [a, b, c, d] of pista.paredes) { x1 = Math.min(x1, a, c);", "for (const [a, b, c, d] of []) { x1 = Math.min(x1, a, c);"],
};
const fonte = readFileSync(path.join(cand, "blocos.js"), "utf8");
for (const [nome, [de, para]] of Object.entries(M)) {
  if (fonte.split(de).length !== 2) throw new Error(`mutante ${nome}: trecho não achado`);
  const d = path.join(saida, nome); mkdirSync(d, { recursive: true }); cpSync(cand, d, { recursive: true }); writeFileSync(path.join(d, "blocos.js"), fonte.replace(de, para));
}
console.log(Object.keys(M).join(" "));
