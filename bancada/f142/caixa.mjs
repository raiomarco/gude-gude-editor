// F142 (b): a conta da caixa da pista tirada do fonte das duas versões, em pistas sintéticas que montarPista não produz:
// NaN, -0, ±Infinity, bloco sem forma, pista vazia, só paredes. uso: node caixa.mjs <base> <cand>
import { readFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
const conta = (pasta, inicio) => { const f = readFileSync(path.join(pasta, "blocos.js"), "utf8"), i = f.indexOf(inicio), j = f.indexOf("\n", f.indexOf("  pista.caixa = ", i)), c = f.indexOf("function caixaDe("), k = f.indexOf("\n}", c) + 2; if (i < 0 || c < 0) throw new Error("trecho"); return new Function("pista", f.slice(c, k) + "\n{" + f.slice(i, j) + "}\nreturn pista.caixa;"); };
const [base, cand] = process.argv.slice(2), A = conta(base, "  const pontos = pista.blocos.flatMap"), B = conta(cand, "  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;\n  for (const { caixa");
const caixaDe = (p) => { let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity; for (const [x, y] of p) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); } return { x1, y1, x2, y2 }; };
let s = 142; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000, ri = (n) => Math.floor(rnd() * n);
let n = 0, dif = 0; const ver = (formas, paredes) => { const p = { blocos: formas.map((f) => ({ formas: f, caixa: caixaDe(f.flat()) })), paredes }, a = A({ ...p }), b = B({ ...p }); n++; if (!isDeepStrictEqual(a, b) || JSON.stringify(a) !== JSON.stringify(b) || String(Object.values(a).map((v) => Object.is(v, -0))) !== String(Object.values(b).map((v) => Object.is(v, -0)))) { if (!dif++) console.log("DIFERENTE", JSON.stringify([formas, paredes, a, b])); } };
ver([], []); ver([[]], []); ver([[[]]], []); ver([[], [[]]], []); ver([], [[1, 2, 3, 4]]); ver([[]], [[1, 2, 3, 4]]); ver([[[[NaN, 0]]]], []); ver([[[[-0, 0]]]], [[0, -0, 0, 0]]); ver([[[[Infinity, Infinity]]]], []); ver([[[[-Infinity, NaN]]]], []); ver([[[[0, 0]]], []], [[-0, -0, -0, -0]]);
const v = [0, -0, NaN, Infinity, -Infinity, 1, -1], num = (raro) => rnd() < raro ? v[ri(v.length)] : Math.round((rnd() - 0.5) * 1e4) / 8;
for (let k = 0; k < 200000; k++) { const raro = [0, 0.05, 0.5, 1][k % 4]; ver(Array.from({ length: ri(4) }, () => Array.from({ length: ri(3) }, () => Array.from({ length: ri(4) }, () => [num(raro), num(raro)]))), Array.from({ length: ri(3) }, () => [num(raro), num(raro), num(raro), num(raro)])); }
console.log(JSON.stringify({ casos: n, diferentes: dif })); process.exitCode = dif ? 1 : 0;
