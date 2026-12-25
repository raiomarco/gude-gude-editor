// B187 — Prova 4: roda o externo.js REAL em Node (com Worker em worker_threads)
// para testar batalha pedida antes da largada, no meio da corrida, durante await avancar(),
// no checkpoint, em Recomeçar/Sair+Reabrir, com vetor-guardado e com derrubarBlocos.
// uso: node bancada/b187/worker-caso.mjs <dir-versao> <worker 0|1> <saida.json>
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Worker as Thread } from "node:worker_threads";
import { criarControladorArena } from "./comum-arena.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const [dir, comWorker, saida] = process.argv.slice(2);
const aqui = path.dirname(fileURLToPath(import.meta.url));
const { definicaoDaPista } = await import(pathToFileURL(path.resolve(aqui, "../pista.mjs")).href);
const url = (f) => pathToFileURL(path.join(dir, f)).href;

// ---------- relógio e filas de eventos ----------
let T = 1000, tique = 0, serie = 0, orcamento = 4;
const rafs = new Map(), tempos = new Map(), ociosos = new Map();
let dentroDoPreenchimento = false;
const pedido = (fila, fn, extra = {}) => {
  const id = ++serie;
  fila.set(id, {
    fn,
    dele: dentroDoPreenchimento || /preencherNaFolga|\bpedir\b|\badiantar\b|\bsemFolga\b/.test(new Error().stack),
    ...extra,
  });
  return id;
};
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => (T += tique) } });
globalThis.requestAnimationFrame = (fn) => pedido(rafs, fn);
globalThis.cancelAnimationFrame = (id) => { rafs.delete(id); };
globalThis.setTimeout = (fn, ms = 0) => pedido(tempos, fn, { ms });
globalThis.clearTimeout = (id) => { tempos.delete(id); };
globalThis.requestIdleCallback = (fn) => pedido(ociosos, fn);
globalThis.cancelIdleCallback = (id) => { ociosos.delete(id); };

async function fase(fila, filtro = () => true) {
  for (const [id, p] of [...fila]) {
    if (!fila.has(id) || !filtro(p)) continue;
    fila.delete(id);
    dentroDoPreenchimento = p.dele;
    let espera;
    if (fila === rafs) espera = p.fn(T);
    else if (fila === ociosos) {
      let resta = orcamento;
      p.fn({ timeRemaining: () => (resta-- > 0 ? 5 : 0), didTimeout: false });
    } else {
      const antes = T;
      tique = 2 / (orcamento + 2);
      try { p.fn(); } finally { tique = 0; T = antes; }
    }
    dentroDoPreenchimento = false;
    await espera;
  }
}
async function quadroDoNavegador() {
  T += 1000 / 60 + 1e-6;
  await fase(rafs);
  await fase(tempos, (p) => p.ms === 0);
  await fase(ociosos);
}
const respiro = () => new Promise((ok) => setImmediate(ok));

// ---------- DOM mínimo ----------
const ctx = new Proxy({}, { get: (a, k) => (k in a ? a[k] : () => undefined) });
class El {
  constructor() {
    this.ouvintes = {};
    this.filhos = new Map();
    this.style = { setProperty() {} };
    this.dataset = {};
    this.value = "";
    this.textContent = "";
    this.hidden = false;
    this.disabled = false;
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  }
  addEventListener(t, f) { (this.ouvintes[t] ??= []).push(f); }
  emitir(t, e = {}) { for (const f of this.ouvintes[t] || []) f({ type: t, preventDefault() {}, ...e }); }
  click() { this.emitir("click"); }
  querySelector(s) { if (!this.filhos.has(s)) this.filhos.set(s, new El()); return this.filhos.get(s); }
  append() {} after() {} replaceChildren() {} setAttribute() {} cloneNode() { return new El(); }
  getBoundingClientRect() { return { top: 0, bottom: 40, left: 0, right: 1280 }; }
  getContext() { return ctx; } setPointerCapture() {} focus() {} select() {} blur() {}
}
const porId = new Map(), porSeletor = new Map();
const pega = (m, k) => { if (!m.has(k)) m.set(k, new El()); return m.get(k); };
globalThis.window = globalThis;
globalThis.document = {
  getElementById: (id) => pega(porId, id),
  querySelector: (s) => pega(porSeletor, s),
  querySelectorAll: () => [],
  createElement: () => new El(),
  createTextNode: () => new El(),
  documentElement: new El(),
  body: new El(),
  activeElement: null,
  addEventListener() {},
};
globalThis.addEventListener = () => {};
globalThis.history = { state: null, replaceState() {}, pushState() {}, back() {}, go() {} };
Object.assign(globalThis, {
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 1,
  Path2D: class { moveTo() {} arc() {} lineTo() {} closePath() {} },
});
Object.defineProperty(globalThis, "location", { configurable: true, value: { search: comWorker === "1" ? "?worker=1" : "" } });
Math.random = () => (123456789 - 100000000 + 0.5) / 4194967295;
const avisos = [];
console.warn = (...a) => avisos.push(a.map(String).join(" "));
console.error = (...a) => avisos.push(a.map(String).join(" "));

