import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
const ler = nome => readFileSync(join(pasta, nome), "utf8");
const jsonl = nome => ler(nome).trim().split("\n").filter(Boolean).map(linha => JSON.parse(linha));
const arquivos = readdirSync(pasta);
const saida = {};
for (const alvo of ["grade-fina", "preparar-pista", "combinada", "codificar", "ima-editor"]) {
  const fisica = "fisica-" + alvo + ".log", checkpoint = "checkpoint-" + alvo + ".jsonl";
  const r = saida[alvo] = { imagem: {} };
  if (arquivos.includes(fisica)) {
    const texto = ler(fisica), de = texto.indexOf("referencia-b340a53-v295");
    const n = s => (s.match(/^IGUAL /gm) ?? []).length;
    r.fisica = { comuns: n(de < 0 ? texto : texto.slice(0, de)), sondas: de < 0 ? 0 : n(texto.slice(de)) };
    if (texto.includes("DIFERENTE")) r.fisica.divergencias = texto.split("\n").filter(l => l.startsWith("DIFERENTE"));
  }
  if (arquivos.includes(checkpoint)) {
    const dados = jsonl(checkpoint);
    r.checkpoint = Object.fromEntries(dados.map(({ caso, passos }) => [caso, passos]));
  }
  for (const nome of arquivos.filter(n => /^(r5|seis-cortes)-.*\.jsonl$/.test(n))) {
    const dados = jsonl(nome).filter(d => d.tipo === "prova" && d.nome === alvo);
    if (!dados.length) continue;
    const soma = chave => dados.reduce((total, d) => total + d[chave].length, 0);
    r.imagem[nome] = {
      casos: dados.length, quadros: dados.reduce((total, d) => total + d.quadros, 0),
      rgba: soma("rgba"), estados: soma("estados"), variantes: soma("variantes"),
    };
  }
}

function mediana(valores) {
  assert(valores.length > 0);
  const ordenados = valores.toSorted((a, b) => a - b);
  return (ordenados[Math.floor((ordenados.length - 1) / 2)] + ordenados[Math.ceil((ordenados.length - 1) / 2)]) / 2;
}
const ganho = {};
if (arquivos.includes("ganho.jsonl")) {
  for (const dado of jsonl("ganho.jsonl").filter(d => d.tipo === "tempo")) {
    const { nome, gesto, par, resultados } = dado;
    if (!ganho[nome]) ganho[nome] = {};
    if (!ganho[nome][gesto]) ganho[nome][gesto] = [];
    const valores = Object.fromEntries(Object.entries(resultados).map(([lado, amostras]) =>
      [lado, mediana(amostras.amostras ?? amostras.filter(a => a.i > 0).map(a => a.ms))]));
    if (Array.isArray(resultados.A)) {
      const prova = a => a.map(x => x.sha256 ?? x.assinatura);
      for (const a of [resultados.A2, resultados.B]) assert.deepEqual(prova(a), prova(resultados.A));
    }
    const { A, A2, B } = valores;
    const aa = Math.abs(A - A2), delta = A - B;
    ganho[nome][gesto].push({ par, ...valores, aa, delta, aaPct: aa / A * 100, reducaoPct: delta / A * 100, supera: delta > aa });
  }
  for (const recortes of Object.values(ganho)) {
    for (const [gesto, pares] of Object.entries(recortes)) {
      recortes[gesto] = {
        base: mediana(pares.map(p => p.A)), candidata: mediana(pares.map(p => p.B)),
        aa: mediana(pares.map(p => p.aa)), aaPct: mediana(pares.map(p => p.aaPct)),
        reducaoPct: mediana(pares.map(p => p.reducaoPct)),
        supera: pares.filter(p => p.supera).length, pares,
      };
    }
  }
}
console.log(JSON.stringify({ provas: saida, ganho }, null, 2));
