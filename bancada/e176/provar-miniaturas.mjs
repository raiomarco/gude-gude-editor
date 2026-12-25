// Prova 4B: Miniatura guardada nunca fica velha depois de editar, trocar tema,
// renomear, importar ou apagar pista — com erro plantado (cache cego à edição) acusado.
// Uso: node bancada/e176/provar-miniaturas.mjs --alvo <ref-git> [--motor software|placa] [--saida arq.json]
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { abrirChrome, carregarLado, exigirForaDoSilencio, servirLados } from "./comum.mjs";
import { BASE, git, trocar } from "./variantes.mjs";

const { values: op } = parseArgs({
  options: {
    alvo: { type: "string", default: "v297/desenho-cache-2" },
    motor: { type: "string", default: "software" },
    saida: { type: "string" },
  },
});

exigirForaDoSilencio();

// Para testar a lista real de "Minhas pistas" (EXTERNO = false) sem alterar a lógica do editor,
// trocamos o script de arranque no index.html apenas nos lados de teste da lista.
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

// Expor rascunho/reanalisar/abrirDefinicao só para disparar ações de usuário com precisão determinística
function sondarEditor(src) {
  return (
    src +
    `
window.__ed = {
  rascunho: () => rascunho,
  reanalisar: () => reanalisar(),
  abrirDefinicao: (d) => abrirDefinicao(d),
  buscarLista: () => buscarLista(),
  abrirTemas: () => abrirTemas(),
  fecharTemas: () => fecharTemas(),
  salvar: () => salvar(),
  sairDaConstrucao: () => sairDaConstrucao(),
  moverBloco0(dx, dy) {
    const b = rascunho.blocos.find((x) => x.tipo !== "comeco" && x.tipo !== "final") || rascunho.blocos[0];
    b.x += dx; b.y += dy;
    reanalisar();
  },
  removerUmBloco() {
    const idx = rascunho.blocos.findIndex((x) => x.tipo !== "comeco" && x.tipo !== "final");
    if (idx >= 0) rascunho.blocos.splice(idx, 1);
    reanalisar();
  },
};
`
  );
}

// Mutante de controle: cache de miniaturas que NÃO percebe a edição (usa só p.id na lista e constante nos temas)
function mutarCacheCegoAEdicao(src) {
  let s = src;
  s = trocar(
    s,
    `desenharPistaPequena(previa.getContext("2d"), a.pista, w, h, 10 * dpr, JSON.stringify([p.jogo, p.blocos]));`,
    `desenharPistaPequena(previa.getContext("2d"), a.pista, w, h, 10 * dpr, String(p.id));`
  );
  s = trocar(
    s,
    `desenharPistaPequena(c.getContext("2d"), { ...analise.pista, tema: b.dataset.tema }, w, h, 6 * dpr, analise.pista);`,
    `desenharPistaPequena(c.getContext("2d"), { ...analise.pista, tema: b.dataset.tema }, w, h, 6 * dpr, "chave-fixa-cega");`
  );
  return sondarEditor(s);
}

const alvoSha = git("rev-parse", "--verify", `${op.alvo}^{commit}`).toString("utf8").trim();
const tudoCaro = JSON.parse(readFileSync("bancada/pistas-estresse/tudo-caro.json", "utf8"));
const longa = JSON.parse(readFileSync("bancada/pistas-estresse/longa.json", "utf8"));

const ladosMapa = {
  base: carregarLado({ tipo: "ref", ref: BASE }, { "index.html": prepararHtmlLista, "editor.js": sondarEditor }),
  alvo: carregarLado({ tipo: "ref", ref: alvoSha }, { "index.html": prepararHtmlLista, "editor.js": sondarEditor }),
  mutante: carregarLado({ tipo: "ref", ref: alvoSha }, { "index.html": prepararHtmlLista, "editor.js": mutarCacheCegoAEdicao }),
};

const srv = await servirLados(ladosMapa);
const { b, info } = await abrirChrome(op.motor);

