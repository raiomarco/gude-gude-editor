import { servir, REFS } from "./comum.mjs";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
const s = await servir(Object.keys(REFS)); mkdirSync(new URL("rgba/", import.meta.url), { recursive: true });
for (const l of Object.keys(REFS)) for (const n of ["editor", "externo", "blocos"]) { const f = new URL(`rgba/${l}-${n}.mjs`, import.meta.url); const c = await (await fetch(`${s.origem}/${l}/${n}.js`)).text(); writeFileSync(f, c); execFileSync(process.execPath, ["--check", "bancada/f144-navegador/rgba/" + `${l}-${n}.mjs`]); rmSync(f); }
s.fechar(); console.log("sondas aplicam e compilam nas 5 versões");
