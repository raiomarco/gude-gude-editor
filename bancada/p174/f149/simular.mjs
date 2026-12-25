// F149: um lado da prova. Sorteia gestos de teclado e mouse no editor.js de verdade e escreve um rastro, uma linha por evento e por quadro.
// uso (quem chama é o prova.mjs): node bancada/f149/simular.mjs <árvore> <pista> <semente> <sequências>
// Entre dois eventos cabem de 0 a 2 quadros: 0 é a fila (várias repetições antes do mesmo quadro). O sorteio não olha o relógio nem as montagens.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { definicaoDaPista } from "../../pista.mjs";
import { semInternos } from "../normal.mjs";
const cont = { completas: 0, rapidas: 0 };
globalThis.montou = (o) => { if (o?.lados === false) cont.rapidas++; else cont.completas++; };
const { carregar, comecarQuadro, despachar, fimDoQuadro, relogio } = await import("./dom.mjs");
const ids = new Proxy({}, { get: (_, id) => document.getElementById(id) });   // (o elemento nasce quando alguém o pede, como no editor)
const [arvore, pista, semente, quantas] = process.argv.slice(2);
if (!quantas) { console.error("uso: node simular.mjs <árvore> <pista> <semente> <sequências>"); process.exit(2); }
// (o que o index.html da v2.97 já traz escondido)
for (const [, id] of execFileSync("git", ["show", "d0b95eca:index.html"], { cwd: import.meta.dirname, encoding: "utf8" }).matchAll(/<\w+(?=[^>]*\shidden\b)[^>]*\sid="([^"]+)"/g)) ids[id].hidden = id !== "editor";   // (o editor já está aberto)
const { E, T, B } = await carregar(arvore), def = structuredClone(definicaoDaPista(B, pista));
ids["ed-biblioteca"].hidden = true;   // (no DOM de mentira ela cobre a tela inteira: todo arrasto acabaria em apagar)

// ---------- resumos: Object.is em cada valor (o -0 conta), mesma ordem de chaves ----------
const resumo = (v) => {
  const h = createHash("sha256"), nums = [];
  const anda = (x) => {
    if (typeof x === "number") { nums.push(x); return; }
    if (x === null || typeof x !== "object") { h.update(typeof x + String(x) + ";"); return; }
    if (ArrayBuffer.isView(x)) { h.update(`V${x.length};`); for (const q of x) nums.push(q); return; }
    if (x instanceof Set || x instanceof Map) { h.update(`${x.constructor.name}${x.size};`); for (const q of x) anda(q); return; }
    if (Array.isArray(x)) { h.update(`[${x.length};`); for (const q of x) anda(q); return; }
    const ks = Object.keys(x); h.update(`{${ks.join()};`); for (const k of ks) anda(x[k]);
  };
  anda(v); h.update(new Uint8Array(new Float64Array(nums).buffer)); return h.digest("base64").slice(0, 12);
};
const texto = (e) => (e.t ?? "") + (e.children || []).map(texto).join("|");
const saida = []; let n = 0;
const estado = () => `blocos=${resumo([E.rascunho.blocos, E.rascunho.tema, E.rascunho.nome])} passos=${E.historico.length} historico=${resumo([E.historico, E.refeitos, E.fotoAtual])} escolha=${resumo([E.marcados, E.pairando, [E.cam.x, E.cam.y, E.cam.zoom]])} arrasto=${resumo(E.arraste)}`;
const linha = (rotulo, extra = "") => saida.push(`${n++} ${rotulo} ${estado()}${extra}`);
const evento = (rotulo, tipo, dados, alvo) => { relogio.agora += 3; despachar(tipo, dados, alvo); linha(rotulo); };
function quadro() {
  relogio.agora += 17; comecarQuadro(); E.quadro(relogio.agora);
  const s = ids["ed-situacao"];
  linha("quadro", ` analise=${resumo(semInternos(E))} setas=${resumo(E.setas)} tela=${fimDoQuadro()} situacao=${resumo([s.className, texto(s), ids["ed-nao-salvo"].hidden])}`);
}

