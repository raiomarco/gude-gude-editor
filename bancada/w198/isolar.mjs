// W198: Experiências controladas que separam os 24 PRs, o JIT do JavaScriptCore,
// o relógio síncrono em lote da prova (F.rodar) e o flush de DisplayList do Canvas 2D do WebKit.
// Uso: node bancada/w198/isolar.mjs <saida.json>
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { diferenca } from "../w186/png.mjs";
import {
  BASE, CAND, RELOGIO, abrirNavegador, abrirPagina, abrirPista, clicar,
  foto, lerLado, longe, resolverPlaywright, rodar, servir, trocar,
} from "../w186/comum.mjs";

const { positionals: [saida = "/tmp/isolar.json"] } = parseArgs({ allowPositionals: true });

const baseArv = lerLado(BASE);
const candArv = lerLado(CAND, { sondaAssinaturaWorker: true });

// 1) VW_DUMMY: v2.97 pura, mas com um module Worker Rapier ativo ao lado
const vwDummy = new Map(baseArv);
vwDummy.set("dummy-worker.js", Buffer.from(`
import RAPIER from "./rapier2d-compat-0.14.0.es.js";
self.onmessage = async () => { await RAPIER.init(); const b = new Float64Array(1400); postMessage({ b }, [b.buffer]); };
`));

// 2) C_LIMPAR / W_SEMLIMPAR: isola teste.desenho.limparSuperficie
const cLimpar = new Map(candArv);
cLimpar.set("externo.js", Buffer.from(trocar(cLimpar.get("externo.js").toString("utf8"), "teste.desenho.limparSuperficie = !!teste.motor;", "teste.desenho.limparSuperficie = true;", "cLimpar")));

const wSemLimpar = new Map(candArv);
wSemLimpar.set("externo.js", Buffer.from(trocar(wSemLimpar.get("externo.js").toString("utf8"), "teste.desenho.limparSuperficie = !!teste.motor;", "teste.desenho.limparSuperficie = false;", "wSemLimpar")));

// 3) C_ASYNC: candidata SEM Worker, apenas aguardando setTimeout(2) antes de desenhar o quadro
const cAsync = new Map(candArv);
cAsync.set("externo.js", Buffer.from(trocar(
  cAsync.get("externo.js").toString("utf8"),
  "if (!teste.erro) try { conferirCanvasDoTeste(); desenharQuadroDoTeste(agora); } catch (e) { mostrarErroDoTeste(e, \"desenhar a pista\"); }\n  if (teste.rodando) teste.quadro = requestAnimationFrame(quadro);",
  `if (!teste.erro) {
    const id = teste.quadro;
    teste.quadroPendente = (async () => { await new Promise((r) => setTimeout(r, 2)); conferirCanvasDoTeste(); desenharQuadroDoTeste(agora); })();
    teste.quadroPendente.finally(() => { teste.quadroPendente = null; if (teste.rodando && teste.quadro === id) teste.quadro = requestAnimationFrame(quadro); });
    return;
  }
  if (teste.rodando) teste.quadro = requestAnimationFrame(quadro);`,
  "cAsync"
)));

// 4) W_ADIANTADO: candidata COM Worker, adiantando 32 passos já na largada (fila pronta -> sem yield entre quadros de F.rodar)
const wAdiantado = new Map(candArv);
wAdiantado.set("teste-no-worker.js", Buffer.from(
  trocar(
    trocar(
      trocar(wAdiantado.get("teste-no-worker.js").toString("utf8"), "const JANELA_DE_PASSOS = 8;", "const JANELA_DE_PASSOS = 32;", "janela32"),
      "if (sim.largou) pedir(sim.passos + JANELA_DE_PASSOS);", "pedir(sim.passos + JANELA_DE_PASSOS);", "adiantarSempre"
    ),
    "abriu = true;\n      clearTimeout(temporizador);\n      resolver();",
    "abriu = true;\n      clearTimeout(temporizador);\n      motor.adiantar();\n      resolver();",
    "adiantarPronto"
  )
));

// Relógios alternativos aplicados à própria v2.97 pura (d0b95eca):
const RELOGIO_TIMEOUT = RELOGIO.replace(
  "for (const f of l) f(F.agora);",
  "for (const f of l) { await new Promise((ok) => st(ok, 2)); f(F.agora); }"
);
const RELOGIO_RAF = RELOGIO.replace(
  "for (let i = 0; i < n; i++) await F.quadro(ms);",
  "for (let i = 0; i < n; i++) { await F.quadro(ms); await F.pintar(); }"
);

const specs = { V: baseArv, VW_DUMMY: vwDummy, C: candArv, C_LIMPAR: cLimpar, C_ASYNC: cAsync, W: candArv, W_SEMLIMPAR: wSemLimpar, W_ADIANTADO: wAdiantado };

