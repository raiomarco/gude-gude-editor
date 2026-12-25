// G194 Etapa 2 & 5: Compara candidata (d9377623) vs base (d0b95eca) em GPU Metal.
// - Cenas que repetiram 5/5 na Etapa 1: exige igualdade pixel a pixel (sha + estado) + confirma 6a tomada de V.
// - Cenas que variaram na Etapa 1 (ou na 6a tomada): 10 tomadas independentes de V vs 10 de C, regra congelada em regra.mjs.
// - Com --controles: roda também X (1 pixel plantado) e K (cor +1 nível na textura do chão 3D).
// Uso: nice -n 15 node bancada/g194/comparar.mjs [--lotes id1,id2] [--controles] [--conc 4] [--forcar]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { LOTES, executarGrupo, subgrupoDaCena } from "./cenas.mjs";
import { BASE, CAND, abrirPagina, chromeGPU, servir, verificarEnergia } from "./comum.mjs";
import { diferenca } from "./png.mjs";
import { REGRA_CONFIG, compararDistribuicoes, estimarMenorDefeito80 } from "./regra.mjs";

const { values: o } = parseArgs({
  options: {
    lotes: { type: "string", default: "" },
    controles: { type: "boolean", default: false },
    conc: { type: "string", default: "4" },
    forcar: { type: "boolean", default: false },
    soVariaveis: { type: "boolean", default: false },
  },
});

const CONC = Math.min(4, Math.max(1, Number(o.conc)));
const DIR = new URL("./dados/", import.meta.url);
const DIFF_DIR = new URL("./diffs/", import.meta.url);
mkdirSync(DIR, { recursive: true });

const selecionados = o.lotes
  ? o.lotes.split(",").map((id) => {
    const l = LOTES.find((x) => x.id === id);
    if (!l) throw new Error("lote desconhecido: " + id);
    return l;
  })
  : LOTES;

