import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const arquivos = process.argv.slice(2);
assert(arquivos.length, "Uso: node bancada/queda/resumir-cadencia-sombra.mjs MEDICOES.jsonl [...]");

function estatistica(valores) {
  if (!valores.length) return null;
  const ordenados = valores.toSorted((a, b) => a - b);
  const p = q => +ordenados[Math.ceil(q * ordenados.length) - 1].toFixed(3);
  return { n: ordenados.length, p50: p(.5), p95: p(.95), p99: p(.99), pior: p(1),
    acima16_7: ordenados.filter(v => v > 16.7).length };
}

const fases = ["apagar", "comporSombra", "ladrilhos", "refazerVelhos", "sobreposicao", "tremor", "foto"];
const chaves = new Set();
const assinaturas = new Map();
for (const arquivo of arquivos) {
  for (const linha of (await readFile(arquivo, "utf8")).split("\n").filter(Boolean)) {
    const { quadros, pixels, fisica, caidos, eventos, ...meta } = JSON.parse(linha);
    if (!quadros?.length) continue;
    assert.equal(quadros.length, meta.limite);
    assert.equal(quadros.filter(q => q.corte).length, caidos.length);
    const chave = JSON.stringify([meta.id, meta.n, meta.vista, meta.dpr, meta.lado, meta.rodada, meta.limite]);
    assert(!chaves.has(chave), chave);
    chaves.add(chave);
    const simulacao = JSON.stringify([meta.id, meta.n, meta.limite]);
    const assinatura = JSON.stringify([meta.assinatura, meta.t0, caidos, eventos]);
    if (assinaturas.has(simulacao)) assert.equal(assinatura, assinaturas.get(simulacao), simulacao);
    assinaturas.set(simulacao, assinatura);
    const porCorte = (lista, corte) => lista.filter(q => q.corte === corte);
    const corte = porCorte(quadros, true), entreCortes = porCorte(quadros, false);
    const soMs = lista => estatistica(lista.map(q => q.ms));
    const porFase = lista => Object.fromEntries(fases.flatMap(fase => {
      const serie = lista.flatMap(q => q.fases?.[fase] === undefined ? [] : [q.fases[fase]]);
      return serie.length ? [[fase, estatistica(serie)]] : [];
    }));
    const pior = quadros.reduce((maior, q) => q.ms > maior.ms ? q : maior);
    console.log(JSON.stringify({ ...meta, todos: soMs(quadros), corte: soMs(corte), entreCortes: soMs(entreCortes),
      desenhoEFisica: estatistica(quadros.map(q => q.ms + q.msFisica)), pior,
      fasesCorte: porFase(corte), fasesEntreCortes: porFase(entreCortes) }));
  }
}
