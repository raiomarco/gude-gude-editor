import assert from "node:assert/strict";
import { createServer } from "node:http";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { homedir, loadavg } from "node:os";
import { setTimeout as esperar } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { capturarQuadroAtual, desenharECapturar, iniciar, medirQuadro, prepararPista } from "./pagina.mjs";

const pwPadrao = join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const pwAlvo = process.env.PLAYWRIGHT_CORE ? pathToFileURL(process.env.PLAYWRIGHT_CORE).href : (existsSync(pwPadrao) ? pathToFileURL(pwPadrao).href : "playwright-core");
const { chromium } = await import(pwAlvo);

const [modo, baseDir, candDir, ...flags] = process.argv.slice(2);
assert(["imagem", "ganho"].includes(modo), "Uso: node bancada/f138/provar.mjs <imagem|ganho> <baseDir> <candDir> [flags]");

const opt = (nome, padrao) => {
  const f = flags.find((x) => x.startsWith(`--${nome}=`));
  return f ? f.slice(nome.length + 3) : padrao;
};

const PISTAS = ["tudo-caro", "cima4", "canhoes-198", "cima1"];
const PISTAS_IMAGEM = ["tudo-caro", "cima4", "canhoes-198", "cima1", "canhoes-cruzados"];
const ZOOMS_IMAGEM = [0.08, 0.1, 0.35, 0.8, 4];
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json", ".mjs": "text/javascript" };

const raizes = { A: baseDir, B: candDir };
const audRaiz = resolve(import.meta.dirname, "../..");

function injetarEditor(fonte) {
  return `${fonte}\nwindow.f138 = { abrirDefinicao, quadro, ajustarTela, mostrarPainel, get arraste() { return arraste; }, get pairando() { return pairando; }, set pairando(v) { pairando = v; } };\n`;
}

const recursos = new Map();
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const [, lado, ...partes] = url.pathname.split("/");
  const nome = partes.join("/");
  const dir = raizes[lado];
  if (!dir || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
  try {
    const chave=`${dir}:${nome}`;
    if(!recursos.has(chave)) {
      let corpo,erro;
      for(let tentativa=0;tentativa<3;tentativa++) { try { corpo=nome.startsWith("bancada/pistas-estresse/") ? readFileSync(join(audRaiz,"arc-2112/pistas-estresse",nome.split('/').at(-1))) : execFileSync('git',['show',chave],{maxBuffer:32*1024*1024,windowsHide:true,stdio:['ignore','pipe','pipe']}); break; } catch(e) { erro=e; } }
      if(!corpo)throw erro;
      if (nome === "editor.js") corpo = injetarEditor(corpo.toString("utf8"));
      recursos.set(chave,corpo);
    }
    const corpo=recursos.get(chave);
    res.writeHead(200, { "Content-Type": mime[extname(nome)] || "application/octet-stream" });
    res.end(corpo);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

function gpuArgs(perfil) {
  if (perfil === 'nativo') return ['--enable-gpu'];
  return perfil === "rtx"
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
    : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
}

async function abrirPagina(perfil, dpr, lado, fixar) {
  while (loadavg()[0] > 60) await esperar(20000);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    headless: true,
    args: [...gpuArgs(perfil), "--window-size=1440,900"],
  });
  try {
    execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo");
    const renderer = gpu.auxAttributes.glRenderer;
    const canvas = gpu.featureStatus["2d_canvas"];
    assert(perfil === "rtx" || perfil === 'nativo' ? /RTX/.test(renderer) && canvas.startsWith('enabled') : canvas === "disabled_software", JSON.stringify({ perfil, renderer, canvas }));

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: dpr });
    await ctx.route("**/*", (r) => (r.request().url().startsWith(baseUrl) ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    await page.addInitScript(iniciar, fixar);
    await page.goto(`${baseUrl}/${lado}/index.html`, { waitUntil: "load" });
    await page.waitForFunction(() => window.editorDeCima && window.f138, null, { polling: 50 });
    await page.evaluate(async () => {
      window.B = await import("./blocos.js");
      await document.fonts.ready;
    });
    execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
    return { browser, ctx, page, erros, renderer, canvas };
  } catch (err) {
    await browser.close();
    throw err;
  }
}

