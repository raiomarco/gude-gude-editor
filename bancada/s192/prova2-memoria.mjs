// S192 - Prova 2: memória com relógio de verdade (60 ciclos de editar, testar, sair e trocar de pista).
// Mede a cada 5 ciclos: heap JS pós-GC, canvases vivos (qtd e tamanho em pixels/MB), ouvintes e nós do DOM.
// Também roda o controle acusado K2 (vazamento plantado de 1 canvas 512x512 por ciclo).
// Uso:
//   node bancada/s192/prova2-memoria.mjs [--ciclos 60] [--passo 5] [--controle] [--forcado] [--ladoC ref]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  BASE, CAND, abrirPagina, abrirPista, baixarPrioridade, clicar, coletarErrosPagina,
  exigirSemJogo, garantirPasta, lancarChrome, lerArvore, mouse, servir, tecla,
} from "./comum.mjs";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const DADOS = join(DIR, "dados");
const LONGE = [3, 400];
const ROTACAO_PISTAS = ["cima1", "tudo-caro", "canhoes-198", "longa"];

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Sonda de leitura dos caches de desenho.js (só usada no fim ou opcionalmente para explicar o patamar).
const SONDA_CACHES_DESENHO = `
window.__s192CachesDesenho = () => {
  const info = {};
  try {
    if (typeof MINIATURAS !== "undefined") {
      let px = 0;
      for (const c of MINIATURAS.values()) px += (c.width || 0) * (c.height || 0);
      info.miniaturas = { qtd: MINIATURAS.size, px };
    }
  } catch {}
  try {
    if (typeof TEXTURAS_DO_PISO !== "undefined") {
      let px = 0;
      for (const c of TEXTURAS_DO_PISO.values()) if (c) px += (c.width || 0) * (c.height || 0);
      info.texturasPiso = { qtd: TEXTURAS_DO_PISO.size, px };
    }
  } catch {}
  try {
    if (typeof TEXTURAS_DO_TEMA !== "undefined") {
      let px = 0;
      for (const t of TEXTURAS_DO_TEMA.values()) {
        if (t?.base) px += (t.base.width || 0) * (t.base.height || 0);
        if (t?.manchas) px += (t.manchas.width || 0) * (t.manchas.height || 0);
      }
      info.texturasTema = { qtd: TEXTURAS_DO_TEMA.size, px };
    }
  } catch {}
  try {
    if (typeof TEXTURAS_DO_CENARIO !== "undefined") {
      let px = 0;
      for (const c of TEXTURAS_DO_CENARIO.values()) if (c) px += (c.width || 0) * (c.height || 0);
      info.texturasCenario = { qtd: TEXTURAS_DO_CENARIO.size, px };
    }
  } catch {}
  try {
    if (typeof PADROES_DAS_LISTRAS !== "undefined") info.padroesListras = PADROES_DAS_LISTRAS.size;
  } catch {}
  try {
    if (typeof TELA_DO_CANHAO !== "undefined") info.telaCanhao = TELA_DO_CANHAO ? [TELA_DO_CANHAO.width, TELA_DO_CANHAO.height] : null;
  } catch {}
  return info;
};
`;