// ---------- sorteio ----------
let s = (Number(semente) * 2654435761 + [...pista].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 11)) >>> 0;
const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ate = (k) => Math.floor(r() * k), um = (l) => l[ate(l.length)];
const talvezQuadros = () => { const x = r(); if (x > 0.6) quadro(); if (x > 0.9) quadro(); };
const El = document.body.constructor;
// (uma ação de clique ou de barra passa pela janela antes de chegar no alvo, como na página)
const por = (rotulo, tipo, fazer) => { const alvo = new El(); alvo.addEventListener(tipo, fazer); evento(rotulo, tipo, {}, alvo); };
const tecla = (key, x = {}) => evento(`tecla ${x.ctrlKey ? "ctrl+" : ""}${x.shiftKey ? "shift+" : ""}${key}${x.repeat ? " (repetição)" : ""}`, "keydown", { key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false, ...x });
const ponteiro = (tipo, x, y, m = {}) => evento(tipo, tipo, { clientX: x, clientY: y, button: 0, buttons: tipo === "pointermove" ? 0 : 1, pointerId: 1, pointerType: "mouse", ctrlKey: false, metaKey: false, shiftKey: false, ...m }, E.tela);
// (o ponto sai do rascunho, não de E.analise: com a montagem pendente ela é a anterior, e o mouse iria a lugares diferentes em cada lado)
const pontoDe = (id) => { const q = B.montarPista(structuredClone(E.rascunho), { quantas: 1000, lados: false }).pista.blocos.find((b) => b.id === id), f = q && q.formas[0]; return f ? E.paraTela(f.reduce((t, v) => t + v[0] / f.length, 0), f.reduce((t, v) => t + v[1] / f.length, 0)) : [640, 400]; };
const SETAS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
function escolher() {
  const l = E.rascunho.blocos; if (!l.length) return;
  const i = ate(l.length), q = um([1, 1, 1, 2, 3, 6]), novos = l.slice(i, i + q).map((b) => b.id);
  por("escolher", "click", () => { E.marcados = new Set(novos); E.mostrarPainel(); const b = l[i]; E.cam.x = b.x + 60; E.cam.y = b.y + 40; E.cam.zoom = um([0.2, 0.45, 1]); });
}
const INTRUSOS = {
  desfazer: () => tecla("z", { ctrlKey: true }), refazer: () => tecla("y", { ctrlKey: true }), girar: () => tecla(um(["q", "e"])), duplicar: () => tecla("d", { ctrlKey: true }), colar: () => { tecla("c", { ctrlKey: true }); tecla("v", { ctrlKey: true }); },
  apagar: () => tecla("Delete"), camera: () => tecla(um(["w", "a", "s", "d"])), verTudo: () => tecla("Home"), desmarcar: () => tecla("Escape"), outraSeta: () => tecla(um(SETAS)), trocarPeca: escolher,
  mouse: () => { const l = E.rascunho.blocos, [x, y] = l.length ? pontoDe(um(l).id) : [640, 400]; ponteiro("pointermove", x + ate(60) - 30, y + ate(60) - 30); },
  setas: () => { E.mostrarSetas = r() < 0.4; evento("setas", "change", {}, ids["ed-setas"]); }, nome: () => { ids["ed-nome"].value = um(["", "Pista A", "Outra"]); evento("nome", "input", {}, ids["ed-nome"]); },
  barra: () => { const [id] = E.marcados, b = E.rascunho.blocos.find((x) => x.id === id), c = b && um([...(B.BLOCOS[b.tipo].params || []).filter((x) => !x.opcoes && !x.degraus), { id: "giro", min: -180, max: 180 }]); if (!c) return; const v = Math.round(c.min + (c.max - c.min) * r()); por("barra " + c.id, "input", () => E.mudarParametro(b.id, c.id, v, true)); },
  foco: () => evento("perda de foco", "blur"),
  testar: () => { evento("testar", "click", {}, ids["ed-testar"]); saida.push(`${n++} pista do Testar ${resumo(T.teste.pista)}`); if (ids.editor.hidden) { T.sairDoTeste(); linha("voltou"); } },
};
const PESOS = Object.entries({ desfazer: 5, refazer: 3, girar: 5, duplicar: 1, colar: 1, apagar: 1, camera: 1, verTudo: 1, desmarcar: 1, outraSeta: 5, trocarPeca: 3, mouse: 8, setas: 2, nome: 1, barra: 4, foco: 2, testar: 1 });
const intruso = () => { let k = r() * PESOS.reduce((t, p) => t + p[1], 0); for (const [nome, p] of PESOS) if ((k -= p) < 0) return INTRUSOS[nome](); };
function segurar() {
  if (r() < 0.7 || !E.marcados.size) escolher();
  const seta = um(SETAS), shiftKey = r() < 0.2; talvezQuadros();
  tecla(seta, { shiftKey, repeat: r() < 0.1 });   // (10%: a tecla já vinha apertada de outro lugar)
  for (let k = 2 + ate(9); k > 0; k--) { talvezQuadros(); tecla(seta, { shiftKey, repeat: true }); if (r() < 0.2) intruso(); }
  evento("soltou", "keyup", { key: seta }); talvezQuadros();
}
function arrastar() {   // (seta segurada no meio do arrasto do mouse)
  const l = E.rascunho.blocos; if (!l.length) return;
  escolher(); quadro(); const [x, y] = pontoDe([...E.marcados][0]), seta = um(SETAS);
  if (r() < 0.5) { tecla(seta); tecla(seta, { repeat: true }); }   // (pendente na hora de apertar o botão)
  ponteiro("pointerdown", x, y, { shiftKey: r() < 0.5 });
  for (let k = 2 + ate(4); k > 0; k--) { ponteiro("pointermove", x + ate(160) - 80, y + ate(160) - 80, { buttons: 1 }); if (r() < 0.5) for (let j = 1 + ate(3); j > 0; j--) tecla(seta, { repeat: true }); talvezQuadros(); }
  ponteiro("pointerup", x + ate(160) - 80, y + ate(160) - 80, { buttons: 0 }); talvezQuadros();
}
for (let k = 0; k < Number(quantas); k++) {
  por("abrir", "click", () => { E.mostrarSetas = r() < 0.3; E.abrirDefinicao(def); }); quadro();
  for (let g = 0; g < 6; g++) if (r() < 0.75) segurar(); else arrastar();
  quadro(); relogio.agora += 300; quadro();   // (a imagem parada, com as camadas prontas)
}
process.stdout.write(saida.join("\n") + "\n" + JSON.stringify({ cont }) + "\n", () => process.exit(0));
