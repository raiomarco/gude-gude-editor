// P158, prova 1: as 17 unidades dos 57 casos da v2.97 (a de estresse, um caso por vez). uso: node bancada/p158/lista-fisica.mjs <pasta da árvore> <nome> <lista.json> <pasta das partes>
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
const [arv, nome, lista, partes] = process.argv.slice(2), b = path.join(import.meta.dirname, ".."), us = []; mkdirSync(partes, { recursive: true });
for (const f of readdirSync(b).filter((x) => /^referencia-d0b95ec.*\.json$/.test(x)).sort()) {
  const ref = JSON.parse(readFileSync(path.join(b, f), "utf8"));
  const l = f.includes("estresse") ? ref.casos.map((c, i) => { const q = path.join(partes, `${i}-${f}`); writeFileSync(q, JSON.stringify({ ...ref, casos: [c] })); return q; }) : [path.join(b, f)];
  for (const q of l) us.push({ nome: `${nome} ${path.basename(q)}`, args: [path.join(b, "conferir.mjs"), "comparar", arv, q] });
}
writeFileSync(lista, JSON.stringify(us)); console.log(nome, us.length, "unidades");