async function definicaoPista(page, id) {
  return page.evaluate(async (id) => {
    if (id.startsWith("cima")) return window.B.PISTAS_OFICIAIS[id];
    const lado = location.pathname.split("/")[1];
    const pasta = id === "canhoes-cruzados" ? "pistas-teste" : "pistas-estresse";
    return fetch(`/${lado}/bancada/${pasta}/${id}.json`).then((r) => r.json());
  }, id);
}

function casosDaPista(id, info) {
  const { caixa, blocosIds, midId, midCaixa, canhao, choque, telaCss } = info;
  const cx = (caixa.x1 + caixa.x2) / 2, cy = (caixa.y1 + caixa.y2) / 2;
  const W = telaCss.w, H = telaCss.h;
  const casos = [];
  for (const z of ZOOMS_IMAGEM) {
    for (const selNome of ["sem", "um", "todos"]) {
      const sel = selNome === "sem" ? [] : selNome === "um" ? [midId] : blocosIds;
      casos.push({ nome: `z${z}_centrada_${selNome}`, x: cx, y: cy, zoom: z, sel });
    }
    casos.push({ nome: `z${z}_canto_sem`, x: caixa.x1 + W / (4 * z), y: caixa.y1 + H / (4 * z), zoom: z, sel: [] });
    if (z === 0.1 || z === 0.8) {
      casos.push({ nome: `z${z}_canto_todos`, x: caixa.x1 + W / (4 * z), y: caixa.y1 + H / (4 * z), zoom: z, sel: blocosIds });
    }
  }
  for (const z of [0.35, 0.8]) {
    casos.push({
      nome: `z${z}_borda_bloco_meio`,
      x: (midCaixa.x1 + midCaixa.x2) / 2 - W / (2 * z),
      y: (midCaixa.y1 + midCaixa.y2) / 2,
      zoom: z,
      sel: [midId],
    });
    casos.push({
      nome: `z${z}_borda_bloco_borda`,
      x: midCaixa.x1 - 2 / z - W / (2 * z),
      y: (midCaixa.y1 + midCaixa.y2) / 2,
      zoom: z,
      sel: [midId],
    });
  }
  if (canhao) {
    for (const z of [0.1, 0.35, 0.8]) {
      casos.push({
        nome: `z${z}_borda_canhao_arco`,
        x: (canhao.de[0] + canhao.ax) / 2 - W / (2 * z),
        y: Math.min(canhao.de[1], canhao.ay) - canhao.altura * 0.45,
        zoom: z,
        sel: [canhao.bloco],
      });
      casos.push({
        nome: `z${z}_borda_canhao_topo`,
        x: (canhao.de[0] + canhao.ax) / 2,
        y: Math.min(canhao.de[1], canhao.ay) - canhao.altura * 0.7 + H / (2 * z),
        zoom: z,
        sel: [canhao.bloco],
      });
    }
  }
  if (choque) {
    for (const z of [0.08, 0.35, 0.8]) {
      const topo = choque.alto - 30 / z;
      casos.push({
        nome: `z${z}_borda_gosma_topo`,
        x: choque.centro[0],
        y: topo + H / (2 * z),
        zoom: z,
        sel: [choque.blocoA],
      });
      casos.push({
        nome: `z${z}_borda_gosma_lado`,
        x: choque.centro[0] + 40 / z - W / (2 * z),
        y: choque.centro[1],
        zoom: z,
        sel: [choque.blocoA],
      });
      casos.push({
        nome: `z${z}_borda_gosma_so_etiqueta`,
        x: choque.centro[0],
        y: choque.alto - 5 / z - H / (2 * z),
        zoom: z,
        sel: [choque.blocoA],
      });
    }
  }
  return casos;
}

