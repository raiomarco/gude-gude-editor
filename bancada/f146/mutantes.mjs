// F146: cópias da candidata com UM erro de propósito, para provar que a prova acusa. uso: node mutantes.mjs <cand> <pasta de saída>
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const [cand, saida] = process.argv.slice(2);
const GUARDA = `if (montagemPendente || (tipo === "canhao" && performance.now() - choquesDoArrasto.quando >= 120)) reanalisarRapido();`;
const FIM = `if (def.solto) { novo.x = wx; novo.y = wy; alinharTurbo(novo); }\n    reanalisarRapido();`;
const IMA = "const ima = def.solto ? null : imaPara(new Set([novo.id]));";
const M = {
  "pura": [GUARDA, ""],                                                                       // a troca de uma linha do relatório: o choque do Canhão sai do lugar
  "sem-dois-dedos": [GUARDA, GUARDA.replace("montagemPendente || ", "")],                     // a outra peça andou e a análise ficou velha
  "sem-fim": [FIM, FIM.replace("\n    reanalisarRapido();", "")],                              // tira a segunda montagem em vez da primeira
  "sem-primeiro": [IMA, "const ima = def.solto || !infoDe(novo.id) ? null : imaPara(new Set([novo.id]));"],   // o ímã falha só no PRIMEIRO movimento
  "giro-acumula": ["    novo.params.giro = GIRO_DO_EDITOR;\n    centralizar(novo, wx, wy);", "    centralizar(novo, wx, wy);"],
};
const fonte = readFileSync(path.join(cand, "editor.js"), "utf8");
for (const [nome, [de, para]] of Object.entries(M)) {
  if (fonte.split(de).length !== 2) throw new Error(`mutante ${nome}: trecho não achado`);
  const d = path.join(saida, nome); mkdirSync(d, { recursive: true }); cpSync(cand, d, { recursive: true }); writeFileSync(path.join(d, "editor.js"), fonte.replace(de, () => para));
}
console.log(Object.keys(M).join(" "));
