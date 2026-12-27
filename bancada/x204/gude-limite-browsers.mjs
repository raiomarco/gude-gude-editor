#!/usr/bin/env node
// Tarefa 3 + Tarefa 4 (controles de limite-par):
// Prova origin/pr/limite-par (5760c518) contra v3.0 pura (4c7ba5b6) em Firefox e WebKit:
//   - Pistas de 197 a 200 peças (vagas = 3, 2, 1, 0)
//   - Operações: duplicar (Ctrl+D) e colar (Ctrl+C + Ctrl+V)
//   - Pares: Botão+Porta e Portal+saída em 17 ordens (pares juntos, invertidos, mistos, avulsos e controle XX)
//   - Verifica:
//     (a) nenhuma colagem/duplicação na candidata passa de 200 peças;
//     (b) colagens/duplicações que cabem na v3.0 (<= 200) produzem resultado IDÊNTICO ao da v3.0
//         (quantidade, tipos, canais, números e coordenadas x/y);
//     (c) reproduz o estouro (> 200) na v3.0 pura;
//     (d) 4 controles plantados distintos em editor.js (L1..L4), todos acusados.
import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  REPO, REF_PURA, REF_LIMITE,
  abrirNavegador, dataBrt, load1, servir,
} from "./gude-comum.mjs";

const args = process.argv.slice(2);
const arg = (k, padrao) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : padrao;
};

const motor = arg("--motor", "firefox");
const saida = arg("--saida", path.join(REPO, `bancada/x204/dados/limite-${motor}.jsonl`));

mkdirSync(path.dirname(saida), { recursive: true });
writeFileSync(saida, "");
const anotar = (obj) => appendFileSync(saida, JSON.stringify(obj) + "\n");

const TIPOS = { A: "portal", R: "portal_saida", B: "botao", P: "porta", X: "bumper" };
const ORDENS = ["BP", "PB", "AR", "RA", "AAR", "ARA", "RAA", "BXP", "AXR", "BPRA", "ABRP", "B", "A", "P", "R", "AA", "XX"];
const TAMANHOS = [197, 198, 199, 200];
const OPERACOES = ["duplicar", "colar"];

function montarCaso(ordem, n) {
  const extras = [...ordem];
  for (const [a, b] of ["BP", "AR"]) {
    if (ordem.includes(a) !== ordem.includes(b)) extras.push(ordem.includes(a) ? b : a);
  }
  const lista = Array(n - extras.length).fill("X").concat(extras);
  const blocos = lista.map((t, i) => ({
    id: i + 1,
    tipo: TIPOS[t],
    x: (i % 20) * 300,
    y: Math.floor(i / 20) * 300,
    params: { giro: 0, canal: 1, numero: t === "A" ? i + 1 : 1 },
  }));
  const ids = blocos.slice(n - extras.length, n - extras.length + ordem.length).map((b) => b.id);
  return { blocos, ids, custo: extras.length };
}

async function rodarBateriaLado(browser, origem, lado) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.setDefaultTimeout(30000);

  const resultados = [];
  try {
    await page.goto(`${origem}/${lado}/`, { waitUntil: "load" });
    await page.waitForFunction(() => !!window.x204Ed);

    for (const op of OPERACOES) {
      for (const n of TAMANHOS) {
        for (const ordem of ORDENS) {
          const { blocos, ids, custo } = montarCaso(ordem, n);
          const nAntes = await page.evaluate(({ blocos, ids }) => {
            window.x204Ed.abrirDefinicao({ blocos, nome: "Limite", tema: "classico" });
            document.getElementById("ed-atalhos").hidden = true;
            window.x204Ed.selecionar(ids);
            return window.x204Ed.blocos.length;
          }, { blocos, ids });
          assert.equal(nAntes, n);

          if (op === "duplicar") {
            await page.keyboard.press("Control+d");
          } else {
            await page.keyboard.press("Control+c");
            await page.keyboard.press("Control+v");
          }

          const res = await page.evaluate((n) => ({
            n: window.x204Ed.blocos.length,
            novos: window.x204Ed.blocos.slice(n).map((b) => [b.tipo, b.params.canal ?? null, b.params.numero ?? null, b.x, b.y]),
            ids: window.x204Ed.ids,
            aviso: window.x204Ed.aviso(),
          }), n);

          resultados.push({ op, nInicial: n, vagas: 200 - n, ordem, custo, ...res });
        }
      }
    }

    assert.deepEqual(erros, [], `erros de página no lado ${lado}: ${erros}`);
    return resultados;
  } finally {
    await ctx.close();
  }
}