async function rodarImagem() {
  const perfis = opt("perfil", "software,rtx").split(",");
  const dprs = opt("dpr", "1,2").split(",").map(Number);
  const takes = Number(opt("takes", "5"));
  const outArq = opt("out", "");
  if (outArq) { mkdirSync(resolve(outArq, ".."), { recursive: true }); writeFileSync(outArq, ""); }
  const gravar = (obj) => {
    const linha = JSON.stringify(obj);
    console.log(linha);
    if (outArq) appendFileSync(outArq, linha + "\n");
  };

  let totalHashes = 0;
  let falhas = 0;

  for (const perfil of perfis) {
    for (const dpr of dprs) {
      const dados = { A: {}, B: {} };
      for (let t = 1; t <= takes; t++) {
        const ordem = t % 2 ? ["A", "B"] : ["B", "A"];
        for (const lado of ordem) {
          const { browser, page, erros } = await abrirPagina(perfil, dpr, lado, true);
          try {
            let varreuGosma = false;
            for (const id of PISTAS_IMAGEM) {
              const def = await definicaoPista(page, id);
              const info = await page.evaluate(prepararPista, def);
              const casos = casosDaPista(id, info);
              for (const c of casos) {
                const res = await page.evaluate(desenharECapturar, c);
                const chave = `${id}|${c.nome}`;
                (dados[lado][chave] ??= []).push(res);
                totalHashes++;
              }
              // Interação: arrasto de bloco
              {
                const z = 0.35;
                await page.evaluate(({ p, z }) => {
                  const ed = window.editorDeCima;
                  ed.cam.x = p[0]; ed.cam.y = p[1]; ed.cam.zoom = z;
                  ed.marcados.clear();
                  window.f138.mostrarPainel();
                  window.__f138Now = 1200;
                  window.f138.quadro(1200);
                }, { p: info.pontoBloco, z });
                const sx0 = info.telaCss.x + info.telaCss.w / 2, sy0 = info.telaCss.y + info.telaCss.h / 2;
                await page.mouse.move(sx0, sy0);
                await page.mouse.down({ button: "left" });
                await page.mouse.move(sx0 + 36, sy0 + 22, { steps: 3 });
                const resArr = await page.evaluate(capturarQuadroAtual, 1200);
                assert.equal(resArr.arrasteTipo, "mover", `${id} arrasto nao entrou em mover`);
                await page.mouse.up({ button: "left" });
                (dados[lado][`${id}|arrasto`] ??= []).push({ hash: resArr.hash, cam: resArr.cam });
                totalHashes++;
                // Restaura a pista limpa antes do pan
                await page.evaluate(prepararPista, def);
              }
              // Interação: pan (botão direito) com Ctrl+A
              {
                const z = 0.35;
                const cx = (info.caixa.x1 + info.caixa.x2) / 2, cy = (info.caixa.y1 + info.caixa.y2) / 2;
                await page.evaluate(({ cx, cy, z, ids }) => {
                  const ed = window.editorDeCima;
                  ed.cam.x = cx; ed.cam.y = cy; ed.cam.zoom = z;
                  ed.marcados.clear();
                  for (const b of ids) ed.marcados.add(b);
                  window.f138.mostrarPainel();
                  window.__f138Now = 1200;
                  window.f138.quadro(1200);
                }, { cx, cy, z, ids: info.blocosIds });
                const sx0 = info.telaCss.x + info.telaCss.w / 2, sy0 = info.telaCss.y + info.telaCss.h / 2;
                await page.mouse.move(sx0, sy0);
                await page.mouse.down({ button: "right" });
                await page.mouse.move(sx0 + 55, sy0 - 30, { steps: 3 });
                const resPan = await page.evaluate(capturarQuadroAtual, 1200);
                assert.equal(resPan.arrasteTipo, "camera", `${id} pan nao entrou em camera`);
                await page.mouse.up({ button: "right" });
                (dados[lado][`${id}|pan_todos`] ??= []).push({ hash: resPan.hash, cam: resPan.cam });
                totalHashes++;
              }
              // Varredura 1 em 1 px por 64 px numa borda com canhão e gosma
              if (id === "canhoes-198" && info.canhao) {
                const z = 0.35, W = info.telaCss.w, H = info.telaCss.h;
                const c = info.canhao;
                const sel = [c.bloco];
                const xStart = (c.de[0] - 260) - W / (2 * z) - 32 / z;
                for (let px = 0; px < 64; px++) {
                  const res = await page.evaluate(desenharECapturar, { x: xStart + px / z, y: c.de[1], zoom: z, sel, tempo: 1200 });
                  (dados[lado][`canhoes-198|varre_canhao_${px}`] ??= []).push(res);
                  totalHashes++;
                }
              }
              if (!varreuGosma && info.choque) {
                varreuGosma = true;
                const z = 0.35, H = info.telaCss.h;
                const q = info.choque;
                const sel = [q.blocoA];
                const yStart = (q.alto - 42 / z) + H / (2 * z) + 32 / z;
                for (let px = 0; px < 64; px++) {
                  const res = await page.evaluate(desenharECapturar, { x: q.centro[0], y: yStart - px / z, zoom: z, sel, tempo: 1200 });
                  (dados[lado][`${id}|varre_gosma_${px}`] ??= []).push(res);
                  totalHashes++;
                }
              }
            }
            assert.equal(varreuGosma, true, "Nenhuma pista gerou choque/gosma para varredura");
            assert.deepEqual(erros, []);
          } finally {
            await browser.close();
          }
        }
      }

      // Conferir câmera e hashes
      let casosCont = 0, divergenciasBase = 0, falhasPerfil = 0;
      for (const chave of Object.keys(dados.A)) {
        casosCont++;
        const runsA = dados.A[chave], runsB = dados.B[chave];
        assert.equal(runsA.length, takes);
        assert.equal(runsB.length, takes);
        const camRef = JSON.stringify(runsA[0].cam);
        for (const r of [...runsA, ...runsB]) assert.equal(JSON.stringify(r.cam), camRef, `Camera divergiu em ${chave}`);
        const setA = new Set(runsA.map((r) => r.hash));
        const setB = new Set(runsB.map((r) => r.hash));
        if (setA.size > 1) divergenciasBase++;
        const exclusivosB = [...setB].filter((h) => !setA.has(h));
        if (exclusivosB.length) {
          falhasPerfil++;
          falhas++;
          gravar({ tipo: "imagem-falha", perfil, dpr, chave, exclusivosB, hashesA: [...setA], hashesB: [...setB] });
        }
      }
      gravar({ tipo: "imagem-resumo", perfil, dpr, takes, casos: casosCont, divergenciasBase, falhas: falhasPerfil, hashesComparados: casosCont * takes });
    }
  }
  gravar({ tipo: "imagem-fim", totalHashes, falhas });
  assert.equal(falhas, 0, `${falhas} caso(s) com hash exclusivo na candidata`);
}