async function rodarFluxo(lado) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(srv.origem + "/") ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });

  const saida = await page.evaluate(
    async ({ tudoCaro, longa }) => {
      await document.fonts.ready;
      const { montarPista } = await import("./blocos.js");
      const { codificar, decodificar } = await import("./codigo.js");
      const rAF = () => new Promise((ok) => requestAnimationFrame(ok));

      // Confirma que ambas as pistas passam do limiar de 1.000 segmentos para entrar no cache!
      const segsTC = montarPista(tudoCaro, { quantas: 300 }).pista.paredes.length;
      const segsLonga = montarPista(longa, { quantas: 300 }).pista.paredes.length;
      if (segsTC < 1000 || segsLonga < 1000) throw new Error(`Segmentos abaixo de 1000: ${segsTC}, ${segsLonga}`);

      // Backend em memória simulando /corrida/pistas
      let versao = 1;
      let banco = [
        { id: "p1", nome: "Pista Grande A", tema: "classico", modo: "cima", blocos: structuredClone(tudoCaro.blocos), jogo: "2.97", alterada: "25/12" },
        { id: "p2", nome: "Pista Grande B", tema: "neon", modo: "cima", blocos: structuredClone(longa.blocos), jogo: "2.97", alterada: "25/12" },
      ];
      const origFetch = window.fetch.bind(window);
      window.fetch = async (url, init) => {
        if (String(url).includes("/corrida/pistas")) {
          if (!init || !init.method || init.method === "GET") {
            return new Response(JSON.stringify({ pistas: structuredClone(banco), versao, pode_editar: true, erro: null }), {
              headers: { "Content-Type": "application/json" },
            });
          }
          const req = JSON.parse(init.body);
          if (req.acao === "salvar") {
            versao++;
            const p = { ...req.pista, id: req.pista.id || `p${versao}`, alterada: "25/12" };
            const i = banco.findIndex((x) => x.id === p.id);
            if (i >= 0) banco[i] = p;
            else banco.push(p);
            return new Response(JSON.stringify({ ok: true, pista: structuredClone(p) }), { headers: { "Content-Type": "application/json" } });
          }
          if (req.acao === "excluir") {
            versao++;
            banco = banco.filter((x) => x.id !== req.id);
            return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
          }
          if (req.acao === "copiar") {
            versao++;
            const orig = banco.find((x) => x.id === req.id);
            const copia = { ...structuredClone(orig), id: `copia-${versao}`, nome: orig.nome + " (cópia)" };
            banco.push(copia);
            return new Response(JSON.stringify({ ok: true, pista: structuredClone(copia) }), { headers: { "Content-Type": "application/json" } });
          }
        }
        return origFetch(url, init);
      };

      async function hashCanvas(c) {
        const g = c.getContext("2d");
        const bytes = g.getImageData(0, 0, c.width, c.height).data;
        const h = await crypto.subtle.digest("SHA-256", bytes);
        return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
      }

      async function fotosDaLista() {
        await rAF();
        await rAF();
        await rAF();
        const res = [];
        for (const card of document.querySelectorAll("#ed-cartoes .ed-cartao")) {
          const nome = card.querySelector(".ed-cartao-nome").textContent;
          const c = card.querySelector("canvas.ed-previa-pista");
          res.push({ nome, w: c.width, h: c.height, hash: await hashCanvas(c) });
        }
        return res;
      }

      async function fotosDosTemas() {
        window.__ed.abrirTemas();
        await rAF();
        await rAF();
        const res = [];
        for (const btn of document.querySelectorAll("#ed-temas button")) {
          if (btn.hidden) continue;
          const c = btn.querySelector("canvas");
          res.push({ tema: btn.dataset.tema, w: c.width, h: c.height, hash: await hashCanvas(c) });
        }
        window.__ed.fecharTemas();
        return res;
      }

      const etapas = {};
      window.__abrirLista();
      await new Promise((ok) => setTimeout(ok, 80));
      // 0) Lista fria e lista quente (recarregada)
      etapas.lista_fria = await fotosDaLista();
      await window.__ed.buscarLista();
      etapas.lista_quente = await fotosDaLista();

      // 1) EDITAR: abre p1, abre temas (enche cache de temas), edita geometria, confere temas e salva -> volta à lista
      document.querySelectorAll("#ed-cartoes .ed-cartao")[0].querySelector(".ed-cartao-acoes button").click();
      await rAF();
      etapas.temas_antes_editar = await fotosDosTemas();
      window.__ed.moverBloco0(220, -180);
      window.__ed.removerUmBloco();
      await rAF();
      etapas.temas_depois_editar = await fotosDosTemas();
      // Salva direto no banco (garante mesmo com aviso de campo fora)
      banco[0] = { ...banco[0], blocos: structuredClone(window.__ed.rascunho().blocos) };
      document.getElementById("ed-sair").click();
      // Se pediu confirmação de sair sem salvar, confirma
      if (!document.getElementById("ed-construcao").hidden) document.getElementById("ed-sair").click();
      await new Promise((ok) => setTimeout(ok, 80));
      etapas.apos_editar = await fotosDaLista();

      // 2) TROCAR TEMA: abre p1, troca tema classico -> vulcanico, salva, volta à lista
      document.querySelectorAll("#ed-cartoes .ed-cartao")[0].querySelector(".ed-cartao-acoes button").click();
      await rAF();
      window.__ed.abrirTemas();
      await rAF();
      document.querySelector('#ed-temas button[data-tema="vulcanico"]').click();
      await rAF();
      banco[0] = { ...banco[0], tema: window.__ed.rascunho().tema };
      document.getElementById("ed-sair").click();
      if (!document.getElementById("ed-construcao").hidden) document.getElementById("ed-sair").click();
      await new Promise((ok) => setTimeout(ok, 80));
      etapas.apos_trocar_tema = await fotosDaLista();

      // 3) RENOMEAR: abre p1, muda nome no campo #ed-nome, salva, volta à lista
      document.querySelectorAll("#ed-cartoes .ed-cartao")[0].querySelector(".ed-cartao-acoes button").click();
      await rAF();
      const inp = document.getElementById("ed-nome");
      inp.value = "Pista Grande A Renomeada";
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      banco[0] = { ...banco[0], nome: window.__ed.rascunho().nome };
      document.getElementById("ed-sair").click();
      if (!document.getElementById("ed-construcao").hidden) document.getElementById("ed-sair").click();
      await new Promise((ok) => setTimeout(ok, 80));
      etapas.apos_renomear = await fotosDaLista();

      // 4) IMPORTAR: gera código de longa modificada com tema floresta, decodifica e abre via abrirDefinicao + confere temas + adiciona à lista
      const paraImportar = { nome: "Importada Grande", tema: "floresta", modo: "cima", blocos: structuredClone(longa.blocos).slice(0, -3), jogo: "2.97" };
      const codigo = codificar(paraImportar);
      const dec = decodificar(codigo);
      if (!dec.ok) throw new Error("Falha ao decodificar pista importada: " + dec.erro);
      window.__ed.abrirDefinicao(dec.pista);
      await rAF();
      etapas.temas_apos_importar = await fotosDosTemas();
      // Também adiciona a pista importada à lista (como importação salva)
      banco.push({ id: "p-imp", nome: dec.pista.nome, tema: dec.pista.tema, modo: "cima", blocos: dec.pista.blocos, jogo: dec.pista.jogo || null, alterada: "25/12" });
      document.getElementById("ed-sair").click();
      if (!document.getElementById("ed-construcao").hidden) document.getElementById("ed-sair").click();
      await new Promise((ok) => setTimeout(ok, 80));
      etapas.apos_importar_lista = await fotosDaLista();

      // 5) APAGAR PISTA: exclui p1 pelo botão Excluir (dois cliques para confirmar), confere lista,
      // e em seguida cria outra pista com o MESMO id "p1" e geometria diferente (longa!) para provar
      // que não sobrou miniatura velha associada ao id apagado.
      const btnExcluir = document.querySelectorAll("#ed-cartoes .ed-cartao")[0].querySelector(".ed-cartao-acoes button.perigo");
      btnExcluir.click();
      btnExcluir.click();
      await new Promise((ok) => setTimeout(ok, 80));
      etapas.apos_apagar = await fotosDaLista();

      banco.unshift({ id: "p1", nome: "Nova com ID reutilizado", tema: "vulcanico", modo: "cima", blocos: structuredClone(longa.blocos), jogo: "2.97", alterada: "25/12" });
      await window.__ed.buscarLista();
      await new Promise((ok) => setTimeout(ok, 80));
      etapas.apos_apagar_e_recriar_mesmo_id = await fotosDaLista();

      return { segsTC, segsLonga, etapas };
    },
    { tudoCaro, longa }
  );

  await ctx.close();
  assert.equal(erros.length, 0, `Erros na página (${lado}): ${erros.join("; ")}`);
  return saida;
}

