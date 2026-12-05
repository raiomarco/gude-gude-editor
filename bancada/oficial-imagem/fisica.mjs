import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PISTAS_PADRAO } from "../pista.mjs";

const [original, otimizado, saida] = process.argv.slice(2);
if (!original || !otimizado || !saida) throw new Error("Uso: fisica.mjs <v2.7> <otimizado> <saída JSONL>");
const bench = fileURLToPath(new URL("../bench.mjs", import.meta.url));
const repos = { A: original, B: otimizado, AA: original };
const ordens = ["A B AA", "B AA A", "AA A B", "A AA B", "B A AA"];

for (const pista of ["cima4", ...PISTAS_PADRAO.split(",").filter((id) => id !== "cima4")]) {
  for (const bolinhas of pista === "cima4" ? [1000, 200] : [200, 1000]) {
    let assinatura;
    for (const [indice, ordem] of ordens.entries()) {
      for (const versao of ordem.split(" ")) {
        const texto = execFileSync("taskset", ["-c", "18", process.execPath, bench, repos[versao], pista, bolinhas, "60"], { encoding: "utf8" });
        const medida = JSON.parse(texto);
        if (medida.pista !== pista || medida.bolinhas !== bolinhas || medida.passos !== 3600 ||
            !Number.isFinite(medida.ms_passo_med) || !/^[a-f0-9]{8}$/.test(medida.assinatura)) {
          throw new Error(`Tomada inválida: ${texto}`);
        }
        assinatura ??= medida.assinatura;
        if (medida.assinatura !== assinatura) throw new Error(`Física divergente: ${texto}`);
        appendFileSync(saida, JSON.stringify({ rodada: indice + 1, versao, ...medida }) + "\n");
      }
    }
    console.log(`${pista}/${bolinhas} · 5 rodadas · ${assinatura}`);
  }
}
