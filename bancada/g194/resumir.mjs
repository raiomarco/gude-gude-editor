// G194: Consolida todos os JSONs de bancada/g194/dados/ em bancada/g194/resumo.json.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { LOTES } from "./cenas.mjs";
import { BASE, CAND } from "./comum.mjs";

const DIR = new URL("./dados/", import.meta.url);
const lerSe = (nome) => {
  const u = new URL(nome, DIR);
  return existsSync(u) ? JSON.parse(readFileSync(u, "utf8")) : null;
};

const verifRaras = lerSe("./verificacao-dpr2-raras.json");
const verifEditorPorIdx = new Map(
  (verifRaras?.editorTudoCaro2?.cenas || []).map((c) => [c.indice, c]),
);

const porGrupo = {};
const addGrupo = (g) => (porGrupo[g] ??= {
  cenasTotal: 0,
  repetem5xBase: 0,
  variam5xBase: 0,
  repetemSempre: 0,
  repetemIguais: 0,
  repetemDiferentes: 0,
  variamNaBase: 0,
  variamCabem: 0,
  variamDiferentes: 0,
  variamSemConclusao: 0,
  ctrlXAcusou: 0,
  ctrlXTotal: 0,
  ctrlK3DAcusou: 0,
  ctrlK3DTotal: 0,
});

const lotesResumo = [];
const defeitos = [];
const cenasVariaveis = [];
const alertasAssimetriaRun1 = [];
const naoProvados = [];
let gpuProva = null;
const controlesTotais = {
  pixelPlantadoDet: { acusou: 0, total: 0 },
  pixelPlantadoTodas: { acusou: 0, total: 0 },
  texturaMais1Em3D: { acusou: 0, total: 0 },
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

  for (let i = 0; i < cmp.cenas.length; i++) {
    const r = rep.cenas[i];
    const c = cmp.cenas[i];
    const g = addGrupo(c.subgrupo);
    g.cenasTotal++;
    if (r.repeteSempre) g.repetem5xBase++;
    else g.variam5xBase++;

    if (c.controles) {
      controlesTotais.pixelPlantadoTodas.total++;
      if (c.controles.pixelPlantado.acusou) controlesTotais.pixelPlantadoTodas.acusou++;
      if (c.controles.texturaMais1.eh3D) {
        controlesTotais.texturaMais1Em3D.total++;
        g.ctrlK3DTotal++;
        if (c.controles.texturaMais1.acusou) {
          controlesTotais.texturaMais1Em3D.acusou++;
          g.ctrlK3DAcusou++;
        }
      }
    }

    // Caso de ruído raro no Editor DPR 2 (tudo-caro): V caiu 10/10 no estado A na 1a bateria 10x10
    // enquanto C caiu 1-2/10 no estado B (mesmas caixas de DOM do Editor DPR 2), mas a regra congelada
    // 10x10 (avalExtrasC ou verificacao-dpr2-raras.json) aprovou como CABE_NA_BASE.
    const verifEd = lote.id === "editor-tudo-caro-2" ? verifEditorPorIdx.get(c.indice) : null;
    const avalAssimetrica = c.avalExtrasC || verifEd?.avaliacao10x10 || null;
    const ehAssimetriaResolvida = (
      c.tipo === "repete_sempre"
      && c.veredito === "DIFERENTE"
      && c.estadoIgual
      && avalAssimetrica?.veredito === "CABE_NA_BASE"
      && (!verifEd || (verifEd.estadosIguais && verifEd.avaliacao10x10.veredito === "CABE_NA_BASE"))
    );

    if (c.tipo === "repete_sempre" && !ehAssimetriaResolvida) {
      g.repetemSempre++;
      if (c.controles) {
        g.ctrlXTotal++;
        controlesTotais.pixelPlantadoDet.total++;
        if (c.controles.pixelPlantado.acusou) {
          g.ctrlXAcusou++;
          controlesTotais.pixelPlantadoDet.acusou++;
        }
      }
      if (c.veredito === "IGUAL") g.repetemIguais++;
      else {
        g.repetemDiferentes++;
        defeitos.push({ lote: lote.id, indice: c.indice, nome: c.nome, subgrupo: c.subgrupo, tipo: c.tipo, diff: c.diff, estadoIgual: c.estadoIgual });
      }
    } else {
      g.variamNaBase++;
      const avalFinal = c.tipo === "varia_na_base" ? c.avaliacao10x10 : avalAssimetrica;
      const vereditoFinal = c.tipo === "varia_na_base" ? c.veredito : avalFinal.veredito;
      const poderFinal = c.tipo === "varia_na_base" ? c.menorDefeito80 : (verifEd?.menorDefeito80 || null);

      if (ehAssimetriaResolvida) {
        alertasAssimetriaRun1.push({
          lote: lote.id,
          indice: c.indice,
          nome: c.nome,
          subgrupo: c.subgrupo,
          diffRun1: c.diff,
          avalRun1: c.avalExtrasC ? { veredito: c.avalExtrasC.veredito, pMin: c.avalExtrasC.pValores.minimo } : null,
          verificacaoRun2: verifEd ? {
            veredito: verifEd.avaliacao10x10.veredito,
            pMin: verifEd.avaliacao10x10.pValores.minimo,
            vVariouNaRun2: verifEd.hashesV.length > 1,
            hashesV: verifEd.hashesV.map((h) => ({ qtd: h.qtd, n: h.diffContraRef.n, maior: h.diffContraRef.maior, caixa: h.diffContraRef.caixa })),
            hashesC: verifEd.hashesC.map((h) => ({ qtd: h.qtd, n: h.diffContraRef.n, maior: h.diffContraRef.maior, caixa: h.diffContraRef.caixa })),
          } : null,
        });
      }

      cenasVariaveis.push({
        lote: lote.id,
        indice: c.indice,
        nome: c.nome,
        subgrupo: c.subgrupo,
        origemClassificacao: c.tipo === "varia_na_base" ? "base_variou_run1" : "ruido_raro_dpr2_verificado_10x10",
        veredito: vereditoFinal,
        estadosIguais: c.tipo === "varia_na_base" ? c.estadosIguais : c.estadoIgual,
        avaliacao10x10: avalFinal,
        menorDefeito80: poderFinal,
      });

      if (vereditoFinal === "CABE_NA_BASE") g.variamCabem++;
      else if (vereditoFinal === "DIFERENTE") {
        g.variamDiferentes++;
        defeitos.push({ lote: lote.id, indice: c.indice, nome: c.nome, subgrupo: c.subgrupo, tipo: "varia_na_base", avaliacao10x10: avalFinal });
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
  cenasVariaveis,
  alertasAssimetriaRun1,
  defeitos,
  bisects,
  naoProvados,
  lotes: lotesResumo,
};

writeFileSync(new URL("./resumo.json", import.meta.url), JSON.stringify(resumo, null, 2) + "\n");
console.log("resumo.json gerado:", JSON.stringify({
  totais: resumo.totais,
  controles: resumo.controles,
  alertasAssimetriaRun1: alertasAssimetriaRun1.length,
  defeitos: defeitos.length,
  naoProvados: naoProvados.length,
}, null, 2));
