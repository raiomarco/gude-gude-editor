// F179: um lado da prova por sorteio em Node. Abre uma pista, foca barras do painel (todos os parâmetros
// de todos os blocos da pista), segura setas / PageUp / PageDown / Home / End e mistura no meio com
// soltar, blur, clique, Ctrl+Z/Y, Ctrl+S, arrasto de mouse na barra, troca de barra, troca de peça,
// seleção múltipla, giro/apagar/desmarcar, testar e bloqueio de edição.
// uso (quem chama é o prova.mjs): node bancada/f179/simular.mjs <árvore> <pista> <semente> <sequências>
import { semInternos } from "./normal.mjs";
import { definicaoDaPista } from "./pistas.mjs";

const cont = { completas: 0, rapidas: 0 };
globalThis.montou = (o) => { if (o?.lados === false) cont.rapidas++; else cont.completas++; };

const { carregar, comecarQuadro, despachar, emCima, fimDoQuadro, focoAtual, ids, relogio, resumo, sorteio } = await import("./dom.mjs");
const [arvore, pista, semente, quantas] = process.argv.slice(2);
if (!quantas) { console.error("uso: node simular.mjs <árvore> <pista> <semente> <sequências>"); process.exit(2); }

const { E, T, B } = await carregar(arvore);
const def = structuredClone(definicaoDaPista(B, pista));
const r = sorteio(semente, pista), ate = (k) => Math.floor(r() * k), um = (l) => l[ate(l.length)];

const cobertura = {
  repeticoesBarra: 0, seguidasSemQuadro: 0, teclas: {}, tipos: {}, params: 0,
  giros: 0, multiSelecao: 0, desfeitosVerificados: 0, intrusos: {},
};
const saida = [];
let n = 0, seguidas = 0;

const texto = (e) => (e.t ?? "") + (e.children || []).map(texto).join("|");
const recados = () => { const c = ids["ed-recados"], t = c.children.map((x) => x.className + texto(x)).join("/"); c.children = []; return resumo(t); };
const estado = () => `blocos=${resumo([E.rascunho.blocos, E.rascunho.tema, E.rascunho.nome])} passos=${E.historico.length}/${E.refeitos.length} pilhas=${resumo([E.historico, E.refeitos, E.fotoAtual])} proximoId=${E.proximoId} escolha=${resumo([E.marcados, E.opcaoAberta])} foco=${resumo(focoAtual())} recados=${recados()}`;
const emDia = () => ` analise=${resumo(semInternos(E))} setas=${resumo(E.setas)} ancora=${resumo(E.ancora)} emcima=${emCima()}`;
const linha = (rotulo, extra = "") => saida.push(`${n++} ${rotulo.replaceAll(" ", "_")} ${estado()}${extra}`);

function quadro() {
  seguidas = 0;
  relogio.agora += 17;
  comecarQuadro();
  E.quadro(relogio.agora);
  const tela = fimDoQuadro();
  linha("quadro", `${emDia()} tela=${tela}`);
}
const talvezQuadros = () => { const x = r(); if (x > 0.72) quadro(); if (x > 0.94) quadro(); };

const TECLAS_BARRA = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];
const SETAS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

function proximoValor(faixa, key) {
  const min = Number(faixa.min), max = Number(faixa.max), step = Number(faixa.step) || 1;
  const atual = Number(faixa.value);
  const dec = (String(faixa.step).split(".")[1] || "").length;
  const fix = (x) => Number(Math.min(max, Math.max(min, x)).toFixed(dec));
  const p10 = Math.max(step, Math.round(((max - min) / 10) / step) * step);
  if (key === "ArrowRight" || key === "ArrowUp") return fix(atual + step);
  if (key === "ArrowLeft" || key === "ArrowDown") return fix(atual - step);
  if (key === "PageUp") return fix(atual + p10);
  if (key === "PageDown") return fix(atual - p10);
  if (key === "End") return max;
  if (key === "Home") return min;
  return atual;
}

function barrasDoBloco(b) {
  const defB = B.BLOCOS[b.tipo];
  return [
    ...defB.params.filter((p) => !p.fixo && !p.botao && !p.opcoes).map((p) => p.id),
    ...(defB.semGiro ? [] : ["giro"]),
  ];
}

function focarBarra(b, paramId) {
  E.marcados = new Set([b.id]);
  E.opcaoAberta = { bloco: b.id, param: paramId };
  E.mostrarPainel();
  const faixa = ids["ed-opcoes-lado"].querySelector(`[data-param="${paramId}"] input[type=range]`);
  if (!faixa || faixa.tagName !== "INPUT" || faixa.type !== "range") return null;
  faixa.focus();
  return faixa;
}

