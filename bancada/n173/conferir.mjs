// Antes de abrir qualquer Chrome: os commits existem, as sondas e os erros plantados entram em todas as versões, o resultado ainda é JavaScript, e a N só muda o fisica.js.
// uso: node conferir.mjs        ~10 s; sai com 1 se algo faltar. No Windows, confere também o Chrome e o playwright-core que o lote.ps1 usa.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import * as giro from "./giro/comum.mjs";
import * as roletas from "./roletas/comum.mjs";
let ruins = 0; const ver = (ok, texto) => { if (!ok) ruins++; console.log(`${ok ? "ok   " : "FALTA"} ${texto}`); }, git = (...a) => execFileSync("git", a, { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim();
for (const sha of new Set([...Object.values(roletas.REFS), ...Object.values(giro.REFS), "42702a83"])) { let ok = true; try { git("cat-file", "-e", sha + "^{commit}"); } catch { ok = false; } ver(ok, "commit " + sha); }
if (!ruins) {
  ver(git("diff", "--name-only", roletas.REFS.B, roletas.REFS.N) === "fisica.js", "a N só muda o fisica.js");
  const a = roletas.arquivosDe(Object.keys(roletas.REFS)), certo = (corpo) => !spawnSync(process.execPath, ["--check", "--input-type=module", "-"], { input: corpo, windowsHide: true }).status;
  for (const l of Object.keys(roletas.REFS)) ver(["externo.js", "editor.js", "fisica.js"].every((n) => certo(a.get(`${l}/${n}`))), `roletas ${l} ${roletas.REFS[l]}: sondas no lugar`);
  for (const [l, igual] of [["I", true], ["A", false], ["X", false], ["N", false]]) ver(a.get(`${l}/fisica.js`).equals(a.get("B/fisica.js")) === igual, `fisica.js da ${l} ${igual ? "igual à" : "diferente da"} B`);
  const srv = await giro.servir(Object.keys(giro.REFS)), pegar = async (x) => Buffer.from(await (await fetch(`${srv.origem}/${x}`)).arrayBuffer()), ed = {};
  for (const l of Object.keys(giro.REFS)) { ed[l] = await pegar(`${l}/editor.js`); ver(certo(ed[l]) && certo(await pegar(`${l}/externo.js`)), `giro ${l} ${giro.REFS[l]}: sondas no lugar`); }
  ver(ed.I.equals(ed.P) && !ed.A.equals(ed.P), "giro: I igual à P, A com o atraso"); srv.fechar();
  for (const p of ["tudo-caro", "roletas"]) ver(roletas.pistaDeEstresse(p)?.blocos?.length > 0, "pista " + p);
}
if (process.platform === "win32") for (const m of readFileSync(new URL("lote.ps1", import.meta.url), "utf8").matchAll(/\$env:(PLAYWRIGHT_CORE|CHROMIUM)='([^']+)'/g)) ver(existsSync(m[2]), `${m[1]}: ${m[2]}`);
console.log(ruins ? `${ruins} problema(s): NÃO rode` : "PRONTO"); process.exitCode = ruins ? 1 : 0;
