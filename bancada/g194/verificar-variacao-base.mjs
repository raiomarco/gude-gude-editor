// G194: Verificação focada das cenas com variação rara no Editor DPR 2 (tudo-caro).
// Confere:
// 1) Em editor-tudo-caro-2: 10 tomadas novas de V (d0b95eca) vs 10 de C (d9377623), avaliadas pela regra congelada
//    (regra.mjs), reportando em detalhe #4, #5, #10, #17, #20, #21, #29 e qualquer outra cena que varie.
// 2) Em extras-tudo-caro-2: 10 tomadas extras de V (d0b95eca) para verificar se #14 e #16 variam na própria base.
import { readFileSync, writeFileSync } from "node:fs";
import { LOTES, executarGrupo, subgrupoDaCena } from "./cenas.mjs";
import { BASE, CAND, abrirPagina, chromeGPU, servir, verificarEnergia } from "./comum.mjs";
import { diferenca } from "./png.mjs";
import { REGRA_CONFIG, compararDistribuicoes, estimarMenorDefeito80 } from "./regra.mjs";

const CONC = 4;
const DIR = new URL("./dados/", import.meta.url);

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

async function rodarTomada(srv, lado, lote) {
  const { b, info } = await chromeGPU();
  try {
    const p = await abrirPagina(b, srv, lado, lote.dpr);
    const l = [];
    try {
      await executarGrupo(lote.grupo, p, l, lote.pista);
      await new Promise((ok) => setTimeout(ok, 150));
      if (p.erros.length) throw new Error(`${lote.id} (${lado}): erros ${JSON.stringify(p.erros)}`);
      return { lado, info, fotos: l };
    } finally {
      await p.ctx.close().catch(() => {});
    }
  } finally {
    await b.close().catch(() => {});
  }
}

function resumirHashes(lista, refPng) {
  const mapa = new Map();
  for (const f of lista) {
    const cur = mapa.get(f.sha);
    if (cur) cur.qtd++;
    else mapa.set(f.sha, { sha: f.sha, qtd: 1, png: f.png });
  }
  const arr = [...mapa.values()].sort((a, b) => b.qtd - a.qtd);
  const basePng = refPng || arr[0].png;
  return arr.map((x) => ({
    sha: x.sha,
    qtd: x.qtd,
    diffContraRef: x.png === basePng || x.sha === arr[0].sha && !refPng ? { n: 0, maior: 0, caixa: null } : diferenca(basePng, x.png),
  }));
}

async function verificarEditor() {
  verificarEnergia();
  const lote = LOTES.find((x) => x.id === "editor-tudo-caro-2");
  const rep = JSON.parse(readFileSync(new URL("./rep-editor-tudo-caro-2.json", DIR), "utf8"));
  const foco = new Set([4, 5, 10, 17, 20, 21, 29]);
  const srv = await servir(["V", "C"]);
  const t0 = Date.now();
  try {
    const tarefas = [];
    for (let k = 0; k < 10; k++) {
      tarefas.push({ lado: "V", k });
      tarefas.push({ lado: "C", k });
    }
    let done = 0;
    const res = await pool(tarefas, CONC, async (t) => {
      const r = await rodarTomada(srv, t.lado, lote);
      done++;
      if (done % 4 === 0 || done === tarefas.length) {
        console.log(`[verif editor-tudo-caro-2] ${done}/${tarefas.length}`);
      }
      return r;
    });
    const listaV = res.filter((r) => r.lado === "V");
    const listaC = res.filter((r) => r.lado === "C");
    const cenas = [];
    for (let i = 0; i < rep.cenas.length; i++) {
      const fV = listaV.map((t) => t.fotos[i]);
      const fC = listaC.map((t) => t.fotos[i]);
      const shasAll = new Set([...fV, ...fC].map((x) => x.sha));
      const variou = shasAll.size > 1 || fV[0].sha !== rep.cenas[i].sha;
      if (!variou && !foco.has(i)) continue;
      const aval = compararDistribuicoes(fV, fC, REGRA_CONFIG);
      const poder = new Set(fV.map((x) => x.sha)).size > 1 ? estimarMenorDefeito80(fV, REGRA_CONFIG) : null;
      const refPng = (fV.find((x) => x.sha === rep.cenas[i].sha) || fV[0]).png;
      cenas.push({
        indice: i,
        nome: rep.cenas[i].nome,
        subgrupo: subgrupoDaCena(lote.grupo, rep.cenas[i].nome),
        emFoco: foco.has(i),
        shaRep: rep.cenas[i].sha || null,
        hashesV: resumirHashes(fV, refPng),
        hashesC: resumirHashes(fC, refPng),
        estadosIguais: [...fV, ...fC].every((x) => x.estado === fV[0].estado),
        avaliacao10x10: aval,
        menorDefeito80: poder,
      });
    }
    return {
      lote: lote.id,
      segundos: Number(((Date.now() - t0) / 1000).toFixed(1)),
      cenas,
    };
  } finally {
    srv.fechar();
  }
}