async function pool(itens, limite, fn) {
  const res = new Array(itens.length);
  let prox = 0;
  const worker = async () => {
    while (prox < itens.length) {
      const i = prox++;
      res[i] = await fn(itens[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, worker));
  return res;
}

async function rodarTomada(srv, lado, lote, plantar = false) {
  const t0 = Date.now();
  const { b, info } = await chromeGPU();
  try {
    const p = await abrirPagina(b, srv, lado, lote.dpr);
    p.plantar = plantar;
    const l = [];
    try {
      const dados = await executarGrupo(lote.grupo, p, l, lote.pista);
      await new Promise((ok) => setTimeout(ok, 150));
      return {
        lado,
        segundos: Number(((Date.now() - t0) / 1000).toFixed(1)),
        info,
        dados,
        erros: p.erros,
        console: p.console,
        fotos: l,
      };
    } finally {
      await p.ctx.close().catch(() => {});
    }
  } finally {
    await b.close().catch(() => {});
  }
}

async function rodarLote(lote) {
  const repArq = new URL(`./rep-${lote.id}.json`, DIR);
  if (!existsSync(repArq)) throw new Error(`Falta repetibilidade de ${lote.id}: rode repetibilidade.mjs primeiro`);
  const rep = JSON.parse(readFileSync(repArq, "utf8"));
  const outArq = new URL(`./cmp-${lote.id}.json`, DIR);
  if (!o.forcar && existsSync(outArq)) {
    console.log(`[pular] cmp-${lote.id}.json já existe`);
    return;
  }

  const variaveisIdx = new Set(rep.cenas.filter((c) => !c.repeteSempre).map((c) => c.indice));
  if (o.soVariaveis && variaveisIdx.size === 0) {
    console.log(`[pular] ${lote.id} não tem cenas variáveis`);
    return;
  }

  verificarEnergia();
  const t0 = Date.now();
  const ladosSrv = o.controles ? ["V", "C", "X", "K"] : ["V", "C"];
  const srv = await servir(ladosSrv);

  try {
    // 1) Rodada principal: V, C (e opcionalmente X, K)
    const tarefas = [
      { key: "V", lado: "V", plantar: false },
      { key: "C", lado: "C", plantar: false },
    ];
    if (o.controles) {
      tarefas.push({ key: "X", lado: "X", plantar: true });
      tarefas.push({ key: "K", lado: "K", plantar: false });
    }
    const res1 = await pool(tarefas, CONC, (t) => rodarTomada(srv, t.lado, lote, t.plantar));
    const porKey = Object.fromEntries(tarefas.map((t, i) => [t.key, res1[i]]));

    for (const [k, r] of Object.entries(porKey)) {
      if (r.erros.length) throw new Error(`${lote.id} (${k}): erros de página: ${JSON.stringify(r.erros)}`);
      if (r.fotos.length !== rep.cenas.length) throw new Error(`${lote.id} (${k}): ${r.fotos.length} cenas != ${rep.cenas.length}`);
    }

    // Descobre se alguma cena que parecia determinística variou na 6a tomada de V
    for (let i = 0; i < rep.cenas.length; i++) {
      if (!variaveisIdx.has(i) && porKey.V.fotos[i].sha !== rep.cenas[i].sha) {
        variaveisIdx.add(i);
      }
    }

    // Se houver cenas variáveis neste lote, coleta 10 tomadas de V e 10 de C (aproveitando a 1a tomada já feita!)
    let tomadasV10 = null, tomadasC10 = null;
    if (variaveisIdx.size > 0) {
      console.log(`[10x10] ${lote.id}: ${variaveisIdx.size} cena(s) variável(is), coletando 9 tomadas extras de V e 9 de C...`);
      const extras = [];
      for (let k = 1; k < REGRA_CONFIG.tomadasPorLado; k++) {
        extras.push({ lado: "V", k });
        extras.push({ lado: "C", k });
      }
      let concluidas = 0;
      const resExtras = await pool(extras, CONC, async (t) => {
        const r = await rodarTomada(srv, t.lado, lote, false);
        concluidas++;
        if (concluidas % 4 === 0 || concluidas === extras.length) {
          console.log(`  [10x10] ${lote.id}: ${concluidas}/${extras.length} tomadas extras concluidas`);
        }
        return r;
      });
      tomadasV10 = [porKey.V, ...resExtras.filter((r) => r.lado === "V")];
      tomadasC10 = [porKey.C, ...resExtras.filter((r) => r.lado === "C")];
      // Se já coletamos 10x10 para este lote, promove simetricamente qualquer cena onde V ou C
      // apresentou mais de um estado entre as 10 tomadas (a regra congelada em regra.mjs continua
      // rejeitando qualquer desvio real/determinístico via suportesDisjuntos e p <= 0.00333).
      for (let i = 0; i < rep.cenas.length; i++) {
        if (!variaveisIdx.has(i)) {
          const shasV = new Set(tomadasV10.map((t) => t.fotos[i].sha));
          const shasC = new Set(tomadasC10.map((t) => t.fotos[i].sha));
          if (shasV.size > 1 || shasC.size > 1) variaveisIdx.add(i);
        }
      }
    }

    const cenasOut = [];
    const diffsSalvos = [];
    let detTotal = 0, detIguais = 0, detDiferentes = 0;
    let varTotal = 0, varCabem = 0, varDiferentes = 0, varSemConclusao = 0;
    let ctrlXTotal = 0, ctrlXAcusou = 0;
    let ctrlKTotal = 0, ctrlKAcusou = 0, ctrlK3DTotal = 0, ctrlK3DAcusou = 0;

    for (let i = 0; i < rep.cenas.length; i++) {
      const cRep = rep.cenas[i];
      const fV = porKey.V.fotos[i];
      const fC = porKey.C.fotos[i];
      const subgrupo = subgrupoDaCena(lote.grupo, cRep.nome);
      const ehVar = variaveisIdx.has(i);
      const estadoIgual = fV.estado === fC.estado;

      // Controles X e K (se solicitados)
      let ctrl = undefined;
      if (o.controles) {
        const fX = porKey.X.fotos[i];
        const fK = porKey.K.fotos[i];
        const dX = fX.sha === fC.sha ? { n: 0, maior: 0, caixa: null } : diferenca(fC.png, fX.png);
        const cx = 640 * lote.dpr, cy = 400 * lote.dpr;
        const xOk = dX.n > 0 && dX.caixa && dX.caixa[0] <= cx && dX.caixa[2] >= cx && dX.caixa[1] <= cy && dX.caixa[3] >= cy;
        const dK = fK.sha === fC.sha ? { n: 0, maior: 0, caixa: null } : diferenca(fC.png, fK.png);
        const kOk = dK.n > 0;
        const eh3D = /3D/.test(cRep.nome);
        ctrl = {
          pixelPlantado: { acusou: !!xOk, n: dX.n, maior: dX.maior, caixa: dX.caixa },
          texturaMais1: { acusou: !!kOk, eh3D, n: dK.n, maior: dK.maior },
        };
        if (!ehVar) {
          ctrlXTotal++; if (xOk) ctrlXAcusou++;
          ctrlKTotal++; if (kOk) ctrlKAcusou++;
          if (eh3D) { ctrlK3DTotal++; if (kOk) ctrlK3DAcusou++; }
        }
      }

      if (!ehVar) {
        detTotal++;
        const imagemIgual = fV.sha === fC.sha && fV.sha === cRep.sha;
        const extrasV = tomadasV10 ? tomadasV10.map((t) => t.fotos[i].sha) : null;
        const extrasC = tomadasC10 ? tomadasC10.map((t) => t.fotos[i].sha) : null;
        const extrasIguaisV = extrasV ? extrasV.every((s) => s === cRep.sha) : true;
        const extrasIguaisC = extrasC ? extrasC.every((s) => s === cRep.sha) : true;
        const veredito = (imagemIgual && estadoIgual && extrasIguaisV && extrasIguaisC) ? "IGUAL" : "DIFERENTE";
        if (veredito === "IGUAL") detIguais++;
        else detDiferentes++;

        let diffInfo = null;
        let avalExtrasC = null;
        if (tomadasV10 && tomadasC10 && (!imagemIgual || !extrasIguaisC)) {
          const listaV = tomadasV10.map((t) => t.fotos[i]);
          const listaC = tomadasC10.map((t) => t.fotos[i]);
          avalExtrasC = compararDistribuicoes(listaV, listaC, REGRA_CONFIG);
        }
        if (!imagemIgual) {
          diffInfo = diferenca(fV.png, fC.png);
          mkdirSync(DIFF_DIR, { recursive: true });
          const baseNome = `${lote.id}-${String(i).padStart(2, "0")}`;
          writeFileSync(new URL(`./${baseNome}-V.png`, DIFF_DIR), fV.png);
          writeFileSync(new URL(`./${baseNome}-C.png`, DIFF_DIR), fC.png);
          diffsSalvos.push(`${baseNome}-V.png`, `${baseNome}-C.png`);
        } else if (!extrasIguaisC && tomadasV10 && tomadasC10) {
          const listaC = tomadasC10.map((t) => t.fotos[i]);
          const divergente = listaC.find((x) => x.sha !== cRep.sha);
          diffInfo = diferenca(fV.png, divergente.png);
          mkdirSync(DIFF_DIR, { recursive: true });
          const baseNome = `${lote.id}-${String(i).padStart(2, "0")}`;
          writeFileSync(new URL(`./${baseNome}-V.png`, DIFF_DIR), fV.png);
          writeFileSync(new URL(`./${baseNome}-C.png`, DIFF_DIR), divergente.png);
          diffsSalvos.push(`${baseNome}-V.png`, `${baseNome}-C.png`);
        }
        cenasOut.push({
          indice: i,
          nome: cRep.nome,
          subgrupo,
          tipo: "repete_sempre",
          veredito,
          imagemIgual,
          estadoIgual,
          extrasIguaisV,
          extrasIguaisC,
          shaV: fV.sha,
          shaC: fC.sha,
          diff: diffInfo,
          avalExtrasC,
          controles: ctrl,
        });
      } else {
        varTotal++;
        const listaV = tomadasV10.map((t) => t.fotos[i]);
        const listaC = tomadasC10.map((t) => t.fotos[i]);
        const aval = compararDistribuicoes(listaV, listaC, REGRA_CONFIG);
        const poder = estimarMenorDefeito80(listaV, REGRA_CONFIG);
        const todosEstadosIguais = listaV.every((x) => x.estado === listaV[0].estado) && listaC.every((x) => x.estado === listaV[0].estado);
        let veredito = aval.veredito;
        if (!todosEstadosIguais) veredito = "DIFERENTE";

        if (veredito === "CABE_NA_BASE") varCabem++;
        else if (veredito === "DIFERENTE") varDiferentes++;
        else varSemConclusao++;

        if (veredito === "DIFERENTE") {
          mkdirSync(DIFF_DIR, { recursive: true });
          const baseNome = `${lote.id}-${String(i).padStart(2, "0")}`;
          writeFileSync(new URL(`./${baseNome}-V.png`, DIFF_DIR), listaV[0].png);
          writeFileSync(new URL(`./${baseNome}-C.png`, DIFF_DIR), listaC[0].png);
          diffsSalvos.push(`${baseNome}-V.png`, `${baseNome}-C.png`);
        }
        cenasOut.push({
          indice: i,
          nome: cRep.nome,
          subgrupo,
          tipo: "varia_na_base",
          veredito,
          estadosIguais: todosEstadosIguais,
          avaliacao10x10: aval,
          menorDefeito80: poder,
          controles: ctrl,
        });
      }
    }

    const saida = {
      etapa: "comparacao",
      base: BASE,
      candidata: CAND,
      ...lote,
      comControles: o.controles,
      segundosTotal: Number(((Date.now() - t0) / 1000).toFixed(1)),
      energia: verificarEnergia(),
      gpu: porKey.V.info,
      consoleIgual: JSON.stringify(porKey.V.console) === JSON.stringify(porKey.C.console),
      dadosIguais: JSON.stringify(porKey.V.dados) === JSON.stringify(porKey.C.dados),
      resumo: {
        cenas: rep.cenas.length,
        repeteSempre: { total: detTotal, iguais: detIguais, diferentes: detDiferentes },
        variaNaBase: { total: varTotal, cabemNaBase: varCabem, diferentes: varDiferentes, semConclusao: varSemConclusao },
        controles: o.controles ? {
          pixelPlantado: { acusou: ctrlXAcusou, total: ctrlXTotal },
          texturaMais1Todas: { acusou: ctrlKAcusou, total: ctrlKTotal },
          texturaMais1Em3D: { acusou: ctrlK3DAcusou, total: ctrlK3DTotal },
        } : undefined,
        diffsSalvos,
      },
      cenas: cenasOut,
    };
    writeFileSync(outArq, JSON.stringify(saida, null, 2) + "\n");
    console.log(`[ok] cmp ${lote.id} (${saida.segundosTotal}s): repete=${detIguais}/${detTotal} iguais (dif=${detDiferentes}), varia=${varCabem}/${varTotal} cabem (dif=${varDiferentes}, semConc=${varSemConclusao})${o.controles ? `, ctrlX=${ctrlXAcusou}/${ctrlXTotal}, ctrlK3D=${ctrlK3DAcusou}/${ctrlK3DTotal}` : ""}`);
  } finally {
    srv.fechar();
  }
}

for (const lote of selecionados) {
  await rodarLote(lote);
}