// ---------- Worker real (teste-worker.js em worker_threads) + gancho de interceptação ----------
const threads = [];
let interceptarPassoWorker = null; // (m, entregar) => void
globalThis.Worker = class {
  constructor(u) {
    this.ouvintes = {};
    const boot = `import { parentPort } from "node:worker_threads";
      globalThis.self = globalThis; globalThis.postMessage = (m, t) => parentPort.postMessage(m, t);
      const fila = []; parentPort.on("message", (m) => { if (self.onmessage) self.onmessage({ data: m }); else fila.push(m); });
      await import(${JSON.stringify(u.href)}); for (const m of fila) self.onmessage({ data: m });`;
    this.t = new Thread(new URL("data:text/javascript," + encodeURIComponent(boot)));
    this.t.on("message", (data) => {
      const entregar = () => this.emitir("message", { data });
      if (data.acao === "passo" && interceptarPassoWorker) {
        interceptarPassoWorker(data, entregar);
      } else {
        entregar();
      }
    });
    this.t.on("error", (e) => this.emitir("error", { message: e.message }));
    threads.push(this);
  }
  addEventListener(t, f) { (this.ouvintes[t] ??= []).push(f); }
  emitir(t, e) { for (const f of this.ouvintes[t] || []) f({ preventDefault() {}, ...e }); }
  postMessage(m) { this.t.postMessage(m); }
  terminate() { this.morto = true; this.t.terminate(); }
};

// ---------- versão sob prova ----------
const F = await import(url("fisica.js"));
const B = await import(url("blocos.js"));
const RAPIER = (await import(url("rapier2d-compat-0.14.0.es.js"))).default;
await RAPIER.init();
await import(url("externo.js"));
const teste = globalThis.testeDoEditor;
const $ = (id) => document.getElementById(id);
const { aoTestar } = globalThis.__ponte;

function comCheckpoint(nome) {
  const def = definicaoDaPista(B, nome);
  const pista = B.montarPista(def, { quantas: 1000 }).pista;
  for (let d = 0; d < pista.zonas.length; d++) {
    const z = pista.zonas[(Math.floor(pista.zonas.length * 0.4) + d) % pista.zonas.length].poligono;
    const p = [z.reduce((s, q) => s + q[0], 0) / z.length, z.reduce((s, q) => s + q[1], 0) / z.length];
    try {
      if (F.lugaresNoCheckpoint(pista, p, 30)?.length === 30 && F.emCimaDoPiso({ pista, gradeDosPisos: null }, ...p)) {
        return { ...def, checkpoints: [p] };
      }
    } catch {}
  }
  throw new Error("sem checkpoint em " + nome);
}

const PISTAS = ["cima3", "cima4", "tudo-caro"];
const DEFS = Object.fromEntries(PISTAS.map((n) => [n, comCheckpoint(n)]));

const hash = (d) => createHash("sha1").update(d).digest("hex").slice(0, 12);
function retratoDe(sim) {
  const a = new Float64Array(sim.bolinhas.length * 7 + 3);
  let i = 0;
  for (const b of sim.bolinhas) {
    a[i++] = b.x; a[i++] = b.y; a[i++] = b.g;
    a[i++] = b.ax; a[i++] = b.ay; a[i++] = b.ag;
    a[i++] = b.viva ? 1 : b.chegou ? 2 : 0;
  }
  a[i++] = sim.passos;
  a[i++] = sim.largou ? 1 : 0;
  a[i] = sim.blocosCaidos ? sim.blocosCaidos.size : 0;
  return hash(Buffer.from(a.buffer));
}

