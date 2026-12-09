import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

function ler(nome) {
  const bytes = readFileSync(nome);
  const texto = (nome.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString();
  return texto.trim().split("\n").filter(Boolean).map(JSON.parse);
}
const [rampa, base] = process.argv.slice(2);
const tomadas = new Map(ler(rampa).filter(t => t.tipo === "tomada").map(t => [t.caso.nome, t]));
for (const controle of ler(base).filter(t => t.tipo === "revalidacao")) {
  const t = tomadas.get(controle.caso.nome);
  assert(t && controle.custo === t.custo);
  assert.deepEqual(t.cortes, controle.cortes);
  const original = t.hashes.v27, candidata = t.hashes.candidata, otimizada = controle.hashes;
  assert.equal(original.length, candidata.length);
  assert.equal(original.length, otimizada.length);
  const daBase = [], identicos = [], soNaRampa = [], corrigidosPelaRampa = [];
  for (let i = 0; i < original.length; i++) {
    const a = original[i][0], b = otimizada[i][0], c = candidata[i][0];
    if (b !== a) daBase.push(i);
    if (c !== a && c === b) identicos.push(i);
    if (c !== a && c !== b) soNaRampa.push(i);
    if (b !== a && c === a) corrigidosPelaRampa.push(i);
  }
  console.log(JSON.stringify({ caso: controle.caso.nome, quadros: original.length,
    daBase, identicos, soNaRampa, corrigidosPelaRampa,
    aberturaBase: controle.aberturaIgual, aberturaRampa: t.candidata.aberturaIgual }));
}
