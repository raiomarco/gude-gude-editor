import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parse, version } from "acorn";

const [antes, depois] = process.argv.slice(2);

function analisar(arquivo) {
  const fonte = readFileSync(arquivo, "utf8");
  const tokens = [];
  let comentarios = 0;
  const arvore = parse(fonte, {
    ecmaVersion: "latest",
    sourceType: "module",
    onToken: tokens,
    onComment: () => { comentarios++; },
  });
  const sequencia = tokens
    .filter(({ type }) => type.label !== "eof")
    .map(({ type, start, end }) => [type.label, fonte.slice(start, end)]);
  const arvoreSemPosicoes = JSON.stringify(arvore, (chave, valor) => {
    if (chave === "start" || chave === "end") return undefined;
    return typeof valor === "bigint" ? valor.toString() : valor;
  });
  return { sequencia, arvoreSemPosicoes, comentarios };
}

const a = analisar(antes);
const b = analisar(depois);
assert.deepEqual(b.sequencia, a.sequencia);
assert.equal(b.arvoreSemPosicoes, a.arvoreSemPosicoes, "árvores sintáticas diferentes");
console.log(JSON.stringify({
  acorn: version,
  tokens: a.sequencia.length,
  sha256DosTokens: createHash("sha256").update(JSON.stringify(a.sequencia)).digest("hex"),
  tokensIdenticos: true,
  arvoresIdenticasSemPosicoes: true,
  comentariosAntes: a.comentarios,
  comentariosDepois: b.comentarios,
}));
