// S192 - Prova 3: pressão (1.000 bolinhas em 3D, sair e entrar 20 vezes + perda e restauração do contexto do canvas no meio).
// Compara BASE (d0b95eca) vs CANDIDATA (d9377623).
// Uso:
//   node bancada/s192/prova3-pressao.mjs [--entradas 20] [--pista tudo-caro] [--forcado] [--ladoC ref]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  BASE, CAND, abrirPagina, abrirPista, baixarPrioridade, capturarFoto, clicar,
  coletarErrosPagina, exigirSemJogo, garantirPasta, lancarChrome, lerArvore,
  mouse, rodar, servir,
} from "./comum.mjs";
import { diferenca, temConteudoNaoUniforme } from "./png.mjs";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const DADOS = join(DIR, "dados");
const LONGE = [3, 400];
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Parte A: 1.000 bolinhas em 3D, sair e entrar N vezes (relógio real), com contextlost/contextrestored no meio (entradas 7 e 14).
async function rodarPressao3D({ nomeLado, ref, pista = "tudo-caro", entradas = 20 }) {
  exigirSemJogo();
  const t0 = Date.now();
  const arv = lerArvore(ref);
  const srv = await servir({ [nomeLado]: arv });
  const { b, info } = await lancarChrome({ exposeGc: true, rendererLimit: 1 });
  const amostras = [];
  const eventosContexto = [];
  let p = null;

  const medir = async (entrada) => {
    await dormir(150);
    for (let k = 0; k < 2; k++) {
      await p.page.evaluate(() => { if (typeof window.gc === "function") window.gc(); });
      await p.cdp.send("HeapProfiler.collectGarbage");
      await dormir(100);
    }
    const heap = await p.cdp.send("Runtime.getHeapUsage");
    const perf = await p.cdp.send("Performance.getMetrics");
    const mp = Object.fromEntries(perf.metrics.map((m) => [m.name, m.value]));
    const rec = await p.page.evaluate(() => window.__s192Recursos.medir());
    return {
      entrada,
      heapUsedMB: +(heap.usedSize / 1048576).toFixed(2),
      canvasesVivos: rec.canvasesVivos,
      canvasesNaoVazios: rec.canvasesNaoVazios,
      canvasMB: +(rec.canvasBytesEst / 1048576).toFixed(2),
      ouvintesCDP: mp.JSEventListeners ?? null,
      domNodesCDP: mp.Nodes ?? null,
    };
  };

  try {
    p = await abrirPagina(b, srv, nomeLado, { relogio: false, rastrearRecursos: true });
    await p.cdp.send("Performance.enable");
    await p.cdp.send("HeapProfiler.enable");

    await abrirPista(p.page, pista, { relogio: false });
    await dormir(150);
    amostras.push(await medir(0));

    for (let i = 1; i <= entradas; i++) {
      if (i % 5 === 1) exigirSemJogo();
      await p.page.evaluate(() => {
        const c = document.getElementById("teste-quantas");
        if (c) { c.disabled = false; c.value = "1000"; }
      });
      await clicar(p, "#ed-testar", { relogio: false });
      await p.page.waitForFunction(() => !!window.testeDoEditor?.sim, null, { polling: 40, timeout: 60000 });
      await mouse(p.cdp, "mouseMoved", LONGE);

      // Entra em 3D e confirma 1.000 bolinhas
      await clicar(p, '[data-modo="3d"]', { relogio: false });
      const nBolinhas = await p.page.evaluate(() => window.testeDoEditor?.sim?.bolinhas?.length || 0);
      await clicar(p, "#teste-largar", { relogio: false });
      await dormir(280);
      // Alterna zoom em 3D com 1.000 bolinhas
      await p.page.evaluate((k) => {
        if (window.testeDoEditor?.cam) window.testeDoEditor.cam.zoom = k % 2 === 0 ? 0.65 : 1.05;
      }, i);
      await dormir(160);

      // No meio da pressão (entradas 7 e 14), simula perda e restauração de contexto do canvas durante a corrida 3D!
      if (i === 7 || i === 14) {
        const resCtx = await p.page.evaluate(async () => {
          const tela = document.getElementById("teste-tela");
          const ctx = tela.getContext("2d");
          const origLost = ctx.isContextLost ? ctx.isContextLost.bind(ctx) : () => false;
          // 1. Perda de contexto: isContextLost passa a retornar true e dispara contextlost
          ctx.isContextLost = () => true;
          tela.dispatchEvent(new Event("contextlost"));
          await new Promise((ok) => setTimeout(ok, 180));
          const erroDurantePerda = !!window.testeDoEditor?.erro;
          // 2. Restauração: limpa os canvases (simula o navegador devolvendo telas vazias), restaura isContextLost e dispara contextrestored
          ctx.isContextLost = origLost;
          ctx.clearRect(0, 0, tela.width, tela.height);
          for (const c of window.__s192Recursos.todosCanvasesVivos()) {
            try {
              const g = c.getContext("2d");
              if (g && c.width > 0 && c.height > 0) g.clearRect(0, 0, c.width, c.height);
              c.dispatchEvent(new Event("contextrestored"));
            } catch {}
          }
          // Espera > 1.1s para o setTimeout(refazer, 1000) também disparar e vários quadros redesenharem
          await new Promise((ok) => setTimeout(ok, 1250));
          const passosDepois = window.testeDoEditor?.sim?.passos || 0;
          const erroDepois = !!window.testeDoEditor?.erro;
          return { erroDurantePerda, erroDepois, passosDepois, modo: window.testeDoEditor?.modo };
        });
        const pngApos = await p.page.screenshot({ animations: "disabled" });
        const visivel = temConteudoNaoUniforme(pngApos);
        eventosContexto.push({ entrada: i, ...resCtx, telaRenderizadaAposRestauracao: visivel });
      }

      const passos = await p.page.evaluate(() => window.testeDoEditor?.sim?.passos || 0);
      await clicar(p, "#teste-voltar", { relogio: false });
      await dormir(120);

      if (i % 5 === 0 || i === entradas) {
        const am = await medir(i);
        am.nBolinhas = nBolinhas;
        am.passos = passos;
        amostras.push(am);
        console.log(`[P3-A ${nomeLado}] entrada ${i}/${entradas}: bol=${nBolinhas} passos=${passos} heap=${am.heapUsedMB}MB canvases=${am.canvasesVivos} (${am.canvasMB}MB) ouv=${am.ouvintesCDP} dom=${am.domNodesCDP}`);
      }
    }

    const erros = await coletarErrosPagina(p, srv);
    const consoleInesperados = erros.consoleErrors.filter((m) => !m.includes("o navegador tirou a tela do teste"));
    return {
      nomeLado,
      ref,
      pista,
      entradas,
      info,
      segundos: Math.round((Date.now() - t0) / 1000),
      amostras,
      eventosContexto,
      erros,
      consoleInesperados,
      semErros: erros.pageErrors.length === 0 && consoleInesperados.length === 0 && erros.unhandledRejections.length === 0 && erros.httpFalhas.length === 0,
    };
  } finally {
    if (p) await p.ctx.close().catch(() => {});
    await b.close().catch(() => {});
    srv.fechar();
  }
}

