// F152: um lado da prova. Edita uma pista por sorteio, segura Ctrl+Z, Ctrl+Y ou Ctrl+Shift+Z e escreve um rastro, uma linha por evento e por quadro.
// uso (quem chama é o prova.mjs): node bancada/f151/simular.mjs <árvore> <pista> <semente> <sequências>
// Entre dois eventos cabem de 0 a 2 quadros: 0 é a fila. O sorteio nunca olha o relógio, as montagens nem a análise do editor (na candidata ela pode estar pendente).
import { definicaoDaPista } from "../pista.mjs";
const cont = { completas: 0, rapidas: 0 };
globalThis.montou = (o) => { if (o?.lados === false) cont.rapidas++; else cont.completas++; };
const { carregar, comecarQuadro, despachar, emCima, fimDoQuadro, ids, relogio, resumo, sorteio } = await import("./carregar.mjs");
const [arvore, pista, semente, quantas] = process.argv.slice(2);
if (!quantas) { console.error("uso: node simular.mjs <árvore> <pista> <semente> <sequências>"); process.exit(2); }
const { E, T, B, temas } = await carregar(arvore), def = structuredClone(definicaoDaPista(B, pista));
const r = sorteio(semente, pista), ate = (k) => Math.floor(r() * k), um = (l) => l[ate(l.length)];
const cobertura = { repeticoes: 0, seguidasSemQuadro: 0, comPortal: 0, comBotao: 0, reparos: 0, opcaoLimpa: 0, trocasDeTema: 0, erros: 0 };
const saida = []; let n = 0, seguidas = 0;
const texto = (e) => (e.t ?? "") + (e.children || []).map(texto).join("|");
// (os recados do evento, na ordem; a caixa é esvaziada porque o remove() de mentira não tira ninguém)
const recados = () => { const c = ids["ed-recados"], t = c.children.map((x) => x.className + texto(x)).join("/"); c.children = []; return resumo(t); };
const estado = () => `blocos=${resumo([E.rascunho.blocos, E.rascunho.tema, E.rascunho.nome])} passos=${E.historico.length}/${E.refeitos.length} pilhas=${resumo([E.historico, E.refeitos, E.fotoAtual])} proximoId=${E.proximoId} escolha=${resumo([E.marcados, E.opcaoAberta])} camera=${resumo([E.cam.x, E.cam.y, E.cam.zoom])} arrasto=${resumo(E.arraste)} recados=${recados()}`;
const emDia = () => ` analise=${resumo(E.analise)} setas=${resumo(E.setas)} ancora=${resumo(E.ancora)} emcima=${emCima()}`;
const linha = (rotulo, extra = "") => saida.push(`${n++} ${rotulo.replaceAll(" ", "_")} ${estado()}${extra}`);
// Os eventos que concluem a montagem deixam tudo em dia nos dois lados: aí a análise e a página também são comparadas.
const CONCLUEM = new Set(["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "input", "change", "keydown"]);
function evento(rotulo, tipo, dados = {}, alvo) {
  const antes = E.opcaoAberta; relogio.agora += 3; let erro = "";
  try { despachar(tipo, dados, alvo); } catch (e) { erro = " erro=" + resumo(e.message); cobertura.erros++; }   // (a v2.97 também lança: o Ctrl+Z apagou a peça que está sendo arrastada)
  if (dados.repeat) { cobertura.repeticoes++; cobertura.seguidasSemQuadro = Math.max(cobertura.seguidasSemQuadro, ++seguidas); if (antes && !E.opcaoAberta) cobertura.opcaoLimpa++; } else seguidas = 0;
  linha(rotulo, erro + (CONCLUEM.has(tipo) && !dados.repeat ? emDia() : ""));
}
function quadro() { seguidas = 0; relogio.agora += 17; comecarQuadro(); E.quadro(relogio.agora); const tela = fimDoQuadro(); linha("quadro", `${emDia()} tela=${tela}`); }
const talvezQuadros = () => { const x = r(); if (x > 0.65) quadro(); if (x > 0.92) quadro(); };
const El = document.body.constructor;
const por = (rotulo, tipo, fazer) => { const alvo = new El(); alvo.addEventListener(tipo, fazer); evento(rotulo, tipo, {}, alvo); };   // (passa pela janela antes de chegar no alvo, como na página)
const tecla = (key, x = {}) => evento(`tecla ${x.ctrlKey ? "ctrl+" : ""}${x.shiftKey ? "shift+" : ""}${key}${x.repeat ? " (repetição)" : ""}`, "keydown", { key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false, ...x });
const ponteiro = (tipo, x, y, m = {}) => evento(tipo, tipo, { clientX: x, clientY: y, button: 0, buttons: tipo === "pointermove" ? 0 : 1, pointerId: 1, pointerType: "mouse", ctrlKey: false, metaKey: false, shiftKey: false, ...m }, E.tela);
const montada = () => B.montarPista(structuredClone(E.rascunho), { quantas: 1000, lados: false }).pista.blocos;   // (nossa, à parte: o lugar das peças sai do rascunho)
const pontoDe = (id) => { const q = montada().find((b) => b.id === id), f = q && q.formas[0]; return f ? E.paraTela(f.reduce((t, v) => t + v[0] / f.length, 0), f.reduce((t, v) => t + v[1] / f.length, 0)) : [640, 400]; };
const SETAS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
const parametros = (b) => [...(B.BLOCOS[b.tipo].params || []).filter((x) => !x.opcoes && !x.degraus && !x.fixo && !x.botao), ...(B.BLOCOS[b.tipo].semGiro ? [] : [{ id: "giro", min: -180, max: 180 }])];

// ---------- edições: cada uma passa pelo caminho de sempre e grava a sua foto ----------
function escolher(quantos = um([1, 1, 1, 2, 3, 6])) {
  const l = E.rascunho.blocos; if (!l.length) return;
  const i = ate(l.length), novos = l.slice(i, i + quantos).map((b) => b.id), abrir = r() < 0.5, zoom = um([0.2, 0.45, 1]);
  por("escolher", "click", () => { E.marcados = new Set(novos.slice(0, 1)); const p = parametros(l[i]); if (abrir && p.length) E.opcaoAberta = { bloco: l[i].id, param: p[0].id }; E.marcados = new Set(novos); E.mostrarPainel(); E.cam.x = l[i].x + 60; E.cam.y = l[i].y + 40; E.cam.zoom = zoom; });
}
const nova = (tipo) => { const x = E.cam.x + ate(900) - 450, y = E.cam.y + ate(900) - 450; por("nova " + tipo, "click", () => { const b = E.adicionar(tipo, Math.round(x), Math.round(y)); if (!b) return; E.marcados = new Set([b.id]); E.reanalisar(); E.mostrarPainel(); }); };
const EDICOES = {
  seta: () => tecla(um(SETAS), { shiftKey: r() < 0.3 }), girar: () => tecla(um(["q", "e"])), apagar: () => tecla("Delete"), duplicar: () => tecla("d", { ctrlKey: true }), escolher,
  tema: () => { const t = um(temas); cobertura.trocasDeTema++; por("tema " + t, "click", () => { E.rascunho.tema = t; E.reanalisar(); E.mostrarTema(); }); },
  barra: () => { const [id] = E.marcados, b = E.rascunho.blocos.find((x) => x.id === id), c = b && um(parametros(b)); if (!c) return; const v = Math.round(c.min + (c.max - c.min) * r()); por("barra " + c.id, "input", () => E.mudarParametro(id, c.id, v, true)); por("barra solta", "change", () => E.reanalisar()); },
  botao: () => { cobertura.comBotao++; nova("botao"); }, portal: () => { cobertura.comPortal++; nova("portal"); }, reta: () => nova("reta"),
};
const PESOS_EDICOES = Object.entries({ seta: 6, girar: 4, apagar: 2, duplicar: 1, escolher: 5, tema: 2, barra: 3, botao: 2, portal: 2, reta: 1 });
const INTRUSOS = {
  ...EDICOES, colar: () => { tecla("c", { ctrlKey: true }); tecla("v", { ctrlKey: true }); }, desmarcar: () => tecla("Escape"), tudo: () => tecla("a", { ctrlKey: true }), verTudo: () => tecla("Home"), camera: () => tecla(um(["w", "a", "s", "d"])), foco: () => evento("perda de foco", "blur"),
  setaSegurada: () => { const s = um(SETAS); for (let k = 1 + ate(3); k > 0; k--) tecla(s, { repeat: true }); }, girarSegurado: () => tecla(um(["q", "e"]), { repeat: true }), soZ: () => tecla("z", { repeat: true }),
  mouse: () => { const l = E.rascunho.blocos, [x, y] = l.length ? pontoDe(um(l).id) : [640, 400]; ponteiro("pointermove", x + ate(60) - 30, y + ate(60) - 30); },
  setas: () => { E.mostrarSetas = r() < 0.4; evento("setas", "change", {}, ids["ed-setas"]); }, nome: () => { ids["ed-nome"].value = um(["", "Pista A", "Outra"]); evento("nome", "input", {}, ids["ed-nome"]); }, salvar: () => tecla("s", { ctrlKey: true }),
  testar: () => { evento("testar", "click", {}, ids["ed-testar"]); saida.push(`${n++} pista_do_Testar pista=${resumo(T.teste.pista)}`); if (ids.editor.hidden) { T.sairDoTeste(); linha("voltou"); } },
};
const PESOS_INTRUSOS = Object.entries({ seta: 2, girar: 2, apagar: 1, escolher: 3, tema: 1, barra: 2, botao: 1, colar: 1, desmarcar: 1, tudo: 1, verTudo: 1, camera: 1, foco: 2, setaSegurada: 5, girarSegurado: 1, soZ: 1, mouse: 5, setas: 1, nome: 1, salvar: 1, testar: 1 });
const sortear = (tabela, pesos) => { let k = r() * pesos.reduce((t, p) => t + p[1], 0); for (const [nome, p] of pesos) if ((k -= p) < 0) return tabela[nome](); };
const VOLTAR = [{ key: "z" }], IR = [{ key: "y" }, { key: "Z", shiftKey: true }];
function segurar(comandos, vezes, intrusos = 0.1) {
  const { key, shiftKey = false } = um(comandos), x = { ctrlKey: true, shiftKey };
  tecla(key, { ...x, repeat: r() < 0.1 });   // (10%: a tecla já vinha apertada de outro lugar)
  for (let k = vezes; k > 0; k--) { talvezQuadros(); tecla(key, { ...x, repeat: true }); if (r() < intrusos) sortear(INTRUSOS, PESOS_INTRUSOS); }
  evento("soltou", "keyup", { key }); talvezQuadros();
}
// Ctrl+Z segurado no meio de um arrasto do mouse
function arrastar() {
  if (!E.rascunho.blocos.length) return;
  escolher(1); quadro(); const [x, y] = pontoDe([...E.marcados][0]);
  ponteiro("pointerdown", x, y);
  for (let k = 2 + ate(3); k > 0; k--) { ponteiro("pointermove", x + ate(160) - 80, y + ate(160) - 80, { buttons: 1 }); if (r() < 0.6) for (let j = 1 + ate(3); j > 0; j--) tecla("z", { ctrlKey: true, repeat: true }); talvezQuadros(); }
  ponteiro("pointerup", x + 30, y + 20, { buttons: 0 }); talvezQuadros();
}
// A foto que ganha porta. Nenhuma foto gravada pelo editor é assim (ele arruma antes de gravar): a porta é tirada à mão da pilha, igual nos dois lados.
// Uma reta embaixo do lugar da porta gira 45° a cada passo; a porta nasce no ângulo da análise do passo ANTERIOR.
function reparo() {
  const x = Math.round(E.cam.x), y = Math.round(E.cam.y); let reta = null, botao = null;
  por("reparo: peças", "click", () => { botao = E.adicionar("botao", x, y); reta = botao && E.adicionar("reta", x, y); if (!reta) return; E.centralizar(reta, x + 300, y); E.marcados = new Set([reta.id]); E.reanalisar(); E.mostrarPainel(); });
  if (!reta) return;
  for (let k = 0; k < 6; k++) tecla("e");
  por("reparo: tira a porta", "click", () => { const i = E.historico.length - 3, d = JSON.parse(E.historico[i]); E.historico[i] = JSON.stringify({ ...d, blocos: d.blocos.filter((b) => b.tipo !== "porta") }); });
  cobertura.reparos++;
  tecla("z", { ctrlKey: true }); for (let k = 0; k < 4; k++) tecla("z", { ctrlKey: true, repeat: true });
  quadro();
}
// Duas peças novas escolhidas juntas, com a opção da mais nova aberta: o Ctrl+Z tira a mais nova no meio do caminho, sobra uma, e a opção tem de fechar já ali.
// Em seguida vem a seta, também repetida e sem quadro no meio: o painel tem de ser o do Ctrl+Z, de antes da seta.
function opcao() {
  const x = Math.round(E.cam.x), y = Math.round(E.cam.y); let a = null, b = null;
  por("opção: 1ª peça", "click", () => { a = E.adicionar("reta", x, y); if (!a) return; E.reanalisar(); E.mostrarPainel(); });
  por("opção: 2ª peça", "click", () => { b = a && E.adicionar("reta", x + 700, y + 700); if (!b) return; E.reanalisar(); E.mostrarPainel(); });
  if (!b) return;
  por("opção: abre", "click", () => { E.marcados = new Set([b.id]); E.opcaoAberta = { bloco: b.id, param: parametros(b)[0].id }; E.marcados = new Set([a.id, b.id]); E.mostrarPainel(); });
  tecla("ArrowRight"); tecla("ArrowDown"); quadro();
  tecla("z", { ctrlKey: true }); for (let k = 0; k < 2; k++) tecla("z", { ctrlKey: true, repeat: true });
  for (let k = 0; k < 2; k++) tecla("ArrowRight", { repeat: true });
  quadro();
  // (o Ctrl+Z muda o giro, que aparece no painel, e a seta segurada vem antes do quadro)
  por("opção: só a 1ª", "click", () => { E.marcados = new Set([a.id]); E.mostrarPainel(); });
  for (let k = 0; k < 4; k++) tecla("e");
  quadro(); tecla("z", { ctrlKey: true, repeat: true }); tecla("z", { ctrlKey: true, repeat: true }); tecla("ArrowRight", { repeat: true }); quadro();
}
for (let k = 0; k < Number(quantas); k++) {
  por("abrir", "click", () => { E.mostrarSetas = r() < 0.3; E.abrirDefinicao(def); }); quadro();
  // (pilha vazia: o Ctrl+Z que não desfaz nada também esquece a âncora dos botões)
  escolher(1); tecla("ArrowRight"); quadro(); for (let j = 0; j < 3; j++) tecla("z", { ctrlKey: true, repeat: true }); evento("setas", "change", {}, ids["ed-setas"]); quadro();
  if ((k + Number(semente)) % 2 === 0) reparo(); else opcao();   // (com 1 sequência: semente ímpar faz a opção, par faz o reparo)
  for (let j = 14 + ate(10); j > 0; j--) { sortear(EDICOES, PESOS_EDICOES); if (r() < 0.1) quadro(); }
  segurar(VOLTAR, 6 + ate(10), 0); segurar(IR, 4 + ate(10), 0);   // (limpos: só as repetições e os quadros)
  segurar(VOLTAR, 3 + ate(8)); if (r() < 0.6) segurar(IR, 3 + ate(8)); if (r() < 0.5) arrastar(); segurar(VOLTAR, 30, 0.03);   // (até o fim da pilha: "Nada para desfazer")
  quadro(); relogio.agora += 300; quadro();   // (a imagem parada, com as camadas prontas)
}
process.stdout.write(saida.join("\n") + "\n" + JSON.stringify({ cont, cobertura }) + "\n", () => process.exit(0));
