// Ensaio do roteiro fora do Windows: roda as unidades do lotes.mjs em software (SwiftShader), sem régua, sem fila e sem descarte por carga.
// OS TEMPOS DAQUI NÃO VALEM COMO RESULTADO. Serve para provar que tudo abre, mede, grava, retoma e que os controles são lidos.
// uso: PLAYWRIGHT_CORE=… CHROMIUM=… node ensaio-linux.mjs <pasta> <lote|ensaio> [blocos] [de] [filtro] [--segundos=n]
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { unidades } from "./lotes.mjs";
const pos = process.argv.slice(2).filter((a) => !a.startsWith("--")), [pasta, lote, blocos, de, filtro] = pos, segundos = process.argv.find((a) => a.startsWith("--segundos="))?.split("=")[1], aqui = path.dirname(fileURLToPath(import.meta.url));
if (!pasta || !lote) throw new Error("uso: node ensaio-linux.mjs <pasta> <lote|ensaio> [blocos] [de] [filtro] [--segundos=n]");
if (os.loadavg()[0] > 60) { console.log(`load1 em ${os.loadavg()[0].toFixed(0)}: nada rodou`); process.exit(3); }
mkdirSync(pasta, { recursive: true }); let falhas = 0;
for (const u of lote === "ensaio" ? JSON.parse(readFileSync(path.join(aqui, "ensaio.json"), "utf8")).unidades : unidades(lote, Number(blocos || 0), Number(de || 1), filtro || "")) {
  const destino = path.join(pasta, u.nome + ".jsonl"), parcial = destino + ".tmp"; if (existsSync(destino)) { console.log("PULOU " + u.nome); continue; }
  rmSync(parcial, { force: true });
  const args = u.args.map((a) => (a === "placa" ? "software" : a)); if (segundos && u.roteiro.startsWith("roletas")) args[args.length - 1] = segundos;
  const t = Date.now(), r = spawnSync(process.execPath, [path.join(aqui, u.roteiro), parcial, ...args], { stdio: ["ignore", "inherit", "inherit"] }), linhas = existsSync(parcial) ? readFileSync(parcial, "utf8").trim().split("\n").length : 0;
  if (r.status || linhas !== u.tomadas) { falhas++; console.log(`FALHOU ${u.nome}: código ${r.status}, ${linhas} de ${u.tomadas} tomadas`); continue; }
  renameSync(parcial, destino); console.log(`OK ${u.nome} em ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
process.exitCode = falhas ? 1 : 0;
