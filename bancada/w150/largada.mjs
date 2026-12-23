// W150: corridas entre a página do Testar e o Worker, com os dois de mentira.
// O código testado é o do repositório: o trecho TESTE do externo.js e o
// teste-no-worker.js inteiro, lidos de um commit. DOM, relógio, rAF, desenho,
// Rapier e o outro lado do Worker são de mentira. Não prova imagem nem física.
//
// Uso: node bancada/w150/largada.mjs <commit> [--mutante <nome>] [--caso <texto>]
// Saída: 0 passou, 1 algum caso falhou, 2 o roteiro quebrou.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const argumentos = process.argv.slice(2), commit = argumentos[0];
const opcao = (nome) => { const i = argumentos.indexOf(nome); return i < 0 ? null : argumentos[i + 1]; };
if (!commit || commit.startsWith("--")) { console.error("Uso: node bancada/w150/largada.mjs <commit> [--mutante <nome>] [--caso <texto>]"); process.exit(2); }

class Roteiro extends Error {}   // (a preparação não chegou ao ponto da corrida)
const preparar = (certo, texto) => { if (!certo) throw new Roteiro(texto); };
const conferir = (certo, texto) => { if (!certo) throw new Error(texto); };

// Erros plantados: só valem sobre a v297/worker-largada.
const MUTANTES = {
  "sem-catch": [".quadroPendente.catch(() => {})", ".quadroPendente"],
  "sem-esperar": ["if (teste.quadroPendente) await teste.quadroPendente.catch(() => {});", ""],
  "espaco-volta": ["else if (teste.sim || !teste.motor) pausarTeste();", "else pausarTeste();"],
  "espaco-demais": ["else if (teste.sim || !teste.motor) pausarTeste();", "else if (teste.sim) pausarTeste();"],
  "bandeira-volta": ["teste.sim || (teste.motor && SIM_VAZIO)", "teste.sim"],
  "bandeira-demais": ["teste.sim || (teste.motor && SIM_VAZIO)", "teste.sim || SIM_VAZIO"],
};

const ler = (arquivo) => execFileSync("git", ["show", `${commit}:${arquivo}`], { encoding: "utf8", maxBuffer: 1 << 26 });
function recortar() {
  const externo = ler("externo.js");
  const i = externo.indexOf("// ---------- TESTE (física de verdade"), f = externo.indexOf("// ---------- Começar ----------");
  preparar(i > 0 && f > i, "não achei o trecho TESTE do externo.js");
  let trecho = externo.slice(i, f);
  const nome = opcao("--mutante");
  if (nome) {
    preparar(MUTANTES[nome], `mutante desconhecido: ${nome}`);
    const [velho, novo] = MUTANTES[nome];
    preparar(trecho.split(velho).length === 2, `o mutante ${nome} não coube neste commit`);
    trecho = trecho.replace(velho, () => novo);
  }
  preparar(trecho.includes("await import("), "o trecho não importa mais nada: rever o roteiro");
  return trecho.replaceAll("await import(", "await importar(");
}

// ---------- A página de mentira ----------
class Elemento {
  constructor() {
    Object.assign(this, { hidden: false, disabled: false, value: "", textContent: "", className: "", style: {}, dataset: {}, filhos: [], ouvintes: {}, achados: {} });
    const classes = new Set();
    this.classList = {
      add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c),
      toggle: (c, v = !classes.has(c)) => { if (v) classes.add(c); else classes.delete(c); return v; },
    };
  }
  addEventListener(tipo, fn) { (this.ouvintes[tipo] ??= []).push(fn); }
  disparar(tipo, dados = {}) { for (const fn of this.ouvintes[tipo] || []) fn({ type: tipo, preventDefault() {}, ...dados }); }
  click() { if (!this.disabled) this.disparar("click"); }   // (botão desligado não recebe clique)
  append(...x) { this.filhos.push(...x); }
  replaceChildren(...x) { this.filhos = x; }
  querySelector(s) { return this.achados[s] ??= new Elemento(); }
  getBoundingClientRect() { return { left: 0, top: 0, right: 1280, bottom: 40, width: 1280, height: 40 }; }
  setAttribute() {} setPointerCapture() {} blur() {} focus() {}
  get texto() { return this.textContent + this.filhos.map((f) => f.texto ?? "").join(" "); }
}

