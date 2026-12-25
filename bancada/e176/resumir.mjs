// Consolida todos os dados de medição (.jsonl) e provas (.json) da E176.
// Uso: node bancada/e176/resumir.mjs
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { mediana } from "./comum.mjs";

const dir = "bancada/e176/dados";

function resumirJsonl(arq, metricas) {
  const linhas = readFileSync(arq, "utf8").trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
  const ok = linhas.filter((x) => x.tipo === "tomada" && x.valida);
  const inv = linhas.length - ok.length;
  const saida = { arquivo: path.basename(arq), validas: ok.length, invalidas: inv, metricas: {} };
  for (const [nome, fn] of metricas) {
    const porSerie = {};
    for (const serie of ["AB", "AA"]) {
      const m = new Map();
      for (const t of ok.filter((x) => x.serie === serie)) {
        if (!m.has(t.bloco)) m.set(t.bloco, []);
        m.get(t.bloco).push(t);
      }
      const diffs = [], ruidos = [], asM = [], bsM = [];
      for (const [, arr] of [...m.entries()].sort((a, b) => a[0] - b[0])) {
        const as = arr.filter((x) => x.papel === "A").map(fn);
        const bs = arr.filter((x) => x.papel === "B").map(fn);
        if (as.length !== 2 || bs.length !== 2) continue;
        const ma = (as[0] + as[1]) / 2, mb = (bs[0] + bs[1]) / 2;
        asM.push(ma); bsM.push(mb);
        diffs.push(mb - ma);
        ruidos.push(Math.abs(as[0] - as[1]), Math.abs(bs[0] - bs[1]));
      }
      porSerie[serie] = diffs.length
        ? {
            blocos: diffs.length,
            aMed: +mediana(asM).toFixed(2),
            bMed: +mediana(bsM).toFixed(2),
            difMed: +mediana(diffs).toFixed(2),
            ganhoMed: +(-mediana(diffs)).toFixed(2),
            ruidoIntra: +mediana(ruidos).toFixed(2),
            minDif: +Math.min(...diffs).toFixed(2),
            maxDif: +Math.max(...diffs).toFixed(2),
            todosGanham: diffs.every((d) => d < 0),
          }
        : null;
    }
    saida.metricas[nome] = porSerie;
  }
  return saida;
}

const baterias = [
  [
    "medir-texturas-placa-cpu4x.jsonl",
    [
      ["segundaVez.acaoMs", (t) => t.res.segundaVez.acaoMs],
      ["segundaVez.criarDesenhoMs", (t) => t.res.segundaVez.criarDesenhoMs],
      ["trocaMesmoTema.acaoMs", (t) => t.res.trocaMesmoTema.acaoMs],
      ["trocaDoisTemas.acaoMs", (t) => t.res.trocaDoisTemas.acaoMs],
    ],
  ],
  [
    "medir-texturas-placa-cpu1x.jsonl",
    [
      ["segundaVez.acaoMs", (t) => t.res.segundaVez.acaoMs],
      ["segundaVez.criarDesenhoMs", (t) => t.res.segundaVez.criarDesenhoMs],
      ["trocaMesmoTema.acaoMs", (t) => t.res.trocaMesmoTema.acaoMs],
      ["trocaDoisTemas.acaoMs", (t) => t.res.trocaDoisTemas.acaoMs],
    ],
  ],
  [
    "medir-atlas-placa-cpu4x.jsonl",
    [
      ["desenharMedMs", (t) => t.res.desenharMedMs],
      ["desenharP95Ms", (t) => t.res.desenharP95Ms],
      ["rafMedMs", (t) => t.res.rafMedMs],
      ["rafP95Ms", (t) => t.res.rafP95Ms],
    ],
  ],
  [
    "medir-atlas-placa-cpu1x.jsonl",
    [
      ["desenharMedMs", (t) => t.res.desenharMedMs],
      ["desenharP95Ms", (t) => t.res.desenharP95Ms],
      ["rafMedMs", (t) => t.res.rafMedMs],
      ["rafP95Ms", (t) => t.res.rafP95Ms],
    ],
  ],
];

console.log("=== MEDIÇÕES ===");
for (const [arq, ms] of baterias) {
  const full = path.join(dir, arq);
  if (!existsSync(full)) continue;
  console.log(JSON.stringify(resumirJsonl(full, ms), null, 2));
}

console.log("\n=== PROVAS ===");
for (const f of readdirSync(dir).filter((x) => x.startsWith("prova-") && x.endsWith(".json")).sort()) {
  console.log(f, readFileSync(path.join(dir, f), "utf8").trim());
}
