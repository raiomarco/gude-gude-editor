// Conta quantos pixels mudam, e qual a maior diferença de canal, entre pares RGBA guardados do mesmo quadro.
// Uso: node pixels.mjs <pasta-rgba> [trecho]
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const d = path.resolve(process.argv[2] || ".");
const trecho = process.argv[3] || "";
const grupos = Map.groupBy(
  readdirSync(d).filter((a) => a.endsWith(".rgba.gz") && a.includes(trecho)),
  (a) => a.replace(/-[0-9a-f]{24}-\d+x\d+\.rgba\.gz$/, ""),
);

const saida = [];
for (const [g, as] of grupos) {
  if (as.length < 2) continue;
  const [x, ...ys] = as.map((a) => gunzipSync(readFileSync(path.join(d, a))));
  for (const y of ys) {
    let n = 0, max = 0;
    for (let i = 0; i < x.length; i += 4) {
      let m = 0;
      for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(x[i + k] - y[i + k]));
      if (m) {
        n++;
        if (m > max) max = m;
      }
    }
    saida.push({ quadro: g, pixelsDiferentes: n, maiorDiferenca: max });
    console.log(`${g}: ${n} pixels diferentes; maior diferença ${max} de 255`);
  }
}
if (!saida.length) console.log("nenhum par RGBA divergente encontrado em " + d);