// ---------- O Worker de mentira ----------
// Guarda o que a página mandou. Só responde quando o caso chama entregar().
class WorkerDeMentira extends Elemento {
  static todos = [];
  constructor() {
    super();
    Object.assign(this, { caixa: [], recebidas: [], pedido: null, mundo: null, morto: false });
    WorkerDeMentira.todos.push(this);
  }
  postMessage(m) { if (this.morto) return; this.caixa.push(m); this.recebidas.push(m.acao); }
  terminate() { this.morto = true; this.caixa = []; }
  // As respostas de UMA mensagem, com os mesmos filtros do teste-worker.js.
  processar(m) {
    const saida = [];
    const retrato = (acao, mais = {}) => {
      const { passos, largou, tempoDaLargada, revisao } = this.mundo, numeros = new Float64Array(7 * 3);
      for (let b = 0; b < 3; b++) { numeros[7 * b] = numeros[7 * b + 3] = 100 + 40 * b; numeros[7 * b + 6] = 1; }
      saida.push({ acao, rodada: this.pedido.rodada, revisao, passos, tempo: passos / 60, tempoDaLargada, largou, porteira: !largou, numeros, extras: [], eventos: {}, pedacos: [], ...mais });
    };
    if (m.acao === "criar") {
      this.pedido = m;
      this.mundo = { passos: 0, largou: false, tempoDaLargada: null, revisao: 0 };
      saida.push({ acao: "iniciou", rodada: m.rodada });
      retrato("pronto", m.enviarGrade ? { gradeDosPisos: null } : {});
    } else if (this.pedido && m.rodada === this.pedido.rodada) {
      if (m.acao === "liberar") this.pedido = this.mundo = null;
      else if (m.acao === "produzir" && m.revisao === this.mundo.revisao) while (this.mundo.passos < m.ate) { this.mundo.passos++; retrato("passo"); }
      else if (m.acao === "largar") { Object.assign(this.mundo, { revisao: m.revisao, largou: true, tempoDaLargada: this.mundo.passos / 60 }); retrato("acao"); }
    }
    return saida;
  }
}

const assentar = () => new Promise((ok) => setImmediate(ok));   // (roda antes todas as promessas pendentes)
for (const tipo of ["uncaughtException", "unhandledRejection"]) process.on(tipo, (e) => { console.error("ROTEIRO:", e); process.exit(2); });
const trecho = (() => { try { return recortar(); } catch (e) { console.error("ROTEIRO:", e.message); process.exit(2); } })();
const pasta = mkdtempSync(join(tmpdir(), "w150-"));
const motorDaPagina = join(pasta, "teste-no-worker.mjs");
writeFileSync(motorDaPagina, ler("teste-no-worker.js"));
let numeroDoCaso = 0;

