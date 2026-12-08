import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentar } from "./instrumentar.mjs";
import { abrir, janela } from "./pagina.mjs";

const candidata = process.argv[2] ?? "8f90a09";
const base = "a174470";
const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const escopo = process.env.F73_SCOPE;
const copias = { base, candidata, "candidata-sem-worker": candidata };
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", svg: "image/svg+xml", json: "application/json", woff2: "font/woff2" };
const cache = new Map();
const ler = (ref, caminho) => execFileSync("git", ["show", ref + ":" + caminho], {
  cwd: raiz, maxBuffer: 10 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
});

function substituir(texto, alvo, novo) {
  assert(texto.includes(alvo), "Alvo ausente no diag: " + alvo.slice(0, 60));
  return texto.replace(alvo, novo);
}

function injetarDiag(arquivo, texto) {
  if (arquivo === "teste-worker.js") {
    texto = `const _f78W = {
  produzirMsgs: 0, passosProduzidos: 0, passoMs: [], retratoPassoMs: [],
  bytesEnviados: 0, buffersDestacados: 0, totalRetratos: 0, cortes: [],
};\n` + texto;
    texto = substituir(texto,
      "  postMessage({\n    acao, rodada: pedido.rodada, revisao, passos, tempo, tempoDaLargada, largou, porteira: !!sim.porteira,\n    numeros, extras, eventos, pedacos, totalDeChoques, choques: sim.choques, ...queda,\n    ...(enviarGrade && { gradeDosPisos: sim.gradeDosPisos }),\n  }, [numeros.buffer]);",
      `  const _bytes = numeros.byteLength;
  const _tEnvio = performance.timeOrigin + performance.now();
  _f78W.bytesEnviados += _bytes;
  _f78W.totalRetratos++;
  postMessage({
    acao, rodada: pedido.rodada, revisao, passos, tempo, tempoDaLargada, largou, porteira: !!sim.porteira,
    numeros, extras, eventos, pedacos, totalDeChoques, choques: sim.choques, ...queda,
    ...(enviarGrade && { gradeDosPisos: sim.gradeDosPisos }),
    _tEnvio, _bytes, ...(acao === "acao" && { _f78W }),
  }, [numeros.buffer]);
  if (numeros.byteLength === 0) _f78W.buffersDestacados++;`
    );
    texto = substituir(texto,
      `function voltarAoPasso(alvo) {
  const rapier = sim.RAPIER;
  liberar(sim);
  sim = criarSimulacao(rapier, pista, pedido.opcoes);
  let i = 0;
  for (let n = 0; n <= alvo; n++) {
    while (acoes[i]?.passo === n) aplicarAcao(acoes[i++]);
    if (n < alvo) passo(sim);
  }
}`,
      `function voltarAoPasso(alvo) {
  const t0 = performance.now();
  const rapier = sim.RAPIER;
  liberar(sim);
  sim = criarSimulacao(rapier, pista, pedido.opcoes);
  const tCriar = performance.now();
  let i = 0, passosReplay = 0;
  for (let n = 0; n <= alvo; n++) {
    while (acoes[i]?.passo === n) aplicarAcao(acoes[i++]);
    if (n < alvo) { passo(sim); passosReplay++; }
  }
  const tFim = performance.now();
  return { criarMs: tCriar - t0, replayMs: tFim - tCriar, totalVoltarMs: tFim - t0, passosReplay };
}`
    );
    texto = substituir(texto,
      `    } else if (m.acao === "produzir" && sim && m.revisao === revisao) {
      while (sim.passos < m.ate) {
        passo(sim);
        retrato("passo");
      }`,
      `    } else if (m.acao === "produzir" && sim && m.revisao === revisao) {
      _f78W.produzirMsgs++;
      while (sim.passos < m.ate) {
        const t0 = performance.now();
        passo(sim);
        const t1 = performance.now();
        retrato("passo");
        const t2 = performance.now();
        _f78W.passosProduzidos++;
        _f78W.passoMs.push(t1 - t0);
        _f78W.retratoPassoMs.push(t2 - t1);
      }`
    );
    texto = substituir(texto,
      `    } else if ((m.acao === "largar" || m.acao === "corte") && sim) {
      const cortou = m.acao === "corte";
      const recuou = sim.passos > m.passo;
      if (recuou) voltarAoPasso(m.passo);
      revisao = m.revisao;
      acoes.push({ acao: m.acao, ids: m.ids, passo: m.passo });
      aplicarAcao(m);
      Object.assign(enviados, m.enviados);
      retrato("acao", m.enviarGrade || cortou || recuou, cortou || recuou);`,
      `    } else if ((m.acao === "largar" || m.acao === "corte") && sim) {
      const tChegou = performance.timeOrigin + performance.now();
      const t0 = performance.now();
      const cortou = m.acao === "corte";
      const passoAntes = sim.passos;
      const recuou = sim.passos > m.passo;
      const infoVoltar = recuou ? voltarAoPasso(m.passo) : { criarMs: 0, replayMs: 0, totalVoltarMs: 0, passosReplay: 0 };
      revisao = m.revisao;
      acoes.push({ acao: m.acao, ids: m.ids, passo: m.passo });
      const tAcao0 = performance.now();
      aplicarAcao(m);
      const tAcao1 = performance.now();
      Object.assign(enviados, m.enviados);
      if (cortou) {
        _f78W.cortes.push({
          passoPedido: m.passo, passoWorkerAntes: passoAntes,
          descartados: Math.max(0, passoAntes - m.passo),
          esperaFilaWorkerMs: m._tEnvioAcao ? tChegou - m._tEnvioAcao : null,
          ...infoVoltar, derrubarMs: tAcao1 - tAcao0,
          ateRetratoMs: tAcao1 - t0,
        });
      }
      retrato("acao", m.enviarGrade || cortou || recuou, cortou || recuou);`
    );
  } else if (arquivo === "teste-no-worker.js") {
    texto = `window.f78Diag = {
  ipcPassoMs: [], ipcAcaoMs: [], aplicarRetratoMs: [], bytesRecebidos: 0,
  filaHits: 0, filaMisses: 0, filaDescartadaNosCortes: [], cortesRttMs: [],
  quadrosDetalhe: [], tirarBlocoMs: [], getImageDataCorrida: 0, worker: null,
};\n` + texto;
    texto = substituir(texto,
      "function aplicarRetrato(sim, m) {",
      `function aplicarRetrato(sim, m) {
  const _tRec = performance.timeOrigin + performance.now();
  const _tAp0 = performance.now();
  if (m._tEnvio) {
    (m.acao === "acao" ? window.f78Diag.ipcAcaoMs : window.f78Diag.ipcPassoMs).push(_tRec - m._tEnvio);
  }
  if (m._bytes) window.f78Diag.bytesRecebidos += m._bytes;
  if (m._f78W) window.f78Diag.worker = m._f78W;`
    );
    texto = substituir(texto,
      "\n}\n\nlet sessao;",
      `\n  window.f78Diag.aplicarRetratoMs.push(performance.now() - _tAp0);\n}\n\nlet sessao;`
    );
    texto = substituir(texto,
      "      if (m) {\n        aplicarRetrato(sim, m);\n        fila.delete(alvo);\n        return null;\n      }",
      "      if (m) {\n        window.f78Diag.filaHits++;\n        aplicarRetrato(sim, m);\n        fila.delete(alvo);\n        return null;\n      }\n      window.f78Diag.filaMisses++;"
    );
    texto = substituir(texto,
      "    fila.clear();\n    pedidoAte = sim.passos;",
      "    if (acao === 'corte') window.f78Diag.filaDescartadaNosCortes.push(fila.size);\n    fila.clear();\n    pedidoAte = sim.passos;"
    );
    texto = substituir(texto,
      "    worker.postMessage({ acao, rodada, revisao: ++revisao, passo: sim.passos, ids, enviados });\n    return pendente.pronto;",
      `    const _tEnvioAcao = performance.timeOrigin + performance.now();
    const _tRtt0 = performance.now();
    if (acao === "corte") pendente.pronto.then(() => window.f78Diag.cortesRttMs.push(performance.now() - _tRtt0));
    worker.postMessage({ acao, rodada, revisao: ++revisao, passo: sim.passos, ids, enviados, _tEnvioAcao });
    return pendente.pronto;`
    );
  } else if (arquivo === "externo.js" && texto.includes("async function desenharQuadroDoWorker")) {
    texto = substituir(texto,
      `  const acao = motor.esperarAcao();
  let esperou = !!acao;
  if (acao && !await acao) return;`,
      `  const _q0 = performance.now();
  const acao = motor.esperarAcao();
  let esperou = !!acao;
  if (acao && !await acao) return;
  const _qAposAcao = performance.now();`
    );
    texto = substituir(texto,
      "  pintarQuadroDoTeste(sim, agora, cam, modo);\n}",
      `  const _qAntesPintar = performance.now();
  pintarQuadroDoTeste(sim, agora, cam, modo);
  const _qFim = performance.now();
  if (window.f78Diag && window.f69?.quadro) {
    window.f78Diag.quadrosDetalhe.push({
      passo: sim.passos,
      esperarAcaoMs: _qAposAcao - _q0,
      avancarMs: _qAntesPintar - _qAposAcao,
      pintarMs: _qFim - _qAntesPintar,
      totalMs: _qFim - _q0,
      limparSuperficie: Boolean(teste.desenho?.limparSuperficie),
    });
  }
}`
    );
  } else if (arquivo === "desenho.js") {
    texto = substituir(texto,
      "tirarBlocoDoDesenho(d, id, z, dpr, vis, queda.agora - (queda.hora.get(id) ?? -99) < FADE_DO_BLOCO);",
      "{ const _tb0 = performance.now(); tirarBlocoDoDesenho(d, id, z, dpr, vis, queda.agora - (queda.hora.get(id) ?? -99) < FADE_DO_BLOCO); window.f78Diag?.tirarBlocoMs.push(performance.now() - _tb0); }"
    );
    texto = `if (typeof CanvasRenderingContext2D !== "undefined") {
  const _origGid = CanvasRenderingContext2D.prototype.getImageData;
  CanvasRenderingContext2D.prototype.getImageData = function(...a) {
    if (window.f78Diag && window.f69?.quadro) window.f78Diag.getImageDataCorrida++;
    return _origGid.apply(this, a);
  };
}
if (typeof OffscreenCanvasRenderingContext2D !== "undefined") {
  const _origOffGid = OffscreenCanvasRenderingContext2D.prototype.getImageData;
  OffscreenCanvasRenderingContext2D.prototype.getImageData = function(...a) {
    if (window.f78Diag && window.f69?.quadro) window.f78Diag.getImageDataCorrida++;
    return _origOffGid.apply(this, a);
  };
}\n` + texto;
  }
  return texto;
}

