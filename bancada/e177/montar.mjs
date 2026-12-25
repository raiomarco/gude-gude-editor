// Monta as árvores derivadas e separa os 57 casos das 8 referências da v2.97.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync as ler, readdirSync, statSync, writeFileSync as gravar } from "node:fs";
import { MUTANTES, plantar } from "./mutantes.mjs";

const [T, modoArq] = process.argv.slice(2);

// 1. Aplica o patch da F143 em ref/bancada/conferir.mjs e ref/bancada/queda/estado.mjs
function patchOne(arq, de, para) {
  const s = ler(arq, "utf8");
  if (s.includes(para)) return;
  assert.equal(s.split(de).length, 2, `patch em ${arq}: trecho não encontrado 1x`);
  gravar(arq, s.replace(de, () => para));
}
patchOne(
  `${T}/ref/bancada/conferir.mjs`,
  "    if (!r) throw new Error(`Caso ausente na referência: ${caso}`);\n",
  `    if (!r) throw new Error(\`Caso ausente na referência: \${caso}\`);
    if (agenda && process.env.F143_SEM_CELULAS) {
      if (r.isolamento) for (const e of Object.values(r.isolamento)) delete e.celulas;
      if (process.env.F143_SEM_CELULAS === "tudo") for (const c of r.cortes) delete c.grades.celulas;
    }
`
);
patchOne(
  `${T}/ref/bancada/queda/estado.mjs`,
  "export function estadoDasGrades(sim, sondas) {\n  const estado = {};\n  for (const [campo, pontos] of Object.entries(sondas)) {\n",
  `const SEM = process.env.F143_SEM_CELULAS;
export function estadoDasGrades(sim, sondas, isolamento = false) {
  const estado = {};
  for (const [campo, pontos] of Object.entries(sondas)) {
    if (campo === "celulas" && (SEM === "tudo" || (SEM === "isolamento" && isolamento))) continue;
`
);
patchOne(
  `${T}/ref/bancada/queda/estado.mjs`,
  `    const intacto = estadoDasGrades(a, sondas);
    derrubar(a, new Set([primeira]));
    const caido = estadoDasGrades(a, sondas);
    assert.notEqual(caido.gradeDosPisos, intacto.gradeDosPisos, "O primeiro corte precisa tirar piso");
    assert.deepEqual(estadoDasGrades(b, sondas), intacto, "A queda vazou para uma simulação já aberta");
    const c = F.criarMundo(R, pista);
    try {
      assert.deepEqual(estadoDasGrades(c, sondas), intacto, "A queda contaminou o preparo de uma simulação nova");`,
  `    const intacto = estadoDasGrades(a, sondas, true);
    derrubar(a, new Set([primeira]));
    const caido = estadoDasGrades(a, sondas, true);
    assert.notEqual(caido.gradeDosPisos, intacto.gradeDosPisos, "O primeiro corte precisa tirar piso");
    assert.deepEqual(estadoDasGrades(b, sondas, true), intacto, "A queda vazou para uma simulação já aberta");
    const c = F.criarMundo(R, pista);
    try {
      assert.deepEqual(estadoDasGrades(c, sondas, true), intacto, "A queda contaminou o preparo de uma simulação nova");`
);

// 2. Cria árvores de mutantes a partir de M (versão final)
for (const m of Object.keys(MUTANTES)) {
  cpSync(`${T}/M`, `${T}/${m}`, { recursive: true });
  gravar(`${T}/${m}/fisica.js`, plantar(ler(`${T}/M/fisica.js`, "utf8"), m));
}

// 3. Cria W-<x> (atrás de modo/fisica.js) e G-<x> (com _indice e _confirmar exportados)
const modoSrc = ler(modoArq, "utf8");
for (const x of ["E1", "M", ...Object.keys(MUTANTES)]) {
  const fonte = ler(`${T}/${x}/fisica.js`, "utf8"), queda = "  sim.completarCelulas?.();   // (a queda";
  assert.equal(fonte.split(queda).length, 2, `${x}: queda não completa onde devia`);
  cpSync(`${T}/${x}`, `${T}/W-${x}`, { recursive: true });
  gravar(`${T}/W-${x}/real.js`, fonte);
  gravar(`${T}/W-${x}/fisica.js`, modoSrc);
  gravar(`${T}/W-${x}/real-nunca.js`, fonte.replace(queda, "  // (a queda"));
  cpSync(`${T}/${x}`, `${T}/G-${x}`, { recursive: true });
  const extraExp = fonte.includes("function confirmarCelula(") ? ", confirmarCelula as _confirmar" : "";
  gravar(`${T}/G-${x}/fisica.js`, fonte + `\nexport { indiceDaCelula as _indice${extraExp} };\n`);
}

// 4. Separa os 57 casos das 8 referências da v2.97
mkdirSync(`${T}/casos`, { recursive: true });
const casos = [];
for (const f of readdirSync(`${T}/ref/bancada`).filter((f) => /^referencia-d0b95ec.*\.json$/.test(f)).sort()) {
  const r = JSON.parse(ler(`${T}/ref/bancada/${f}`, "utf8"));
  const partes = Array.isArray(r.casos) ? r.casos.map((c) => ({ ...r, casos: [c] })) : r.pistas.flatMap((p) => r.bolinhas.map((b) => ({ ...r, pistas: [p], bolinhas: [b] })));
  partes.forEach((q, i) => {
    const n = `${f.replace(".json", "")}-${String(i).padStart(2, "0")}.json`;
    gravar(`${T}/casos/${n}`, JSON.stringify(q));
    casos.push(n);
  });
}
assert.equal(casos.length, 57, `esperava 57 casos, vieram ${casos.length}`);
const pesado = (n) => (/d0b95ec-0|estresse|queda/.test(n) ? 1 : 0);
casos.sort((a, b) => pesado(b) - pesado(a) || statSync(`${T}/casos/${b}`).size - statSync(`${T}/casos/${a}`).size);
gravar(`${T}/casos.txt`, casos.join("\n") + "\n");
console.log(`montar ok: ${casos.length} casos, ${Object.keys(MUTANTES).length} mutantes`);
