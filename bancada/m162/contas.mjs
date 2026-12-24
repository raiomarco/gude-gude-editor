// M162: a regra, escrita antes do número. node bancada/m162/contas.mjs [pasta] escreve o corpo das tabelas (Markdown).
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { med, rodadas } from "../n146/contas.mjs";
export const ler = (f) => (existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
// Ruído = mediana, nas rodadas, de |V1 − V2|. GANHO: a mediana das diferenças (V − C) passa do ruído E ao menos 7 de 8 rodadas também passam.
// PIORA: a mediana passa do ruído para o lado ruim, em qualquer métrica. Encontros diferentes entre os lados em 2+ rodadas: sem conclusão (só nas métricas daquela peça).
export function resumir(linhas, esperadas = 8) {
  const celulas = new Map(); for (const [k, l] of rodadas(linhas)) { const c = k.split("|")[0]; (celulas.get(c) || celulas.set(c, []).get(c)).push(l); }
  const saida = [];
  for (const [celula, rs] of celulas) for (const metrica of Object.keys(rs[0][0].res)) {
    const por = rs.map((l) => { const de = (lado, f) => l.filter((r) => r.lado === lado).map(f), v = de("V", (r) => +r.res[metrica].toFixed(3)), c = de("C", (r) => +r.res[metrica].toFixed(3)), g = (lado) => [...new Set(de(lado, (r) => r.regime[metrica.split(":")[0]] ?? ""))].sort().join("+"); return { v: (v[0] + v[1]) / 2, c: (c[0] + c[1]) / 2, ruido: +Math.abs(v[0] - v[1]).toFixed(3), gv: g("V"), gc: g("C") }; });
    const n = por.length, ruido = med(por.map((x) => x.ruido)), dif = por.map((x) => +(x.v - x.c).toFixed(3))   /* (3 casas: sem isso, o resto da conta em ponto flutuante passa de um ruído zero) */, m = med(dif), acima = dif.filter((d) => d > ruido).length, encontros = por.filter((x) => x.gv !== x.gc).length;
    const veredito = encontros >= 2 ? "SEM CONCLUSÃO" : -m > ruido ? "PIORA" : n < esperadas ? "incompleta" : m > ruido && acima >= Math.ceil((7 / 8) * n) ? "GANHO" : "sem ganho";
    saida.push({ celula, metrica, n, base: med(por.map((x) => x.v)), candidata: med(por.map((x) => x.c)), diferenca: m, ruido, acima, favor: dif.filter((d) => d > 0).length, encontros, veredito, seria: encontros >= 2 ? (-m > ruido ? "PIORA" : m > ruido && acima >= Math.ceil((7 / 8) * n) ? "GANHO" : "sem ganho") : "" });
  }
  return saida;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pasta = process.argv[2] || fileURLToPath(new URL("dados-medida/", import.meta.url)), f = (x) => x.toFixed(2).replace(".", ",");
  for (const [nome, esperadas] of [["puxar-igual", 8], ["puxar-atraso", 2], ["setas-igual", 8], ["setas-atraso", 2], ["puxar", 8], ["setas", 8]]) {
    const linhas = ler(join(pasta, nome + ".jsonl")); if (!rodadas(linhas).size) continue;
    console.log(`\n### ${nome}\n\n| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |\n|---|---|---|---|---|---|---|---|---|`);
    for (const x of resumir(linhas, esperadas)) console.log(`| ${x.celula} | ${x.metrica} | ${f(x.base)} | ${f(x.candidata)} | ${f(x.diferenca)} | ${f(x.ruido)} | ${x.favor}/${x.n} | ${x.acima}/${x.n} | ${x.veredito}${x.encontros ? ` (encontros diferentes em ${x.encontros}${x.seria ? `; sem isso seria ${x.seria}` : ""})` : ""} |`);
    const boas = [...rodadas(linhas).values()].flat(), a = boas.map((l) => l.cpuAlheia).sort((x, y) => x - y), motivos = linhas.filter((l) => !l.valida).map((l) => l.motivos.join("; "));
    console.log(`\nTomadas: ${linhas.length}, nas rodadas válidas ${boas.length}. CPU alheia durante a tomada: mediana ${f(med(a))}%, máxima ${f(a.at(-1))}%. Inválidas: ${motivos.length}${motivos.length ? ` (${[...new Set(motivos)].join(" | ")})` : ""}.`);
    const seg = boas.flatMap((l) => Object.values(l.cru).map((c) => c.seguidos)).filter(Boolean); if (seg.length) console.log(`Movimentos seguidos sem quadro, máximo nas válidas: ${Math.max(...seg)}.`);
  }
}
