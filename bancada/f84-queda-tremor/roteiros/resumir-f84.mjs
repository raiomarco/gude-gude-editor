import assert from "node:assert/strict";
import { basename } from "node:path";
import { readFileSync } from "node:fs";

function mediana(valores) {
  const v = [...valores].sort((a, b) => a - b);
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2;
}
for (const arquivo of process.argv.slice(2)) {
  const linhas = readFileSync(arquivo, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  assert(ambiente, arquivo);
  const ensaio = basename(arquivo, ".jsonl");
  const casos = Object.groupBy(linhas.filter(t => t.tipo === "tomada"), t => t.caso.nome);
  for (const [caso, tomadas] of Object.entries(casos)) {
    const grupos = Object.groupBy(tomadas, t => t.par);
    const medidas = [];
    for (const [par, grupo] of Object.entries(grupos)) {
      if (grupo.length !== (ambiente.modo === "fita" ? 1 : 3)) continue;
      const medir = ({ id, quadrosMs, fps, p95, cortes, quadros }) => {
        if (ambiente.modo === "fita") {
          assert(quadrosMs.length > 0, caso);
          const cortes = grupo[0].config.cobertura.indicesCortes;
          assert(cortes.length > 0, caso);
          const janela = quadrosMs.slice(Math.max(0, cortes[0] - 4), cortes.at(-1) + 5);
          const media = amostras => amostras.reduce((s, tempo) => s + tempo, 0) / amostras.length;
          return { id, ms: media(quadrosMs), msFitaQueda: media(janela) };
        }
        assert(cortes.length >= 2 && quadros.length >= 5, caso);
        const inicio = Math.max(0, quadros.findIndex(q => q.tremendo?.length));
        const fim = quadros.findIndex((q, i) => i > inicio && q.passo > cortes.at(-1).passo + 10);
        const intervalo = quadros.slice(inicio, fim < 0 ? undefined : fim + 1);
        const ms = (intervalo.at(-1).fim - intervalo[0].fim) / (intervalo.length - 1);
        return { id, ms, fps, p95, cortes: cortes.length, tremores: quadros.filter(q => q.tremendo?.length).length };
      };
      const leituras = ambiente.modo === "fita"
        ? grupo[0].tomadas.map((t, i) => medir({ id: t.id ?? grupo[0].ids[i], ...t }))
        : grupo.map(medir);
      const lados = Object.fromEntries(leituras.map(t => [t.id, t]));
      assert(lados.base && lados.aa && lados.candidata, caso);
      medidas.push({ par: Number(par), ...lados });
    }
    for (const metrica of ambiente.modo === "fita" ? ["ms", "msFitaQueda"] : ["ms", "fps", "p95"]) {
      if (medidas.length !== 3) continue;
      const pares = medidas.map(({ par, base, aa, candidata }) => {
        const a = base[metrica], b = aa[metrica], c = candidata[metrica];
        assert([a, b, c].every(Number.isFinite) && a + b > 0, caso);
        const controle = (a + b) / 2;
        return { par, controle, candidata: c, aa: 100 * Math.abs(a - b) / controle,
          delta: 100 * (c - controle) / controle };
      });
      const resumo = Object.fromEntries(["controle", "candidata", "aa", "delta"]
        .map(campo => [campo, mediana(pares.map(p => p[campo]))]));
      const sinal = metrica === "fps" ? -1 : 1;
      const deltaTempo = resumo.delta * sinal;
      const recuos = pares.filter(p => p.delta * sinal > p.aa).length;
      const avancos = pares.filter(p => p.delta * sinal < -p.aa).length;
      const estado = deltaTempo > resumo.aa || recuos > 1 ? "piora"
        : -deltaTempo > resumo.aa && avancos > 1 ? "ganho" : "dentro do A/A";
      console.log(JSON.stringify({ ensaio, caso, metrica, ...resumo, estado, recuos, avancos, pares }));
    }
  }
}
