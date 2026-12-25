// Prova 4A & 4D: Imagem idêntica à v2.97 na lista, nas miniaturas, no editor e no
// Testar 2D e 3D (com pixel plantado acusado em cada superfície).
// Também aceita --mescla <refA> <refB> para provar mescla sem conflito + imagem juntas.
// Uso:
//   node bancada/e176/provar-imagem.mjs --alvo v297/desenho-cache-2 --motor software --dpr 1 --saida ...
//   node bancada/e176/provar-imagem.mjs --mescla v297/desenho-cache-2 origin/pr/miniatura-cache --motor software --dpr 1 --saida ...
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { abrirChrome, carregarLado, exigirForaDoSilencio, servirLados } from "./comum.mjs";
import { BASE, git, trocar } from "./variantes.mjs";

const { values: op } = parseArgs({
  options: {
    alvo: { type: "string" },
    mescla: { type: "string" }, // "refA,refB"
    motor: { type: "string", default: "software" },
    dpr: { type: "string", default: "1" },
    saida: { type: "string" },
  },
});

exigirForaDoSilencio();
const dpr = Number(op.dpr);
assert([1, 2].includes(dpr), "Use --dpr 1 ou 2");

let alvoTree = null;
let alvoDesc = "";
let mesclaInfo = null;

if (op.mescla) {
  const [refA, refB] = op.mescla.split(",");
  assert(refA && refB, "Use --mescla refA,refB");
  const shaA = git("rev-parse", "--verify", `${refA}^{commit}`).toString("utf8").trim();
  const shaB = git("rev-parse", "--verify", `${refB}^{commit}`).toString("utf8").trim();
  const out = git("merge-tree", "--write-tree", "--merge-base", BASE, shaA, shaB).toString("utf8").trim();
  alvoTree = out.split(/\r?\n/)[0].trim();
  alvoDesc = `mescla(${refA}@${shaA.slice(0, 8)}+${refB}@${shaB.slice(0, 8)})=${alvoTree.slice(0, 8)}`;
  mesclaInfo = { refA, shaA: shaA.slice(0, 8), refB, shaB: shaB.slice(0, 8), tree: alvoTree.slice(0, 8), conflitos: 0 };
} else {
  const ref = op.alvo || "v297/desenho-cache-2";
  alvoTree = git("rev-parse", "--verify", `${ref}^{commit}`).toString("utf8").trim();
  alvoDesc = `${ref}@${alvoTree.slice(0, 8)}`;
}

// Expor desenharSimples e verPistaToda no externo.js (mesmo padrão de bancada/desenho.mjs)
function prepararExterno(src) {
  return src + "\nexport { desenharSimples, verPistaToda };\n";
}

// Preparar página para rodar todas as superfícies sem alterar lógica do jogo
function prepararHtml(html) {
  return trocar(
    html,
    `<script type="module" src="./externo.js"></script>`,
    `<script type="module" src="./externo.js"></script>`
  );
}

// Página paralela para a Lista (EXTERNO = false)
function prepararHtmlLista(html) {
  return trocar(
    html,
    `<script type="module" src="./externo.js"></script>`,
    `<script type="module">
      import { abrirEditor } from "./editor.js";
      window.__abrirLista = () => abrirEditor({ aoSair() {}, aoTestar() {} });
    </script>`
  );
}

function sondarEditor(src) {
  return (
    src +
    `
window.__ed = {
  abrirDefinicao: (d) => abrirDefinicao(d),
  buscarLista: () => buscarLista(),
  abrirTemas: () => abrirTemas(),
  fecharTemas: () => fecharTemas(),
  redesenharAgora: () => { reanalisar(); verTudo(); quadro(100000); quadro(101000); },
  mudarZoom: (f) => { cam.zoom *= f; quadro(102000); quadro(103000); },
  mudarTema: (t) => { rascunho.tema = t; reanalisar(); mostrarTema(); quadro(104000); quadro(105000); },
  dispararContextRestored: () => { tela.dispatchEvent(new Event("contextrestored")); quadro(106000); quadro(107000); },
  tela: () => tela,
};
`
  );
}

const ladosMapa = {
  base: carregarLado({ tipo: "ref", ref: BASE }, { "externo.js": prepararExterno, "editor.js": sondarEditor, "index.html": prepararHtml }),
  alvo: carregarLado({ tipo: "ref", ref: alvoTree }, { "externo.js": prepararExterno, "editor.js": sondarEditor, "index.html": prepararHtml }),
  base_lista: carregarLado({ tipo: "ref", ref: BASE }, { "index.html": prepararHtmlLista, "editor.js": sondarEditor }),
  alvo_lista: carregarLado({ tipo: "ref", ref: alvoTree }, { "index.html": prepararHtmlLista, "editor.js": sondarEditor }),
};