async function medirAmostra(p, ciclo) {
  const { page, cdp } = p;
  await dormir(150);
  // 2 ciclos de GC para limpar objetos transientes e canvases elegíveis
  for (let k = 0; k < 2; k++) {
    await page.evaluate(() => { if (typeof window.gc === "function") window.gc(); });
    await cdp.send("HeapProfiler.collectGarbage");
    await dormir(120);
  }
  const heap = await cdp.send("Runtime.getHeapUsage");
  const perf = await cdp.send("Performance.getMetrics");
  const mapaPerf = Object.fromEntries(perf.metrics.map((m) => [m.name, m.value]));
  const rec = await page.evaluate(() => window.__s192Recursos.medir());
  const caches = await page.evaluate(() => (typeof window.__s192CachesDesenho === "function" ? window.__s192CachesDesenho() : null));
  return {
    ciclo,
    heapUsedMB: +(heap.usedSize / 1048576).toFixed(2),
    heapTotalMB: +(heap.totalSize / 1048576).toFixed(2),
    heapUsedBytes: heap.usedSize,
    canvasesVivos: rec.canvasesVivos,
    canvasesNaoVazios: rec.canvasesNaoVazios,
    canvasesNoDom: rec.canvasesNoDom,
    canvasesForaDoDom: rec.canvasesForaDoDom,
    canvasPixelsTotal: rec.canvasPixelsTotal,
    canvasMB: +(rec.canvasBytesEst / 1048576).toFixed(2),
    canvasDimTop: rec.canvasDimTop,
    ouvintesCDP: mapaPerf.JSEventListeners ?? null,
    ouvintesNet: rec.listenersNet,
    ouvintesTop: rec.listenersPorTipo,
    domNodesCDP: mapaPerf.Nodes ?? null,
    domNodesLive: rec.domNodes,
    caches,
  };
}

async function executarCiclo(p, ciclo) {
  const { page, cdp } = p;
  const pista = ROTACAO_PISTAS[ciclo % ROTACAO_PISTAS.length];

  // 1. Abrir pista
  await abrirPista(page, pista, { relogio: false });
  await dormir(120);

  // 2. Editar: selecionar uma peça, mover com seta, girar, trocar tema (rodando entre vários temas), desfazer e refazer
  const temBloco = await page.evaluate((idx) => {
    const ids = window.s192.livresIds();
    const lista = ids.length ? ids : window.s192.blocosIds();
    if (!lista.length) return false;
    window.s192.marcar([lista[idx % lista.length]], 0.45);
    return true;
  }, ciclo);
  if (temBloco) {
    await tecla(p, "ArrowRight", { relogio: false });
    await tecla(p, "e", { relogio: false });
    await tecla(p, "z", { relogio: false });
    await tecla(p, "y", { relogio: false });
  }

  // Abre lista de temas (exercita miniaturas!) e escolhe um tema diferente a cada ciclo
  await clicar(p, "#ed-tema", { relogio: false });
  await dormir(120);
  await page.evaluate((idx) => {
    const bts = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled);
    if (bts.length) bts[idx % bts.length].click();
  }, ciclo);
  await dormir(80);
  await clicar(p, "#ed-tema", { relogio: false });
  await mouse(cdp, "mouseMoved", LONGE);

  // Puxa uma peça da biblioteca e apaga em seguida para exercitar montagem + desfazer
  await page.evaluate(() => {
    const aba = [...document.querySelectorAll(".ed-aba")].find((x) => x.dataset.grupo === "Pista");
    if (aba) aba.click();
  });
  await dormir(40);
  const ptPeca = await page.evaluate(() => {
    const it = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta");
    if (!it) return null;
    const r = it.getBoundingClientRect();
    return r.width && r.height ? [r.left + r.width / 2, r.top + r.height / 2] : null;
  });
  if (ptPeca) {
    await mouse(cdp, "mouseMoved", ptPeca);
    await mouse(cdp, "mousePressed", ptPeca, 1);
    await mouse(cdp, "mouseMoved", [640, 360], 1);
    await dormir(50);
    await mouse(cdp, "mouseReleased", [640, 360], 0);
    await dormir(50);
    await tecla(p, "z", { relogio: false });
  }

  // 3. Testar em 2D e 3D (com 2 zooms diferentes para exercitar atlasPorZoom) e sair no meio
  const pode = await page.evaluate(() => window.s192.podeTestar());
  if (pode) {
    await page.evaluate(() => {
      const c = document.getElementById("teste-quantas");
      if (c && !c.disabled) c.value = "120";
    });
    await clicar(p, "#ed-testar", { relogio: false });
    const emTeste = await page.evaluate(() => window.s192.emTeste());
    if (emTeste) {
      await page.waitForFunction(() => !!window.testeDoEditor?.sim, null, { polling: 40, timeout: 60000 });
      await clicar(p, '[data-modo="3d"]', { relogio: false });
      await dormir(80);
      await clicar(p, "#teste-largar", { relogio: false });
      await dormir(220);
      // Alterna zoom em 3D (testa atlasPorZoom)
      await page.evaluate(() => { if (window.testeDoEditor?.cam) window.testeDoEditor.cam.zoom = 0.7; });
      await dormir(80);
      await page.evaluate(() => { if (window.testeDoEditor?.cam) window.testeDoEditor.cam.zoom = 1.15; });
      await dormir(80);
      // Alterna para 2D
      await clicar(p, '[data-modo="simples"]', { relogio: false });
      await dormir(80);
      // Sair do Testar
      await clicar(p, "#teste-voltar", { relogio: false });
      await dormir(100);
    }
  }

  // 4. Voltar à lista (troca de pista no próximo ciclo)
  await clicar(p, "#ed-sair", { relogio: false });
  await dormir(80);
  if (await page.evaluate(() => !window.s192.emLista())) {
    await clicar(p, "#ed-sair", { relogio: false });
    await dormir(80);
  }
}