try {
  const base = await rodarFluxo("base");
  const alvo = await rodarFluxo("alvo");
  const mutante = await rodarFluxo("mutante");

  const nomes = Object.keys(base.etapas);
  const compAlvo = {};
  const compMutante = {};
  let difAlvo = 0;
  let difMutante = 0;

  for (const nome of nomes) {
    const eqAlvo = JSON.stringify(base.etapas[nome]) === JSON.stringify(alvo.etapas[nome]);
    const eqMut = JSON.stringify(base.etapas[nome]) === JSON.stringify(mutante.etapas[nome]);
    compAlvo[nome] = eqAlvo ? "IGUAL" : "DIFERENTE";
    compMutante[nome] = eqMut ? "IGUAL" : "ACUSADO";
    if (!eqAlvo) difAlvo++;
    if (!eqMut) difMutante++;
  }

  // Confirma que a edição realmente mudou a imagem na base (prova não é trivial)
  const mudouNaBaseLista = base.etapas.lista_fria[0].hash !== base.etapas.apos_editar[0].hash;
  const mudouNaBaseTemas = base.etapas.temas_antes_editar[0].hash !== base.etapas.temas_depois_editar[0].hash;
  const mudouNaBaseTema = base.etapas.apos_editar[0].hash !== base.etapas.apos_trocar_tema[0].hash;
  const mudouNaBaseRecriar = base.etapas.apos_trocar_tema[0].hash !== base.etapas.apos_apagar_e_recriar_mesmo_id[0].hash;

  const resultado = {
    prova: "invalidacao-miniaturas",
    base: BASE.slice(0, 8),
    alvo: alvoSha.slice(0, 8),
    info,
    segmentos: { tudoCaro: base.segsTC, longa: base.segsLonga },
    sanidadeBase: { mudouNaBaseLista, mudouNaBaseTemas, mudouNaBaseTema, mudouNaBaseRecriar },
    etapasTotal: nomes.length,
    etapasIguaisAlvo: nomes.length - difAlvo,
    etapasDiferentesAlvo: difAlvo,
    etapasAlvo: compAlvo,
    controleErroPlantadoAcusado: compMutante.apos_editar === "ACUSADO" && compMutante.temas_depois_editar === "ACUSADO",
    etapasMutante: compMutante,
  };

  if (op.saida) {
    mkdirSync(path.dirname(op.saida), { recursive: true });
    writeFileSync(op.saida, JSON.stringify(resultado, null, 2) + "\n");
  }
  console.log(JSON.stringify(resultado, null, 2));

  assert(mudouNaBaseLista && mudouNaBaseTemas && mudouNaBaseTema && mudouNaBaseRecriar, "Sanidade da base falhou");
  assert.equal(difAlvo, 0, "Alvo divergiu da base em alguma etapa de invalidação");
  assert(resultado.controleErroPlantadoAcusado, "Erro plantado (cache cego à edição) NÃO foi acusado!");
} finally {
  await b.close();
  await srv.fechar();
}