async function rodarGanho() {
  const perfis = opt("perfil", "rtx").split(",");
  const dpr = Number(opt("dpr", "1"));
  const trios = Number(opt("trios", "7"));
  const tag = opt("tag", "ab");
  const outArq = opt("out", "");
  if (outArq) { mkdirSync(resolve(outArq, ".."), { recursive: true }); writeFileSync(outArq, ""); }
  const gravar = (obj) => {
    const linha = JSON.stringify(obj);
    console.log(linha);
    if (outArq) appendFileSync(outArq, linha + "\n");
  };

  for (const perfil of perfis) {
    const porCaso = new Map();
    const trioInicial = Number(process.env.ARC_TRIO_INICIO || 1);
    for (let trio = trioInicial; trio < trioInicial + trios; trio++) {
      const ordem = trio % 2 ? ["A", "B", "Ap"] : ["Ap", "B", "A"];
      const medidas = {};
      for (const tomada of ordem) {
        const lado = tomada === "B" ? "B" : "A";
        const ambiente = JSON.parse(execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/ambiente.ps1',import.meta.url)),'-Raiz',String(process.pid)],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']}));
        const load1 = loadavg()[0];
        const { browser, page, erros, renderer, canvas } = await abrirPagina(perfil, dpr, lado, false);
        try {
          const inicioMedida=new Date().toISOString();
          const res = {};
          for (const id of PISTAS) {
            const def = await definicaoPista(page, id);
            const info = await page.evaluate(prepararPista, def);
            const W = info.telaCss.w, H = info.telaCss.h;
            const cx = (info.caixa.x1 + info.caixa.x2) / 2, cy = (info.caixa.y1 + info.caixa.y2) / 2;
            const zLonge = Math.max(0.02, Math.min(3, Math.min((W - 40) / (info.caixa.x2 - info.caixa.x1 + 300), (H - 120) / (info.caixa.y2 - info.caixa.y1 + 300))));
            const quadros = id === "cima1" ? 80 : 30;
            const zooms = [
              ["perto", 0.8, info.pontoBloco[0], info.pontoBloco[1]],
              ["medio", 0.35, info.pontoBloco[0], info.pontoBloco[1]],
              ["longe", zLonge, cx, cy],
            ];
            for (const [zNome, z, px, py] of zooms) {
              for (const [selNome, sel] of [["sem", []], ["todos", info.blocosIds]]) {
                const ms = await page.evaluate(medirQuadro, { x: px, y: py, zoom: z, sel, aquecer: 5, quadros });
                res[`${id}|${zNome}|${selNome}`] = ms;
              }
            }
          }
          assert.deepEqual(erros, []);
          medidas[tomada] = { res, load1, ...ambiente };
          const fimMedida=new Date().toISOString();
          gravar({tipo:'tomada',perfil,trio,tomada,lado,...ambiente,inicioMedida,fimMedida,renderer,canvas,res});
        } finally {
          await browser.close();
        }
      }
      const load1 = (medidas.A.load1 + medidas.B.load1 + medidas.Ap.load1) / 3;
      for (const chave of Object.keys(medidas.A.res)) {
        const A = medidas.A.res[chave], B = medidas.B.res[chave], Ap = medidas.Ap.res[chave];
        const M = (A + Ap) / 2;
        const ganho = M ? 100 * (M - B) / M : 0;
        const ruido = M ? 100 * Math.abs(A - Ap) / M : 0;
        const linha = { tipo: "ganho-trio", tag, perfil, dpr, trio, chave, A, B, Ap, M, ganho, ruido, load1, hora:medidas[ordem.at(-1)].hora, cpuTotalPct:medidas[ordem.at(-1)].cpuTotalPct, cpuOutrosPct:medidas[ordem.at(-1)].cpuOutrosPct, vmmemWSLNucleos:medidas[ordem.at(-1)].vmmemWSLNucleos };
        gravar(linha);
        (porCaso.get(chave) ?? porCaso.set(chave, []).get(chave)).push(linha);
      }
    }
    for (const [chave, lista] of porCaso) {
      const med = (k) => [...lista].sort((x, y) => x[k] - y[k])[Math.floor(lista.length / 2)][k];
      const favoraveis = lista.filter((x) => x.B < x.M).length;
      gravar({
        tipo: "ganho-resumo",
        hora: lista.at(-1).hora, cpuTotalPct:lista.at(-1).cpuTotalPct, cpuOutrosPct:lista.at(-1).cpuOutrosPct, vmmemWSLNucleos:lista.at(-1).vmmemWSLNucleos,
        tag,
        perfil,
        dpr,
        chave,
        medA: med("M"),
        medB: med("B"),
        medGanho: med("ganho"),
        medRuido: med("ruido"),
        favoraveis,
        trios: lista.length,
        load1Min: Math.min(...lista.map((x) => x.load1)),
        load1Max: Math.max(...lista.map((x) => x.load1)),
      });
    }
  }
}

try {
  if (modo === "imagem") await rodarImagem();
  else await rodarGanho();
} finally {
  server.close();
}