async function medirLargada3d(b, srv, rotulo, lado, opcoesPagina, usaWorker, extra = {}) {
  const p = await abrirPagina(b, srv, lado, opcoesPagina);
  const { page } = p;
  if (extra.dummyWorker) {
    await page.evaluate(async () => {
      const w = new Worker("./dummy-worker.js", { type: "module" });
      await new Promise((ok) => { w.onmessage = () => ok(); w.postMessage(1); });
      window._dw = w;
    });
  }
  const l = [];
  await abrirPista(page, "cima4-corte");
  await clicar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
  if (extra.esperarFila) await new Promise((r) => setTimeout(r, 150));
  await page.mouse.move(...longe);
  await rodar(page, 2);
  if (extra.esperarFila) await new Promise((r) => setTimeout(r, 150));
  await foto(p, "largada, 2D", l, { usarSondaWorker: usaWorker });
  await clicar(p, '[data-modo="3d"]');
  await page.mouse.move(...longe);
  await rodar(page, 1);
  if (extra.esperarFila) await new Promise((r) => setTimeout(r, 150));
  await foto(p, "largada, 3D", l, { usarSondaWorker: usaWorker });

  const internos = await page.evaluate(() => {
    const d = testeDoEditor.desenho;
    const hashCanvas = (c) => {
      if (!c || !c.width || !c.height) return null;
      const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let a = 0x811c9dc5;
      for (let i = 0; i < data.length; i++) a = Math.imul(a ^ data[i], 0x01000193);
      return `${c.width}x${c.height}:${(a >>> 0).toString(16)}`;
    };
    const ladrilhos = {};
    for (const [k, t] of d.ladrilhos.entries()) ladrilhos[k] = hashCanvas(t.canvas);
    const ctx = document.getElementById("teste-tela").getContext("2d");
    return {
      px597_422: [...ctx.getImageData(597, 422, 1, 1).data],
      px737_451: [...ctx.getImageData(737, 451, 1, 1).data],
      ladrilho_m5_0_0: ladrilhos["-5|0|0"],
      ladrilhos,
    };
  });
  await p.ctx.close();
  return { rotulo, png3d: l[1].png, sha3d: l[1].sha, internos };
}

const srv = await servir(specs);
const { b, info } = await abrirNavegador("webkit");
const resultados = [];

try {
  resultados.push(await medirLargada3d(b, srv, "V", "V", { dpr: 1 }, false));
  resultados.push(await medirLargada3d(b, srv, "V_TIMEOUT", "V", { dpr: 1, initScript: RELOGIO_TIMEOUT }, false));
  resultados.push(await medirLargada3d(b, srv, "V_RAF", "V", { dpr: 1, initScript: RELOGIO_RAF }, false));
  resultados.push(await medirLargada3d(b, srv, "VW_DUMMY", "VW_DUMMY", { dpr: 1 }, false, { dummyWorker: true }));
  resultados.push(await medirLargada3d(b, srv, "C", "C", { dpr: 1 }, false));
  resultados.push(await medirLargada3d(b, srv, "C_LIMPAR", "C_LIMPAR", { dpr: 1 }, false));
  resultados.push(await medirLargada3d(b, srv, "C_ASYNC", "C_ASYNC", { dpr: 1 }, false));
  resultados.push(await medirLargada3d(b, srv, "W", "W", { dpr: 1, query: "?worker=1" }, true));
  resultados.push(await medirLargada3d(b, srv, "W_SEMLIMPAR", "W_SEMLIMPAR", { dpr: 1, query: "?worker=1" }, true));
  resultados.push(await medirLargada3d(b, srv, "W_ADIANTADO", "W_ADIANTADO", { dpr: 1, query: "?worker=1" }, true, { esperarFila: true }));
} finally {
  await b.close();
}

// Também testar com DFG/FTL JIT desligados no JavaScriptCore
const pw = await import(pathToFileURL(resolverPlaywright()).href);
const bNoJit = await pw.webkit.launch({ headless: true, env: { ...process.env, JSC_useDFGJIT: "false", JSC_useFTLJIT: "false" } });
try {
  resultados.push(await medirLargada3d(bNoJit, srv, "V_SEM_DFG_FTL", "V", { dpr: 1 }, false));
  resultados.push(await medirLargada3d(bNoJit, srv, "W_SEM_DFG_FTL", "W", { dpr: 1, query: "?worker=1" }, true));
} finally {
  await bNoJit.close();
  srv.fechar();
}

const ref = resultados[0];
const tabela = resultados.map((r) => ({
  rotulo: r.rotulo,
  difContraV: ref.sha3d === r.sha3d ? { n: 0 } : diferenca(ref.png3d, r.png3d),
  px597_422: r.internos.px597_422,
  px737_451: r.internos.px737_451,
  ladrilho_m5_0_0: r.internos.ladrilho_m5_0_0,
}));

writeFileSync(saida, JSON.stringify({ info, base: BASE, candidata: CAND, tabela }, null, 2) + "\n");
console.log(JSON.stringify(tabela, null, 2));