const servidor = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/") return res.setHeader("Content-Type", "text/html").end("<!doctype html><body>");
  const [, id, ...partes] = url.split("/");
  const arquivo = partes.join("/");
  if (!/^[\w./-]+$/.test(arquivo) || partes.includes("..") || (id !== "apoio" && !copias[id])) {
    return res.writeHead(404).end();
  }
  try {
    if (!cache.has(url)) {
      let corpo;
      if (id === "apoio") {
        corpo = arquivo === "camera.mjs" ? readFileSync(new URL("./camera.mjs", import.meta.url)) :
          ler("bancada-2.9", "bancada/" + arquivo);
        if (arquivo === "queda/queda.mjs") corpo = corpo.toString() + "\nexport { lugaresEspalhados };\n";
      } else {
        corpo = ler(copias[id], arquivo).toString();
        if (["externo.js", "desenho.js", "teste-no-worker.js", "teste-worker.js", "bolinhas.js"].includes(arquivo)) {
          corpo = instrumentar(arquivo, corpo, "janela", undefined);
          if (id === "candidata") corpo = injetarDiag(arquivo, corpo);
        }
      }
      cache.set(url, corpo);
    }
    res.setHeader("Content-Type", tipos[arquivo.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(url));
  } catch (erro) {
    console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + servidor.address().port;
const launcher = fileURLToPath(new URL("chromium.sh", import.meta.url));

let browser;
try {
  const args = [
    "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan",
    "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface",
    "--ozone-platform=x11", "--window-size=1366,800",
  ];
  browser = await chromium.launch({ executablePath: launcher, headless: false, args });
  const cdpBrowser = await browser.newBrowserCDPSession();
  const { gpu: info } = await cdpBrowser.send("SystemInfo.getInfo");
  assert.equal(info.featureStatus["2d_canvas"], "enabled");
  assert.match(info.auxAttributes.glRenderer, /NVIDIA/i);

  for (const pista of ["tudo-caro", "cima4"]) {
    const caso = { pista, queda: true, dpr: 1, nome: `${pista}-queda-1`, w: 1280, h: 720 };
    for (const [id, worker] of [["candidata", true], ["candidata-sem-worker", false], ["base", false]]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const pagina = await context.newPage();
      const erros = [];
      pagina.on("pageerror", e => erros.push(e.message));
      try {
        await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
        await pagina.goto(`${origem}/${id}/index.html${worker ? "?worker=1" : ""}`);
        await pagina.waitForFunction(() => window.f69 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });
        const config = await pagina.evaluate(abrir, { ...caso, worker, espalhar: true, somenteAbertura: false });
        const cdp = await context.newCDPSession(pagina);
        const completo = new Promise(ok => cdp.once("Tracing.tracingComplete", ok));
        await cdp.send("Tracing.start", {
          categories: "devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,benchmark,gpu",
          transferMode: "ReturnAsStream",
        });
        const r = await pagina.evaluate(janela, { ...caso, worker, perfil: true, ms: 2500 });
        const f78Diag = await pagina.evaluate(() => window.f78Diag ?? null);
        await cdp.send("Tracing.end");
        const { stream } = await completo;
        const pedacos = [];
        while (true) {
          const p = await cdp.send("IO.read", { handle: stream });
          pedacos.push(Buffer.from(p.data, p.base64Encoded ? "base64" : "utf8"));
          if (p.eof) break;
        }
        await cdp.send("IO.close", { handle: stream });
        const tracePath = join(process.env.TMPDIR, `trace-${id}-${caso.nome}.json`);
        writeFileSync(tracePath, Buffer.concat(pedacos));
        assert.deepEqual(erros, []);
        console.log(JSON.stringify({ tipo: "diag", id, worker, caso, config, carga: loadavg()[0], ...r, f78Diag, tracePath }));
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
