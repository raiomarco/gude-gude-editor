import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
const ler = nome => readFileSync(join(pasta, nome), "utf8");
const jsonl = nome => ler(nome).trim().split("\n").filter(Boolean).map(linha => JSON.parse(linha));
const arquivos = readdirSync(pasta);
const provas = {};
for (const alvo of ["leituras-rapier", "montagem-editor", "reuso-editor", "avisos-indice"]) {
  const fisica = "fisica-" + alvo + ".log", checkpoint = "checkpoint-" + alvo + ".jsonl";
  const r = provas[alvo] = { imagem: {} };
  if (arquivos.includes(fisica)) {
    const texto = ler(fisica), de = texto.indexOf("referencia-b340a53-v295");
    const n = s => (s.match(/^IGUAL /gm) ?? []).length;
    r.fisica = { comuns: n(de < 0 ? texto : texto.slice(0, de)), sondas: de < 0 ? 0 : n(texto.slice(de)) };
    if (texto.includes("DIFERENTE")) r.fisica.divergencias = texto.split("\n").filter(l => l.startsWith("DIFERENTE"));
  }
  if (arquivos.includes(checkpoint)) {
    r.checkpoint = Object.fromEntries(jsonl(checkpoint).map(({ caso, passos }) => [caso, passos]));
  }
  for (const nome of arquivos.filter(n => /^(r5|seis-cortes)-(rtx|software)-dpr[12]-(2|9)ms-w[01]\.jsonl$/.test(n))) {
    const dados = jsonl(nome).filter(d => d.tipo === "prova" && d.nome === alvo);
    if (!dados.length) continue;
    const soma = chave => dados.reduce((total, d) => total + d[chave].length, 0);
    r.imagem[nome] = {
      casos: dados.length, quadros: dados.reduce((total, d) => total + d.quadros, 0),
      rgba: soma("rgba"), estados: soma("estados"), variantes: soma("variantes"),
    };
  }
  r.cobertura = Object.fromEntries([["r5", alvo === "leituras-rapier" ? 5 : 8], ["seis-cortes", 2]]
    .map(([nome, casos]) => {
      const perfis = Object.entries(r.imagem).filter(([perfil]) => perfil.startsWith(nome + "-")).map(([, prova]) => prova);
      return [nome, {
        completos: perfis.filter(p => p.casos === casos && p.rgba === 0 && p.estados === 0).length,
        esperados: 16,
        quadros: perfis.reduce((n, p) => n + p.quadros, 0),
      }];
    }));
}

function mediana(valores) {
  assert(valores.length > 0);
  const ordenados = valores.toSorted((a, b) => a - b);
  return (ordenados[Math.floor((ordenados.length - 1) / 2)] + ordenados[Math.ceil((ordenados.length - 1) / 2)]) / 2;
}
const ganho = {};
function registrar(nome, recorte, par, { A, A2, B }, sentido) {
  assert([A, A2, B].every(Number.isFinite), recorte);
  const aa = Math.abs(A - A2), delta = (B - A) * sentido;
  (ganho[nome] ??= {});
  (ganho[nome][recorte] ??= []).push({ par, A, A2, B, aa, delta, aaPct: aa / A * 100,
    ganhoPct: delta / A * 100, supera: delta > aa });
}
for (const perfil of ["rtx", "software"]) {
  const arq = `ganho-${perfil}.jsonl`;
  if (!arquivos.includes(arq)) continue;
  for (const dado of jsonl(arq).filter(d => d.tipo === "tempo")) {
    const { nome, gesto, par, resultados } = dado;
    if (Array.isArray(resultados.A)) {
      const prova = a => a.map(({ blocos, paredes, ligacoes, avisos }) => [blocos, paredes, ligacoes, avisos]);
      for (const a of [resultados.A2, resultados.B]) assert.deepEqual(prova(a), prova(resultados.A));
      for (const chave of ["ms", "montagens"]) {
        const valores = Object.fromEntries(Object.entries(resultados).map(([lado, amostras]) =>
          [lado, mediana(amostras.filter(a => a.i > 0).map(a => a[chave]))]));
        if (chave === "montagens" && valores.A === 0) continue;
        registrar(nome, gesto + "/" + chave, par, valores, -1);
      }
    } else {
      for (const [chave, sentido] of [["passo_ms", -1], ["fps", 1], ["passosPorSegundo", 1]]) {
        const valores = Object.fromEntries(Object.entries(resultados).map(([lado, amostra]) =>
          [lado, chave === "passo_ms" ? mediana(amostra.amostras) : amostra[chave]]));
        registrar(nome, gesto + "/" + chave, par, valores, sentido);
      }
    }
  }
}

if (arquivos.includes("ganho-avisos.jsonl")) {
  const jogos = new Map();
  for (const r of jsonl("ganho-avisos.jsonl")) {
    if (!r.tomada || r.rodada === 0) continue;
    const chave = JSON.stringify([r.nome, r.rodada]);
    if (!jogos.has(chave)) jogos.set(chave, {});
    jogos.get(chave)[r.tomada] = r.quadros.filter(q => q.rotulo.startsWith("movimento") && q.recalculos === 1);
  }
  for (const [chave, q] of jogos) {
    if (!q.a || !q.aa || !q.b) continue;
    const [nome, rodada] = JSON.parse(chave);
    for (const campo of ["sincronizadoMs", "choquesMs"]) {
      const medir = lado => mediana(q[lado].map(x => x[campo]));
      registrar("avisos-indice", nome + "/" + campo, rodada,
        { A: medir("a"), A2: medir("aa"), B: medir("b") }, -1);
    }
  }
}
for (const recortes of Object.values(ganho)) {
  for (const [recorte, pares] of Object.entries(recortes)) {
    recortes[recorte] = {
      base: mediana(pares.map(p => p.A)), candidata: mediana(pares.map(p => p.B)),
      aa: mediana(pares.map(p => p.aa)), aaPct: mediana(pares.map(p => p.aaPct)),
      ganhoPct: mediana(pares.map(p => p.ganhoPct)),
      supera: pares.filter(p => p.supera).length, pares,
    };
  }
}
const extras = {};
if (arquivos.includes("avisos.jsonl")) extras.avisos = jsonl("avisos.jsonl").length;
if (arquivos.includes("codigo.jsonl")) extras.codigo = jsonl("codigo.jsonl").length;
if (arquivos.includes("jogo.jsonl")) extras.jogo = jsonl("jogo.jsonl").filter(d => d.tipo === "jogo").length;
console.log(JSON.stringify({ provas, extras, ganho }, null, 2));
