// F136 — Prova 5: Medição A/B/A' com 7 trios intercalados (A,B,A' nos ímpares; A',B,A nos pares).
// Mede o tempo de imaPara (ms) e de um quadro de arrasto completo no Chromium (pointermove + quadro, ms).
import assert from "node:assert/strict";
import { appendFileSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { execFileSync } from 'node:child_process';

const [baseArg, alvoArg] = process.argv.slice(2);
if (!baseArg || !alvoArg) {
  console.error("Uso: node medir-ganho.mjs <pasta-base-A> <pasta-alvo-B>");
  process.exit(2);
}
// Três lados independentes: A (base), B (candidata), A' (base em contexto separado)
const pastas = {
  A: baseArg,
  B: alvoArg,
  A2: baseArg,
};
const dirBancada = path.resolve(import.meta.dirname, '..');
const gravar = obj => appendFileSync(process.env.ARC_SAIDA, JSON.stringify(obj)+'\n');

const corePath = process.env.PLAYWRIGHT_CORE ||
  path.join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const { chromium } = await import(pathToFileURL(corePath).href);

const pistasExtras = {
  "tudo-caro": JSON.parse(readFileSync(path.join(dirBancada, "pistas-estresse/tudo-caro.json"), "utf8")),
  "canhoes-198": JSON.parse(readFileSync(path.join(dirBancada, "pistas-estresse/canhoes-198.json"), "utf8")),
};

const recursos = new Map();
const server = createServer((req, res) => {
  const [lado, ...partes] = new URL(req.url, "http://127.0.0.1").pathname.slice(1).split("/");
  const raiz = pastas[lado], nome = partes.join("/");
  if (!raiz || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
  const ext = path.extname(nome);
  res.setHeader("Content-Type", ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2" })[ext] || "application/octet-stream");
  try {
    const chave=`${raiz}:${nome}`;
    if(!recursos.has(chave)) {
      let fonte,erro;
      for(let tentativa=0;tentativa<3;tentativa++) { try { fonte=execFileSync('git',['show',chave],{maxBuffer:32*1024*1024,windowsHide:true,stdio:['ignore','pipe','pipe']}); break; } catch(e) { erro=e; } }
      if(!fonte) throw erro;
      if(nome==='editor.js') fonte=Buffer.from(fonte.toString('utf8')+"\nwindow.__f136 = { quadro, abrirDefinicao, reanalisar, reanalisarRapido, paraTela, blocoEm, estadoArraste: () => arraste, marcar: (ids) => { marcados = new Set(ids); } };\n");
      recursos.set(chave,fonte);
    }
    const fonte=recursos.get(chave);
    res.end(fonte);
  } catch(e) { console.error(`Falha ao servir ${raiz}:${nome}: ${e}`); res.writeHead(404).end(); }
});

await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
const origem = `http://127.0.0.1:${server.address().port}`;

try {
  async function abrirLado(browser, lado) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
    await ctx.addInitScript({ content: "window.requestAnimationFrame = () => 0;" });
    const page = await ctx.newPage();
    await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
    await page.evaluate(async () => {
      window.B = await import("./blocos.js");
      window.ed = window.editorDeCima;
      await document.fonts.ready;
      document.querySelector(".ext-botoes button").click();
      document.querySelector("#ed-atalhos").hidden = true;
    });
    return page;
  }

  // Matriz completa de casos: 3 pistas grandes (1, 20, 50) + pista pequena cima1 (1, 5), com e sem encaixe perto
  const casos = [];
  for (const pista of ["canhoes-198", "cima4", "tudo-caro"]) {
    for (const blocos of [1, 20, 50]) {
      for (const encaixe of [true, false]) {
        casos.push({ pista, blocos, encaixe });
      }
    }
  }
  for (const blocos of [1, 5]) {
    for (const encaixe of [true, false]) {
      casos.push({ pista: "cima1", blocos, encaixe });
    }
  }

  async function prepararCaso(page, caso) {
    return await page.evaluate(({ caso, extras }) => {
      const { B, ed, __f136 } = window;
      const def = B.PISTAS_OFICIAIS[caso.pista] || extras[caso.pista];
      __f136.abrirDefinicao(def);
      document.getElementById("ed-ima").checked = true;
      document.querySelector("#ed-atalhos").hidden = true;

      // Escolhe o grupo de tamanho caso.blocos:
      // - em canhoes-198: blocos contíguos a partir do índice 2 (todos soltos)
      // - nas demais: blocos alternados (2, 4, ..., 2*tam) para preservar a pista original e abrir pontas reais
      const todos = ed.rascunho.blocos;
      const ids = [];
      if (caso.pista === "canhoes-198") {
        for (let i = 2; i < todos.length && ids.length < caso.blocos; i++) ids.push(todos[i].id);
      } else if (caso.pista === "cima1") {
        // Pista pequena (16 blocos): contíguos para manter < 16 pontas livres (caminho linear sem grade!)
        for (let i = 2; i < todos.length - 1 && ids.length < caso.blocos; i++) ids.push(todos[i].id);
      } else {
        for (let i = 2; i < todos.length - 1 && ids.length < caso.blocos; i += 2) ids.push(todos[i].id);
      }
      if (ids.length !== caso.blocos) throw new Error(`Não conseguiu selecionar ${caso.blocos} blocos em ${caso.pista}`);

      const setMov = new Set(ids);
      const ocup = new Set();
      for (const [a, b, i, j] of ed.analise.ligacoes || []) {
        if (!setMov.has(a) && !setMov.has(b)) { ocup.add(`${a}:s${i}`); ocup.add(`${b}:e${j}`); }
      }

      // Procura uma saída parada livre e NÃO tomada para usar como alvo no modo com-encaixe
      const parados = todos.filter((b) => !setMov.has(b.id));
      const conParados = new Map(parados.map((q) => [q.id, B.conexoesDoBloco(q)]));
      const ehTomada = (qid, p) => {
        for (const [oid, ko] of conParados) {
          if (oid === qid) continue;
          for (const o of [...ko.entradas, ...ko.saidas]) if (Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 42) return true;
        }
        return false;
      };

      const principal = todos.find((b) => b.id === ids[0]);
      const cPrincipal = B.conexoesDoBloco(principal);
      let minhaCon = cPrincipal.entrada, alvoCon = null;
      if (minhaCon) {
        for (const q of parados) {
          const kq = conParados.get(q.id);
          for (let i = 0; i < kq.saidas.length; i++) {
            if (!ocup.has(`${q.id}:s${i}`) && !ehTomada(q.id, kq.saidas[i].p)) { alvoCon = kq.saidas[i]; break; }
          }
          if (alvoCon) break;
        }
      }
      if (!alvoCon && cPrincipal.saida) {
        minhaCon = cPrincipal.saida;
        for (const q of parados) {
          const kq = conParados.get(q.id);
          for (let j = 0; j < kq.entradas.length; j++) {
            if (!ocup.has(`${q.id}:e${j}`) && !ehTomada(q.id, kq.entradas[j].p)) { alvoCon = kq.entradas[j]; break; }
          }
          if (alvoCon) break;
        }
      }
      if (!alvoCon) throw new Error(`Sem ponta alvo livre em ${caso.pista}`);

      // Acha um ponto garantidamente clicável dentro do bloco principal na posição original
      const infoPrin0 = ed.analise.pista.blocos.find((x) => x.id === principal.id);
      let pegaW0 = null;
      for (const f of infoPrin0.formas) {
        let sx = 0, sy = 0;
        for (const [x, y] of f) { sx += x; sy += y; }
        const cand = [sx / f.length, sy / f.length];
        if (__f136.blocoEm(cand[0], cand[1]) === principal.id) { pegaW0 = cand; break; }
        for (let k = 0; k < f.length; k++) {
          const p2 = [cand[0] * 0.3 + f[k][0] * 0.7, cand[1] * 0.3 + f[k][1] * 0.7];
          if (__f136.blocoEm(p2[0], p2[1]) === principal.id) { pegaW0 = p2; break; }
        }
        if (pegaW0) break;
      }
      if (!pegaW0) throw new Error(`Sem ponto clicável em ${caso.pista} bloco ${principal.id}`);

      const zoom = 0.45;
      const cx = ed.analise.pista.caixa;
      const saltoLivre = (cx.x2 - cx.x1) + 8000;
      const dxAlvo = caso.encaixe
        ? (alvoCon.p[0] + 18 - minhaCon.p[0])
        : saltoLivre;
      const dyAlvo = caso.encaixe
        ? (alvoCon.p[1] - 14 - minhaCon.p[1])
        : 0;
      const camAlvo = caso.encaixe
        ? [alvoCon.p[0], alvoCon.p[1]]
        : [pegaW0[0] + saltoLivre, pegaW0[1]];

      const origens = ids.map((id) => {
        const b = todos.find((x) => x.id === id);
        return { id, x: b.x, y: b.y, giro: b.params.giro || 0 };
      });

      window.__casoF136 = { ids, setMov, origens, dxAlvo, dyAlvo, encaixe: caso.encaixe, principalId: principal.id, pegaW0, camAlvo, zoom };
      return { nBlocosPista: todos.length, nMovendo: ids.length };
    }, { caso, extras: pistasExtras });
  }

  async function medirUmaTomada(page, repsIma, repsQuadro) {
    return await page.evaluate(({ repsIma, repsQuadro }) => {
      const { ed, __f136, __casoF136 } = window;
      const { ids, setMov, origens, dxAlvo, dyAlvo, encaixe, pegaW0, camAlvo, zoom } = __casoF136;
      const porId = new Map(ed.rascunho.blocos.map((b) => [b.id, b]));

      const restaurar = (dx = 0, dy = 0) => {
        for (let i = 0; i < origens.length; i++) {
          const o = origens[i], b = porId.get(o.id);
          b.x = o.x + dx; b.y = o.y + dy; b.params.giro = o.giro;
        }
      };

      // 1) Medição isolada de imaPara na posição pré-snap (exatamente como pointermove a invoca)
      ed.cam.zoom = zoom;
      ed.cam.x = camAlvo[0];
      ed.cam.y = camAlvo[1];
      restaurar(dxAlvo, dyAlvo);
      const check = ed.imaPara(setMov);
      if (Boolean(check) !== encaixe) {
        throw new Error(`Estado de encaixe inesperado em imaPara: esperava ${encaixe}, obteve ${Boolean(check)}`);
      }
      ed.imaPara(setMov);
      const t0Ima = performance.now();
      for (let k = 0; k < repsIma; k++) ed.imaPara(setMov);
      const msIma = (performance.now() - t0Ima) / repsIma;

      // 2) Medição de um quadro de arrasto completo no Chromium (pointermove + quadro)
      restaurar(0, 0);
      __f136.reanalisarRapido();
      __f136.marcar(ids);
      // Posiciona câmera sobre pegaW0 para iniciar pointerdown limpo na peça principal
      ed.cam.x = pegaW0[0];
      ed.cam.y = pegaW0[1] + 100;
      ed.cam.zoom = zoom;
      __f136.quadro(performance.now());

      const tela = document.getElementById("ed-tela");
      const rect = tela.getBoundingClientRect();
      const ev = (tipo, x, y, buttons = 1) =>
        new PointerEvent(tipo, { pointerId: 1, pointerType: "mouse", button: 0, buttons, shiftKey: true, clientX: x, clientY: y, bubbles: true });

      const [px0, py0] = __f136.paraTela(pegaW0[0], pegaW0[1]);
      tela.dispatchEvent(ev("pointerdown", rect.left + px0, rect.top + py0, 1));

      // Move câmera para a região alvo da medição e faz 1 quadro de aquecimento
      ed.cam.x = camAlvo[0];
      ed.cam.y = camAlvo[1];
      const [px1, py1] = __f136.paraTela(pegaW0[0] + dxAlvo, pegaW0[1] + dyAlvo);
      tela.dispatchEvent(ev("pointermove", rect.left + px1 - 1, rect.top + py1 - 1, 1));
      __f136.quadro(performance.now());

      const arr = __f136.estadoArraste();
      if (!arr || arr.tipo !== "mover" || !arr.moveu || Boolean(arr.encaixou) !== encaixe) {
        throw new Error(`Arrasto inválido no quadro: ${JSON.stringify({ tipo: arr?.tipo, moveu: arr?.moveu, encaixou: arr?.encaixou, esperado: encaixe })}`);
      }

      const t0Quadro = performance.now();
      for (let k = 0; k < repsQuadro; k++) {
        const osc = (k % 2) * 1.5;
        tela.dispatchEvent(ev("pointermove", rect.left + px1 + osc, rect.top + py1 - osc, 1));
        __f136.quadro(performance.now());
      }
      const msQuadro = (performance.now() - t0Quadro) / repsQuadro;

      // Encerra o gesto fora da biblioteca para não apagar nada e restaura as origens
      tela.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, pointerType: "mouse", bubbles: true }));
      restaurar(0, 0);
      __f136.reanalisarRapido();
      return { msIma, msQuadro };
    }, { repsIma, repsQuadro });
  }

  const mediana = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };

  let indiceCaso = 0;
  for (const caso of casos) {
    const atual=indiceCaso++;
    if (atual < Number(process.env.ARC_PULAR_CASOS || 0) || (process.env.ARC_CASO_INDICE !== undefined && atual !== Number(process.env.ARC_CASO_INDICE))) continue;
    // Calibra repetições por tomada para manter precisão alta e tempo total enxuto
    const repsIma = (caso.pista === "canhoes-198" && caso.blocos >= 20) ? 4 : (caso.blocos >= 20 ? 10 : 25);
    const repsQuadro = 4;

    const trios = [];
    let ambienteFinal;
    const trioInicial=Number(process.env.ARC_TRIO_INICIO || 1);
    for (let t = trioInicial; t < trioInicial + Number(process.env.ARC_TRIOS || (caso.blocos === 1 ? 15 : 7)); t++) {
      // Ordem A,B,A' nos ímpares e A',B,A nos pares
      const ordem = t % 2 === 1 ? ["A", "B", "A2"] : ["A2", "B", "A"];
      const med = {};
      const loadAntes = loadavg()[0];
      for (const lado of ordem) {
       for(let tentativa=1;tentativa<=3;tentativa++) {
        const amb=JSON.parse(execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/ambiente.ps1',import.meta.url)),'-Raiz',String(process.pid)],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']}));
        const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
        let iniciouMedicao=false;
        try {
          execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
          const cdp=await browser.newBrowserCDPSession(); const {gpu}=await cdp.send('SystemInfo.getInfo');
          const page=await abrirLado(browser,lado); await prepararCaso(page,caso);
          execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
          await medirUmaTomada(page, Math.min(3,repsIma), 2);
          iniciouMedicao=true;
          const inicioMedida=new Date().toISOString();
          med[lado]=await medirUmaTomada(page,repsIma,repsQuadro); ambienteFinal=amb;
          const fimMedida=new Date().toISOString();
          gravar({tipo:'tomada',...caso,trio:t,lado,...amb,inicioMedida,fimMedida,renderer:gpu.auxAttributes?.glRenderer,canvas:gpu.featureStatus?.['2d_canvas'],...med[lado]});
          break;
        } catch(e) {
          if(iniciouMedicao || tentativa===3)throw e;
          console.error(`Preparação falhou, tentativa ${tentativa}: ${e}`);
        } finally { await browser.close(); }
       }
      }
      const loadDepois = loadavg()[0];
      const load1 = +((loadAntes + loadDepois) / 2).toFixed(2);

      const mIma = (med.A.msIma + med.A2.msIma) / 2;
      const ganhoIma = 100 * (mIma - med.B.msIma) / mIma;
      const ruidoIma = 100 * Math.abs(med.A.msIma - med.A2.msIma) / mIma;

      const mQuadro = (med.A.msQuadro + med.A2.msQuadro) / 2;
      const ganhoQuadro = 100 * (mQuadro - med.B.msQuadro) / mQuadro;
      const ruidoQuadro = 100 * Math.abs(med.A.msQuadro - med.A2.msQuadro) / mQuadro;

      trios.push({
        trio: t,
        ordem: t % 2 === 1 ? "A,B,A'" : "A',B,A",
        load1,
        ima: {
          A: +med.A.msIma.toFixed(4),
          B: +med.B.msIma.toFixed(4),
          A2: +med.A2.msIma.toFixed(4),
          M: +mIma.toFixed(4),
          ganho: +ganhoIma.toFixed(2),
          ruido: +ruidoIma.toFixed(2),
        },
        quadro: {
          A: +med.A.msQuadro.toFixed(4),
          B: +med.B.msQuadro.toFixed(4),
          A2: +med.A2.msQuadro.toFixed(4),
          M: +mQuadro.toFixed(4),
          ganho: +ganhoQuadro.toFixed(2),
          ruido: +ruidoQuadro.toFixed(2),
        },
      });
    }

    gravar({
      prova: "ganho",
      ...ambienteFinal,
      pista: caso.pista,
      blocos: caso.blocos,
      encaixe: caso.encaixe,
      repsIma,
      repsQuadro,
      resumo: {
        load1Mediana: +mediana(trios.map((x) => x.load1)).toFixed(2),
        ima: {
          M: +mediana(trios.map((x) => x.ima.M)).toFixed(3),
          B: +mediana(trios.map((x) => x.ima.B)).toFixed(3),
          ganhoMediana: +mediana(trios.map((x) => x.ima.ganho)).toFixed(2),
          ruidoMediana: +mediana(trios.map((x) => x.ima.ruido)).toFixed(2),
        },
        quadro: {
          M: +mediana(trios.map((x) => x.quadro.M)).toFixed(3),
          B: +mediana(trios.map((x) => x.quadro.B)).toFixed(3),
          ganhoMediana: +mediana(trios.map((x) => x.quadro.ganho)).toFixed(2),
          ruidoMediana: +mediana(trios.map((x) => x.quadro.ruido)).toFixed(2),
        },
      },
      trios,
    });
  }

} finally {
  await new Promise((resolve) => server.close(resolve));
}
