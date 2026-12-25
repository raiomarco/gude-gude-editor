// S192 - Parte 2: repetições controladas de s01 (até p600) e s15 (até p400)
// em v2.97 x v2.97 (VV) e v2.97 x candidata (VC), usando exatamente o mesmo rodarSessao.
// Uso:
//   node bancada/s192/repetir-37px.mjs --sessao s01 --modo VV --inicio 1 --fim 10 --paralelo 3
//   node bancada/s192/repetir-37px.mjs --resumo
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { BASE, CAND, baixarPrioridade, exigirSemJogo, garantirPasta, lancarChrome } from "./comum.mjs";
import { rodarSessao } from "./prova1-sessoes.mjs";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const DADOS = join(DIR, "dados");

const ALVOS = {
  s01: { arquivo: "p1-s01-cima1-101.json", passos: 600, passoAlvo: 600 },
  s15: { arquivo: "p1-s15-vazia-503.json", passos: 400, passoAlvo: 400 },
};

function carregarPlano(sessao) {
  const cfg = ALVOS[sessao];
  if (!cfg) throw new Error(`sessão desconhecida: ${sessao}`);
  const orig = JSON.parse(readFileSync(join(DADOS, cfg.arquivo), "utf8"));
  return {
    cfg,
    plano: {
      ...orig.plano,
      acoes: orig.plano.acoes.slice(0, cfg.passos),
    },
  };
}

function resumirTudo() {
  const arqs = readdirSync(DADOS).filter((n) => /^p1-rep37-(s01|s15)-(VV|VC)-r\d+\.json$/.test(n)).sort();
  const grupos = {};
  for (const n of arqs) {
    const d = JSON.parse(readFileSync(join(DADOS, n), "utf8"));
    const k = `${d.sessao}-${d.modo}`;
    if (!grupos[k]) grupos[k] = { sessao: d.sessao, modo: d.modo, total: 0, passaram: 0, difImagem: 0, dif37Maior1: 0, difEstado: 0, difFisica: 0, erros: 0, detalhesDif: [] };
    const g = grupos[k];
    g.total++;
    if (d.passou) g.passaram++;
    for (const dv of d.divergencias || []) {
      if (dv.tipo === "imagem") {
        g.difImagem++;
        if (dv.diff?.n === 37 && dv.diff?.maior === 1) g.dif37Maior1++;
        g.detalhesDif.push({ rep: d.rep, passo: dv.passo, diff: dv.diff, shaV: dv.shaV, shaC: dv.shaC });
      } else if (dv.tipo === "estado") g.difEstado++;
      else if (dv.tipo === "fisica" || dv.tipo === "fisica-checkpoint") g.difFisica++;
      else if (dv.tipo === "erros-finais") g.erros++;
    }
  }
  const out = { geradoEm: new Date().toISOString(), grupos };
  writeFileSync(join(DADOS, "p1-rep37-resumo.json"), JSON.stringify(out, null, 2));
  console.log("=== RESUMO REPETIÇÕES 37px ===");
  for (const g of Object.values(grupos)) {
    console.log(`${g.sessao} ${g.modo}: total=${g.total} | iguais=${g.passaram} | difImg=${g.difImagem} (37px/maior=1: ${g.dif37Maior1}) | difEst=${g.difEstado} | difFis=${g.difFisica} | erros=${g.erros}`);
    if (g.detalhesDif.length) {
      for (const dt of g.detalhesDif) console.log(`   rep ${dt.rep} p${dt.passo}: n=${dt.diff?.n} maior=${dt.diff?.maior} caixa=${JSON.stringify(dt.diff?.caixa)}`);
    }
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  baixarPrioridade();
  const { values: o } = parseArgs({
    options: {
      sessao: { type: "string", default: "s01" },
      modo: { type: "string", default: "VV" }, // VV ou VC
      inicio: { type: "string", default: "1" },
      fim: { type: "string", default: "10" },
      paralelo: { type: "string", default: "3" },
      forcado: { type: "boolean", default: false },
      resumo: { type: "boolean", default: false },
    },
  });
  garantirPasta(DADOS);

  if (o.resumo) {
    resumirTudo();
    process.exit(0);
  }

  const { plano } = carregarPlano(o.sessao);
  const refV = BASE;
  const refC = o.modo === "VV" ? BASE : CAND;
  const ini = +o.inicio, fim = +o.fim;
  const par = Math.max(1, Math.min(3, +o.paralelo || 1));

  const pendentes = [];
  for (let r = ini; r <= fim; r++) {
    const tag = `r${String(r).padStart(2, "0")}`;
    const arq = join(DADOS, `p1-rep37-${o.sessao}-${o.modo}-${tag}.json`);
    if (!o.forcado && existsSync(arq)) {
      const prev = JSON.parse(readFileSync(arq, "utf8"));
      console.log(`[REP37] PULOU ${o.sessao} ${o.modo} ${tag} (passou=${prev.passou}, img=${prev.imagensIguais}/${prev.imagensTotal})`);
    } else {
      pendentes.push({ r, tag, arq });
    }
  }

  if (pendentes.length) {
    const { b, info } = await lancarChrome({ rendererLimit: Math.min(4, par * 2) });
    try {
      for (let i = 0; i < pendentes.length; i += par) {
        exigirSemJogo();
        const lote = pendentes.slice(i, i + par);
        await Promise.all(lote.map(async ({ r, tag, arq }) => {
          const idSessao = `rep37-${o.sessao}-${o.modo}-${tag}`;
          const res = await rodarSessao({
            idSessao,
            plano,
            refV,
            refC,
            intervaloEstado: 50,
            intervaloImagem: 200,
            pararNaPrimeira: false,
            salvarPngPasta: null,
            browser: b,
          });
          const salvo = {
            sessao: o.sessao,
            modo: o.modo,
            rep: r,
            refV,
            refC,
            info,
            acoesRodadas: res.acoesRodadas,
            segundos: res.segundos,
            estadosIguais: res.estadosIguais,
            estadosTotal: res.estadosTotal,
            imagensIguais: res.imagensIguais,
            imagensTotal: res.imagensTotal,
            divergenciasFisica: res.divergenciasFisica,
            passou: res.passou,
            divergencias: res.divergencias.map((d) => d.tipo === "imagem" ? d : { tipo: d.tipo, passo: d.passo, difCampos: d.difCampos }),
          };
          writeFileSync(arq, JSON.stringify(salvo, null, 2));
          const difs = salvo.divergencias.filter((d) => d.tipo === "imagem").map((d) => `p${d.passo}:n=${d.diff?.n}/m=${d.diff?.maior}@${JSON.stringify(d.diff?.caixa)}`).join(", ");
          console.log(`[REP37] ${o.sessao} ${o.modo} ${tag} | ${res.segundos}s | est=${res.estadosIguais}/${res.estadosTotal} | img=${res.imagensIguais}/${res.imagensTotal} | ${res.passou ? "IGUAL" : "DIF: " + difs}`);
        }));
      }
    } finally {
      await b.close();
    }
  }
  resumirTudo();
}
