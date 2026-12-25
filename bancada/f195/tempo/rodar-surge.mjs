// F195 no surge (Linux): roda blocos de dimensionamento de tempo, UM por vez, checando load1 < 60 antes de cada bloco.
// uso: node rodar-surge.mjs <saida.jsonl> <blocos> <braços> <pista> <placa|software> <cpu> [deBloco=1]
import { execFileSync } from "node:child_process";
import os from "node:os";
import { fileURLToPath } from "node:url";

const [saida, blocosArg, bracos, pista, motor, cpuArg, deArg = "1"] = process.argv.slice(2);
const blocos = Number(blocosArg), de = Number(deArg), tempoMjs = fileURLToPath(new URL("./tempo.mjs", import.meta.url));
if (!saida || !blocos || !bracos || !pista || !motor || !cpuArg) {
  throw new Error("uso: node rodar-surge.mjs <saida.jsonl> <blocos> <braços> <pista> <placa|software> <cpu> [deBloco=1]");
}

for (let i = 0; i < blocos; i++) {
  const b = de + i;
  const load1 = os.loadavg()[0];
  if (load1 >= 60) {
    console.error(`ABORTADO antes do bloco ${b}: load1=${load1.toFixed(2)} >= 60`);
    process.exit(2);
  }
  const t0 = Date.now();
  execFileSync(process.execPath, [tempoMjs, saida, String(b), bracos, pista, motor, String(cpuArg), "200"], { stdio: "inherit" });
  const seg = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[surge] ok ${motor} ${cpuArg}x ${bracos} ${pista} bloco=${b} em ${seg}s (load1=${os.loadavg()[0].toFixed(1)})`);
}
