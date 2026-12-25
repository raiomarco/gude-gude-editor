// B187 — Compara as saídas de worker-caso.mjs entre V, N (worker=0 e worker=1),
// N-sem-bv (worker=1) e o controle plantado N-ctrl-transicao (worker=1).
// uso: node bancada/b187/worker-comparar.mjs <dir-saidas-worker> <saida.jsonl>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [dirSaidas, saida] = process.argv.slice(2);
const ler = (nome) => JSON.parse(readFileSync(path.join(dirSaidas, nome), "utf8"));

const refV = ler("W-V-0.json");
const nPag = ler("W-N-0.json");
const nWork = ler("W-N-1.json");
const nSbv = ler("W-N-sem-bv-1.json");
const nCtrl = ler("W-N-ctrl-transicao-1.json");

function compararTraco(tracoA, tracoB) {
  if (!tracoA || !tracoB) return { igual: false, motivo: "traco ausente" };
  const passosA = Object.keys(tracoA.vis).map(Number).sort((a, b) => a - b);
  const passosB = Object.keys(tracoB.vis).map(Number).sort((a, b) => a - b);
  if (passosA.length !== passosB.length) {
    return { igual: false, motivo: `qtd passos difere (${passosA.length} vs ${passosB.length})` };
  }
  for (const p of passosA) {
    if (tracoA.vis[p] !== tracoB.vis[p]) {
      return { igual: false, primeiroPassoDiferente: p, tipo: "vis", ref: tracoA.vis[p], alvo: tracoB.vis[p] };
    }
    if (tracoA.fis[p] && tracoB.fis[p] && tracoA.fis[p] !== tracoB.fis[p]) {
      return { igual: false, primeiroPassoDiferente: p, tipo: "fis", ref: tracoA.fis[p], alvo: tracoB.fis[p] };
    }
  }
  return { igual: true, passosConferidos: passosA.length };
}

const linhas = [];
for (const chave of Object.keys(refV.resultados)) {
  const rV = refV.resultados[chave];
  const rN0 = nPag.resultados[chave];
  const rN1 = nWork.resultados[chave];
  const rSbv = nSbv.resultados[chave];
  const rCtrl = nCtrl.resultados[chave];

  const campoTraco = chave.startsWith("w5-") ? "tracoRecomecar" : "traco";
  const item = {
    prova: "worker-batalha",
    caso: chave,
    falhasExecucao: {
      V: rV?.falhou || null,
      N0: rN0?.falhou || null,
      N1: rN1?.falhou || null,
      Nsbv: rSbv?.falhou || null,
      Nctrl: rCtrl?.falhou || null,
    },
    comparacoes: {
      V_vs_N_pagina: compararTraco(rV?.[campoTraco], rN0?.[campoTraco]),
      V_vs_N_worker: compararTraco(rV?.[campoTraco], rN1?.[campoTraco]),
      V_vs_N_sem_bv_worker: compararTraco(rV?.[campoTraco], rSbv?.[campoTraco]),
      V_vs_ctrl_transicao: compararTraco(rV?.[campoTraco], rCtrl?.[campoTraco]),
    },
    metaWorkerN1: {
      nasceuNoWorker: rN1?.nasceuNoWorker,
      saiuDoWorker: rN1?.saiuDoWorker,
      batalhaLocal: rN1?.batalhaLocal,
      temMundoReal: rN1?.temMundoReal,
      bolinhaMudouObjeto: rN1?.bolinhaMudouObjeto,
      disparouDuranteAwait: rN1?.disparouDuranteAwait,
      erroDerrubarNoRetrato: rN1?.erroDerrubarNoRetrato,
      aposRecomecar_noWorker: rN1?.aposRecomecar_noWorker,
      aposRecomecar_batalhaLocal: rN1?.aposRecomecar_batalhaLocal,
      aposRecomecar_gradeAdiada: rN1?.aposRecomecar_gradeAdiada,
      aposReabrir_noWorker: rN1?.aposReabrir_noWorker,
      aposReabrir_batalhaLocal: rN1?.aposReabrir_batalhaLocal,
      vetoresMutadosV: rV?.vetoresMutados,
      vetoresMutadosN1: rN1?.vetoresMutados,
      vetoresMutadosNsbv: rSbv?.vetoresMutados,
    },
  };
  linhas.push(JSON.stringify(item));
}

mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
writeFileSync(saida, linhas.join("\n") + "\n");
console.log(`worker-comparar: ${linhas.length} casos gravados em ${saida}`);