async function rodarControle(browser, origem, ladoRef, ladoMut, { n, tipo, op }) {
  const rodarUm = async (lado) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    try {
      await page.goto(`${origem}/${lado}/`, { waitUntil: "load" });
      await page.waitForFunction(() => !!window.x204Ed);
      await page.evaluate(({ n, tipo }) => {
        const blocos = Array.from({ length: n }, (_, i) => ({
          id: i + 1,
          x: i * 70,
          y: 0,
          tipo: i === n - 2 ? tipo : i === n - 1 ? (tipo === "portal" ? "portal_saida" : "porta") : "bumper",
          params: { giro: 0, numero: 1, canal: 1 },
        }));
        window.x204Ed.abrirDefinicao({ nome: "Ctrl", tema: "classico", blocos });
        document.getElementById("ed-atalhos").hidden = true;
        window.x204Ed.selecionar([n - 1, n]);
      }, { n, tipo });
      if (op === "duplicar") {
        await page.keyboard.press("Control+d");
      } else {
        await page.keyboard.press("Control+c");
        await page.keyboard.press("Control+v");
      }
      return await page.evaluate(() => ({
        n: window.x204Ed.blocos.length,
        ids: window.x204Ed.ids.length,
        ultimoX: window.x204Ed.blocos.at(-1).x,
      }));
    } finally {
      await ctx.close();
    }
  };
  const a = await rodarUm(ladoRef);
  const m = await rodarUm(ladoMut);
  return { ref: a, mut: m, acusou: JSON.stringify(a) !== JSON.stringify(m) };
}

const specs = {
  V: { ref: REF_PURA },
  C: { ref: REF_LIMITE },
  L1_botao_sem_reserva: { ref: REF_LIMITE, mutantes: ["L1_botao_sem_reserva"] },
  L2_azul_sem_reserva: { ref: REF_LIMITE, mutantes: ["L2_azul_sem_reserva"] },
  L3_par_cobrado_duas_vezes: { ref: REF_LIMITE, mutantes: ["L3_par_cobrado_duas_vezes"] },
  L4_off_by_one: { ref: REF_LIMITE, mutantes: ["L4_off_by_one"] },
};

const srv = await servir(specs);
const { b, info } = await abrirNavegador(motor);

try {
  const loadInicio = load1();
  const resV = await rodarBateriaLado(b, srv.origem, "V");
  const resC = await rodarBateriaLado(b, srv.origem, "C");

  assert.equal(resV.length, resC.length);
  let estourosV = 0;
  let estourosC = 0;
  let maxNV = 0;
  let maxNC = 0;
  let cabemTotal = 0;
  let cabemIguais = 0;
  let divergenciasCabem = [];

  for (let i = 0; i < resV.length; i++) {
    const a = resV[i], c = resC[i];
    assert.equal(a.op, c.op);
    assert.equal(a.nInicial, c.nInicial);
    assert.equal(a.ordem, c.ordem);

    if (a.n > 200) estourosV++;
    if (c.n > 200) estourosC++;
    if (a.n > maxNV) maxNV = a.n;
    if (c.n > maxNC) maxNC = c.n;

    let igualQuandoCabe = null;
    if (a.n <= 200) {
      cabemTotal++;
      igualQuandoCabe = a.n === c.n && JSON.stringify(a.novos) === JSON.stringify(c.novos) && JSON.stringify(a.ids) === JSON.stringify(c.ids);
      if (igualQuandoCabe) cabemIguais++;
      else divergenciasCabem.push({ op: a.op, nInicial: a.nInicial, ordem: a.ordem, V: a, C: c });
    }

    anotar({
      tipo: "caso",
      ...info,
      op: a.op,
      nInicial: a.nInicial,
      vagas: a.vagas,
      ordem: a.ordem,
      custo: a.custo,
      nV: a.n,
      nC: c.n,
      estourouV: a.n > 200,
      estourouC: c.n > 200,
      igualQuandoCabe,
      novosV: a.novos,
      novosC: c.novos,
    });
  }

  // Controles plantados (Tarefa 4)
  const defsControles = [
    ["L1_botao_sem_reserva", { n: 199, tipo: "botao", op: "duplicar" }],
    ["L2_azul_sem_reserva", { n: 199, tipo: "portal", op: "colar" }],
    ["L3_par_cobrado_duas_vezes", { n: 198, tipo: "botao", op: "duplicar" }],
    ["L4_off_by_one", { n: 198, tipo: "portal", op: "colar" }],
  ];
  let controlesOk = 0;
  for (const [nome, cfg] of defsControles) {
    const r = await rodarControle(b, srv.origem, "C", nome, cfg);
    if (r.acusou) controlesOk++;
    anotar({ tipo: "controle", data_brt: dataBrt(), ...info, controle: nome, peca: cfg.tipo, n: cfg.n, op: cfg.op, ...r });
    console.log(`${r.acusou ? "CTRL OK" : "CTRL FALHOU"} ${motor} ${nome} ref=${JSON.stringify(r.ref)} mut=${JSON.stringify(r.mut)}`);
  }

  const http404 = srv.pedidos.filter(([, s]) => s !== 200).length;
  const passou = estourosC === 0 && estourosV > 0 && cabemIguais === cabemTotal && controlesOk === defsControles.length && http404 === 0;
  const resumo = {
    tipo: "resumo",
    data_brt: dataBrt(),
    ...info,
    load1Inicio: loadInicio,
    load1Fim: load1(),
    casosTotal: resV.length,
    estourosV,
    maxNV,
    estourosC,
    maxNC,
    cabemTotal,
    cabemIguais,
    divergenciasCabem: divergenciasCabem.length,
    controlesOk,
    controlesTotal: defsControles.length,
    http404,
    passou,
  };
  anotar(resumo);
  console.log(`RESUMO limite-par ${motor}/${info.versao}:`, JSON.stringify(resumo));
  if (!passou) process.exitCode = 1;
} finally {
  await b.close();
  srv.fechar();
}
