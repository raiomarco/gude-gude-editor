// S192 - Prova 1: sessões sorteadas longas (relógio controlado) comparando BASE (d0b95eca) vs CANDIDATA (d9377623).
// Uso:
//   node bancada/s192/prova1-sessoes.mjs --sessoes 20 --acoes 600 [--filtro 0,1] [--controle] [--ladoC ref] [--mutante K1_guardado_obsoleto]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  BASE, CAND, abrirPagina, abrirPista, apertar, baixarPrioridade, capturarFoto,
  clicar, coletarErrosPagina, criarPrng, exigirSemJogo, garantirPasta, lancarChrome,
  lerArvore, mouse, rodar, servir, soltarTecla, tecla,
} from "./comum.mjs";
import { diferenca } from "./png.mjs";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const DADOS = join(DIR, "dados");
const LONGE = [3, 400];

export const PISTAS_INICIAIS = ["cima1", "tudo-caro", "canhoes-198", "longa", "vazia"];
const PECAS_BIB = [
  ["Pista", "reta"], ["Pista", "curva"], ["Pista", "salao"], ["Pista", "divisao"],
  ["Obstáculos", "bumper"], ["Obstáculos", "roleta"], ["Obstáculos", "caixa"],
  ["Especiais", "turbo"], ["Especiais", "canhao"], ["Especiais", "funil3d"],
  ["Início e Fim", "comeco"], ["Início e Fim", "final"],
];
const NOMES = ["Pista Alfa", "Corrida Turbo", "Circuito 99", "Descida Boa", "Teste Longo", "Gude Express", "Rampa Dupla", "Labirinto"];
const SETAS = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"];

// Gera uma sequência determinística de N ações com base na semente.
// Cada ação é um descritor puro JSON (permite replay exato e minimização).
export function gerarPlano(semente, totalAcoes, pistaInicial) {
  const rng = criarPrng(semente);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));

  // Pesos das ações: mistura realista de edição intensa + ciclos de Testar + lista + importar código
  const tabela = [
    ["puxarPeca", 11],
    ["arrastar", 12],
    ["arrastarTecla", 10],
    ["girar", 10],
    ["painel", 11],
    ["apagar", 7],
    ["desfazerRefazerRajada", 10],
    ["copiarColar", 9],
    ["trocarTema", 6],
    ["trocarNome", 5],
    ["alternarSetas", 4],
    ["testar2D3D", 6],
    ["checkpoint", 3],
    ["voltarListaETrocarPista", 3],
    ["importarCodigo", 3],
  ];
  const soma = tabela.reduce((a, [, w]) => a + w, 0);
  const sortearTipo = () => {
    let x = rng() * soma;
    for (const [k, w] of tabela) { x -= w; if (x <= 0) return k; }
    return tabela[0][0];
  };

  const acoes = [];
  for (let i = 0; i < totalAcoes; i++) {
    // Na pista vazia, nos primeiros passos favorece puxar começo/final/reta para povoar rápido
    let tipo = sortearTipo();
    if (pistaInicial === "vazia" && i === 0) tipo = "puxarPeca";
    else if (pistaInicial === "vazia" && i === 1) tipo = "puxarPeca";
    else if (pistaInicial === "vazia" && i === 2) tipo = "puxarPeca";

    if (tipo === "puxarPeca") {
      let [aba, peca] = pick(PECAS_BIB);
      if (pistaInicial === "vazia" && i === 0) [aba, peca] = ["Início e Fim", "comeco"];
      else if (pistaInicial === "vazia" && i === 1) [aba, peca] = ["Pista", "reta"];
      else if (pistaInicial === "vazia" && i === 2) [aba, peca] = ["Início e Fim", "final"];
      acoes.push({ tipo, aba, peca, dest: [ri(380, 900), ri(200, 560)] });
    } else if (tipo === "arrastar") {
      acoes.push({ tipo, idxFrac: rng(), dx: ri(-110, 110), dy: ri(-90, 90), zoom: 0.45 });
    } else if (tipo === "arrastarTecla") {
      acoes.push({ tipo, idxFrac: rng(), grupo: rng() < 0.35 ? ri(2, 4) : 1, tecla: pick(SETAS), repetir: ri(2, 7) });
    } else if (tipo === "girar") {
      acoes.push({ tipo, idxFrac: rng(), grupo: rng() < 0.3 ? ri(2, 3) : 1, tecla: rng() < 0.5 ? "e" : "q", vezes: ri(1, 3) });
    } else if (tipo === "painel") {
      acoes.push({ tipo, idxFrac: rng(), paramFrac: rng(), valFrac: rng() });
    } else if (tipo === "apagar") {
      acoes.push({ tipo, idxFrac: rng() });
    } else if (tipo === "desfazerRefazerRajada") {
      acoes.push({ tipo, nDesfazer: ri(2, 6), nRefazer: ri(1, 5), segurado: rng() < 0.5 });
    } else if (tipo === "copiarColar") {
      acoes.push({ tipo, idxFrac: rng(), duplicar: rng() < 0.35, pos: [ri(420, 880), ri(220, 540)] });
    } else if (tipo === "trocarTema") {
      acoes.push({ tipo, temaIdx: ri(0, 20) });
    } else if (tipo === "trocarNome") {
      acoes.push({ tipo, nome: `${pick(NOMES)} ${ri(1, 999)}` });
    } else if (tipo === "alternarSetas") {
      acoes.push({ tipo });
    } else if (tipo === "testar2D3D") {
      acoes.push({
        tipo,
        modoInicial: rng() < 0.5 ? "simples" : "3d",
        alternarModo: rng() < 0.7,
        passosAntes: ri(24, 96),
        recomecar: rng() < 0.45,
        passosDepois: ri(20, 72),
        bolinhas: pick([40, 100, 200]),
        zoomTestar: rng() < 0.5 ? 0.65 : 1.1,
      });
    } else if (tipo === "checkpoint") {
      acoes.push({ tipo, limpar: rng() < 0.25, modo: rng() < 0.5 ? "simples" : "3d", passos: ri(24, 72) });
    } else if (tipo === "voltarListaETrocarPista") {
      acoes.push({ tipo, novaPista: pick(PISTAS_INICIAIS) });
    } else if (tipo === "importarCodigo") {
      acoes.push({ tipo, autor: `Tester${ri(1, 50)}` });
    }
  }
  return { semente, pistaInicial, totalAcoes, acoes };
}