async function verificarExtrasV() {
  verificarEnergia();
  const lote = LOTES.find((x) => x.id === "extras-tudo-caro-2");
  const rep = JSON.parse(readFileSync(new URL("./rep-extras-tudo-caro-2.json", DIR), "utf8"));
  const foco = new Set([14, 16]);
  const srv = await servir(["V"]);
  const t0 = Date.now();
  try {
    const tarefas = Array.from({ length: 10 }, (_, k) => ({ lado: "V", k }));
    let done = 0;
    const listaV = await pool(tarefas, CONC, async (t) => {
      const r = await rodarTomada(srv, t.lado, lote);
      done++;
      if (done % 4 === 0 || done === tarefas.length) {
        console.log(`[verif extras-tudo-caro-2 V] ${done}/${tarefas.length}`);
      }
      return r;
    });
    const cenas = [];
    for (let i = 0; i < rep.cenas.length; i++) {
      const fV = listaV.map((t) => t.fotos[i]);
      const shasV = new Set(fV.map((x) => x.sha));
      const variou = shasV.size > 1 || fV[0].sha !== rep.cenas[i].sha;
      if (!variou && !foco.has(i)) continue;
      const refPng = (fV.find((x) => x.sha === rep.cenas[i].sha) || fV[0]).png;
      cenas.push({
        indice: i,
        nome: rep.cenas[i].nome,
        subgrupo: subgrupoDaCena(lote.grupo, rep.cenas[i].nome),
        emFoco: foco.has(i),
        shaRep: rep.cenas[i].sha || null,
        variouNaBaseV: shasV.size > 1 || (rep.cenas[i].sha && fV.some((x) => x.sha !== rep.cenas[i].sha)),
        hashesV: resumirHashes(fV, refPng),
      });
    }
    return {
      lote: lote.id,
      segundos: Number(((Date.now() - t0) / 1000).toFixed(1)),
      cenas,
    };
  } finally {
    srv.fechar();
  }
}

const ed = await verificarEditor();
const ex = await verificarExtrasV();
const out = {
  geradoEm: new Date().toISOString(),
  base: BASE,
  candidata: CAND,
  energia: verificarEnergia(),
  editorTudoCaro2: ed,
  extrasTudoCaro2V: ex,
};
writeFileSync(new URL("./verificacao-dpr2-raras.json", DIR), JSON.stringify(out, null, 2) + "\n");
console.log("\n=== RESUMO VERIFICACAO ===");
for (const c of ed.cenas) {
  if (c.emFoco || c.avaliacao10x10.veredito !== "CABE_NA_BASE") {
    console.log(`editor #${c.indice} "${c.nome}" foco=${c.emFoco} verd=${c.avaliacao10x10.veredito} pMin=${c.avaliacao10x10.pValores.minimo} V=${c.hashesV.map((x) => `${x.qtd}x(n=${x.diffContraRef.n})`).join("+")} C=${c.hashesC.map((x) => `${x.qtd}x(n=${x.diffContraRef.n})`).join("+")}`);
  }
}
for (const c of ex.cenas) {
  if (c.emFoco) {
    console.log(`extras V #${c.indice} "${c.nome}" variouV=${c.variouNaBaseV} V=${c.hashesV.map((x) => `${x.qtd}x(n=${x.diffContraRef.n})`).join("+")}`);
  }
}
