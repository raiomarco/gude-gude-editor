// G194: Consolida todos os JSONs de bancada/g194/dados/ em bancada/g194/resumo.json.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { LOTES } from "./cenas.mjs";
import { BASE, CAND } from "./comum.mjs";

const DIR = new URL("./dados/", import.meta.url);
const lerSe = (nome) => {
  const u = new URL(nome, DIR);
  return existsSync(u) ? JSON.parse(readFileSync(u, "utf8")) : null;
};

const porGrupo = {};
const addGrupo = (g) => (porGrupo[g] ??= {
  cenasTotal: 0,
  repetemSempre: 0,
  repetemIguais: 0,
  repetemDiferentes: 0,
  variamNaBase: 0,
  variamCabem: 0,
  variamDiferentes: 0,
  variamSemConclusao: 0,
});

const lotesResumo = [];
const defeitos = [];
const naoProvados = [];
let gpuProva = null;
const controlesTotais = {
  pixelPlantado: { acusou: 0, total: 0 },
  texturaMais1Em3D: { acusou: 0, total: 0 },
  texturaMais1Todas: { acusou: 0, total: 0 },
};

for (const lote of LOTES) {
  const rep = lerSe(`./rep-${lote.id}.json`);
  const cmp = lerSe(`./cmp-${lote.id}.json`);
  if (!gpuProva) gpuProva = cmp?.gpu || rep?.gpu || null;
  if (!rep || !cmp) {
    naoProvados.push({ lote: lote.id, grupo: lote.grupo, pista: lote.pista, dpr: lote.dpr, temRep: !!rep, temCmp: !!cmp });
    continue;
  }
  lotesResumo.push({
    id: lote.id,
    grupo: lote.grupo,
    pista: lote.pista,
    dpr: lote.dpr,
    segundosRep: rep.segundosTotal,
    segundosCmp: cmp.segundosTotal,
    consoleIgual: cmp.consoleIgual,
    dadosIguais: cmp.dadosIguais,
    resumoRep: rep.resumo,
    resumoCmp: cmp.resumo,
  });

  if (cmp.resumo.controles) {
    controlesTotais.pixelPlantado.acusou += cmp.resumo.controles.pixelPlantado.acusou;
    controlesTotais.pixelPlantado.total += cmp.resumo.controles.pixelPlantado.total;
    controlesTotais.texturaMais1Em3D.acusou += cmp.resumo.controles.texturaMais1Em3D.acusou;
    controlesTotais.texturaMais1Em3D.total += cmp.resumo.controles.texturaMais1Em3D.total;
    controlesTotais.texturaMais1Todas.acusou += cmp.resumo.controles.texturaMais1Todas.acusou;
    controlesTotais.texturaMais1Todas.total += cmp.resumo.controles.texturaMais1Todas.total;
  }

  for (const c of cmp.cenas) {
    const g = addGrupo(c.subgrupo);
    g.cenasTotal++;
    if (c.tipo === "repete_sempre") {
      g.repetemSempre++;
      if (c.veredito === "IGUAL") g.repetemIguais++;
      else {
        g.repetemDiferentes++;
        defeitos.push({ lote: lote.id, indice: c.indice, nome: c.nome, subgrupo: c.subgrupo, tipo: c.tipo, diff: c.diff, estadoIgual: c.estadoIgual });
      }
    } else {
      g.variamNaBase++;
      if (c.veredito === "CABE_NA_BASE") g.variamCabem++;
      else if (c.veredito === "DIFERENTE") {
        g.variamDiferentes++;
        defeitos.push({ lote: lote.id, indice: c.indice, nome: c.nome, subgrupo: c.subgrupo, tipo: c.tipo, avaliacao10x10: c.avaliacao10x10 });
      } else {
        g.variamSemConclusao++;
      }
    }
  }
}

const bisects = readdirSync(DIR)
  .filter((n) => n.startsWith("bisect-") && n.endsWith(".json"))
  .map((n) => lerSe(`./${n}`));

const calibracao = lerSe("./calibracao-regra.json");

const resumo = {
  geradoEm: new Date().toISOString(),
  base: BASE,
  candidata: CAND,
  gpu: gpuProva,
  porGrupo,
  totais: Object.values(porGrupo).reduce((acc, g) => {
    for (const k of Object.keys(g)) acc[k] = (acc[k] || 0) + g[k];
    return acc;
  }, {}),
  controles: controlesTotais,
  calibracaoRegraItem2: calibracao,
  defeitos,
  bisects,
  naoProvados,
  lotes: lotesResumo,
};

writeFileSync(new URL("./resumo.json", import.meta.url), JSON.stringify(resumo, null, 2) + "\n");
console.log("resumo.json gerado:", JSON.stringify({ totais: resumo.totais, controles: resumo.controles, defeitos: defeitos.length, naoProvados: naoProvados.length }));
