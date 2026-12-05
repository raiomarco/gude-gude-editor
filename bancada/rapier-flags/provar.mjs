import { appendFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [arvores, destino, ...variantes] = process.argv.slice(2);
if (!destino || !variantes.length) throw new Error("Informe as árvores, o JSONL e as variantes.");
const bancada = fileURLToPath(new URL("..", import.meta.url));
const conferidor = path.join(bancada, "conferir.mjs");
let falhas = 0;
for (const variante of variantes) {
  for (const [grupo, esperados] of [["", 8], ["-extra", 9], ["-estresse", 10], ["-queda", 16]]) {
    const referencia = `referencia-d2f2987${grupo}.json`;
    const r = spawnSync(process.execPath,
      [conferidor, "comparar", path.join(arvores, variante), path.join(bancada, referencia)],
      { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
    const iguais = r.stdout.match(/^IGUAL /gm)?.length ?? 0;
    appendFileSync(destino, JSON.stringify({
      variante, referencia, esperados, iguais, status: r.status, sinal: r.signal,
      stdout: r.stdout, stderr: r.stderr,
    }) + "\n");
    if (r.status !== 0 || iguais !== esperados) falhas++;
  }
}
if (falhas) process.exitCode = 1;
