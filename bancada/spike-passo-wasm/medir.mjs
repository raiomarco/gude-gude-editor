// Rode na raiz do editor com Node 26.13.1. Emite JSONL com as tomadas A/B.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PISTAS_ESTRESSE } from "../pista.mjs";

const [base, spike = ".", paresStr = "3", segundosStr = "20"] = process.argv.slice(2);
const pares = Number(paresStr), segundos = Number(segundosStr);
if (!base || !Number.isInteger(pares) || pares < 1 || !Number.isFinite(segundos) || segundos <= 0) {
  throw new Error("Uso: node bancada/spike-passo-wasm/medir.mjs <base> [spike=.] [pares=3] [segundos=20]");
}
const bench = fileURLToPath(new URL("../bench.mjs", import.meta.url));
const arvores = { A: base, B: spike };
for (const pista of ["cima4", "cima1", ...PISTAS_ESTRESSE]) {
  for (const n of [200, 1000]) {
    let assinatura;
    for (let par = 1; par <= pares; par++) {
      for (const variante of (par % 2 ? ["A", "B"] : ["B", "A"])) {
        const stdout = execFileSync("taskset", ["-c", "20", process.execPath, "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
          bench, arvores[variante], pista, String(n), String(segundos)], { encoding: "utf8" });
        const tomada = JSON.parse(stdout);
        assinatura ??= tomada.assinatura;
        if (assinatura !== tomada.assinatura) throw new Error(`assinaturas divergentes em ${pista}/${n}`);
        console.log(JSON.stringify({ variante, par, ...tomada }));
      }
    }
  }
}