// Executa UMA ação na página p (com relógio controlado). Retorna resumo curto (inclui assinatura física se entrou no Testar).
export async function executarAcao(p, ac) {
  const { page, cdp } = p;
  const ler = (fn, arg) => page.evaluate(fn, arg);

  // Garante estar na tela de construção (se ficou na lista por algum motivo, nada a fazer exceto trocarPista)
  const emConst = await ler(() => window.s192.emConstrucao());
  if (!emConst && ac.tipo !== "voltarListaETrocarPista") return { pulou: "fora-construcao" };

  switch (ac.tipo) {
    case "puxarPeca": {
      const nAntes = await ler(() => window.s192.quantas());
      if (nAntes >= 590) return { pulou: "limite-pecas" };
      const q = await ler(([aba, peca]) => {
        const abas = [...document.querySelectorAll(".ed-aba")];
        const bAba = abas.find((x) => x.dataset.grupo === aba) || abas.find((x) => !x.hidden);
        if (bAba) bAba.click();
        const item = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === peca);
        if (!item) return null;
        item.scrollIntoView({ block: "nearest", inline: "nearest" });
        const r = item.getBoundingClientRect();
        return r.width && r.height ? [r.left + r.width / 2, r.top + r.height / 2] : null;
      }, [ac.aba, ac.peca]);
      if (!q) return { pulou: "peca-nao-achada" };
      await rodar(page, 1);
      await mouse(cdp, "mouseMoved", q);
      await mouse(cdp, "mousePressed", q, 1);
      for (let k = 1; k <= 5; k++) {
        await mouse(cdp, "mouseMoved", [q[0] + ((ac.dest[0] - q[0]) * k) / 5, q[1] + ((ac.dest[1] - q[1]) * k) / 5], 1);
        await rodar(page, 1);
      }
      await mouse(cdp, "mouseReleased", ac.dest, 0);
      await mouse(cdp, "mouseMoved", LONGE);
      await rodar(page, 2);
      return { ok: true };
    }

    case "arrastar": {
      const alvo = await ler(([frac, zoom]) => {
        const ids = window.s192.livresIds();
        const lista = ids.length ? ids : window.s192.blocosIds();
        if (!lista.length) return null;
        const id = lista[Math.floor(frac * lista.length)];
        window.s192.marcar([id], zoom);
        return { id, pt: window.s192.pegavel(id) };
      }, [ac.idxFrac, ac.zoom]);
      if (!alvo) return { pulou: "sem-bloco" };
      await rodar(page, 1);
      if (alvo.pt) {
        const [x0, y0] = alvo.pt;
        const x1 = Math.max(80, Math.min(1200, x0 + ac.dx));
        const y1 = Math.max(110, Math.min(640, y0 + ac.dy));
        await mouse(cdp, "mouseMoved", [x0, y0]);
        await mouse(cdp, "mousePressed", [x0, y0], 1);
        for (let k = 1; k <= 4; k++) {
          await mouse(cdp, "mouseMoved", [x0 + ((x1 - x0) * k) / 4, y0 + ((y1 - y0) * k) / 4], 1);
          await rodar(page, 1);
        }
        await mouse(cdp, "mouseReleased", [x1, y1], 0);
        await mouse(cdp, "mouseMoved", LONGE);
        await rodar(page, 2);
      } else {
        await tecla(p, ac.dx >= 0 ? "ArrowRight" : "ArrowLeft");
        await tecla(p, ac.dy >= 0 ? "ArrowDown" : "ArrowUp");
      }
      return { ok: true };
    }

    case "arrastarTecla": {
      const ok = await ler(([frac, grupo]) => {
        const ids = window.s192.livresIds();
        const lista = ids.length ? ids : window.s192.blocosIds();
        if (!lista.length) return false;
        const i0 = Math.floor(frac * lista.length);
        const sel = lista.slice(i0, Math.min(lista.length, i0 + grupo));
        window.s192.marcar(sel, 0.45);
        return true;
      }, [ac.idxFrac, ac.grupo]);
      if (!ok) return { pulou: "sem-bloco" };
      await rodar(page, 1);
      await apertar(p, ac.tecla, ac.repetir);
      await soltarTecla(p, ac.tecla);
      return { ok: true };
    }

    case "girar": {
      const ok = await ler(([frac, grupo]) => {
        const lista = window.s192.giraveisIds();
        if (!lista.length) return false;
        const i0 = Math.floor(frac * lista.length);
        const sel = lista.slice(i0, Math.min(lista.length, i0 + grupo));
        window.s192.marcar(sel, 0.45);
        return true;
      }, [ac.idxFrac, ac.grupo]);
      if (!ok) return { pulou: "sem-giravel" };
      await rodar(page, 1);
      for (let k = 0; k < ac.vezes; k++) await tecla(p, ac.tecla);
      return { ok: true };
    }

    case "painel": {
      const ok = await ler(([frac]) => {
        const lista = window.s192.blocosIds();
        if (!lista.length) return false;
        const id = lista[Math.floor(frac * lista.length)];
        window.s192.marcar([id], 0.5);
        return true;
      }, [ac.idxFrac]);
      if (!ok) return { pulou: "sem-bloco" };
      await rodar(page, 1);
      const mexeu = await ler(([pFrac, vFrac]) => {
        const col = document.getElementById("ed-opcoes-lado");
        if (!col || col.hidden) return false;
        const botoes = [...col.querySelectorAll(".ed-opcao-botao")];
        if (!botoes.length) return false;
        const idx = Math.floor(pFrac * botoes.length);
        const bt = botoes[idx];
        bt.click();
        const pop = bt.parentElement?.querySelector(".ed-opcao-slider");
        if (!pop) return false;
        const rng = pop.querySelector("input[type=range]");
        if (rng) {
          const mn = Number(rng.min || 0), mx = Number(rng.max || 100), st = Number(rng.step || 1);
          const passos = Math.max(1, Math.round((mx - mn) / st));
          const novo = mn + Math.round(vFrac * passos) * st;
          rng.value = String(novo);
          rng.dispatchEvent(new Event("input", { bubbles: true }));
          rng.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        }
        const chk = pop.querySelector("input[type=checkbox]");
        if (chk) { chk.click(); return true; }
        const sel = pop.querySelector("select");
        if (sel && sel.options.length > 1) {
          sel.selectedIndex = Math.floor(vFrac * sel.options.length);
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        }
        const optBts = [...pop.querySelectorAll("button")].filter((x) => !x.disabled);
        if (optBts.length) {
          optBts[Math.floor(vFrac * optBts.length)].click();
          return true;
        }
        return false;
      }, [ac.paramFrac, ac.valFrac]);
      await rodar(page, 2);
      return mexeu ? { ok: true } : { pulou: "sem-parametro" };
    }

    case "apagar": {
      const ok = await ler(([frac]) => {
        const livres = window.s192.livresIds();
        const lista = livres.length ? livres : window.s192.blocosIds();
        if (!lista.length) return false;
        const id = lista[Math.floor(frac * lista.length)];
        window.s192.marcar([id], 0.45);
        return true;
      }, [ac.idxFrac]);
      if (!ok) return { pulou: "sem-bloco" };
      await rodar(page, 1);
      await tecla(p, "Delete");
      return { ok: true };
    }

    case "desfazerRefazerRajada": {
      if (ac.segurado) {
        await apertar(p, "z", Math.max(0, ac.nDesfazer - 1));
        await soltarTecla(p, "z");
        await apertar(p, "y", Math.max(0, ac.nRefazer - 1));
        await soltarTecla(p, "y");
      } else {
        for (let k = 0; k < ac.nDesfazer; k++) await tecla(p, "z");
        for (let k = 0; k < ac.nRefazer; k++) await tecla(p, "y");
      }
      return { ok: true };
    }

    case "copiarColar": {
      const nAntes = await ler(() => window.s192.quantas());
      if (nAntes === 0 || nAntes >= 585) return { pulou: "limite-ou-vazia" };
      const ok = await ler(([frac]) => {
        const livres = window.s192.livresIds();
        const lista = livres.length ? livres : window.s192.blocosIds();
        if (!lista.length) return false;
        const id = lista[Math.floor(frac * lista.length)];
        window.s192.marcar([id], 0.45);
        return true;
      }, [ac.idxFrac]);
      if (!ok) return { pulou: "sem-bloco" };
      await rodar(page, 1);
      if (ac.duplicar) {
        await tecla(p, "d");
      } else {
        await tecla(p, "c");
        await mouse(cdp, "mouseMoved", ac.pos);
        await rodar(page, 1);
        await tecla(p, "v");
      }
      await mouse(cdp, "mouseMoved", LONGE);
      return { ok: true };
    }

    case "trocarTema": {
      await clicar(p, "#ed-tema");
      const escolheu = await ler((idx) => {
        const bts = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled);
        if (!bts.length) return false;
        bts[idx % bts.length].click();
        return true;
      }, ac.temaIdx);
      await clicar(p, "#ed-tema");
      await mouse(cdp, "mouseMoved", LONGE);
      await rodar(page, 2);
      return escolheu ? { ok: true } : { pulou: "sem-tema" };
    }

    case "trocarNome": {
      await ler((nome) => {
        const el = document.getElementById("ed-nome");
        if (!el) return;
        el.value = nome;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.blur();
      }, ac.nome);
      await rodar(page, 2);
      return { ok: true };
    }

    case "alternarSetas": {
      await clicar(p, "#ed-setas");
      await mouse(cdp, "mouseMoved", LONGE);
      await rodar(page, 2);
      return { ok: true };
    }

    case "testar2D3D": {
      const pode = await ler(() => window.s192.podeTestar());
      if (!pode) return { pulou: "nao-pode-testar" };
      await ler((n) => {
        const c = document.getElementById("teste-quantas");
        if (c && !c.disabled) c.value = String(n);
      }, ac.bolinhas);
      await clicar(p, "#ed-testar");
      if (await ler(() => !window.s192.emTeste())) {
        await rodar(page, 2);
        return { pulou: "teste-recusado" };
      }
      await page.waitForFunction(() => !!window.testeDoEditor?.sim, null, { polling: 30, timeout: 60000 });
      await mouse(cdp, "mouseMoved", LONGE);
      await rodar(page, 2);
      await clicar(p, `[data-modo="${ac.modoInicial}"]`);
      await rodar(page, 2);
      await clicar(p, "#teste-largar");
      await mouse(cdp, "mouseMoved", LONGE);
      await ler((passos) => F.ate(passos), ac.passosAntes);
      if (ac.alternarModo) {
        const outro = ac.modoInicial === "3d" ? "simples" : "3d";
        await clicar(p, `[data-modo="${outro}"]`);
        await ler((z) => { if (window.testeDoEditor?.cam) window.testeDoEditor.cam.zoom = z; }, ac.zoomTestar);
        await rodar(page, 3);
      }
      const sig1 = await ler(async () => {
        const s = window.testeDoEditor?.sim;
        if (!s) return null;
        return [s.passos, s.chegaram.length, s.sairam.length, (await import("./fisica.js")).assinatura(s)];
      });
      let sig2 = null;
      if (ac.recomecar) {
        await clicar(p, "#teste-recomecar");
        await rodar(page, 3);
        await clicar(p, "#teste-largar");
        await mouse(cdp, "mouseMoved", LONGE);
        await ler((passos) => F.ate(passos), ac.passosDepois);
        sig2 = await ler(async () => {
          const s = window.testeDoEditor?.sim;
          if (!s) return null;
          return [s.passos, s.chegaram.length, s.sairam.length, (await import("./fisica.js")).assinatura(s)];
        });
      }
      // Sair no meio da corrida de volta ao editor
      await clicar(p, "#teste-voltar");
      await rodar(page, 3);
      return { ok: true, sig1, sig2 };
    }

    case "checkpoint": {
      if (ac.limpar) {
        await ler(() => window.s192.limparBandeira());
        await rodar(page, 2);
        return { ok: true, acao: "limpou" };
      }
      const band = await ler(() => window.s192.colocarBandeira());
      await rodar(page, 2);
      if (!band) return { pulou: "sem-lugar-bandeira" };
      const pode = await ler(() => window.s192.podeTestar());
      if (!pode) return { ok: true, band, testou: false };
      await clicar(p, "#ed-testar");
      if (await ler(() => !window.s192.emTeste())) return { ok: true, band, testou: false };
      await page.waitForFunction(() => !!window.testeDoEditor?.sim, null, { polling: 30, timeout: 60000 });
      await clicar(p, `[data-modo="${ac.modo}"]`);
      await rodar(page, 2);
      await clicar(p, "#teste-largar");
      await mouse(cdp, "mouseMoved", LONGE);
      await ler((passos) => F.ate(passos), ac.passos);
      const sig = await ler(async () => {
        const s = window.testeDoEditor?.sim;
        if (!s) return null;
        return [s.passos, s.chegaram.length, s.sairam.length, (await import("./fisica.js")).assinatura(s)];
      });
      await clicar(p, "#teste-voltar");
      await rodar(page, 3);
      return { ok: true, band, sig };
    }

    case "voltarListaETrocarPista": {
      if (await ler(() => window.s192.emConstrucao())) {
        await clicar(p, "#ed-sair");
        await rodar(page, 2);
        if (await ler(() => !window.s192.emLista())) {
          await clicar(p, "#ed-sair");
          await rodar(page, 2);
        }
      }
      await abrirPista(page, ac.novaPista);
      await mouse(cdp, "mouseMoved", LONGE);
      return { ok: true, novaPista: ac.novaPista };
    }

    case "importarCodigo": {
      await clicar(p, "#ed-salvar");
      await rodar(page, 2);
      const pediuNomes = await ler(() => !document.getElementById("nomes-externo").hidden);
      if (!pediuNomes) {
        return { pulou: "recusou-salvar" };
      }
      await ler((autor) => {
        const pNome = document.getElementById("nomes-pista");
        if (pNome && !pNome.value.trim()) { pNome.value = "Pista S192"; pNome.dispatchEvent(new Event("input", { bubbles: true })); }
        const a = document.getElementById("nomes-autor");
        a.value = autor;
        a.dispatchEvent(new Event("input", { bubbles: true }));
      }, ac.autor);
      await rodar(page, 1);
      await clicar(p, "#nomes-ok");
      await rodar(page, 2);
      const abriuCod = await ler(() => !document.getElementById("codigo-externo").hidden);
      if (!abriuCod) {
        await clicar(p, "#nomes-cancelar");
        await rodar(page, 2);
        return { pulou: "erro-gerar-codigo" };
      }
      const codigo = await ler(() => document.getElementById("codigo-texto").value);
      await clicar(p, "#codigo-fechar");
      await rodar(page, 2);
      // Sai à lista e reimporta pelo campo de texto
      await clicar(p, "#ed-sair");
      await rodar(page, 2);
      if (await ler(() => !window.s192.emLista())) {
        await clicar(p, "#ed-sair");
        await rodar(page, 2);
      }
      await ler((cod) => {
        const campo = document.querySelector(".ext-campo");
        if (campo) campo.value = cod;
      }, codigo);
      await clicar(p, ".ext-abrir button");
      await rodar(page, 3);
      return { ok: true, codLen: codigo.length };
    }

    default:
      throw new Error(`ação desconhecida: ${ac.tipo}`);
  }
}

