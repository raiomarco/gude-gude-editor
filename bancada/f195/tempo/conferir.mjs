// Antes de abrir qualquer Chrome: commits existem, sondas e atrasos entram em todas as versões,
// resultado é JS válido, C só muda editor.js e externo.js sobre V (0 linhas em fisica.js),
// M mescla limpo sobre B, pistas existem.
// uso: node conferir.mjs        sai com 1 se algo faltar.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { REFS, arquivosDe, pistaDeEstresse } from "./comum.mjs";
import { PARTES, minutos, unidades } from "./lotes.mjs";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
let ruins = 0;
const ver = (ok, texto) => { if (!ok) ruins++; console.log(`${ok ? "ok   " : "FALTA"} ${texto}`); };
const git = (...a) => execFileSync("git", a, { cwd: repo, encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim();

for (const sha of new Set([...Object.values(REFS), "42702a83"])) {
  let ok = true;
  try { git("cat-file", "-e", sha + "^{commit}"); } catch { ok = false; }
  ver(ok, "commit " + sha);
}
if (!ruins) {
  ver(git("diff", "--name-only", REFS.V, REFS.C) === "editor.js\nexterno.js", "C só muda editor.js e externo.js sobre V");
  ver(git("diff", "--name-only", REFS.B, REFS.M) === "editor.js\nexterno.js", "M só muda editor.js e externo.js sobre B");
  const a = arquivosDe(Object.keys(REFS));
  const certo = (corpo) => !spawnSync(process.execPath, ["--check", "--input-type=module", "-"], { input: corpo, windowsHide: true }).status;
  for (const l of Object.keys(REFS)) {
    ver(["externo.js", "editor.js", "fisica.js"].every((n) => certo(a.get(`${l}/${n}`))), `${l} ${REFS[l]}: sondas no lugar e JS válido`);
  }
  ver(a.get("I/externo.js").equals(a.get("V/externo.js")), "I igual a V");
  ver(!a.get("A/externo.js").equals(a.get("V/externo.js")), "A tem atraso plantado");
  ver(a.get("J/externo.js").equals(a.get("B/externo.js")), "J igual a B");
  ver(!a.get("K/externo.js").equals(a.get("B/externo.js")), "K tem atraso plantado");
  ver(a.get("C/fisica.js").equals(a.get("V/fisica.js")), "C não toca fisica.js");
  ver(a.get("M/fisica.js").equals(a.get("B/fisica.js")), "M não toca fisica.js");
  ver(pistaDeEstresse("tudo-caro")?.blocos?.length > 0, "pista tudo-caro");
  for (const p of Object.keys(PARTES)) {
    const m = minutos(unidades(p));
    ver(m <= 60, `parte ${p} cabe em 60 min (${m} min)`);
  }
}
if (process.platform === "win32") {
  for (const m of readFileSync(new URL("lote.ps1", import.meta.url), "utf8").matchAll(/\$env:(PLAYWRIGHT_CORE|CHROMIUM)='([^']+)'/g)) {
    ver(existsSync(m[2]), `${m[1]}: ${m[2]}`);
  }
}
console.log(ruins ? `${ruins} problema(s): NÃO rode` : "PRONTO");
process.exitCode = ruins ? 1 : 0;