const naTela = (x, y) => [(x - teste.cam.x) * teste.cam.zoom + innerWidth / 2, (y - teste.cam.y) * teste.cam.zoom + innerHeight / 2];
function clicarNoInicio() {
  const q = teste.pista.porteira, v = teste.pista.vistaDaLargada;
  const p = q ? [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2] : [(v.x1 + v.x2) / 2, (v.y1 + v.y2) / 2];
  const [x, y] = naTela(...p);
  const e = { clientX: x + 20, clientY: y - 30, pointerId: 1, pointerType: "mouse" };
  $("teste-tela").emitir("pointerdown", e);
  $("teste-tela").emitir("pointerup", e);
  if (teste.comeco !== -1) throw new Error("a bandeira Início não pegou o clique");
}

async function esperarSim(anterior) {
  for (const fim = Date.now() + 45_000; Date.now() < fim;) {
    if (teste.sim && teste.sim !== anterior && teste.sim.bolinhas.length) return teste.sim;
    if (teste.erro) throw new Error("erro na tela: " + avisos.at(-1));
    await respiro();
  }
  throw new Error("a simulação não montou: " + avisos.at(-1));
}

async function abrir(pista, de, quantas = 200) {
  $("teste-quantas").value = quantas;
  $("teste-quantas").disabled = false;
  if (porId.get("teste-largar")) $("teste-largar").disabled = false;
  const erro = aoTestar(DEFS[pista], () => {});
  if (erro) throw new Error(erro);
  let sim = await esperarSim(null);
  if (de === "inicio") { clicarNoInicio(); sim = await esperarSim(sim); }
  return sim;
}

function sair() { $("teste-voltar").click(); }

async function correrComGancho(sim, { largarNoPasso, ate, aoPasso = null, traco }) {
  for (let n = 0; sim.passos < ate; n++) {
    if (n > ate * 4 + 600) throw new Error(`travou no passo ${sim.passos}: ${avisos.at(-1)}`);
    if (!sim.largou && sim.passos === largarNoPasso && !$("teste-largar").disabled) {
      $("teste-largar").click();
      await respiro();
    }
    if (aoPasso) await aoPasso(sim);
    const antes = sim.passos;
    await quadroDoNavegador();
    if (teste.erro) throw new Error("erro na tela: " + avisos.at(-1));
    if (sim.passos === antes) continue;
    traco.vis[sim.passos] = retratoDe(sim);
    if (sim.mundo) traco.fis[sim.passos] = F.assinatura(sim);
  }
}

const resultados = {};
async function caso(nome, fn) {
  const info = {};
  interceptarPassoWorker = null;
  try {
    await fn(info);
    resultados[nome] = info;
  } catch (e) {
    resultados[nome] = { ...info, falhou: String(e.stack || e.message || e).slice(0, 600) };
  }
  interceptarPassoWorker = null;
  sair();
  rafs.clear();
  tempos.clear();
  ociosos.clear();
  teste.workerIndisponivel = false;
  teste.batalhaLocal = false;
  teste.erro = false;
}