function compararEstados(eV, eC) {
  const difs = [];
  for (const k of ["tela", "rascunho", "analise", "avisos", "historico", "codigo"]) {
    if (eV[k] !== eC[k]) difs.push(k);
  }
  return difs;
}

export async function rodarSessao({
  idSessao,
  plano,
  refV = BASE,
  refC = CAND,
  mutantesC = [],
  overridesC = null,
  intervaloEstado = 50,
  intervaloImagem = 200,
  pararNaPrimeira = false,
  salvarPngPasta = null,
  browser = null,
}) {
  exigirSemJogo();
  const t0 = Date.now();
  const arvV = lerArvore(refV);
  const arvC = lerArvore(refC, { mutantes: mutantesC, overrides: overridesC });
  const srv = await servir({ V: arvV, C: arvC });
  let bProprio = false;
  let info = null;
  if (!browser) {
    const res = await lancarChrome({ rendererLimit: 2 });
    browser = res.b;
    info = res.info;
    bProprio = true;
  }

  let pV = null, pC = null;
  const contagens = {};
  const comparacoesEstado = [];
  const comparacoesImagem = [];
  const divergencias = [];
  const divergenciasFisica = [];
  let acoesRodadas = 0;

  try {
    [pV, pC] = await Promise.all([
      abrirPagina(browser, srv, "V", { semente: plano.semente }),
      abrirPagina(browser, srv, "C", { semente: plano.semente }),
    ]);

    await Promise.all([
      abrirPista(pV.page, plano.pistaInicial),
      abrirPista(pC.page, plano.pistaInicial),
    ]);

    for (let i = 0; i < plano.acoes.length; i++) {
      if (i % 50 === 0) exigirSemJogo();
      const ac = plano.acoes[i];
      contagens[ac.tipo] = (contagens[ac.tipo] || 0) + 1;

      const [rV, rC] = await Promise.all([
        executarAcao(pV, ac),
        executarAcao(pC, ac),
      ]);
      acoesRodadas = i + 1;

      // Verifica assinatura da física durante ações de Testar/checkpoint
      if (rV?.sig1 || rC?.sig1) {
        if (JSON.stringify(rV?.sig1) !== JSON.stringify(rC?.sig1) || JSON.stringify(rV?.sig2) !== JSON.stringify(rC?.sig2)) {
          const d = { passo: i + 1, acao: ac, rV, rC };
          divergenciasFisica.push(d);
          divergencias.push({ tipo: "fisica", ...d });
          if (pararNaPrimeira) break;
        }
      }
      if (rV?.sig || rC?.sig) {
        if (JSON.stringify(rV?.sig) !== JSON.stringify(rC?.sig)) {
          const d = { passo: i + 1, acao: ac, rV, rC };
          divergenciasFisica.push(d);
          divergencias.push({ tipo: "fisica-checkpoint", ...d });
          if (pararNaPrimeira) break;
        }
      }

      const checarEstado = ((i + 1) % intervaloEstado === 0) || (i + 1 === plano.acoes.length);
      const checarImg = ((i + 1) % intervaloImagem === 0) || (i + 1 === plano.acoes.length);
      if ((i + 1) % 200 === 0) {
        console.log(`  [${idSessao}] passo ${i + 1}/${plano.acoes.length} (${Math.round((Date.now() - t0) / 1000)}s)`);
      }

      if (checarEstado) {
        const [eV, eC, errV, errC] = await Promise.all([
          pV.page.evaluate(() => window.s192.resumoEstado()),
          pC.page.evaluate(() => window.s192.resumoEstado()),
          coletarErrosPagina(pV, srv),
          coletarErrosPagina(pC, srv),
        ]);
        const difCampos = compararEstados(eV, eC);
        const errosC = errC.pageErrors.length + errC.consoleErrors.length + errC.unhandledRejections.length + errC.httpFalhas.length;
        const errosV = errV.pageErrors.length + errV.consoleErrors.length + errV.unhandledRejections.length + errV.httpFalhas.length;
        const ok = difCampos.length === 0 && errosC === 0 && errosV === 0;
        comparacoesEstado.push({ passo: i + 1, ok, difCampos, nBlocos: eV.nBlocos, errosV, errosC });
        if (!ok) {
          const [detV, detC] = await Promise.all([
            pV.page.evaluate(() => window.s192.detalhesEstado()),
            pC.page.evaluate(() => window.s192.detalhesEstado()),
          ]);
          divergencias.push({ tipo: "estado", passo: i + 1, difCampos, eV, eC, detV, detC, errV, errC });
          if (pararNaPrimeira) break;
        }
      }

      if (checarImg) {
        const [fV, fC] = await Promise.all([capturarFoto(pV), capturarFoto(pC)]);
        const igual = fV.sha === fC.sha;
        const diff = igual ? { n: 0, maior: 0 } : diferenca(fV.png, fC.png);
        comparacoesImagem.push({ passo: i + 1, igual, shaV: fV.sha, shaC: fC.sha, diff });
        if (!igual) {
          if (salvarPngPasta) {
            garantirPasta(salvarPngPasta);
            writeFileSync(join(salvarPngPasta, `${idSessao}-p${i + 1}-V.png`), fV.png);
            writeFileSync(join(salvarPngPasta, `${idSessao}-p${i + 1}-C.png`), fC.png);
          }
          divergencias.push({ tipo: "imagem", passo: i + 1, shaV: fV.sha, shaC: fC.sha, diff });
          if (pararNaPrimeira) break;
        }
      }
    }

    const [errFinalV, errFinalC] = await Promise.all([
      coletarErrosPagina(pV, srv),
      coletarErrosPagina(pC, srv),
    ]);
    const totalErrosV = errFinalV.pageErrors.length + errFinalV.consoleErrors.length + errFinalV.unhandledRejections.length + errFinalV.httpFalhas.length;
    const totalErrosC = errFinalC.pageErrors.length + errFinalC.consoleErrors.length + errFinalC.unhandledRejections.length + errFinalC.httpFalhas.length;
    if (totalErrosV > 0 || totalErrosC > 0) {
      divergencias.push({ tipo: "erros-finais", errFinalV, errFinalC });
    }

    return {
      idSessao,
      semente: plano.semente,
      pistaInicial: plano.pistaInicial,
      refV,
      refC,
      mutantesC,
      info,
      acoesRodadas,
      segundos: Math.round((Date.now() - t0) / 1000),
      contagens,
      estadosTotal: comparacoesEstado.length,
      estadosIguais: comparacoesEstado.filter((x) => x.ok).length,
      imagensTotal: comparacoesImagem.length,
      imagensIguais: comparacoesImagem.filter((x) => x.igual).length,
      divergenciasFisica: divergenciasFisica.length,
      errosV: errFinalV,
      errosC: errFinalC,
      passou: divergencias.length === 0,
      divergencias,
    };
  } finally {
    if (pV) await pV.ctx.close().catch(() => {});
    if (pC) await pC.ctx.close().catch(() => {});
    if (bProprio && browser) await browser.close().catch(() => {});
    srv.fechar();
  }
}

