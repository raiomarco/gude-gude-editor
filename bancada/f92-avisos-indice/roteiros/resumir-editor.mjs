import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [arquivo] = process.argv.slice(2);
const dados = readFileSync(arquivo, "utf8").trim().split("\n").map(JSON.parse);
const modo = dados[0].modo, pixels = modo === "pixels";
const grupos = new Map();
for (const r of dados.filter(r => r.tomada)) {
  const chave = JSON.stringify([r.lados, r.nome, r.dpr, r.custo]);
  if (!grupos.has(chave)) grupos.set(chave, new Map());
  const grupo = grupos.get(chave);
  if (!grupo.has(r.rodada)) grupo.set(r.rodada, new Map());
  grupo.get(r.rodada).set(r.tomada, r);
}
assert.equal(grupos.size, pixels ? 16 : 4);
const mediana = xs => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};
for (const [chave, grupo] of grupos) {
  const [lados, nome, dpr, custo] = JSON.parse(chave);
  assert.equal(grupo.size, pixels ? 1 : 7);
  const primeira = grupo.values().next().value;
  const amostras = {quadroMs:[], sincronizadoMs:[], choquesMs:[]};
  let rgba = 0, recalculos = 0;
  for (const rodada of grupo.values()) {
    const [a, aa, b] = ["a", "aa", "b"].map(k => rodada.get(k));
    assert(a && aa && b);
    const estado = q => q.map(({quadroMs, sincronizadoMs, choquesMs, ...e}) => e);
    assert.deepStrictEqual(estado(a.quadros), estado(aa.quadros));
    assert.deepStrictEqual(estado(a.quadros), estado(b.quadros));
    const movimentos = a.quadros.flatMap((q, i) => q.rotulo.startsWith("movimento-") && q.recalculos ? [i] : []);
    recalculos += movimentos.length;
    if (pixels) {
      assert.equal(a.quadros.filter(q => q.rgba).length, 16);
      rgba += 16;
      continue;
    }
    assert.equal(movimentos.length, 10);
    for (const k of Object.keys(amostras)) {
      amostras[k].push([a, aa, b].map(t => {
        const valores = movimentos.map(i => t.quadros[i][k]);
        assert(valores.every(Number.isFinite));
        return mediana(valores);
      }));
    }
  }
  const tempos = {};
  for (const [k, pares] of Object.entries(amostras)) {
    if (!pares.length) continue;
    const controles = pares.map(([a, aa]) => (a + aa) / 2);
    const ruido = pares.map(([a, aa], i) => 100 * Math.abs(a - aa) / controles[i]);
    tempos[k] = {
      base:mediana(controles), candidata:mediana(pares.map(([, , b]) => b)),
      ganho:mediana(pares.map(([, , b], i) => 100 * (1 - b / controles[i]))),
      aa:mediana(ruido), aaMax:Math.max(...ruido), pares,
    };
  }
  console.log(JSON.stringify({lados, nome, dpr, custo, rodadas:grupo.size, rgba, recalculos,
    canhoes:primeira.get("a").alvo.canhoes, pisos:primeira.get("a").alvo.pisos, tempos}));
}
