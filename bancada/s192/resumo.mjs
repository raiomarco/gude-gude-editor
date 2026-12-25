// S192: consolida todos os resultados de bancada/s192/dados/ e imprime tabelas prontas para o relatório/README.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const DADOS = join(DIR, "dados");

const lerJson = (nome) => {
  const p = join(DADOS, nome);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
};

const p1Arqs = existsSync(DADOS)
  ? readdirSync(DADOS).filter((f) => /^p1-s\d+.*\.json$/.test(f)).sort()
  : [];
const p1Sessoes = p1Arqs.map((f) => lerJson(f));
const rep37 = lerJson("p1-rep37-resumo.json");
const k1 = lerJson("p1-controle-K1.json");
const k2 = lerJson("p2-controle-K2.json");
const p2V = lerJson("p2-memoria-V.json");
const p2C = lerJson("p2-memoria-C.json");
const p2V120 = lerJson("p2-120-V.json");
const p2C120 = lerJson("p2-120-C.json");
const p3AV = lerJson("p3-pressao3d-V.json");
const p3AC = lerJson("p3-pressao3d-C.json");
const p3B = lerJson("p3-contextlost-det.json");

const compactar120 = (d) => d ? {
  ciclos: d.ciclos,
  semErros: d.semErros,
  segundos: d.segundos,
  porPista: d.porPista,
  snapshots: d.amostras.filter((a) => a.snapshot).map((a) => ({
    ciclo: a.ciclo,
    pistaUltima: a.pistaUltima,
    heapUsedMB: a.heapUsedMB,
    totalSelfMB: a.snapshot.totalSelfMB,
    totalNodes: a.snapshot.totalNodes,
    topConstrutores: a.snapshot.topConstrutores.slice(0, 6),
  })),
} : null;

const resumo = {
  geradoEm: new Date().toISOString(),
  prova1: {
    sessoes: p1Sessoes.length,
    passaram: p1Sessoes.filter((s) => s.passou).length,
    falharam: p1Sessoes.filter((s) => !s.passou).map((s) => ({
      idSessao: s.idSessao,
      semente: s.semente,
      pistaInicial: s.pistaInicial,
      primeiroPasso: s.divergencias?.[0]?.passo,
      tipo: s.divergencias?.[0]?.tipo,
      diff: s.divergencias?.[0]?.diff,
    })),
    acoesTotais: p1Sessoes.reduce((a, s) => a + (s.acoesRodadas || 0), 0),
    estadosIguais: p1Sessoes.reduce((a, s) => a + (s.estadosIguais || 0), 0),
    estadosTotal: p1Sessoes.reduce((a, s) => a + (s.estadosTotal || 0), 0),
    imagensIguais: p1Sessoes.reduce((a, s) => a + (s.imagensIguais || 0), 0),
    imagensTotal: p1Sessoes.reduce((a, s) => a + (s.imagensTotal || 0), 0),
    divergenciasFisica: p1Sessoes.reduce((a, s) => a + (s.divergenciasFisica || 0), 0),
    pistasCobertas: [...new Set(p1Sessoes.map((s) => s.pistaInicial))],
    acoesPorTipo: p1Sessoes.reduce((acc, s) => {
      for (const [k, v] of Object.entries(s.contagens || {})) acc[k] = (acc[k] || 0) + v;
      return acc;
    }, {}),
  },
  repeticoes37px: rep37 ? rep37.grupos : null,
  controles: { K1: k1, K2: k2 },
  prova2: {
    V60: p2V ? { ciclos: p2V.ciclos, semErros: p2V.semErros, resumoSegundaMetade: p2V.resumoSegundaMetade, ultimoCiclo: p2V.amostras.at(-1) } : null,
    C60: p2C ? { ciclos: p2C.ciclos, semErros: p2C.semErros, resumoSegundaMetade: p2C.resumoSegundaMetade, ultimoCiclo: p2C.amostras.at(-1) } : null,
    V120: compactar120(p2V120),
    C120: compactar120(p2C120),
  },
  prova3: {
    pressaoV: p3AV ? { entradas: p3AV.entradas, semErros: p3AV.semErros, eventosContexto: p3AV.eventosContexto, inicio: p3AV.amostras[0], fim: p3AV.amostras.at(-1) } : null,
    pressaoC: p3AC ? { entradas: p3AC.entradas, semErros: p3AC.semErros, eventosContexto: p3AC.eventosContexto, inicio: p3AC.amostras[0], fim: p3AC.amostras.at(-1) } : null,
    contextLostDet: p3B ? { passou: p3B.passou, fisicaIgual: p3B.fisicaIgual, todasImagensIguais: p3B.todasImagensIguais, semErros: p3B.semErros, etapas: p3B.etapas } : null,
  },
};

writeFileSync(join(DADOS, "resumo.json"), JSON.stringify(resumo, null, 2));

console.log("=== PROVA 1 ===");
console.log(JSON.stringify(resumo.prova1, null, 2));
if (rep37) {
  console.log("\n=== REPETIÇÕES 37px (VV vs VC) ===");
  for (const g of Object.values(rep37.grupos)) {
    console.log(`${g.sessao} ${g.modo}: total=${g.total} | iguais=${g.passaram} | dif37px=${g.dif37Maior1} | difEst=${g.difEstado} | difFis=${g.difFisica} | erros=${g.erros}`);
  }
}
console.log("\n=== CONTROLES ===");
console.log("K1:", k1 ? JSON.stringify(k1) : "pendente");
console.log("K2:", k2 ? JSON.stringify({ acusou: k2.acusou, cresceuCanvases: k2.cresceuCanvases, cresceuMB: k2.cresceuMB }) : "pendente");

const imprimirTabela = (titulo, dV, dC) => {
  if (!dV || !dC) return;
  console.log(`\n=== ${titulo} ===`);
  console.log("| Ciclo | V Heap (MB) | C Heap (MB) | V Canvases (MB) | C Canvases (MB) | V Ouv | C Ouv | V DOM | C DOM |");
  console.log("|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
  for (let i = 0; i < Math.min(dV.amostras.length, dC.amostras.length); i++) {
    const v = dV.amostras[i], c = dC.amostras[i];
    console.log(`| ${v.ciclo} | ${v.heapUsedMB} | ${c.heapUsedMB} | ${v.canvasesVivos} (${v.canvasMB}) | ${c.canvasesVivos} (${c.canvasMB}) | ${v.ouvintesCDP} | ${c.ouvintesCDP} | ${v.domNodesCDP} | ${c.domNodesCDP} |`);
  }
};
imprimirTabela("PROVA 2 (60 ciclos)", p2V, p2C);
imprimirTabela("PROVA 2 (120 ciclos)", p2V120, p2C120);

if (p3AV || p3AC || p3B) {
  console.log("\n=== PROVA 3 ===");
  console.log(JSON.stringify(resumo.prova3, null, 2));
}
