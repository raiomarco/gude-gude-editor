import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dados = readFileSync(process.argv[2], "utf8").trim().split("\n").map(l => JSON.parse(l));
assert.equal(dados.length, dados[0].etapa === "direta" ? 42 : 252);
const grupos = Map.groupBy(dados, d => [d.etapa, d.pista, d.operacao].join(" "));
const mediana = lista => lista.sort((a,b) => a-b)[3];
const mostrar = x => x.toFixed(2);
for (const [nome, grupo] of grupos) {
  assert.equal(new Set(grupo.map(d => d.hash)).size, 1);
  const trios = [];
  for (let i = 1; i <= 7; i++) {
    const lista = grupo.filter(d => d.trio === i);
    assert.equal(lista.map(d => d.lado).join(), i % 2 ? "A,B,Ap" : "Ap,B,A");
    const [a, b, ap] = lista.map(d => d.ms);
    const m = (a + ap) / 2;
    trios.push([m, b, 100*(m-b)/m, 100*Math.abs(a-ap)/m]);
  }
  const cargas = grupo.map(d => d.carga);
  console.log(nome, ...trios[0].map((_, i) => mostrar(mediana(trios.map(t => t[i])))), Math.min(...cargas), Math.max(...cargas));
}