for (const pista of PISTAS) {
  // W1: batalha pedida no passo 0 (antes da largada)
  await caso(`w1-antes-largar-${pista}`, async (info) => {
    const sim = await abrir(pista, "inicio", 200);
    info.nasceuNoWorker = !!teste.motor;
    const bolaAntes = sim.bolinhas[0];
    const ctrl = criarControladorArena(sim, F, { semente: 7001, derrubar: true, totalPassos: 240 });
    sim.batalha = ctrl;
    const traco = { vis: {}, fis: {} };
    await correrComGancho(sim, { largarNoPasso: 15, ate: 240, traco });
    info.saiuDoWorker = !teste.motor;
    info.batalhaLocal = !!teste.batalhaLocal;
    info.temMundoReal = !!sim.mundo;
    info.bolinhaMudouObjeto = sim.bolinhas[0] !== bolaAntes;
    info.empurroes = ctrl.stats.empurroes;
    info.depois = ctrl.stats.depoisChamadas;
    info.eliminacoes = ctrl.stats.eliminacoesArena;
    info.blocosDerrubados = ctrl.stats.blocosDerrubados;
    info.corposCriados = ctrl.stats.corposCriados;
    info.traco = traco;
  });

  // W2: batalha pedida NO MEIO DA CORRIDA (passo 60, após largada no passo 15, com fila adiantada)
  await caso(`w2-meio-corrida-${pista}`, async (info) => {
    const sim = await abrir(pista, "inicio", 200);
    info.nasceuNoWorker = !!teste.motor;
    let ctrl = null;
    let bolaAntes = null;
    let erroDerrubarNoRetrato = null;
    const traco = { vis: {}, fis: {} };
    await correrComGancho(sim, {
      largarNoPasso: 15,
      ate: 240,
      traco,
      aoPasso: async (s) => {
        if (!ctrl && s.passos === 60) {
          info.noWorkerNoPasso60 = !!teste.motor;
          bolaAntes = s.bolinhas[0];
          // Checa o que ocorre se uma arena tentar derrubarBlocos ANTES da transição (sobre o retrato)
          if (teste.motor) {
            try { F.derrubarBlocos(s, new Set()); }
            catch (e) { erroDerrubarNoRetrato = String(e.message || e); }
          }
          ctrl = criarControladorArena(s, F, { semente: 7002, derrubar: true, totalPassos: 240 });
          s.batalha = ctrl;
        }
      },
    });
    info.saiuDoWorker = !teste.motor;
    info.batalhaLocal = !!teste.batalhaLocal;
    info.temMundoReal = !!sim.mundo;
    info.bolinhaMudouObjeto = sim.bolinhas[0] !== bolaAntes;
    info.erroDerrubarNoRetrato = erroDerrubarNoRetrato;
    info.empurroes = ctrl.stats.empurroes;
    info.depois = ctrl.stats.depoisChamadas;
    info.eliminacoes = ctrl.stats.eliminacoesArena;
    info.blocosDerrubados = ctrl.stats.blocosDerrubados;
    info.traco = traco;
  });

  // W3: batalha pedida DURANTE await motor.avancar() no meio da corrida (ramo linha 698 de externo.js)
  await caso(`w3-durante-avancar-${pista}`, async (info) => {
    const sim = await abrir(pista, "inicio", 200);
    info.nasceuNoWorker = !!teste.motor;
    let ctrl = null;
    let disparouDuranteAwait = false;
    const passosRetidos = [];

    if (teste.motor) {
      // A partir do passo 61, segura a entrega do passo 61 do Worker até a página
      // estar esperando em await motor.avancar(), e aí atribui sim.batalha!
      interceptarPassoWorker = (data, entregar) => {
        if (data.passos >= 61 && !disparouDuranteAwait) {
          passosRetidos.push({ data, entregar });
          return;
        }
        entregar();
      };
    }

    const traco = { vis: {}, fis: {} };
    for (let n = 0; sim.passos < 240; n++) {
      if (n > 1500) throw new Error(`travou no passo ${sim.passos}`);
      if (!sim.largou && sim.passos === 15 && !$("teste-largar").disabled) {
        $("teste-largar").click();
        await respiro();
      }
      if (!teste.motor && !ctrl && sim.passos === 60) {
        // Na referência sem Worker (V ou worker=0), ativa exatamente no passo 60
        ctrl = criarControladorArena(sim, F, { semente: 7003, derrubar: true, totalPassos: 240 });
        sim.batalha = ctrl;
      }
      const antes = sim.passos;
      if (teste.motor && sim.passos === 60 && !disparouDuranteAwait) {
        // Dispara o quadro (vai suspender em await motor.avancar() esperando passo 61!)
        T += 1000 / 60 + 1e-6;
        const pQuadro = fase(rafs);
        await respiro();
        // Agora desenharQuadroDoWorker está suspenso em await espera (passo 61)!
        // Seta sim.batalha no meio do await e libera os passos retidos!
        disparouDuranteAwait = true;
        ctrl = criarControladorArena(sim, F, { semente: 7003, derrubar: true, totalPassos: 240 });
        sim.batalha = ctrl;
        interceptarPassoWorker = null;
        for (const item of passosRetidos) item.entregar();
        passosRetidos.length = 0;
        await pQuadro;
        await fase(tempos, (p) => p.ms === 0);
        await fase(ociosos);
      } else {
        await quadroDoNavegador();
      }
      if (teste.erro) throw new Error("erro na tela: " + avisos.at(-1));
      if (sim.passos === antes) continue;
      traco.vis[sim.passos] = retratoDe(sim);
      if (sim.mundo) traco.fis[sim.passos] = F.assinatura(sim);
    }
    info.disparouDuranteAwait = disparouDuranteAwait;
    info.saiuDoWorker = !teste.motor;
    info.batalhaLocal = !!teste.batalhaLocal;
    info.temMundoReal = !!sim.mundo;
    info.empurroes = ctrl.stats.empurroes;
    info.depois = ctrl.stats.depoisChamadas;
    info.traco = traco;
  });

  // W4: batalha no CHECKPOINT no meio da corrida (passo 45)
  await caso(`w4-checkpoint-meio-${pista}`, async (info) => {
    const sim = await abrir(pista, "checkpoint", 30);
    info.nasceuNoWorker = !!teste.motor;
    let ctrl = null;
    const traco = { vis: {}, fis: {} };
    await correrComGancho(sim, {
      largarNoPasso: 0,
      ate: 200,
      traco,
      aoPasso: async (s) => {
        if (!ctrl && s.passos === 45) {
          info.noWorkerNoPasso45 = !!teste.motor;
          ctrl = criarControladorArena(s, F, { semente: 7004, derrubar: true, totalPassos: 200 });
          s.batalha = ctrl;
        }
      },
    });
    info.bolinhas = sim.bolinhas.length;
    info.saiuDoWorker = !teste.motor;
    info.batalhaLocal = !!teste.batalhaLocal;
    info.temMundoReal = !!sim.mundo;
    info.empurroes = ctrl.stats.empurroes;
    info.traco = traco;
  });

  // W5: Recomeçar mantém na página (com grade adiada!) e Sair+Reabrir volta ao Worker
  await caso(`w5-recomecar-e-reabrir-${pista}`, async (info) => {
    let sim = await abrir(pista, "inicio", 200);
    const traco1 = { vis: {}, fis: {} };
    let ctrl1 = null;
    await correrComGancho(sim, {
      largarNoPasso: 10,
      ate: 80,
      traco: traco1,
      aoPasso: async (s) => {
        if (!ctrl1 && s.passos === 30) {
          ctrl1 = criarControladorArena(s, F, { semente: 7005, derrubar: false, totalPassos: 80 });
          s.batalha = ctrl1;
        }
      },
    });
    info.apos1_saiuDoWorker = !teste.motor;

    // Clica Recomeçar -> deve nascer na página (teste.batalhaLocal === true), sem Worker!
    $("teste-recomecar").click();
    sim = await esperarSim(sim);
    info.aposRecomecar_noWorker = !!teste.motor;
    info.aposRecomecar_batalhaLocal = !!teste.batalhaLocal;
    info.aposRecomecar_gradeAdiada = !!sim.completarCelulas;

    const ctrl2 = criarControladorArena(sim, F, { semente: 7006, derrubar: true, totalPassos: 160 });
    sim.batalha = ctrl2;
    const traco2 = { vis: {}, fis: {} };
    await correrComGancho(sim, { largarNoPasso: 10, ate: 160, traco: traco2 });
    info.tracoRecomecar = traco2;

    // Clica Voltar e abre o Testar de novo -> batalhaLocal volta a false e Worker religa!
    sair();
    const sim3 = await abrir(pista, "inicio", 200);
    info.aposReabrir_noWorker = !!teste.motor;
    info.aposReabrir_batalhaLocal = !!teste.batalhaLocal;
    info.aposReabrir_bolinhas = sim3.bolinhas.length;
  });

  // W6: modo vetor-guardado no Worker -> Página (separa pr/batalha-vetor)
  await caso(`w6-vetor-guardado-${pista}`, async (info) => {
    const sim = await abrir(pista, "inicio", 200);
    let ctrl = null;
    const traco = { vis: {}, fis: {} };
    await correrComGancho(sim, {
      largarNoPasso: 15,
      ate: 180,
      traco,
      aoPasso: async (s) => {
        if (!ctrl && s.passos === 40) {
          ctrl = criarControladorArena(s, F, { semente: 7007, modoVetor: "guardado", derrubar: false, totalPassos: 180 });
          s.batalha = ctrl;
        }
      },
    });
    info.saiuDoWorker = !teste.motor;
    info.vetoresMutados = ctrl.stats.vetoresMutados;
    info.traco = traco;
  });
}

mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
writeFileSync(saida, JSON.stringify({ dir, comWorker, resultados, avisos: avisos.slice(0, 10) }));
for (const w of threads) if (!w.morto) w.terminate();
process.exit(0);