function montarPagina({ worker = true } = {}) {
  const n = ++numeroDoCaso, elementos = new Map(), nada = () => {};
  const $ = (id) => { if (!elementos.has(id)) elementos.set(id, new Elemento()); return elementos.get(id); };
  const p = { $, perdida: false, desenhoFalha: false, relogio: 1000, quadros: new Map(), avisos: [], erros: [] };
  WorkerDeMentira.todos = [];
  globalThis.Worker = WorkerDeMentira;   // (o teste-no-worker.js usa o global)
  const ctx = new Proxy({}, {
    get: (t, k) => k === "isContextLost" ? () => p.perdida
      : k === "fillRect" ? () => { if (p.desenhoFalha) throw new Error("falha plantada no desenho"); }
      : k in t ? t[k] : nada,
    set: (t, k, v) => { t[k] = v; return true; },
  });
  $("teste-tela").getContext = () => ctx;
  $("teste-externo").hidden = $("teste-situacao").hidden = $("teste-aviso-3d").hidden = true;
  const modos = ["simples", "3d"].map((modo) => Object.assign(new Elemento(), { dataset: { modo } }));
  const raiz = new Elemento(), corpo = new Elemento();
  const documento = {
    body: corpo, activeElement: corpo, createTextNode: (texto) => ({ texto }),
    querySelector: (s) => raiz.querySelector(s), querySelectorAll: (s) => { preparar(s === "[data-modo]", `seletor novo: ${s}`); return modos; },
  };
  const janela = Object.assign(new Elemento(), { devicePixelRatio: 1 });
  let proximo = 0;
  p.soltarRapier = null;
  const rapierChegou = new Promise((ok) => { p.soltarRapier = ok; });
  const pista = { tema: "x", pisos: [[[0, 0], [1000, 0], [1000, 1000], [0, 1000]]], turbos: [], canhoes: [], funis: [], portais: [], saidasDePortal: [] };
  const dependencias = {
    $, window: janela, document: documento, location: { search: worker ? "?worker=1" : "" }, Worker: WorkerDeMentira,
    performance: { now: () => p.relogio }, innerWidth: 1280, innerHeight: 720,
    requestAnimationFrame: (fn) => { p.quadros.set(++proximo, fn); return proximo; }, cancelAnimationFrame: (id) => p.quadros.delete(id),
    console: { warn: (...x) => p.avisos.push(x.map(String).join(" ")), error: (...x) => p.erros.push(x.map((e) => e?.stack || String(e)).join(" ")), log: nada },
    importar: async (nome) => {
      if (nome.includes("rapier")) { await rapierChegou; return { default: { init: async () => {} } }; }
      preparar(nome === "./teste-no-worker.js", `importação nova: ${nome}`);
      return import(`${pathToFileURL(motorDaPagina).href}?caso=${n}`);   // (uma sessão nova por caso)
    },
    el: (_, classe, texto) => Object.assign(new Elemento(), { className: classe || "", textContent: texto ?? "" }), icone: () => new Elemento(), css: () => "#000",
    montarPista: () => ({ pista, erros: [] }), podeTestar: () => true, distanciaNoCaminho: (_, q) => q[0],
    PASSO: 1 / 60, RAIO: 10, CORES: ["", "#111", "#222", "#333", "#444", "#555"], VISUAL_PADRAO: {},
    alturaDoQuique: () => 0, alturaNoAr: () => ({ h: 0, arco: 0 }), lugaresNoCheckpoint: (_, q) => [q],
    criarSimulacao: () => ({
      bolinhas: [0, 1, 2].map((id) => ({ id, x: 0, y: 0, ax: 0, ay: 0, viva: true })), pedacos: [], rotores: [], caixas: [],
      passos: 0, tempo: 0, largou: false, porteira: true, chegaram: [], sairam: [],
    }),
    largar: (s) => { s.largou = true; s.tempoDaLargada = s.tempo; }, passo: (s) => { s.passos++; s.tempo += 1 / 60; }, liberar: nada,
    criarDesenho: () => ({}), desenharBandeira: nada, desenharBotoesEPortasSimples: nada, desenharFaixasDaChegada: nada, desenharFunilSimples: nada,
    desenharPortaisSimples: nada, desenharQuadro: nada, desenharSoltosSimples: nada, esquecerDesenhosProntos: nada,
    paletaDoTema: () => ({ terreno: [0, 0, 0], paredeTopo: [0, 0, 0] }), caminhosDaPista: () => ({}), desenharCanhaoSimples: nada,
    desenharChaoDaPista: nada, desenharParedesDaPista: nada, fazerCamadas: () => () => null, Path2D: class { moveTo() {} arc() {} },
  };
  const { teste, aoTestar } = new Function(...Object.keys(dependencias), `"use strict"; let RAPIER = null;\n${trecho}\nreturn { teste, aoTestar };`)(...Object.values(dependencias));

  Object.defineProperty(p, "worker", { get: () => WorkerDeMentira.todos.at(-1) });
  Object.assign(p, {
    teste, largar: $("teste-largar"), recomecar: $("teste-recomecar"), situacao: $("teste-situacao"), tela: $("teste-tela"),
    async abrir(checkpoints = []) {
      preparar(aoTestar({ nome: "w150", checkpoints }, nada) === null, "o Testar não abriu");
      await assentar();
      // (o import do motor lê um arquivo de verdade: espera até 2 s)
      for (let i = 0; worker && !p.worker && i < 400; i++) await new Promise((ok) => setTimeout(ok, 5));
      await assentar();
    },
    // Um quadro da tela. Não espera o Worker: quem responde é entregar().
    async quadro() {
      const agora = [...p.quadros.values()]; p.quadros.clear();
      p.relogio += 17;
      for (const fn of agora) fn(p.relogio);
      await assentar();
    },
    // O Worker responde tudo, uma tarefa por mensagem, na ordem.
    async entregar() {
      const w = p.worker;
      for (let voltas = 0; w.caixa.length; voltas++) {
        preparar(voltas < 100, "a conversa com o Worker não termina");
        for (const m of w.processar(w.caixa.shift())) { if (w.morto) return; w.disparar("message", { data: m }); await assentar(); }
      }
      await assentar();
    },
    async andar(quantos) { for (let i = 0; i < quantos; i++) { await p.quadro(); if (p.worker && !p.worker.morto) await p.entregar(); } },
    tecla: (key) => janela.disparar("keydown", { key }),
    escolherModo: (modo) => modos.find((b) => b.dataset.modo === modo).click(),
    tocar([x, y]) {
      const { cam } = teste, clientX = (x - cam.x) * cam.zoom + 640 + 10, clientY = (y - cam.y) * cam.zoom + 360 - 10;
      for (const tipo of ["pointerdown", "pointerup"]) p.tela.disparar(tipo, { pointerId: 1, pointerType: "mouse", clientX, clientY });
    },
    pedidos: (acao) => p.worker.recebidas.filter((a) => a === acao).length,
  });
  return p;
}
async function abrirNoWorker(checkpoints) {
  const p = montarPagina();
  await p.abrir(checkpoints);
  preparar(p.worker, "o Worker não foi criado");
  await p.entregar();
  preparar(p.teste.motor && p.teste.sim === p.teste.motor.sim && !p.largar.disabled, "a pista não ficou pronta no Worker");
  return p;
}
// Para no meio de um quadro que espera o Worker e clica em Largar.
async function largarNoMeioDoQuadro() {
  const p = await abrirNoWorker();
  await p.andar(2);
  preparar(!p.teste.erro, `o Testar deu erro antes da hora: ${p.erros.join(" | ")}`);
  await p.quadro();
  preparar(p.teste.quadroPendente && p.worker.caixa.some((m) => m.acao === "produzir"), "o quadro não ficou esperando o Worker");
  p.largar.click();
  await assentar();
  preparar(p.largar.disabled && p.pedidos("largar") === 0, "a largada não ficou esperando o quadro");
  return p;
}
function largou(p) {
  conferir(p.pedidos("largar") === 1, `pedidos de largada ao Worker: ${p.pedidos("largar")} (esperado 1)`);
  conferir(p.teste.sim.largou, `a corrida não largou; botão desligado: ${p.largar.disabled}; aviso na tela: ${!p.situacao.hidden}`);
  const antes = p.teste.sim.passos;
  return p.andar(3).then(() => conferir(p.teste.sim.passos > antes, "largou, mas a corrida não anda"));
}
const CHECKPOINTS = [[400, 400], [800, 800]], INICIO = [0, 0];

