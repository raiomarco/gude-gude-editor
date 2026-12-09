import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const [a, b] = process.argv.slice(2);
const dimensoes = nome => execFileSync("magick", ["identify", "-format", "%w %h", nome], { encoding: "utf8" });
const [w, h] = dimensoes(a).trim().split(" ").map(Number);
assert.equal(dimensoes(a), dimensoes(b));
const extrair = nome => execFileSync("magick", [nome, "-depth", "8", "rgba:-"], { maxBuffer: w * h * 5 });
const ref = extrair(a), alvo = extrair(b);
const caixa = [w, h, -1, -1], canais = [0, 0, 0, 0];
let pixels = 0, maior = 0;
const exemplos = [];
for (let i = 0; i < w * h; i++) {
  const pos = i * 4;
  let difere = false;
  for (let c = 0; c < 4; c++) {
    const d = Math.abs(ref[pos + c] - alvo[pos + c]);
    if (!d) continue;
    difere = true;
    canais[c]++;
    maior = Math.max(maior, d);
  }
  if (!difere) continue;
  pixels++;
  const x = i % w, y = Math.floor(i / w);
  caixa[0] = Math.min(caixa[0], x);
  caixa[1] = Math.min(caixa[1], y);
  caixa[2] = Math.max(caixa[2], x);
  caixa[3] = Math.max(caixa[3], y);
  if (exemplos.length < 8) exemplos.push({ x, y, original: [...ref.subarray(pos, pos + 4)], candidata: [...alvo.subarray(pos, pos + 4)] });
}
console.log(JSON.stringify({ w, h, pixels, canais, maior, caixa: pixels ? caixa : null, exemplos }));