// Lista canônica das 20 sessões (4 por pista inicial × 5 pistas)
export function sessoesPadrao(totalSessoes = 20, totalAcoes = 600) {
  const lista = [];
  for (let i = 0; i < totalSessoes; i++) {
    const pista = PISTAS_INICIAIS[i % PISTAS_INICIAIS.length];
    const rodada = Math.floor(i / PISTAS_INICIAIS.length) + 1;
    const semente = (i % PISTAS_INICIAIS.length + 1) * 100 + rodada;
    lista.push({
      id: `s${String(i + 1).padStart(2, "0")}-${pista}-${semente}`,
      indice: i,
      pista,
      semente,
      totalAcoes,
    });
  }
  return lista;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  baixarPrioridade();
  const { values: o } = parseArgs({
    options: {
      sessoes: { type: "string", default: "20" },
      acoes: { type: "string", default: "600" },
      filtro: { type: "string", default: "" },
      controle: { type: "boolean", default: false },
      forcado: { type: "boolean", default: false },
      ladoC: { type: "string", default: CAND },
      mutante: { type: "string", default: "" },
      paralelo: { type: "string", default: "1" },
    },
  });
  garantirPasta(DADOS);

  if (o.controle) {
    const arq = join(DADOS, "p1-controle-K1.json");
    const plano = gerarPlano(101, 120, "cima1");
    console.log("[P1 Controle K1] rodando 120 ações em cima1 com guardado obsoleto...");
    const res = await rodarSessao({
      idSessao: "controle-K1",
      plano,
      refV: BASE,
      refC: o.ladoC,
      mutantesC: ["K1_guardado_obsoleto"],
      intervaloEstado: 20,
      intervaloImagem: 60,
      pararNaPrimeira: true,
    });
    const acusou = !res.passou && res.divergencias.length > 0;
    const out = { controle: "K1_guardado_obsoleto", acusou, primeiroPasso: res.divergencias[0]?.passo ?? null, tipo: res.divergencias[0]?.tipo ?? null, difCampos: res.divergencias[0]?.difCampos ?? null, segundos: res.segundos };
    writeFileSync(arq, JSON.stringify(out, null, 2));
    console.log("[P1 Controle K1]", JSON.stringify(out), acusou ? "ACUSOU (OK)" : "FALHOU EM ACUSAR");
    process.exitCode = acusou ? 0 : 1;
  } else {
    const todas = sessoesPadrao(+o.sessoes, +o.acoes);
    const filtroSet = o.filtro ? new Set(o.filtro.split(",").map((x) => x.trim())) : null;
    const alvo = filtroSet ? todas.filter((s) => filtroSet.has(String(s.indice)) || filtroSet.has(s.id) || filtroSet.has(s.pista)) : todas;
    const par = Math.max(1, Math.min(4, +o.paralelo || 1));
    const { b, info } = await lancarChrome({ rendererLimit: Math.min(4, par * 2) });
    const mutantesC = o.mutante ? [o.mutante] : [];
    let falhas = 0;
    const pendentes = [];
    for (const s of alvo) {
      const arq = join(DADOS, `p1-${s.id}.json`);
      if (!o.forcado && existsSync(arq)) {
        const prev = JSON.parse(readFileSync(arq, "utf8"));
        console.log(`[P1] PULOU ${s.id} (passou=${prev.passou}, acoes=${prev.acoesRodadas}, est=${prev.estadosIguais}/${prev.estadosTotal}, img=${prev.imagensIguais}/${prev.imagensTotal})`);
        if (!prev.passou) falhas++;
      } else {
        pendentes.push(s);
      }
    }
    try {
      for (let i = 0; i < pendentes.length; i += par) {
        exigirSemJogo();
        const lote = pendentes.slice(i, i + par);
        await Promise.all(lote.map(async (s) => {
          const arq = join(DADOS, `p1-${s.id}.json`);
          const plano = gerarPlano(s.semente, s.totalAcoes, s.pista);
          const res = await rodarSessao({
            idSessao: s.id,
            plano,
            refV: BASE,
            refC: o.ladoC,
            mutantesC,
            salvarPngPasta: join(DADOS, "png-dif"),
            browser: b,
          });
          res.info = info;
          const paraSalvar = res.passou ? res : { ...res, plano };
          writeFileSync(arq, JSON.stringify(paraSalvar, null, 2));
          console.log(`[P1] ${s.id} | ${res.segundos}s | acoes=${res.acoesRodadas} | est=${res.estadosIguais}/${res.estadosTotal} | img=${res.imagensIguais}/${res.imagensTotal} | fisDif=${res.divergenciasFisica} | ${res.passou ? "PASSOU" : "DIFERENCA"}`);
          if (!res.passou) falhas++;
        }));
      }
    } finally {
      await b.close();
    }
    process.exitCode = falhas ? 1 : 0;
  }
}
