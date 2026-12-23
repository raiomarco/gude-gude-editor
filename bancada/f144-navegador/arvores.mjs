// Refaz as árvores da prova da junção. uso: node arvores.mjs   (V, P, C e J já extraídas com git archive; ver README)
// VI = V que também devolve o chão dos blocos (para comparar os miolos); JI = J com contador; E1 a E3 = JI com um erro plantado.
import assert from "node:assert/strict";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const raiz = fileURLToPath(new URL("arvores/", import.meta.url));
function copiar(de, para, ...trocas) {
  rmSync(raiz + para, { recursive: true, force: true }); cpSync(raiz + de, raiz + para, { recursive: true });
  let s = readFileSync(raiz + para + "/blocos.js", "utf8");
  for (const [x, y] of trocas) { assert.equal(s.split(x).length, 2, `${para}: "${x}" deveria aparecer 1 vez`); s = s.replace(x, () => y); }
  writeFileSync(raiz + para + "/blocos.js", s);
}
copiar("V", "VI", ["return { ok: erros.length === 0, pista, erros,", "return { ok: erros.length === 0, pista, chaoDosBlocos, erros,"]);
copiar("J", "JI", ["  const grade = new Map(), faltam = [], m = CABE_UMA_BOLINHA;", "  globalThis.contarLados?.(prontos);\n  const grade = new Map(), faltam = [], m = CABE_UMA_BOLINHA;"]);
// E1: não refaz as vizinhas do que mudou (F144). E2: o reuso não confere se o bloco andou em x (arrasto).
// E3: a montagem completa pega as peças guardadas pelo arrasto e escreve numa delas (a peça compartilhada que a junção não pode ter).
copiar("JI", "E1", ["if (lados[i] === undefined || x < c.x1 - m || x > c.x2 + m || y < c.y1 - m || y > c.y2 + m) continue;", "if (true) continue;"]);
copiar("JI", "E2", ["ja.x === T.x && ", ""]);
copiar("JI", "E3", ["    const antes = {};\n", "    const velha = lados && pecasGuardadas.get(b); if (velha && velha.listas.paredes.length) velha.listas.paredes[0][0] += 1;\n    const antes = {};\n"]);
console.log("árvores prontas");