function escolherBarra() {
  const candidatos = E.rascunho.blocos.filter((b) => barrasDoBloco(b).length > 0);
  if (!candidatos.length) return null;
  const b = um(candidatos);
  const paramId = um(barrasDoBloco(b));
  const faixa = focarBarra(b, paramId);
  if (!faixa) return null;
  cobertura.tipos[b.tipo] = (cobertura.tipos[b.tipo] || 0) + 1;
  cobertura.params++;
  if (paramId === "giro") cobertura.giros++;
  linha(`abrir_${b.tipo}_${paramId}`, emDia());
  return { b, paramId, faixa };
}

function passoBarra(faixa, key, repeat, mods = {}) {
  relogio.agora += 3;
  despachar("keydown", { key, repeat, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods }, faixa);
  let mudou = false;
  if (!faixa.disabled) {
    const antes = Number(faixa.value), depois = proximoValor(faixa, key);
    if (depois !== antes) {
      faixa.value = String(depois);
      despachar("input", { bubbles: true }, faixa);
      despachar("change", { bubbles: true }, faixa);
      mudou = true;
    }
  }
  cobertura.teclas[key] = (cobertura.teclas[key] || 0) + 1;
  if (repeat) {
    cobertura.repeticoesBarra++;
    cobertura.seguidasSemQuadro = Math.max(cobertura.seguidasSemQuadro, ++seguidas);
  } else {
    seguidas = 0;
  }
  // Quando não é repetição, os dois lados já estão em dia (com montagem completa).
  linha(`barra_${key}${repeat ? "_rep" : ""}${mudou ? "" : "_lim"}`, !repeat ? emDia() : "");
}

function eventoConclui(rotulo, tipo, dados = {}, alvo = document.body) {
  seguidas = 0;
  relogio.agora += 3;
  despachar(tipo, dados, alvo);
  linha(rotulo, emDia());
}

