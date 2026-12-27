// Prova 4 (TEMPO, dimensionamento): A/B/B/A em CPU 4x (Chrome headless software), com load1
// anotado antes e depois de cada tomada.
// Mede na Maratona (cima4 no editor, cima4-corte no Testar) e na Tudo Caro (tudo-caro):
//   - miniaturas (abrir lista de temas #ed-tema: 1a vez e 2a vez)
//   - arrasto (peça + grupo de 10 peças: soltar até quadro)
//   - desfazer (Ctrl+Z após soltar até quadro)
//   - 1º quadro do Testar (clicar #ed-testar até primeiro quadro pintado com sim pronto: frio e quente)
//   - recomeçar (clicar #teste-recomecar até primeiro quadro pintado da nova simulação)
// Uso: node gude-tempo.mjs <saida.jsonl> --pista <maratona|tudo-caro> [--blocos 2] [--cpu 4]
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { BASE, CAND, abrirPagina, chrome, clicar, definicao, load1, mouse, servir } from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    pista: { type: "string", default: "tudo-caro" },
    blocos: { type: "string", default: "2" },
    cpu: { type: "string", default: "4" },
  },
});
if (!saida) throw new Error("uso: node gude-tempo.mjs <saida.jsonl> --pista <maratona|tudo-caro>");

const blocos = +o.blocos;
const cpu = +o.cpu;
const pistaEditor = o.pista === "maratona" ? "cima4" : o.pista;
const pistaTestar = o.pista === "maratona" ? "cima4-corte" : o.pista;

const esperarQuadro = (page) => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
const medirAcao = async (page, fn) => {
  const t0 = await page.evaluate(() => performance.now());
  await fn();
  await esperarQuadro(page);
  const t1 = await page.evaluate(() => performance.now());
  return +(t1 - t0).toFixed(2);
};

async function rodarTomada(b, srv, lado) {
  const l0 = load1();
  const p = await abrirPagina(b, srv, lado, { dpr: 1, relogio: false });
  const { page, cdp } = p;
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });

  // Abrir pista do editor
  await page.evaluate(async ([def, id]) => {
    v300.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
  }, [definicao(pistaEditor), pistaEditor]);
  await esperarQuadro(page);
  await page.waitForTimeout(250);

  // 1) Miniaturas: abrir lista de temas (#ed-tema) 1a vez e 2a vez
  const min1 = await medirAcao(page, async () => {
    await clicar(p, "#ed-tema");
    await page.waitForFunction(() => !document.getElementById("ed-temas").hidden);
  });
  await clicar(p, "#ed-tema");
  await esperarQuadro(page);
  await page.waitForTimeout(150);
  const min2 = await medirAcao(page, async () => {
    await clicar(p, "#ed-tema");
    await page.waitForFunction(() => !document.getElementById("ed-temas").hidden);
  });
  await clicar(p, "#ed-tema");
  await esperarQuadro(page);
  await page.waitForTimeout(200);

  // 2) Arrasto de peça e grupo + Desfazer (3 sítios: 1 aquecimento + 2 medidos)
  const arrastoPeca = [], arrastoGrupo = [], desfazerTempos = [];
  for (let k = -1; k < 2; k++) {
    const idx = Math.max(0, k);
    const id = await page.evaluate((i) => v300.escolher(i, 3, 0.35), idx);
    await esperarQuadro(page);
    await page.waitForTimeout(200);
    const pt = await page.evaluate((id) => v300.pegavel(id), id);
    await mouse(cdp, "mouseMoved", pt);
    await mouse(cdp, "mousePressed", pt, 1);
    for (let s = 1; s <= 4; s++) {
      await mouse(cdp, "mouseMoved", [pt[0] + s * 14, pt[1] + s * 8], 1);
      await esperarQuadro(page);
    }
    const tSoltar = await medirAcao(page, () => mouse(cdp, "mouseReleased", [pt[0] + 56, pt[1] + 32]));
    await page.waitForTimeout(200);
    const tDesf1 = await medirAcao(page, () => page.keyboard.press("Control+z"));
    await page.waitForTimeout(200);

    // Grupo de 10 peças
    const idG = await page.evaluate((i) => v300.grupo(i, 3, 10, 0.35), idx);
    await esperarQuadro(page);
    await page.waitForTimeout(200);
    const ptG = await page.evaluate((id) => v300.pegavel(id), idG);
    await mouse(cdp, "mouseMoved", ptG);
    await mouse(cdp, "mousePressed", ptG, 1);
    for (let s = 1; s <= 4; s++) {
      await mouse(cdp, "mouseMoved", [ptG[0] + s * 14, ptG[1] - s * 8], 1);
      await esperarQuadro(page);
    }
    const tSoltarG = await medirAcao(page, () => mouse(cdp, "mouseReleased", [ptG[0] + 56, ptG[1] - 32]));
    await page.waitForTimeout(200);
    const tDesf2 = await medirAcao(page, () => page.keyboard.press("Control+z"));
    await page.waitForTimeout(200);

    if (k >= 0) {
      arrastoPeca.push(tSoltar);
      arrastoGrupo.push(tSoltarG);
      desfazerTempos.push(tDesf1, tDesf2);
    }
  }
  const estadoEditor = await page.evaluate(() => v300.pista());

  // 3) 1º quadro do Testar e Recomeçar (na pistaTestar)
  if (pistaTestar !== pistaEditor) {
    await page.evaluate(async ([def, id]) => {
      v300.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
    }, [definicao(pistaTestar), pistaTestar]);
    await esperarQuadro(page);
    await page.waitForTimeout(250);
  }
  // 1a abertura (Rapier frio)
  const testarFrio = await medirAcao(page, async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 60000 });
  });
  await page.waitForTimeout(200);

  // Recomeçar (3 vezes: 1 aquecimento + 2 medidas)
  const recomecarTempos = [];
  for (let k = -1; k < 2; k++) {
    const vezAntes = await page.evaluate(() => testeDoEditor.vez);
    const tRec = await medirAcao(page, async () => {
      await clicar(p, "#teste-recomecar");
      await page.waitForFunction((v) => window.testeDoEditor?.vez > v && window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, vezAntes, { timeout: 60000 });
    });
    await page.waitForTimeout(200);
    if (k >= 0) recomecarTempos.push(tRec);
  }

  // Voltar ao editor e abrir Testar de novo (2a abertura: Rapier já carregado)
  await clicar(p, "#teste-voltar");
  await page.waitForFunction(() => document.getElementById("teste-externo").hidden);
  await esperarQuadro(page);
  await page.waitForTimeout(250);
  const testarQuente = await medirAcao(page, async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 60000 });
  });

  const erros = p.erros;
  await p.ctx.close();
  const l1 = load1();
  if (erros.length) throw new Error(`${lado}: pageerror: ${erros.join("; ")}`);

  const med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : +((s[m - 1] + s[m]) / 2).toFixed(2); };
  return {
    lado, loadAntes: l0, loadDepois: l1, estadoEditor,
    miniaturas1: min1, miniaturas2: min2,
    arrastoPeca: med(arrastoPeca), arrastoGrupo: med(arrastoGrupo),
    desfazer: med(desfazerTempos),
    testar1QuadroFrio: testarFrio, testar1QuadroQuente: testarQuente,
    recomecar: med(recomecarTempos),
    brutos: { arrastoPeca, arrastoGrupo, desfazerTempos, recomecarTempos },
  };
}

