// G194 Etapa 1: v2.97 (d0b95eca) contra ela mesma, 5 vezes independentes por cena, em GPU Metal.
// Uso: nice -n 15 node bancada/g194/repetibilidade.mjs [--lotes id1,id2] [--tomadas 5] [--conc 4] [--forcar]
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { LOTES, executarGrupo, subgrupoDaCena } from "./cenas.mjs";
import { BASE, abrirPagina, chromeGPU, servir, verificarEnergia } from "./comum.mjs";
import { diferencaPixels, pixels } from "./png.mjs";

const { values: o } = parseArgs({
  options: {
    lotes: { type: "string", default: "" },
    tomadas: { type: "string", default: "5" },
    conc: { type: "string", default: "4" },
    forcar: { type: "boolean", default: false },
  },
});

const TOMADAS = Math.max(2, Number(o.tomadas));
const CONC = Math.min(4, Math.max(1, Number(o.conc)));
const DIR = new URL("./dados/", import.meta.url);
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

async function rodarLote(lote) {
  const arq = new URL(`./rep-${lote.id}.json`, DIR);
  if (!o.forcar && existsSync(arq)) {
    console.log(`[pular] ${lote.id} já existe`);
    return;
  }
  verificarEnergia();
  const t0 = Date.now();
  const srv = await servir(["V"]);
  try {
    const tomadas = await pool(Array.from({ length: TOMADAS }, (_, i) => i), CONC, async (idx) => {
      const tTomada = Date.now();
      const { b, info } = await chromeGPU();
      try {
        const p = await abrirPagina(b, srv, "V", lote.dpr);
        const l = [];
        try {
          const dados = await executarGrupo(lote.grupo, p, l, lote.pista);
          await new Promise((ok) => setTimeout(ok, 150));
          return {
            idx,
            segundos: Number(((Date.now() - tTomada) / 1000).toFixed(1)),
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
    });

    const nCenas = tomadas[0].fotos.length;
    for (const t of tomadas) {
      if (t.fotos.length !== nCenas) {
        throw new Error(`${lote.id}: tomada ${t.idx} teve ${t.fotos.length} cenas (esperado ${nCenas})`);
      }
      if (t.erros.length) {
        throw new Error(`${lote.id}: tomada ${t.idx} teve erros de página: ${JSON.stringify(t.erros)}`);
      }
    }

    const cenas = [];
    let nRepetem = 0, nVariam = 0, nEstadoDif = 0;
    for (let i = 0; i < nCenas; i++) {
      const nome = tomadas[0].fotos[i].nome;
      const subgrupo = subgrupoDaCena(lote.grupo, nome);
      const shas = tomadas.map((t) => t.fotos[i].sha);
      const estados = tomadas.map((t) => t.fotos[i].estado);
      const contagemShas = {};
      for (const s of shas) contagemShas[s] = (contagemShas[s] || 0) + 1;
      const shasUnicos = Object.keys(contagemShas);
      const estadoUnico = new Set(estados).size === 1;
      if (!estadoUnico) nEstadoDif++;

      if (shasUnicos.length === 1) {
        nRepetem++;
        cenas.push({
          indice: i,
          nome,
          subgrupo,
          repeteSempre: true,
          estadoUnico,
          sha: shasUnicos[0],
          shasDistintos: 1,
          contagemShas,
        });
      } else {
        nVariam++;
        // Decodifica apenas 1 PNG por SHA distinto
        const decod = new Map();
        for (const t of tomadas) {
          const f = t.fotos[i];
          if (!decod.has(f.sha)) decod.set(f.sha, pixels(f.png));
        }
        const pares = [];
        let x1 = 1e9, y1 = 1e9, x2 = -1, y2 = -1;
        for (let a = 0; a < TOMADAS; a++) {
          for (let b = a + 1; b < TOMADAS; b++) {
            if (shas[a] === shas[b]) {
              pares.push({ a, b, n: 0, maior: 0, soma: 0 });
            } else {
              const d = diferencaPixels(decod.get(shas[a]), decod.get(shas[b]));
              pares.push({ a, b, n: d.n, maior: d.maior, soma: d.soma });
              if (d.caixa) {
                if (d.caixa[0] < x1) x1 = d.caixa[0];
                if (d.caixa[1] < y1) y1 = d.caixa[1];
                if (d.caixa[2] > x2) x2 = d.caixa[2];
                if (d.caixa[3] > y2) y2 = d.caixa[3];
              }
            }
          }
        }
        const nDif = pares.filter((p) => p.n > 0);
        const ns = pares.map((p) => p.n).sort((a, b) => a - b);
        const maiores = pares.map((p) => p.maior);
        cenas.push({
          indice: i,
          nome,
          subgrupo,
          repeteSempre: false,
          estadoUnico,
          shasDistintos: shasUnicos.length,
          contagemShas,
          taxaParesDiferentes: Number((nDif.length / pares.length).toFixed(4)),
          nMinDif: Math.min(...nDif.map((p) => p.n)),
          nMax: Math.max(...ns),
          nMediaTodos: Number((ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(2)),
          maiorCanalMax: Math.max(...maiores),
          caixaUniao: x2 >= 0 ? [x1, y1, x2, y2] : null,
        });
      }
    }

    const saida = {
      etapa: "repetibilidade-base",
      base: BASE,
      ...lote,
      tomadas: TOMADAS,
      segundosTotal: Number(((Date.now() - t0) / 1000).toFixed(1)),
      energia: verificarEnergia(),
      gpu: tomadas[0].info,
      resumo: {
        cenas: nCenas,
        repetemSempre: nRepetem,
        variam: nVariam,
        estadoDivergente: nEstadoDif,
      },
      cenas,
    };
    writeFileSync(arq, JSON.stringify(saida, null, 2) + "\n");
    console.log(`[ok] ${lote.id} (${saida.segundosTotal}s): ${nRepetem}/${nCenas} repetem sempre, ${nVariam} variam, estadoDif=${nEstadoDif}`);
    if (nVariam > 0) {
      for (const c of cenas.filter((x) => !x.repeteSempre)) {
        console.log(`  varia #${c.indice} [${c.subgrupo}] "${c.nome}": ${c.shasDistintos} shas, taxa=${c.taxaParesDiferentes}, n=${c.nMinDif}..${c.nMax}, maxCanal=${c.maiorCanalMax}`);
      }
    }
  } finally {
    srv.fechar();
  }
}

for (const lote of selecionados) {
  await rodarLote(lote);
}