const INTRUSOS = {
  keyup: (ctx) => eventoConclui("soltou", "keyup", { key: ctx.key }, ctx.faixa),
  blur: (ctx) => { seguidas = 0; relogio.agora += 3; ctx.faixa.blur(); linha("blur", emDia()); },
  cliqueFora: () => eventoConclui("clique_fora", "pointerdown", { clientX: 20, clientY: 20, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" }, E.tela),
  ctrlZTecla: (ctx) => {
    seguidas = 0; relogio.agora += 3; ctx.faixa.blur();
    despachar("keydown", { key: "z", ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, repeat: false }, document.body);
    linha("ctrl_z", emDia());
  },
  ctrlZBotao: () => eventoConclui("botao_desfazer", "click", {}, ids["ed-desfazer-toque"]),
  ctrlYBotao: () => eventoConclui("botao_refazer", "click", {}, ids["ed-refazer-toque"]),
  ctrlS: (ctx) => eventoConclui("ctrl_s", "keydown", { key: "s", ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, repeat: false }, ctx.faixa),
  trocarBarra: (ctx) => {
    const ps = barrasDoBloco(ctx.b);
    if (ps.length < 2) return;
    const outro = um(ps.filter((p) => p !== ctx.paramId));
    eventoConclui("click_trocar_barra", "pointerdown", { clientX: 50, clientY: 50, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" }, ids["ed-opcoes-lado"]);
    const f2 = focarBarra(ctx.b, outro);
    if (f2) {
      ctx.paramId = outro; ctx.faixa = f2;
      passoBarra(f2, um(TECLAS_BARRA), false);
    }
  },
  trocarPeca: (ctx) => {
    eventoConclui("click_trocar_peca", "pointerdown", { clientX: 50, clientY: 50, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" }, E.tela);
    const novo = escolherBarra();
    if (novo) Object.assign(ctx, novo);
  },
  multiSelecao: () => {
    if (E.rascunho.blocos.length < 2) return;
    cobertura.multiSelecao++;
    const a = um(E.rascunho.blocos), b = um(E.rascunho.blocos.filter((x) => x.id !== a.id));
    eventoConclui("click_multi", "pointerdown", { clientX: 10, clientY: 10, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" }, E.tela);
    E.marcados = new Set([a.id, b.id]);
    E.mostrarPainel();
    const seta = um(SETAS);
    eventoConclui("multi_seta", "keydown", { key: seta, ctrlKey: false, metaKey: false, altKey: false, shiftKey: r() < 0.3, repeat: false }, document.body);
    for (let j = 0; j < 2 + ate(3); j++) {
      relogio.agora += 3;
      despachar("keydown", { key: seta, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: true }, document.body);
      linha("multi_seta_rep");
    }
    eventoConclui("multi_solta", "keyup", { key: seta }, document.body);
  },
  arrastoMouseBarra: (ctx) => {
    // Arraste de mouse na mesma barra (pointerdown -> vários input -> pointerup -> change -> click)
    eventoConclui("mouse_down", "pointerdown", { clientX: 100, clientY: 100, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" }, ctx.faixa);
    for (let k = 0; k < 3; k++) {
      const nv = proximoValor(ctx.faixa, um(["ArrowRight", "ArrowLeft"]));
      ctx.faixa.value = String(nv);
      despachar("input", { bubbles: true }, ctx.faixa);
    }
    despachar("pointerup", { clientX: 110, clientY: 100, button: 0, buttons: 0, pointerId: 1, pointerType: "mouse" }, ctx.faixa);
    eventoConclui("mouse_change", "change", { bubbles: true }, ctx.faixa);
    eventoConclui("mouse_click", "click", {}, ctx.faixa);
  },
  testar: () => {
    eventoConclui("testar", "click", {}, ids["ed-testar"]);
    saida.push(`${n++} pista_testar ${resumo(T.teste.pista)}`);
    if (ids.editor.hidden) { T.sairDoTeste(); linha("voltou_teste", emDia()); }
  },
  bloqueio: () => {
    seguidas = 0; relogio.agora += 3;
    E.definirPodeEditar(false);
    linha("bloqueio_off", emDia());
    E.definirPodeEditar(true);
    linha("bloqueio_on", emDia());
  },
  setasTela: () => {
    E.mostrarSetas = r() < 0.4;
    eventoConclui("toggle_setas", "change", {}, ids["ed-setas"]);
  },
};
const NOMES_INTRUSOS = Object.keys(INTRUSOS);

function segurarBarra() {
  const ctx = escolherBarra();
  if (!ctx) return;
  ctx.key = um(TECLAS_BARRA);
  const shiftKey = r() < 0.15;
  // 10%: tecla já entra como repeat (como vindo de outro foco)
  passoBarra(ctx.faixa, ctx.key, r() < 0.1, { shiftKey });
  const passos = 2 + ate(9);
  for (let k = 0; k < passos; k++) {
    talvezQuadros();
    // 20%: troca a tecla da barra no meio sem soltar (ex.: ArrowRight -> PageUp -> ArrowLeft)
    if (r() < 0.2) ctx.key = um(TECLAS_BARRA);
    passoBarra(ctx.faixa, ctx.key, true, { shiftKey });
    if (r() < 0.22) {
      const qual = um(NOMES_INTRUSOS);
      cobertura.intrusos[qual] = (cobertura.intrusos[qual] || 0) + 1;
      INTRUSOS[qual](ctx);
      if (qual !== "keyup" && qual !== "trocarBarra" && qual !== "trocarPeca" && qual !== "arrastoMouseBarra") {
        // Se saiu do foco ou mudou seleção, pode reabrir outra barra na próxima rodada
        if (document.activeElement !== ctx.faixa) break;
      }
    }
  }
  eventoConclui("soltou_fim", "keyup", { key: ctx.key }, ctx.faixa);
  talvezQuadros();
}

for (let s = 0; s < Number(quantas); s++) {
  seguidas = 0;
  relogio.agora += 3;
  E.mostrarSetas = r() < 0.3;
  E.abrirDefinicao(structuredClone(def));
  linha("abrir", emDia());
  quadro();
  for (let g = 0; g < 4; g++) segurarBarra();
  quadro();
  // Confere o histórico inteiro no fim da 1ª sequência de cada pista (ou 15% das demais): Ctrl+Z até o começo e Ctrl+Y de volta
  if (s === 0 || r() < 0.15) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const total = E.historico.length;
    const trilhaZ = [];
    for (let k = 0; k < total; k++) {
      E.desfazer(false);
      trilhaZ.push(resumo(E.rascunho.blocos));
      cobertura.desfeitosVerificados++;
    }
    linha("unwind_z", ` z=${total}:${resumo(trilhaZ)}${emDia()}`);
    for (let k = 0; k < Math.min(total, 5); k++) E.refazer(false);
    linha("rewind_y", emDia());
  }
  relogio.agora += 300;
  quadro();
}

process.stdout.write(saida.join("\n") + "\n" + JSON.stringify({ cont, cobertura }) + "\n", () => process.exit(0));