// tipo «corrida»: tem de FALHAR em 7bf25bcb. «controle»: passa nos dois.
const CASOS = [
  ["corrida", "largar: a tela some no quadro em andamento e volta sozinha", async () => {
    const p = await largarNoMeioDoQuadro();
    p.perdida = true; await p.entregar();
    preparar(p.teste.erro && !p.situacao.hidden, "o quadro não falhou");
    p.perdida = false; p.tela.disparar("contextrestored");
    preparar(!p.teste.erro && p.situacao.hidden, "a tela não voltou");
    await p.andar(2);
    await largou(p);
  }],
  ["corrida", "largar: o desenho falha uma vez e a pessoa troca o visual", async () => {
    const p = await largarNoMeioDoQuadro();
    p.desenhoFalha = true; await p.entregar();
    preparar(p.teste.erro, "o desenho não falhou");
    p.desenhoFalha = false; p.escolherModo("simples");
    preparar(!p.teste.erro, "o aviso não saiu");
    await p.andar(2);
    await largou(p);
  }],
  ["corrida", "Espaço enquanto o Recomeçar espera o Worker não pausa a corrida seguinte", async () => {
    const p = await abrirNoWorker();
    p.recomecar.click(); await assentar();
    preparar(!p.teste.sim && p.teste.motor, "o Recomeçar não ficou esperando");
    p.tecla(" "); await p.entregar();
    conferir(!p.teste.pausado, "o Espaço pausou uma corrida que ainda não existe");
    p.tecla(" "); await p.andar(2);
    await largou(p);
  }],
  ["corrida", "bandeira clicada enquanto a troca anterior espera o Worker", async () => {
    const p = await abrirNoWorker(CHECKPOINTS);
    p.tocar(CHECKPOINTS[1]); await assentar();
    preparar(p.teste.comeco === 1 && !p.teste.sim, "a primeira troca não ficou esperando");
    p.tocar(INICIO); await assentar(); await p.entregar();
    conferir(p.teste.comeco === -1, `começo: ${p.teste.comeco} (esperado -1, o Início)`);
    conferir(p.teste.sim && p.teste.sim === p.teste.motor.sim && !p.largar.disabled, "a pista não ficou pronta depois das duas trocas");
  }],

  ["controle", "largar no meio de um quadro que dá certo", async () => {
    const p = await largarNoMeioDoQuadro(); await p.entregar(); await largou(p);
  }],
  ["controle", "largar com a tela já perdida, fora de um quadro", async () => {
    const p = await abrirNoWorker(); await p.andar(2);
    p.perdida = true; await p.quadro();
    preparar(p.teste.erro && !p.teste.quadroPendente, "a tela não falhou no começo do quadro");
    p.largar.click(); await assentar(); await p.entregar();
    p.perdida = false; p.tela.disparar("contextrestored");
    await p.andar(1); await largou(p);
  }],
  ["controle", "Recomeçar com a largada esperando: a corrida nova não larga sozinha", async () => {
    const p = await largarNoMeioDoQuadro();
    p.recomecar.click(); await assentar(); await p.entregar(); await p.andar(2);
    conferir(p.pedidos("largar") === 0 && p.teste.sim && !p.teste.sim.largou && !p.largar.disabled && !p.teste.erro, "a largada velha vazou para a corrida nova");
  }],
  ["controle", "fechar o Testar com a largada esperando, e abrir de novo", async () => {
    const p = await largarNoMeioDoQuadro();
    p.$("teste-voltar").click(); await assentar(); await p.entregar();
    conferir(p.pedidos("largar") === 0 && !p.teste.sim && !p.teste.erro && p.quadros.size === 0, "sobrou coisa do Testar fechado");
    await p.abrir(); await p.entregar(); await p.andar(1);
    conferir(p.teste.sim && !p.teste.sim.largou && !p.largar.disabled, "a reabertura não ficou pronta");
  }],
  ["controle", "Recomeçar duas vezes: a resposta velha é ignorada", async () => {
    const p = await abrirNoWorker();
    p.recomecar.click(); await assentar(); p.recomecar.click(); await assentar(); await p.entregar();
    conferir(p.teste.sim && p.teste.sim === p.teste.motor.sim && !p.largar.disabled, "a corrida na tela não é a última");
  }],
  ["controle", "Worker morre antes de ficar pronto: volta sozinho, com aviso só no console", async () => {
    const p = montarPagina(); p.soltarRapier(); await p.abrir();
    p.worker.disparar("error", { message: "morreu" }); await assentar(); await assentar();
    conferir(p.teste.sim && !p.teste.motor && !p.largar.disabled && p.situacao.hidden && p.avisos.length === 1, "não voltou sozinho ao modo normal");
  }],
  ["controle", "Worker morre com a largada esperando: aviso, e Recomeçar usa o modo normal", async () => {
    const p = await largarNoMeioDoQuadro(); p.soltarRapier();
    p.worker.disparar("error", { message: "morreu" }); await assentar();
    conferir(p.teste.erro && p.situacao.texto.includes("Recomeçar usa o modo normal"), "não avisou");
    p.recomecar.click(); await assentar(); await assentar();
    conferir(p.teste.sim && !p.teste.motor && !p.largar.disabled && !p.teste.erro, "Recomeçar não voltou ao modo normal");
    p.largar.click(); conferir(p.teste.sim.largou, "não largou no modo normal");
  }],
  ["controle", "Espaço depois da largada continua pausando", async () => {
    const p = await abrirNoWorker(); p.tecla(" "); await assentar(); await p.entregar(); await largou(p);
    p.tecla(" "); conferir(p.teste.pausado, "não pausou");
  }],
  ["controle", "sem o Worker, na primeira carga: Espaço e bandeira como na v2.97", async () => {
    const p = montarPagina({ worker: false }); await p.abrir(CHECKPOINTS);
    preparar(!p.teste.sim && !p.teste.motor && !p.worker, "a física não ficou carregando");
    p.tecla(" "); conferir(p.teste.pausado, "o Espaço mudou sem o Worker");
    p.tocar(CHECKPOINTS[1]); conferir(p.teste.comeco === 0, "a bandeira mudou sem o Worker");
  }],
];

let falhas = 0, quebrou = 0, rodou = 0;
for (const [tipo, nome, caso] of CASOS) {
  if (opcao("--caso") && !nome.includes(opcao("--caso"))) continue;
  rodou++;
  try { await caso(); console.log(`passou    ${tipo}: ${nome}`); }
  catch (e) {
    // (só o Error de conferir é resultado; TypeError e afins são do roteiro)
    if (e instanceof Roteiro || e.constructor !== Error) { quebrou++; console.log(`ROTEIRO   ${tipo}: ${nome}\n          ${e.stack}`); }
    else { falhas++; console.log(`FALHOU    ${tipo}: ${nome}\n          ${e.message}`); }
  }
}
rmSync(pasta, { recursive: true, force: true });
console.log(JSON.stringify({ commit, mutante: opcao("--mutante"), casos: rodou, falhas, quebrou }));
process.exit(quebrou || !rodou ? 2 : falhas ? 1 : 0);   // (os prazos de 20 e 60 s do motor ficam armados: sair à força)