const srv = await servir({ A: { ref: BASE }, B: { ref: CAND } });
const { b, info } = await chrome();
const tomadas = [];

try {
  // Ordem A/B/B/A por bloco
  const ordem = [];
  for (let i = 0; i < blocos; i++) ordem.push("A", "B", "B", "A");
  for (const [idx, lado] of ordem.entries()) {
    const t = await rodarTomada(b, srv, lado);
    tomadas.push({ idx: idx + 1, ...t });
    appendFileSync(saida, JSON.stringify({ prova: "tempo", pista: o.pista, cpu, candidata: CAND.slice(0, 8), ...info, idx: idx + 1, ...t }) + "\n");
  }
} finally {
  await b.close();
  srv.fechar();
}

const estados = new Set(tomadas.map((t) => t.estadoEditor));
if (estados.size !== 1) throw new Error("estadoEditor divergiu entre A e B!");

const med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : +((s[m - 1] + s[m]) / 2).toFixed(2); };
const metricas = ["miniaturas1", "miniaturas2", "arrastoPeca", "arrastoGrupo", "desfazer", "testar1QuadroFrio", "testar1QuadroQuente", "recomecar"];
const resumo = {};
for (const m of metricas) {
  const vA = med(tomadas.filter((t) => t.lado === "A").map((t) => t[m]));
  const vB = med(tomadas.filter((t) => t.lado === "B").map((t) => t[m]));
  const razao = +(vA / Math.max(0.01, vB)).toFixed(2);
  const deltaPct = +(((vB - vA) / Math.max(0.01, vA)) * 100).toFixed(1);
  resumo[m] = { baseMs: vA, candMs: vB, razao, deltaPct };
}
const loads = tomadas.flatMap((t) => [t.loadAntes, t.loadDepois]).filter((x) => x !== null);
const faixaLoad = [Math.min(...loads), Math.max(...loads)];
appendFileSync(saida, JSON.stringify({ prova: "tempo-resumo", pista: o.pista, cpu, blocos, faixaLoad, resumo }) + "\n");
console.log("tempo", o.pista, `CPU ${cpu}x`, `load1=${faixaLoad[0]}..${faixaLoad[1]}`, JSON.stringify(resumo));