// Parte B: perda e restauração determinística do contexto (relógio controlado) comparando imagem V vs C
// no Editor (com lista de temas/miniaturas abertas) e no Testar 3D com 1.000 bolinhas!
async function rodarContextLostDeterministico({ refV = BASE, refC = CAND, pista = "cima1", salvarPngPasta = null }) {
  exigirSemJogo();
  const t0 = Date.now();
  const arvV = lerArvore(refV);
  const arvC = lerArvore(refC);
  const srv = await servir({ V: arvV, C: arvC });
  const { b, info } = await lancarChrome({ rendererLimit: 2 });
  let pV = null, pC = null;

  try {
    [pV, pC] = await Promise.all([
      abrirPagina(b, srv, "V", { relogio: true, semente: 777, rastrearRecursos: true }),
      abrirPagina(b, srv, "C", { relogio: true, semente: 777, rastrearRecursos: true }),
    ]);

    const etapas = [];
    const comparar = async (nome) => {
      const [fV, fC] = await Promise.all([capturarFoto(pV), capturarFoto(pC)]);
      const igual = fV.sha === fC.sha;
      const diff = igual ? { n: 0, maior: 0 } : diferenca(fV.png, fC.png);
      const visV = temConteudoNaoUniforme(fV.png), visC = temConteudoNaoUniforme(fC.png);
      if (!igual && salvarPngPasta) {
        garantirPasta(salvarPngPasta);
        writeFileSync(join(salvarPngPasta, `p3-ctx-${nome.replace(/[^a-z0-9]+/gi, "_")}-V.png`), fV.png);
        writeFileSync(join(salvarPngPasta, `p3-ctx-${nome.replace(/[^a-z0-9]+/gi, "_")}-C.png`), fC.png);
      }
      etapas.push({ nome, igual, visV, visC, shaV: fV.sha, shaC: fC.sha, diff });
      console.log(`[P3-B] ${nome}: igual=${igual} visV=${visV} visC=${visC} diffPixels=${diff.n}`);
    };

    // 1. Editor: abre pista, abre lista de temas (popula MINIATURAS), fecha lista de temas
    await Promise.all([abrirPista(pV.page, pista), abrirPista(pC.page, pista)]);
    await Promise.all([clicar(pV, "#ed-tema"), clicar(pC, "#ed-tema")]);
    await Promise.all([rodar(pV.page, 2), rodar(pC.page, 2)]);
    await comparar("editor-temas-antes-perda");

    // Simula perda + restauração no editor (limpa todos os canvases vivos + dispara contextrestored)
    const restaurarEditor = async (p) => {
      await p.page.evaluate(() => {
        for (const c of window.__s192Recursos.todosCanvasesVivos()) {
          try {
            const g = c.getContext("2d");
            if (g && c.width > 0 && c.height > 0) g.clearRect(0, 0, c.width, c.height);
            c.dispatchEvent(new Event("contextlost"));
            c.dispatchEvent(new Event("contextrestored"));
          } catch {}
        }
      });
      await rodar(p.page, 4, 400); // > 1s para disparar setTimeout(refazer, 1000)
    };
    await Promise.all([restaurarEditor(pV), restaurarEditor(pC)]);
    await comparar("editor-temas-apos-restauracao");

    // Fecha temas e compara o canvas da pista no editor
    await Promise.all([clicar(pV, "#ed-tema"), clicar(pC, "#ed-tema")]);
    await Promise.all([mouse(pV.cdp, "mouseMoved", LONGE), mouse(pC.cdp, "mouseMoved", LONGE)]);
    await comparar("editor-pista-apos-restauracao");

    // 2. Testar 3D com 1.000 bolinhas: entra, larga, roda 60 passos, perde e restaura contexto no meio!
    const entrar3D = async (p) => {
      await p.page.evaluate(() => {
        const c = document.getElementById("teste-quantas");
        if (c) { c.disabled = false; c.value = "1000"; }
      });
      await clicar(p, "#ed-testar");
      await p.page.waitForFunction(() => !!window.testeDoEditor?.sim, null, { polling: 30, timeout: 60000 });
      await clicar(p, '[data-modo="3d"]');
      await clicar(p, "#teste-largar");
      await mouse(p.cdp, "mouseMoved", LONGE);
      await p.page.evaluate(() => F.ate(60));
    };
    await Promise.all([entrar3D(pV), entrar3D(pC)]);
    await comparar("testar-3d-1000-antes-perda");

    const perderERestaurarTeste = async (p) => {
      await p.page.evaluate(() => {
        const tela = document.getElementById("teste-tela");
        const ctx = tela.getContext("2d");
        window.__origIsLost = ctx.isContextLost ? ctx.isContextLost.bind(ctx) : () => false;
        ctx.isContextLost = () => true;
        tela.dispatchEvent(new Event("contextlost"));
      });
      await rodar(p.page, 3, 50); // loop do teste detecta isContextLost
      const erroNaPerda = await p.page.evaluate(() => !!window.testeDoEditor?.erro);
      await p.page.evaluate(() => {
        const tela = document.getElementById("teste-tela");
        const ctx = tela.getContext("2d");
        ctx.isContextLost = window.__origIsLost;
        for (const c of window.__s192Recursos.todosCanvasesVivos()) {
          try {
            const g = c.getContext("2d");
            if (g && c.width > 0 && c.height > 0) g.clearRect(0, 0, c.width, c.height);
            c.dispatchEvent(new Event("contextrestored"));
          } catch {}
        }
      });
      await rodar(p.page, 4, 400); // > 1s para disparar setTimeout(refazer, 1000) e redesenhar
      await p.page.evaluate(() => F.ate(120));
      const estado = await p.page.evaluate(async () => {
        const s = window.testeDoEditor?.sim;
        return {
          erroNaPerda: false,
          erroDepois: !!window.testeDoEditor?.erro,
          passos: s?.passos || 0,
          bolinhas: s?.bolinhas?.length || 0,
          assinatura: s ? (await import("./fisica.js")).assinatura(s) : null,
        };
      });
      estado.erroNaPerda = erroNaPerda;
      return estado;
    };
    const [stV, stC] = await Promise.all([perderERestaurarTeste(pV), perderERestaurarTeste(pC)]);
    await comparar("testar-3d-1000-apos-restauracao");

    const [errV, errC] = await Promise.all([coletarErrosPagina(pV, srv), coletarErrosPagina(pC, srv)]);
    const inespV = errV.consoleErrors.filter((m) => !m.includes("o navegador tirou a tela do teste"));
    const inespC = errC.consoleErrors.filter((m) => !m.includes("o navegador tirou a tela do teste"));
    const semErros =
      errV.pageErrors.length === 0 && inespV.length === 0 && errV.unhandledRejections.length === 0 && errV.httpFalhas.length === 0 &&
      errC.pageErrors.length === 0 && inespC.length === 0 && errC.unhandledRejections.length === 0 && errC.httpFalhas.length === 0 &&
      errV.consoleErrors.length === errC.consoleErrors.length;
    const fisicaIgual = stV.assinatura === stC.assinatura && stV.passos === stC.passos;
    const todasImagensIguais = etapas.every((e) => e.igual && e.visV && e.visC);

    return {
      info,
      pista,
      segundos: Math.round((Date.now() - t0) / 1000),
      etapas,
      stV,
      stC,
      fisicaIgual,
      todasImagensIguais,
      errV,
      errC,
      inespV,
      inespC,
      semErros,
      passou: semErros && fisicaIgual && todasImagensIguais && !stC.erroDepois && stC.erroNaPerda,
    };
  } finally {
    if (pV) await pV.ctx.close().catch(() => {});
    if (pC) await pC.ctx.close().catch(() => {});
    await b.close().catch(() => {});
    srv.fechar();
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  baixarPrioridade();
  const { values: o } = parseArgs({
    options: {
      entradas: { type: "string", default: "20" },
      pista: { type: "string", default: "tudo-caro" },
      parte: { type: "string", default: "ambas" }, // A, B, ambas
      forcado: { type: "boolean", default: false },
      ladoC: { type: "string", default: CAND },
    },
  });
  garantirPasta(DADOS);
  let falhou = false;

  if (o.parte === "A" || o.parte === "ambas") {
    for (const [nome, ref] of [["V", BASE], ["C", o.ladoC]]) {
      const arq = join(DADOS, `p3-pressao3d-${nome}.json`);
      if (!o.forcado && existsSync(arq)) {
        const prev = JSON.parse(readFileSync(arq, "utf8"));
        console.log(`[P3-A] PULOU ${nome} (entradas=${prev.entradas}, semErros=${prev.semErros})`);
        if (!prev.semErros) falhou = true;
        continue;
      }
      const res = await rodarPressao3D({ nomeLado: nome, ref, pista: o.pista, entradas: +o.entradas });
      writeFileSync(arq, JSON.stringify(res, null, 2));
      if (!res.semErros || res.eventosContexto.some((e) => e.erroDepois || !e.telaRenderizadaAposRestauracao)) falhou = true;
    }
  }

  if (o.parte === "B" || o.parte === "ambas") {
    const arq = join(DADOS, "p3-contextlost-det.json");
    if (!o.forcado && existsSync(arq)) {
      const prev = JSON.parse(readFileSync(arq, "utf8"));
      console.log(`[P3-B] PULOU contextlost determinístico (passou=${prev.passou})`);
      if (!prev.passou) falhou = true;
    } else {
      const res = await rodarContextLostDeterministico({
        refV: BASE,
        refC: o.ladoC,
        pista: "cima1",
        salvarPngPasta: join(DADOS, "png-dif"),
      });
      writeFileSync(arq, JSON.stringify(res, null, 2));
      console.log("[P3-B] contextlost determinístico:", res.passou ? "PASSOU" : "DIFERENCA", JSON.stringify({ fisicaIgual: res.fisicaIgual, todasImagensIguais: res.todasImagensIguais, semErros: res.semErros }));
      if (!res.passou) falhou = true;
    }
  }

  process.exitCode = falhou ? 1 : 0;
}
