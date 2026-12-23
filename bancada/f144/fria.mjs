// abertura a frio: a primeira montagem de um processo novo. uso: node fria.mjs <arvore> <pista> <rotulo> <rodada>
import path from "node:path"; import fs from "node:fs";
import { definicaoDaPista } from "../pista.mjs";
const [arvore, id, rotulo, rodada] = process.argv.slice(2);
const B = await import(`${path.resolve(import.meta.dirname, "../../arvores")}/${arvore}/blocos.js`);
const def = JSON.parse(JSON.stringify(definicaoDaPista(B, id)));
const t = performance.now(), a = B.montarPista(def, { quantas: 1000, campo: B.TAMANHO_DO_CAMPO }), montagem = performance.now() - t;
console.log(JSON.stringify({ pista: id, rotulo, arvore, trio: +rodada, montagem, lados: globalThis.msLados, paredes: a.pista.paredes.length, load1: +fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0] }));
