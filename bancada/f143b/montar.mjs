// Parte do preparar.sh: separa os casos das referências e monta as árvores derivadas.
//   W-<x>: a física de <x> atrás do modo/fisica.js (F143_MODO)   G-<x>: a física de <x> com as funções internas exportadas
import { cpSync, readFileSync as ler, readdirSync, statSync, writeFileSync as gravar } from "node:fs";
import { MUTANTES, plantar } from "./mutantes.mjs";
const [T, modo] = process.argv.slice(2);
for (const m of Object.keys(MUTANTES)) { cpSync(`${T}/D`, `${T}/${m}`, { recursive: true }); gravar(`${T}/${m}/fisica.js`, plantar(ler(`${T}/D/fisica.js`, "utf8"), m)); }
for (const x of ["C", "E", "D", ...Object.keys(MUTANTES)]) {
  const fonte = ler(`${T}/${x}/fisica.js`, "utf8"), queda = "  sim.completarCelulas?.();   // (a queda";
  if (fonte.split(queda).length !== 2) throw new Error(`${x}: a queda não completa a grade onde devia`);
  cpSync(`${T}/${x}`, `${T}/W-${x}`, { recursive: true });
  gravar(`${T}/W-${x}/real.js`, fonte); gravar(`${T}/W-${x}/fisica.js`, ler(modo, "utf8"));
  gravar(`${T}/W-${x}/real-nunca.js`, fonte.replace(queda, "  // (a queda"));   // nem a queda completa a grade
  cpSync(`${T}/${x}`, `${T}/G-${x}`, { recursive: true });
  gravar(`${T}/G-${x}/fisica.js`, fonte + `\nexport { indiceDaCelula as _indice${fonte.includes("function confirmarCelula(") ? ", confirmarCelula as _confirmar" : ""} };\n`);
}
const casos = [];
for (const f of readdirSync(`${T}/ref/bancada`).filter((f) => /^referencia-d0b95ec.*\.json$/.test(f))) {
  const r = JSON.parse(ler(`${T}/ref/bancada/${f}`, "utf8"));
  const partes = Array.isArray(r.casos) ? r.casos.map((c) => ({ ...r, casos: [c] })) : r.pistas.flatMap((p) => r.bolinhas.map((b) => ({ ...r, pistas: [p], bolinhas: [b] })));
  partes.forEach((q, i) => { const n = `${f.replace(".json", "")}-${String(i).padStart(2, "0")}.json`; gravar(`${T}/casos/${n}`, JSON.stringify(q)); casos.push(n); });
}
if (casos.length !== 57) throw new Error(`${casos.length} casos em vez de 57`);
// os longos primeiro (como na F143), para as partes ficarem parecidas
const pesado = (n) => (/d0b95ec-0|estresse|queda/.test(n) ? 1 : 0);
gravar(`${T}/casos.txt`, casos.sort((a, b) => pesado(b) - pesado(a) || statSync(`${T}/casos/${b}`).size - statSync(`${T}/casos/${a}`).size).join("\n") + "\n");
