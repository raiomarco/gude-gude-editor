// F148: prova que dois arquivos têm o mesmo código, tirando comentários e espaços.
// Compara a sequência de tokens e a árvore sintática (sem posições), com o acorn que vem dentro do Node.
// uso: node --expose-internals sem-comentarios.cjs <antes.js> <depois.js>     saída 0 = igual
const { readFileSync } = require("node:fs");
const acorn = require("internal/deps/acorn/acorn/dist/acorn");
const ler = (arq) => {
  const fonte = readFileSync(arq, "utf8"), comentarios = [], tokens = [];
  const arvore = acorn.parse(fonte, { ecmaVersion: "latest", sourceType: "module", onComment: (_, texto) => comentarios.push(texto), onToken: (t) => tokens.push(fonte.slice(t.start, t.end)) });
  return { comentarios, tokens, arvore: JSON.stringify(arvore, (k, v) => (k === "start" || k === "end" ? undefined : typeof v === "bigint" ? `${v}n` : v instanceof RegExp ? String(v) : v)) };
};
const [a, b] = process.argv.slice(2, 4).map(ler);
const i = a.tokens.findIndex((t, k) => t !== b.tokens[k]), igual = i < 0 && a.tokens.length === b.tokens.length && a.arvore === b.arvore;
console.log(JSON.stringify({ igual, tokens: [a.tokens.length, b.tokens.length], comentarios: [a.comentarios.length, b.comentarios.length], ...(igual ? {} : { primeiraDiferenca: [a.tokens.slice(i, i + 6).join(" "), b.tokens.slice(i, i + 6).join(" ")] }) }));
process.exit(igual ? 0 : 1);
