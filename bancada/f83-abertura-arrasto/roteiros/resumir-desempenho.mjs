import assert from "node:assert/strict";
import { basename } from "node:path";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

function mediana(valores) {
  const v = [...valores].sort((a, b) => a - b), i = Math.floor(v.length / 2);
  return v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2;
}

for (const arquivo of process.argv.slice(2)) {
  const bruto = readFileSync(arquivo);
  const linhas = (arquivo.endsWith(".gz") ? gunzipSync(bruto) : bruto).toString()
    .trim().split("\n").filter(Boolean).map(linha => JSON.parse(linha));
  const nome = basename(arquivo).replace(/\.jsonl(?:\.gz)?$/, "");
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  assert(ambiente, nome);
  const metricas = nome.includes("abertura") ? ["primeiro", "apresentado"] : ["fps", "p95"];
  for (const erro of linhas.filter(t => t.tipo === "erro")) {
    console.log(JSON.stringify({ nome, erro: erro.erro, caso: erro.caso?.nome }));
  }
  const casos = Object.groupBy(linhas.filter(t => t.tipo === "tempo" || t.tipo === "tomada"),
    t => t.caso.acao ?? t.caso.nome);
  for (const [caso, tomadas] of Object.entries(casos)) {
    const pares = Object.values(Object.groupBy(tomadas, t => t.par)).map(t => {
      const lados = Object.fromEntries(t.map(a => [a.lado ?? a.id, a]));
      return { ...lados, par: t[0].par };
    }).filter(p => p.base && p.aa && p.candidata);
    for (const metrica of metricas) {
      const medidas = pares.map(({ base, aa, candidata, par }) => {
        const a = base[metrica], b = aa[metrica], c = candidata[metrica];
        assert([a, b, c].every(Number.isFinite) && a + b > 0, nome + ":" + caso + ":" + metrica);
        const controle = (a + b) / 2;
        return { par, controle, c, delta: 100 * (c - controle) / controle,
          aa: 100 * Math.abs(a - b) / controle };
      });
      if (!medidas.length) continue;
      const resumo = Object.fromEntries(["controle", "c", "delta", "aa"]
        .map(campo => [campo, mediana(medidas.map(m => m[campo]))]));
      const sinal = metrica === "fps" ? -1 : 1;
      const recuos = medidas.filter(m => sinal * m.delta > m.aa).length;
      const alerta = sinal * resumo.delta > resumo.aa || recuos > medidas.length / 2;
      console.log(JSON.stringify({ nome, caso, metrica, pares: medidas.length,
        ...resumo, recuos, alerta, medidas }));
    }
  }
}
