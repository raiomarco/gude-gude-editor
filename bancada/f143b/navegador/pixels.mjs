// Quantos pixels mudam, e quanto, entre os RGBA guardados do mesmo quadro. uso: node pixels.mjs [pasta=dados] [trecho do nome]
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
const d = path.join(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url))), "rgba"), trecho = process.argv[3] || "";
const grupos = Map.groupBy(readdirSync(d).filter((a) => a.endsWith(".gz") && a.includes(trecho)), (a) => a.replace(/-[0-9a-f]{24}-\d+x\d+\.rgba\.gz$/, ""));
const casos = new Map();
for (const [g, as] of grupos) {
  if (as.length < 2) continue;
  const [x, ...ys] = as.map((a) => gunzipSync(readFileSync(path.join(d, a))));
  for (const y of ys) {
    let n = 0, max = 0;
    for (let i = 0; i < x.length; i += 4) { let m = 0; for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(x[i + k] - y[i + k])); if (m) { n++; if (m > max) max = m; } }
    const caso = g.replace(/-q\d+$/, ""), c = casos.get(caso) || { quadros: 0, maisPixels: 0, maiorDiferenca: 0 };
    c.quadros++; c.maisPixels = Math.max(c.maisPixels, n); c.maiorDiferenca = Math.max(c.maiorDiferenca, max); casos.set(caso, c);
  }
}
for (const [caso, c] of casos) console.log(`${caso}: ${c.quadros} pares diferentes; até ${c.maisPixels} pixels por quadro; maior diferença ${c.maiorDiferenca} de 255`);