const tudoCaro = JSON.parse(readFileSync("bancada/pistas-estresse/tudo-caro.json", "utf8"));
const longa = JSON.parse(readFileSync("bancada/pistas-estresse/longa.json", "utf8"));

const srv = await servirLados(ladosMapa);
const { b, info } = await abrirChrome(op.motor);

async function capturarListaEMiniaturas(ladoLista, plantarPixel) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(srv.origem + "/") ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${srv.origem}/${ladoLista}/index.html`, { waitUntil: "load" });

  const res = await page.evaluate(
    async ({ tudoCaro, longa, plantarPixel }) => {
      await document.fonts.ready;
      const { PISTAS_OFICIAIS, montarPista } = await import("./blocos.js");
      const { desenharPistaPequena } = await import("./desenho.js");
      const rAF = () => new Promise((ok) => requestAnimationFrame(ok));

      const banco = [
        { id: "tc", nome: "Tudo Caro", tema: "classico", modo: "cima", blocos: structuredClone(tudoCaro.blocos), jogo: "2.97", alterada: "25/12" },
        { id: "lg", nome: "Longa", tema: "floresta", modo: "cima", blocos: structuredClone(longa.blocos), jogo: "2.97", alterada: "25/12" },
        { id: "c4", nome: "Maratona", tema: "vulcanico", modo: "cima", blocos: structuredClone(PISTAS_OFICIAIS.cima4.blocos), jogo: "2.97", alterada: "25/12" },
        { id: "c1", nome: "Pequena", tema: "neon", modo: "cima", blocos: structuredClone(PISTAS_OFICIAIS.cima1.blocos), jogo: "2.97", alterada: "25/12" },
      ];
      const origFetch = window.fetch.bind(window);
      window.fetch = async (url, init) => {
        if (String(url).includes("/corrida/pistas")) {
          return new Response(JSON.stringify({ pistas: structuredClone(banco), versao: 1, pode_editar: true, erro: null }), {
            headers: { "Content-Type": "application/json" },
          });
        }
        return origFetch(url, init);
      };

      async function hashCanvas(c, corromper) {
        const g = c.getContext("2d");
        const img = g.getImageData(0, 0, c.width, c.height);
        if (corromper) img.data[0] ^= 1; // 1 bit em 1 único pixel!
        const h = await crypto.subtle.digest("SHA-256", img.data);
        return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
      }

      const lista = [];
      const miniaturas = [];
      const editor = [];

      // 1) LISTA: frio e quente
      window.__abrirLista();
      await new Promise((ok) => setTimeout(ok, 80));
      for (const rodada of ["frio", "quente"]) {
        if (rodada === "quente") {
          await window.__ed.buscarLista();
          await new Promise((ok) => setTimeout(ok, 50));
        }
        await rAF();
        await rAF();
        await rAF();
        const cards = [...document.querySelectorAll("#ed-cartoes .ed-cartao")];
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i].querySelector("canvas.ed-previa-pista");
          const nome = cards[i].querySelector(".ed-cartao-nome").textContent;
          lista.push([`lista:${rodada}:${nome}`, await hashCanvas(c, (plantarPixel === "lista" || plantarPixel === "todas") && rodada === "quente" && i === 0)]);
        }
      }

      // 2) MINIATURAS DE TEMAS (#ed-temas) + desenharPistaPequena direto (frio e quente)
      for (const [id, def] of [
        ["tudo-caro", tudoCaro],
        ["cima4", PISTAS_OFICIAIS.cima4],
      ]) {
        window.__ed.abrirDefinicao({ ...def, tema: "classico" });
        await rAF();
        for (const rodada of ["frio", "quente"]) {
          window.__ed.abrirTemas();
          await rAF();
          await rAF();
          const btns = [...document.querySelectorAll("#ed-temas button")].filter((x) => !x.hidden);
          for (let i = 0; i < btns.length; i++) {
            const c = btns[i].querySelector("canvas");
            miniaturas.push([
              `temas:${id}:${rodada}:${btns[i].dataset.tema}`,
              await hashCanvas(c, (plantarPixel === "miniaturas" || plantarPixel === "todas") && id === "tudo-caro" && rodada === "quente" && i === 0),
            ]);
          }
          window.__ed.fecharTemas();
        }
      }

      // desenharPistaPequena direto (padrão bancada/desenho-pagina.mjs)
      const cMini = document.createElement("canvas");
      const wM = (cMini.width = 256), hM = (cMini.height = 144);
      const gM = cMini.getContext("2d");
      for (const [id, def] of [...Object.entries(PISTAS_OFICIAIS), ["tudo-caro", tudoCaro], ["longa", longa]]) {
        for (const tema of ["classico", "neon", "floresta"]) {
          const { pista } = montarPista({ ...def, tema }, { quantas: 1000 });
          for (const rodada of [1, 2]) {
            cMini.width = wM;
            desenharPistaPequena(gM, pista, wM, hM, 6, def);
            miniaturas.push([`direto:${id}:${tema}:r${rodada}`, await hashCanvas(cMini, false)]);
          }
        }
      }

      // 3) EDITOR 2D (#ed-tela)
      for (const [id, def] of [
        ["cima1", PISTAS_OFICIAIS.cima1],
        ["cima4", PISTAS_OFICIAIS.cima4],
        ["tudo-caro", tudoCaro],
      ]) {
        window.__ed.abrirDefinicao({ ...def, tema: "classico" });
        await rAF();
        window.__ed.redesenharAgora();
        const t = window.__ed.tela();
        editor.push([`editor:${id}:toda`, await hashCanvas(t, (plantarPixel === "editor" || plantarPixel === "todas") && id === "tudo-caro")]);
        window.__ed.mudarZoom(1.8);
        editor.push([`editor:${id}:zoom`, await hashCanvas(t, false)]);
        window.__ed.mudarTema("vulcanico");
        editor.push([`editor:${id}:vulcanico`, await hashCanvas(t, false)]);
        window.__ed.dispararContextRestored();
        editor.push([`editor:${id}:restored`, await hashCanvas(t, false)]);
      }

      return { lista, miniaturas, editor };
    },
    { tudoCaro, longa, plantarPixel }
  );

  await ctx.close();
  assert.equal(erros.length, 0, `Erros na página (${ladoLista}): ${erros.join("; ")}`);
  return res;
}

async function capturarTestar2De3D(lado, plantarPixel) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(srv.origem + "/") ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });

  const res = await page.evaluate(
    async ({ tudoCaro, dpr, plantarPixel }) => {
      await document.fonts.ready;
      const { montarPista, PISTAS_OFICIAIS } = await import("./blocos.js");
      const { criarSimulacao, largar, liberar, passo } = await import("./fisica.js");
      const D = await import("./desenho.js");
      const { TEMAS } = await import("./temas.js");
      const { desenharSimples, verPistaToda } = await import("./externo.js");
      const RAPIER = (await import("./rapier2d-compat-0.14.0.es.js")).default;
      await RAPIER.init();

      document.getElementById("teste-externo").hidden = false;
      const tela = document.getElementById("teste-tela");
      const ctx2 = tela.getContext("2d");
      const teste = window.testeDoEditor;
      tela.width = Math.round(innerWidth * dpr);
      tela.height = Math.round(innerHeight * dpr);

      async function hashTela(canvas, corromper) {
        const copia = new OffscreenCanvas(canvas.width, canvas.height);
        const g = copia.getContext("2d", { willReadFrequently: true });
        g.drawImage(canvas, 0, 0);
        const img = g.getImageData(0, 0, copia.width, copia.height);
        if (corromper) img.data[0] ^= 1;
        const h = await crypto.subtle.digest("SHA-256", img.data);
        return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
      }

      const testar2d = [];
      const testar3d = [];

      const casos = [
        ["cima1", PISTAS_OFICIAIS.cima1, 200],
        ["cima2", PISTAS_OFICIAIS.cima2, 200],
        ["cima3", PISTAS_OFICIAIS.cima3, 200],
        ["cima4", PISTAS_OFICIAIS.cima4, 1000],
        ["tudo-caro", tudoCaro, 1000],
      ];

      // 4) TESTAR 2D (simples) e 5) TESTAR 3D (múltiplas câmeras, zooms alternados, contextrestored)
      for (const [id, def, bolinhas] of casos) {
        const pista = montarPista(def, { quantas: 1000 }).pista;
        const sim = criarSimulacao(RAPIER, pista, { quantas: bolinhas, semente: 123456789 });
        sim.bolinhas.forEach((q, i) => { q.skin = 1 + (i % 5); });
        largar(sim);
        for (let i = 0; i < 60; i++) passo(sim);
        teste.pista = pista;
        teste.sim = sim;

        const bViva = sim.bolinhas.find((q) => q.viva);
        const poses = [
          ["toda", () => verPistaToda()],
          ["perto1", () => Object.assign(teste.cam, { x: bViva.x, y: bViva.y, zoom: 0.9 })],
          ["perto2", () => Object.assign(teste.cam, { x: bViva.x + 25, y: bViva.y - 15, zoom: 1.35 })],
          ["perto1_volta", () => Object.assign(teste.cam, { x: bViva.x, y: bViva.y, zoom: 0.9 })],
        ];

        // 2D (simples)
        for (const [pNome, setCam] of poses) {
          setCam();
          desenharSimples(sim, 0.375, dpr, 1500, ctx2);
          testar2d.push([`2d:${id}:${bolinhas}:${pNome}`, await hashTela(tela, (plantarPixel === "testar2d" || plantarPixel === "todas") && id === "cima1" && pNome === "toda")]);
        }

        // 3D (com relógio determinístico para o orçamento de ladrilhos, como desenho-pagina.mjs)
        const d = D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema });
        const agoraReal = performance.now.bind(performance);
        const estabilizar = (des, gAlvo, camAlvo, cvAlvo, simAlvo, frac, t0) => {
          performance.now = () => t0;
          D.desenharQuadro(des, gAlvo, camAlvo, cvAlvo.width, cvAlvo.height, dpr, simAlvo, frac, t0);
          performance.now = () => t0 + 135;
          let antes = -1;
          for (let k = 0; k < 25; k++) {
            D.desenharQuadro(des, gAlvo, camAlvo, cvAlvo.width, cvAlvo.height, dpr, simAlvo, frac, t0);
            const tam = des.ladrilhos ? des.ladrilhos.size : 0;
            if (k >= 1 && tam === antes) break;
            antes = tam;
          }
          D.desenharQuadro(des, gAlvo, camAlvo, cvAlvo.width, cvAlvo.height, dpr, simAlvo, frac, t0);
        };
        try {
          for (const [pNome, setCam] of poses) {
            setCam();
            estabilizar(d, ctx2, teste.cam, tela, sim, 0.375, 1500);
            testar3d.push([`3d:${id}:${bolinhas}:${pNome}`, await hashTela(tela, (plantarPixel === "testar3d" || plantarPixel === "todas") && id === "cima1" && pNome === "toda")]);
          }
          // Restaura após esquecerDesenhosProntos()
          D.esquecerDesenhosProntos();
          const d2 = D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema });
          poses[1][1]();
          estabilizar(d2, ctx2, teste.cam, tela, sim, 0.375, 1500);
          testar3d.push([`3d:${id}:${bolinhas}:apos_esquecer`, await hashTela(tela, false)]);
          D.liberarDesenho(d2);
        } finally {
          performance.now = agoraReal;
          D.liberarDesenho(d);
        }
        liberar(sim);
      }

      // 5b) Os 8 temas em 3D (ida e volta + 1º desenho aberto fora do limite de 2 temas, inclusive noutro canvas — padrão F148)
      const pistaT = montarPista(PISTAS_OFICIAIS.cima1, { quantas: 1000 }).pista;
      const simT = criarSimulacao(RAPIER, pistaT, { quantas: 200, semente: 1 });
      simT.bolinhas.forEach((q, i) => { q.skin = 1 + (i % 5); });
      const l = pistaT.largada, cx = (pistaT.caixa.x1 + pistaT.caixa.x2) / 2, cy = (pistaT.caixa.y1 + pistaT.caixa.y2) / 2;
      const perto = { x: l?.x || cx, y: l?.y || cy, zoom: 0.9 }, longe = { x: cx, y: cy, zoom: 0.5 };
      const cT = document.createElement("canvas"); cT.width = 1280 * dpr; cT.height = 720 * dpr;
      const gT = cT.getContext("2d");
      const agoraReal2 = performance.now.bind(performance);
      const fotoT = async (d, cam, g = gT, cv = cT) => {
        performance.now = () => 1000;
        D.desenharQuadro(d, g, cam, cv.width, cv.height, dpr, simT, 0, 1000);
        performance.now = () => 1135;
        let antes = -1;
        for (let k = 0; k < 30; k++) {
          D.desenharQuadro(d, g, cam, cv.width, cv.height, dpr, simT, 0, 1000);
          const tam = d.ladrilhos ? d.ladrilhos.size : 0;
          if (k >= 1 && tam === antes) break;
          antes = tam;
        }
        D.desenharQuadro(d, g, cam, cv.width, cv.height, dpr, simT, 0, 1000);
        return hashTela(cv, false);
      };
      const temas = Object.keys(TEMAS);
      let primeiro = null;
      try {
        for (const tema of [...temas, ...temas.toReversed()]) {
          const d = D.criarDesenho(pistaT, { ...D.VISUAL_PADRAO, tema });
          primeiro ??= d;
          testar3d.push([`3d:tema:${tema}:perto`, await fotoT(d, perto)], [`3d:tema:${tema}:longe`, await fotoT(d, longe)]);
          if (d !== primeiro) D.liberarDesenho(d);
        }
        for (const tema of temas.slice(1, 3)) D.liberarDesenho(D.criarDesenho(pistaT, { ...D.VISUAL_PADRAO, tema }));
        testar3d.push(["3d:tema:primeiro_aberto", await fotoT(primeiro, { ...perto, x: perto.x + 900, zoom: 1.3 })]);
        const cT2 = document.createElement("canvas"); cT2.width = cT.width; cT2.height = cT.height;
        testar3d.push(["3d:tema:primeiro_outro_canvas", await fotoT(primeiro, { ...perto, x: perto.x + 900, zoom: 1.3 }, cT2.getContext("2d"), cT2)]);
      } finally {
        performance.now = agoraReal2;
        if (primeiro) D.liberarDesenho(primeiro);
        liberar(simT);
      }

      return { testar2d, testar3d };
    },
    { tudoCaro, dpr, plantarPixel }
  );

  await ctx.close();
  assert.equal(erros.length, 0, `Erros na página (${lado}): ${erros.join("; ")}`);
  return res;
}

function compararPar(a, b) {
  assert.equal(a.length, b.length, `Contagem diferente: ${a.length} vs ${b.length}`);
  const difs = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) difs.push(a[i][0]);
  }
  return { rodados: a.length, iguais: a.length - difs.length, diferentes: difs.length, difs };
}

try {
  const baseL = await capturarListaEMiniaturas("base_lista", null);
  const alvoL = await capturarListaEMiniaturas("alvo_lista", null);
  const baseT = await capturarTestar2De3D("base", null);
  const alvoT = await capturarTestar2De3D("alvo", null);

  // Controles com 1 pixel plantado (1 bit em 1 pixel) em CADA uma das 5 superfícies!
  // Uma única passada por página altera exatamente 1 pixel independente em cada superfície.
  const ctrlL = await capturarListaEMiniaturas("alvo_lista", "todas");
  const ctrlT = await capturarTestar2De3D("alvo", "todas");

  const resumo = {
    prova: op.mescla ? "imagem-mescla" : "imagem",
    base: BASE.slice(0, 8),
    alvo: alvoDesc,
    mescla: mesclaInfo,
    info,
    dpr,
    superficies: {
      lista: { ...compararPar(baseL.lista, alvoL.lista), controleAcusado: compararPar(baseL.lista, ctrlL.lista).diferentes === 1 },
      miniaturas: { ...compararPar(baseL.miniaturas, alvoL.miniaturas), controleAcusado: compararPar(baseL.miniaturas, ctrlL.miniaturas).diferentes === 1 },
      editor: { ...compararPar(baseL.editor, alvoL.editor), controleAcusado: compararPar(baseL.editor, ctrlL.editor).diferentes === 1 },
      testar2d: { ...compararPar(baseT.testar2d, alvoT.testar2d), controleAcusado: compararPar(baseT.testar2d, ctrlT.testar2d).diferentes === 1 },
      testar3d: { ...compararPar(baseT.testar3d, alvoT.testar3d), controleAcusado: compararPar(baseT.testar3d, ctrlT.testar3d).diferentes === 1 },
    },
  };

  if (op.saida) {
    mkdirSync(path.dirname(op.saida), { recursive: true });
    writeFileSync(op.saida, JSON.stringify(resumo, null, 2) + "\n");
  }
  console.log(JSON.stringify(resumo, null, 2));

  for (const [nome, s] of Object.entries(resumo.superficies)) {
    assert.equal(s.diferentes, 0, `Diferença encontrada em ${nome}: ${s.difs.join(", ")}`);
    assert(s.controleAcusado, `Pixel plantado NÃO foi acusado em ${nome}!`);
  }
} finally {
  await b.close();
  await srv.fechar();
}
