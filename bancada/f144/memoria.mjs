// memória que a montagem anterior segura a mais (chaoDosBlocos). uso: node --expose-gc memoria.mjs <pista>
import path from "node:path";
import { definicaoDaPista } from "../pista.mjs";
const [id] = process.argv.slice(2);
const B = await import(`${path.resolve(import.meta.dirname, "../../arvores")}/C/blocos.js`);
const def = definicaoDaPista(B, id);
const guardadas = [];
B.montarPista(JSON.parse(JSON.stringify(def))); 
const heap = () => { for (let i = 0; i < 4; i++) globalThis.gc(); return process.memoryUsage().heapUsed; };
const N = 10; const h0 = heap();
for (let i = 0; i < N; i++) guardadas.push(B.montarPista(JSON.parse(JSON.stringify(def))));
const h1 = heap();
for (const a of guardadas) delete a.chaoDosBlocos;
const h2 = heap();
console.log(JSON.stringify({ pista: id, montagemKB: +((h1 - h0) / N / 1024).toFixed(1), chaoKB: +((h1 - h2) / N / 1024).toFixed(1), guardadas: guardadas.length }));
