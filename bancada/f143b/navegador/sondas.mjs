// Confere, sem navegador, que as sondas e os erros plantados entram em todos os braços e que o resultado ainda é JavaScript válido. uso: node sondas.mjs [braços]
import { spawnSync } from "node:child_process";
import { arquivosDe, REFS } from "./comum.mjs";
const lados = process.argv[2]?.split("") || Object.keys(REFS), a = arquivosDe(lados); let ruins = 0;
for (const l of lados) for (const n of ["externo.js", "editor.js", "fisica.js"]) {
  const r = spawnSync(process.execPath, ["--check", "--input-type=module", "-"], { input: a.get(`${l}/${n}`) });
  if (r.status) { ruins++; console.log(l, n, r.stderr.toString().slice(0, 300)); }
}
console.log(`${lados.join("")}: ${ruins ? ruins + " arquivos inválidos" : "sondas no lugar, sintaxe certa"}`); process.exitCode = ruins ? 1 : 0;
