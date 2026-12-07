import assert from "node:assert/strict";
import { loadavg } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const [raiz, nome] = process.argv.slice(2);
assert(raiz && ["codificar", "montagem-editor", "grade-fina", "preparar-pista"].includes(nome));
const versoes = {};
for (const lado of ["orig", "orig2", nome]) {
  const imp = arquivo => import(pathToFileURL(resolve(raiz, lado, arquivo)));
  const B = await imp("blocos.js");
  const C = await imp("codigo.js");
  const F = await imp("fisica.js");
  const { default: R } = await imp("rapier2d-compat-0.14.0.es.js");
  await R.init();
  versoes[lado] = { B, C, F, R };
}
const arredondar = v => Number(v.toFixed(3));
function montarCaso(B) {
  const blocos = Array.from({ length: 200 }, (_, i) => {
    const tipo = i === 0 ? "comeco" : i === 199 ? "final" : "reta";
    return B.blocoNovo(tipo, i + 1, (i % 20) * 1400 - 14000, Math.floor(i / 20) * 1400, 0);
  });
  return { nome: "Bancada", tema: "classico", blocos };
}
const def = montarCaso(versoes.orig.B);
function medir({ B, C, F, R }) {
  if (nome === "codificar") {
    const inicio = performance.now(), codigo = C.codificar(def, "Bancada");
    return { ms: arredondar(performance.now() - inicio), prova: codigo };
  }
  if (nome === "montagem-editor") {
    const inicio = performance.now(), analise = B.montarPista(def, { quantas: 1000, lados: false });
    return { ms: arredondar(performance.now() - inicio), prova: [analise.pista.paredes.length, analise.ligacoes.length] };
  }
  const pista = montarPistaDaBancada(B, "cima4");
  const criar = () => F.criarSimulacao(R, pista, { quantas: 200, semente: SEMENTE });
  if (nome === "preparar-pista") F.liberar(criar());
  const inicio = performance.now(), sim = criar(), ms = performance.now() - inicio;
  const prova = F.assinatura(sim);
  F.liberar(sim);
  return { ms: arredondar(ms), prova };
}

for (let par = 0; par <= 3; par++) {
  const resultados = {};
  for (const lado of par % 2 ? ["A", "A2", "B"] : ["B", "A2", "A"]) {
    resultados[lado] = medir(versoes[{ A: "orig", A2: "orig2", B: nome }[lado]]);
  }
  assert.deepEqual(resultados.A.prova, resultados.A2.prova);
  assert.deepEqual(resultados.A.prova, resultados.B.prova);
  if (par) console.log(JSON.stringify({ nome, par, carga: loadavg(),
    resultados: Object.fromEntries(Object.entries(resultados).map(([lado, { ms }]) => [lado, { ms }])) }));
}
