import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [baseDir, ...candidatas] = process.argv.slice(2);
assert(baseDir && candidatas.length);
const carregar = raiz => import(pathToFileURL(join(resolve(raiz), "blocos.js")).href);
const base = await carregar(baseDir);
const tipos = Object.keys(base.BLOCOS).filter(tipo => !base.BLOCOS[tipo].oculto);
const aleatorio = (() => {
  let estado = 61;
  return () => (estado = (Math.imul(1664525, estado) + 1013904223) >>> 0) / 2 ** 32;
})();
const definicoes = [null, {}, { blocos: [] }, { blocos: [null, { id: 3, tipo: "desconhecido" }] }];
for (const tipo of tipos) {
  definicoes.push({ blocos: [base.blocoNovo(tipo, 1, -0, 0, 45)] });
}
for (let i = 0; i < 12; i++) {
  const coluna = i % 2 === 0 ? 600 : 1500;
  const blocos = Array.from({ length: 24 }, (_, j) => {
    const tipo = tipos[Math.floor(aleatorio() * tipos.length)];
    return base.blocoNovo(tipo, j + 1,
      Math.round((aleatorio() - 0.5) * coluna * 10),
      Math.round((aleatorio() - 0.5) * coluna * 10),
      Math.floor(aleatorio() * 8) * 45);
  });
  definicoes.push({ blocos });
}

function montar(modulo, definicao, opcoes) {
  const analise = modulo.montarPista(definicao, opcoes);
  analise.pista.msDosEncontros = 0; // O tempo do cronômetro varia em A/A.
  return analise;
}

for (const raiz of candidatas) {
  const candidata = await carregar(raiz);
  let casos = 0;
  for (const definicao of definicoes) {
    for (const encontros of [false, true]) {
      const a = structuredClone(definicao), b = structuredClone(definicao);
      const opcoes = { quantas: 200, lados: false, encontros };
      const cacheA = new WeakMap(), cacheB = new WeakMap();
      for (let i = 0; i < 3; i++) {
        assert.deepStrictEqual(montar(candidata, b, { ...opcoes, cacheDoArrasto: cacheB }),
          montar(base, a, { ...opcoes, cacheDoArrasto: cacheA }), `${raiz}, caso ${casos}`);
        casos++;
        if (a?.blocos?.[0]) {
          a.blocos[0].x += 17;
          b.blocos[0].x += 17;
        }
      }
      assert.deepStrictEqual(montar(candidata, b, { ...opcoes, lados: true }),
        montar(base, a, { ...opcoes, lados: true }), `${raiz}, caso ${casos}`);
      casos++;
    }
  }
  console.log(JSON.stringify({ candidata: raiz, casos, divergencias: 0 }));
}