export async function rodarMemoria({ nomeLado, ref, mutantes = [], ciclos = 60, passo = 5, comSondaCaches = false }) {
  exigirSemJogo();
  const t0 = Date.now();
  const muts = [...mutantes];
  if (comSondaCaches) {
    muts.push((nome, txt) => (nome === "desenho.js" ? txt + SONDA_CACHES_DESENHO : txt));
  }
  const arv = lerArvore(ref, { mutantes: muts });
  const srv = await servir({ [nomeLado]: arv });
  const { b, info } = await lancarChrome({ exposeGc: true, rendererLimit: 1 });
  const amostras = [];
  let p = null;

  try {
    p = await abrirPagina(b, srv, nomeLado, { relogio: false, rastrearRecursos: true });
    await p.cdp.send("Performance.enable");
    await p.cdp.send("HeapProfiler.enable");

    // Amostra inicial (ciclo 0, antes de abrir pistas)
    amostras.push(await medirAmostra(p, 0));
    console.log(`[P2 ${nomeLado}] ciclo 0: heap=${amostras[0].heapUsedMB}MB canvases=${amostras[0].canvasesVivos} (${amostras[0].canvasMB}MB) ouv=${amostras[0].ouvintesCDP} dom=${amostras[0].domNodesCDP}`);

    for (let c = 1; c <= ciclos; c++) {
      if (c % 5 === 1) exigirSemJogo();
      await executarCiclo(p, c - 1);
      if (c % passo === 0 || c === ciclos) {
        const am = await medirAmostra(p, c);
        amostras.push(am);
        console.log(`[P2 ${nomeLado}] ciclo ${c}/${ciclos}: heap=${am.heapUsedMB}MB canvases=${am.canvasesVivos} (naoVaz=${am.canvasesNaoVazios}, ${am.canvasMB}MB) ouv=${am.ouvintesCDP} dom=${am.domNodesCDP}`);
      }
    }

    const erros = await coletarErrosPagina(p, srv);
    // Analisa estabilidade na segunda metade (ciclos 20..60)
    const segundaMetade = amostras.filter((a) => a.ciclo >= Math.min(20, Math.floor(ciclos / 3)));
    const first = segundaMetade[0];
    const last = segundaMetade[segundaMetade.length - 1];
    const maxHeap = Math.max(...segundaMetade.map((a) => a.heapUsedMB));
    const minHeap = Math.min(...segundaMetade.map((a) => a.heapUsedMB));
    const deltaCanvases = last.canvasesVivos - first.canvasesVivos;
    const deltaCanvasMB = +(last.canvasMB - first.canvasMB).toFixed(2);
    const deltaOuvintes = (last.ouvintesCDP ?? 0) - (first.ouvintesCDP ?? 0);
    const deltaDom = (last.domNodesCDP ?? 0) - (first.domNodesCDP ?? 0);

    return {
      nomeLado,
      ref,
      mutantes,
      info,
      ciclos,
      passo,
      segundos: Math.round((Date.now() - t0) / 1000),
      amostras,
      erros,
      resumoSegundaMetade: {
        deCiclo: first.ciclo,
        ateCiclo: last.ciclo,
        heapInicioMB: first.heapUsedMB,
        heapFimMB: last.heapUsedMB,
        heapMinMB: minHeap,
        heapMaxMB: maxHeap,
        deltaHeapMB: +(last.heapUsedMB - first.heapUsedMB).toFixed(2),
        canvasesInicio: first.canvasesVivos,
        canvasesFim: last.canvasesVivos,
        deltaCanvases,
        canvasMBInicio: first.canvasMB,
        canvasMBFim: last.canvasMB,
        deltaCanvasMB,
        ouvintesInicio: first.ouvintesCDP,
        ouvintesFim: last.ouvintesCDP,
        deltaOuvintes,
        domInicio: first.domNodesCDP,
        domFim: last.domNodesCDP,
        deltaDom,
      },
      semErros: erros.pageErrors.length === 0 && erros.consoleErrors.length === 0 && erros.unhandledRejections.length === 0 && erros.httpFalhas.length === 0,
    };
  } finally {
    if (p) await p.ctx.close().catch(() => {});
    await b.close().catch(() => {});
    srv.fechar();
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  baixarPrioridade();
  const { values: o } = parseArgs({
    options: {
      ciclos: { type: "string", default: "60" },
      passo: { type: "string", default: "5" },
      controle: { type: "boolean", default: false },
      forcado: { type: "boolean", default: false },
      lado: { type: "string", default: "ambos" }, // V, C, ambos
      ladoC: { type: "string", default: CAND },
    },
  });
  garantirPasta(DADOS);

  if (o.controle) {
    const arq = join(DADOS, "p2-controle-K2.json");
    const ciclosCtrl = 20;
    console.log(`[P2 Controle K2] rodando ${ciclosCtrl} ciclos com vazamento plantado de 1 canvas 512x512/ciclo...`);
    const res = await rodarMemoria({
      nomeLado: "K2",
      ref: o.ladoC,
      mutantes: ["K2_vazar_canvas"],
      ciclos: ciclosCtrl,
      passo: 5,
      comSondaCaches: true,
    });
    const am5 = res.amostras.find((a) => a.ciclo === 5);
    const am20 = res.amostras.find((a) => a.ciclo === ciclosCtrl);
    const cresceuCanvases = am20.canvasesVivos - am5.canvasesVivos;
    const cresceuMB = +(am20.canvasMB - am5.canvasMB).toFixed(2);
    const acusou = cresceuCanvases >= 12 && cresceuMB >= 12;
    const out = { controle: "K2_vazar_canvas", ciclos: ciclosCtrl, acusou, cresceuCanvases, cresceuMB, amostras: res.amostras, segundos: res.segundos };
    writeFileSync(arq, JSON.stringify(out, null, 2));
    console.log("[P2 Controle K2]", JSON.stringify({ acusou, cresceuCanvases, cresceuMB }), acusou ? "ACUSOU (OK)" : "FALHOU EM ACUSAR");
    process.exitCode = acusou ? 0 : 1;
  } else {
    const lados = o.lado === "ambos" ? [["V", BASE], ["C", o.ladoC]] : o.lado === "V" ? [["V", BASE]] : [["C", o.ladoC]];
    let erro = false;
    for (const [nome, ref] of lados) {
      const arq = join(DADOS, `p2-memoria-${nome}.json`);
      if (!o.forcado && existsSync(arq)) {
        const prev = JSON.parse(readFileSync(arq, "utf8"));
        console.log(`[P2] PULOU ${nome} (ciclos=${prev.ciclos}, semErros=${prev.semErros}, 2aMetade=${JSON.stringify(prev.resumoSegundaMetade)})`);
        continue;
      }
      const res = await rodarMemoria({
        nomeLado: nome,
        ref,
        ciclos: +o.ciclos,
        passo: +o.passo,
        comSondaCaches: true,
      });
      writeFileSync(arq, JSON.stringify(res, null, 2));
      if (!res.semErros) erro = true;
    }
    process.exitCode = erro ? 1 : 0;
  }
}
