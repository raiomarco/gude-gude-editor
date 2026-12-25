// Antes de abrir qualquer Chrome: commits existem, sondas e erros plantados entram em todas as versões,
// resultado é JS válido, N só muda externo.js e fisica.js sobre B, pistas existem, Chrome e Playwright existem.
// uso: node conferir.mjs        sai com 1 se algo faltar.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { REFS, arquivosDe, pistaDeEstresse } from "./comum.mjs";
import { minutos, unidades } from "./lotes.mjs";

let ruins = 0;
const ver = (ok, texto) => { if (!ok) ruins++; console.log(`${ok ? "ok   " : "FALTA"} ${texto}`); };
const git = (...a) => execFileSync("git", a, { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim();

for (const sha of new Set([...Object.values(REFS), "42702a83"])) {
  let ok = true;
  try { git("cat-file", "-e", sha + "^{commit}"); } catch { ok = false; }
  ver(ok, "commit " + sha);
}
if (!ruins) {
  ver(git("diff", "--name-only", REFS.B, REFS.N) === "externo.js\nfisica.js", "a N só muda externo.js e fisica.js sobre B");
  const a = arquivosDe(Object.keys(REFS));
  const certo = (corpo) => !spawnSync(process.execPath, ["--check", "--input-type=module", "-"], { input: corpo, windowsHide: true }).status;
  for (const l of Object.keys(REFS)) {
    ver(["externo.js", "editor.js", "fisica.js"].every((n) => certo(a.get(`${l}/${n}`))), `${l} ${REFS[l]}: sondas no lugar`);
  }
  for (const [l, igual] of [["I", true], ["A", false], ["X", false], ["N", false], ["V", false]]) {
    ver(a.get(`${l}/fisica.js`).equals(a.get("B/fisica.js")) === igual, `fisica.js da ${l} ${igual ? "igual à" : "diferente da"} B`);
  }
  ver(a.get("N/externo.js").toString("utf8").includes("S.marca('gradeCheia')"), "N tem sonda de gradeCheia");
  ver(pistaDeEstresse("tudo-caro")?.blocos?.length > 0, "pista tudo-caro");
  const minTudo = minutos(unidades("tudo"));
  ver(minTudo <= 60, `lote tudo cabe em 60 min (${minTudo} min)`);
  const ensaio = JSON.parse(readFileSync(new URL("ensaio.json", import.meta.url), "utf8"));
  ver(ensaio.unidades?.length === 3 && ensaio.unidades.every((u) => existsSync(new URL(u.roteiro, import.meta.url))), "ensaio.json com 3 unidades válidas");
}
if (process.platform === "win32") {
  for (const m of readFileSync(new URL("lote.ps1", import.meta.url), "utf8").matchAll(/\$env:(PLAYWRIGHT_CORE|CHROMIUM)='([^']+)'/g)) {
    ver(existsSync(m[2]), `${m[1]}: ${m[2]}`);
  }
}
console.log(ruins ? `${ruins} problema(s): NÃO rode` : "PRONTO");
process.exitCode = ruins ? 1 : 0;
