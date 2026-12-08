import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [pasta, caso, tamanho, dpr, assinatura] = process.argv.slice(2);
const paths = assinatura.split(",").map(h => join(pasta, h + ".rgba"));
if (paths.some(p => !existsSync(p))) {
  console.log(JSON.stringify({ caso, capturas: paths.filter(existsSync).length }));
  process.exit(0);
}
const [a, b] = paths.map(p => readFileSync(p));
const [w, h] = tamanho.split("x").map(n => Number(n) * Number(dpr));
assert.equal(a.length, w * h * 4);
assert.equal(b.length, a.length);
const bbox = { x1: w, x2: -1, y1: h, y2: -1 };
const pares = new Map(), exemplos = [];
let pixels = 0, maximo = 0;
for (let i = 0; i < a.length; i += 4) {
  const anterior = a.subarray(i, i + 4), variante = b.subarray(i, i + 4);
  if (anterior.equals(variante)) continue;
  pixels++;
  const x = (i / 4) % w, y = Math.floor(i / 4 / w);
  bbox.x1 = Math.min(bbox.x1, x); bbox.x2 = Math.max(bbox.x2, x);
  bbox.y1 = Math.min(bbox.y1, y); bbox.y2 = Math.max(bbox.y2, y);
  const delta = Math.max(...Array.from(anterior, (v, k) => Math.abs(v - variante[k])));
  maximo = Math.max(maximo, delta);
  const par = anterior.toString("hex") + "→" + variante.toString("hex");
  pares.set(par, (pares.get(par) ?? 0) + 1);
  if (exemplos.length < 10) exemplos.push({ x, y, par });
}
console.log(JSON.stringify({ caso, pixels, maximo, bbox, exemplos,
  coresMaisComuns: [...pares].sort((a, b) => b[1] - a[1]).slice(0, 10) }));
