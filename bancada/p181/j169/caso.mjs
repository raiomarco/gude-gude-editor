// J169: roda o externo.js DE VERDADE (só o desenho e o editor são tocos) num DOM
// e num laço de eventos simulados. Um processo por versão e por ?worker.
// uso: node caso.mjs <dir-da-versão> <worker 0|1> <saida.json> <grupos: abcde> [plantio]
import { Worker as Thread } from "node:worker_threads";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import os from "node:os";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [dir, comWorker, saida, grupos, plantio = ""] = process.argv.slice(2);
const url = (f) => pathToFileURL(join(dir, f)).href;
const TOTAL = +(process.env.J169_PASSOS || 600), EXTRA = 8, LARGADA_INICIO = 30, FALHA_NO_PASSO = 200;

// ---------- relógio e filas ----------
let T = 1000, tique = 0, serie = 0, orcamento = 1;
const rafs = new Map(), tempos = new Map(), ociosos = new Map();
// (um pedido é do preenchimento se nasceu nele ou num pedido que já era dele)
let dentroDoPreenchimento = false;
const pedido = (fila, fn, extra = {}) => { const id = ++serie; fila.set(id, { fn, dele: dentroDoPreenchimento || /preencherNaFolga|\bpedir\b|\badiantar\b|\bsemFolga\b/.test(new Error().stack), ...extra }); return id; };
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => (T += tique) } });
globalThis.requestAnimationFrame = (fn) => pedido(rafs, fn);
globalThis.cancelAnimationFrame = (id) => { rafs.delete(id); };
globalThis.setTimeout = (fn, ms = 0) => pedido(tempos, fn, { ms });
globalThis.clearTimeout = (id) => { tempos.delete(id); };
const rIC = (fn) => pedido(ociosos, fn), cIC = (id) => { ociosos.delete(id); };
const comOcioso = (v) => { globalThis.requestIdleCallback = v ? rIC : undefined; globalThis.cancelIdleCallback = v ? cIC : undefined; };
comOcioso(true);
const doPreenchimento = () => [...rafs, ...tempos, ...ociosos].filter(([, p]) => p.dele);
const nomes = (lista) => lista.map(([id]) => (rafs.has(id) ? "rAF" : tempos.has(id) ? "timeout" : "idle"));

async function fase(fila, filtro = () => true) {
  for (const [id, p] of [...fila]) {
    if (!fila.has(id) || !filtro(p)) continue;
    fila.delete(id);
    dentroDoPreenchimento = p.dele;
    let espera;
    if (fila === rafs) espera = p.fn(T);
    else if (fila === ociosos) { let resta = orcamento; p.fn({ timeRemaining: () => (resta-- > 0 ? 5 : 0), didTimeout: false }); }
    // (no Safari o preenchimento mede o tempo: o relógio anda só durante ele; +2 evita tique >= 1 quando orcamento <= 2, senão 3 - tique <= 2 bloqueia timeRemaining() > 2)
    else { const antes = T; tique = 2 / (orcamento + 2); try { p.fn(); } finally { tique = 0; T = antes; } }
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
  constructor() { this.ouvintes = {}; this.filhos = new Map(); this.style = { setProperty() {} }; this.dataset = {}; this.value = ""; this.textContent = ""; this.hidden = false; this.disabled = false; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; }
  addEventListener(t, f) { (this.ouvintes[t] ??= []).push(f); }
  emitir(t, e = {}) { for (const f of this.ouvintes[t] || []) f({ type: t, preventDefault() {}, ...e }); }
  click() { this.emitir("click"); }
  querySelector(s) { if (!this.filhos.has(s)) this.filhos.set(s, new El()); return this.filhos.get(s); }
  append() {} after() {} replaceChildren() {} setAttribute() {} cloneNode() { return new El(); }
  getBoundingClientRect() { return { top: 0, bottom: 40, left: 0, right: 1280 }; }
  getContext() { return ctx; } setPointerCapture() {} focus() {} select() {} blur() {}
}
const porId = new Map(), porSeletor = new Map(), pega = (m, k) => { if (!m.has(k)) m.set(k, new El()); return m.get(k); };
globalThis.window = globalThis;
globalThis.document = { getElementById: (id) => pega(porId, id), querySelector: (s) => pega(porSeletor, s), querySelectorAll: () => [], createElement: () => new El(), createTextNode: () => new El(), documentElement: new El(), body: new El(), activeElement: null, addEventListener() {} };
globalThis.addEventListener = () => {};
globalThis.history = { state: null, replaceState() {}, pushState() {}, back() {}, go() {} };
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, Path2D: class { moveTo() {} arc() {} lineTo() {} closePath() {} } });
Object.defineProperty(globalThis, "location", { configurable: true, value: { search: comWorker === "1" ? "?worker=1" : "" } });
Math.random = () => (123456789 - 100000000 + 0.5) / 4194967295;
const avisos = [];
console.warn = (...a) => avisos.push(a.map(String).join(" "));
console.error = (...a) => avisos.push(a.map(String).join(" "));

// ---------- Worker: o teste-worker.js real numa thread ----------
let workerQuebraNaAbertura = false;
const threads = [], mensagens = [];
globalThis.Worker = class {
  constructor(u) {
    if (workerQuebraNaAbertura) throw new Error("Worker indisponível (plantado pela prova)");
    this.ouvintes = {};
    const boot = `import { parentPort } from "node:worker_threads";
      globalThis.self = globalThis; globalThis.postMessage = (m, t) => parentPort.postMessage(m, t);
      const fila = []; parentPort.on("message", (m) => { if (self.onmessage) self.onmessage({ data: m }); else fila.push(m); });
      await import(${JSON.stringify(u.href)}); for (const m of fila) self.onmessage({ data: m });`;
    this.t = new Thread(new URL("data:text/javascript," + encodeURIComponent(boot)));
    this.t.on("message", (data) => { this.emitir("message", { data }); });
    this.t.on("error", (e) => this.emitir("error", { message: e.message }));
    threads.push(this);
  }
  addEventListener(t, f) { (this.ouvintes[t] ??= []).push(f); }
  emitir(t, e) { for (const f of this.ouvintes[t] || []) f({ preventDefault() {}, ...e }); }
  postMessage(m) { mensagens.push({ acao: m.acao, adiarCelulas: m.opcoes?.adiarCelulas }); this.t.postMessage(m); }
  terminate() { this.morto = true; this.t.terminate(); }
};

// ---------- a versão sob prova ----------
const F = await import(url("fisica.js")), B = await import(url("blocos.js"));
const RAPIER = (await import(url("rapier2d-compat-0.14.0.es.js"))).default;
await RAPIER.init();
await import(url("externo.js"));
const teste = globalThis.testeDoEditor, $ = (id) => document.getElementById(id);
const { aoTestar } = globalThis.__ponte;
const temGrade = typeof F.criarMundo === "function" && "completarCelulas" in (() => {
  const p = B.montarPista(B.PISTAS_OFICIAIS.cima3, { quantas: 1000 }).pista, s = F.criarSimulacao(RAPIER, p, { quantas: 10, semente: 1, adiarCelulas: true });
  const r = s.completarCelulas ? { completarCelulas: 1 } : {}; F.liberar(s); return r;
})();

// pistas com um checkpoint num ponto do meio
function comCheckpoint(nome) {
  const def = B.PISTAS_OFICIAIS[nome], pista = B.montarPista(def, { quantas: 1000 }).pista;
  for (let d = 0; d < pista.zonas.length; d++) {
    const z = pista.zonas[(Math.floor(pista.zonas.length * 0.4) + d) % pista.zonas.length].poligono;
    const p = [z.reduce((s, q) => s + q[0], 0) / z.length, z.reduce((s, q) => s + q[1], 0) / z.length];
    try { if (F.lugaresNoCheckpoint(pista, p, 30)?.length === 30 && F.emCimaDoPiso({ pista, gradeDosPisos: null }, ...p)) return { ...def, checkpoints: [p] }; } catch {}
  }
  throw new Error("sem checkpoint em " + nome);
}
const DEFS = { cima4: comCheckpoint("cima4"), cima3: comCheckpoint("cima3") };
const fatias = {}, gradeCheia = {};
const hash = (d) => createHash("sha1").update(d).digest("hex").slice(0, 12);
// (a v2.97 guarda a grade em zona/piso; as versões com a grade adiada, em valores/atalhos)
const hashDaGrade = (c) => (c ? hash(Buffer.concat([c.valores ?? c.zona, c.atalhos ?? c.piso ?? new Uint8Array(0)].map((a) => Buffer.from(a.buffer)))) : "sem");
for (const [n, def] of Object.entries(DEFS)) {
  const p = B.montarPista(def, { quantas: 1000 }).pista;
  let s = F.criarSimulacao(RAPIER, p, { quantas: 10, semente: 1 });
  gradeCheia[n] = hashDaGrade(s.celulas); F.liberar(s);
  if (temGrade) {
    s = F.criarSimulacao(RAPIER, B.montarPista(def, { quantas: 1000 }).pista, { quantas: 10, semente: 1, adiarCelulas: true });
    let k = 0; s.completarCelulas(() => (k++, false)); fatias[n] = k; F.liberar(s);
  }
}

function retratoDe(sim) {
  const a = new Float64Array(sim.bolinhas.length * 7 + 2);
  let i = 0;
  for (const b of sim.bolinhas) { for (const v of [b.x, b.y, b.g, b.ax, b.ay, b.ag, b.viva ? 1 : b.chegou ? 2 : 0]) a[i++] = v; }
  a[i++] = sim.passos; a[i] = sim.largou ? 1 : 0;
  return hash(Buffer.from(a.buffer));
}
const naTela = (x, y) => [(x - teste.cam.x) * teste.cam.zoom + innerWidth / 2, (y - teste.cam.y) * teste.cam.zoom + innerHeight / 2];
function clicarNoInicio() {
  const q = teste.pista.porteira, v = teste.pista.vistaDaLargada, p = q ? [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2] : [(v.x1 + v.x2) / 2, (v.y1 + v.y2) / 2];
  const [x, y] = naTela(...p), e = { clientX: x + 20, clientY: y - 30, pointerId: 1, pointerType: "mouse" };
  $("teste-tela").emitir("pointerdown", e); $("teste-tela").emitir("pointerup", e);
  if (teste.comeco !== -1) throw new Error("a bandeira Início não pegou o clique");
}
async function esperarSim(anterior) {
  for (const fim = Date.now() + 30_000; Date.now() < fim;) {
    if (teste.sim && teste.sim !== anterior && teste.sim.bolinhas.length) return teste.sim;
    if (teste.erro) throw new Error("erro na tela: " + avisos.at(-1));
    await respiro();
  }
  throw new Error("a simulação não montou: " + avisos.at(-1));
}
async function abrir(pista, de) {
  $("teste-quantas").value = 200; $("teste-quantas").disabled = false; porId.get("teste-largar") && ($("teste-largar").disabled = false);
  const erro = aoTestar(DEFS[pista], () => {});
  if (erro) throw new Error(erro);
  let sim = await esperarSim(null);
  if (de === "inicio") { clicarNoInicio(); sim = await esperarSim(sim); }
  return sim;
}
// anda até `ate` passos, largando no passo certo; guarda o estado a cada passo
async function correr(sim, de, ate, traco, info) {
  const largada = de === "inicio" ? LARGADA_INICIO : 0;
  for (let n = 0; sim.passos < ate; n++) {
    if (n > ate * 3 + 500) throw new Error(`parou no passo ${sim.passos}: ${avisos.at(-1)}`);
    if (!sim.largou && sim.passos === largada && !$("teste-largar").disabled) { $("teste-largar").click(); await respiro(); }
    const antes = sim.passos, faltava = !!sim.completarCelulas;
    await quadroDoNavegador();
    if (teste.erro) throw new Error("erro na tela: " + avisos.at(-1));
    if (faltava && !sim.completarCelulas) info.encheuNoPasso = sim.passos;
    if (sim.passos === antes) continue;
    if (sim.passos !== antes + 1) info.pulos = (info.pulos || 0) + 1;
    traco.vis[sim.passos] = retratoDe(sim);
    if (sim.mundo) traco.fis[sim.passos] = F.assinatura(sim);
  }
}
const assinaturaDoWorker = () => new Promise((ok, falha) => {
  const w = threads.at(-1), ouvir = (m) => { if (m.acao === "assinatura") { w.t.off("message", ouvir); ok(m); } };
  w.t.on("message", ouvir);
  w.t.postMessage({ acao: "assinatura", rodada: w.rodada });
});
// (a rodada atual do Worker: anota o que a página manda)
const postar = globalThis.Worker.prototype.postMessage;
globalThis.Worker.prototype.postMessage = function (m) { this.rodada = m.rodada; return postar.call(this, m); };

function sair() { $("teste-voltar").click(); }
const resultados = {};
async function caso(nome, fn) {
  const info = {};
  try { await fn(info); resultados[nome] = info; }
  catch (e) { resultados[nome] = { ...info, falhou: String(e.message || e).slice(0, 300) }; }
  sair(); rafs.clear(); tempos.clear(); ociosos.clear(); teste.workerIndisponivel = false; workerQuebraNaAbertura = false; comOcioso(true); teste.erro = false;
}
const orcamentoDe = (pista) => (orcamento = temGrade ? Math.max(1, Math.ceil(fatias[pista] / (TOTAL / 3))) : 1);
function conferirGrade(info, sim, pista) {
  if (!sim.mundo) return;
  info.gradeNoFim = hashDaGrade(sim.celulas); info.gradeCheia = gradeCheia[pista]; info.pendente = !!sim.completarCelulas;
}

const pistas = ["cima4", "cima3"], partidas = ["inicio", "checkpoint"];
async function corrida(rotulo, pista, de, ocioso) {
  await caso(`${rotulo}-${pista}-${de}`, async (info) => {
    comOcioso(ocioso); orcamentoDe(pista);
    mensagens.length = 0;
    let sim = await abrir(pista, de);
    info.bolinhas = sim.bolinhas.length; info.noWorker = !!teste.motor; info.pendenteNaLargada = !!sim.completarCelulas;
    info.fatias = fatias[pista];
    const traco = { vis: {}, fis: {} };
    await correr(sim, de, teste.motor ? TOTAL : TOTAL + EXTRA, traco, info);
    info.traco = traco;
    info.pedidosDePreenchimento = doPreenchimento().length;
    conferirGrade(info, sim, pista);
    if (teste.motor) {
      for (let i = 0; i < 100; i++) await respiro();
      const a = await assinaturaDoWorker();
      info.doWorker = { passos: a.passos, assinatura: a.assinatura };
      info.criarComAdiar = mensagens.filter((m) => m.acao === "criar" && m.adiarCelulas).length;
    }
  });
}
for (const pista of pistas) for (const de of partidas) {
  if (grupos.includes("a")) await corrida("a", pista, de, true);
  if (grupos.includes("b")) await corrida("b", pista, de, true);
  if (grupos.includes("e")) await corrida("e", pista, de, false);
}
// c: o Worker falha no meio (e, à parte, já na abertura)
if (grupos.includes("c")) for (const ocioso of [true, false]) for (const pista of pistas) for (const de of partidas) {
  for (const quando of ["meio", "abertura"]) {
    if (quando === "abertura" && !ocioso) continue;
    await caso(`c-${quando}-${pista}-${de}${ocioso ? "" : "-semRIC"}`, async (info) => {
      comOcioso(ocioso); orcamentoDe(pista); mensagens.length = 0;
      // (a abertura com Worker quebrado precisa de uma sessão nova: mata a viva)
      threads.at(-1)?.emitir("messageerror", {});
      workerQuebraNaAbertura = quando === "abertura";
      let sim = await abrir(pista, de);
      if (quando === "meio") {
        if (!teste.motor) throw new Error("não abriu no Worker: " + avisos.at(-1));
        const antes = { vis: {}, fis: {} };
        await correr(sim, de, FALHA_NO_PASSO, antes, info);
        info.tracoAntes = antes;
        threads.at(-1).emitir("messageerror", {});
        if (!teste.erro) throw new Error("a falha do Worker não apareceu na tela");
        $("teste-recomecar").click();
        sim = await esperarSim(sim);
      }
      info.noWorker = !!teste.motor; info.pendenteNaLargada = !!sim.completarCelulas;
      if (teste.motor) throw new Error("continuou no Worker depois da falha");
      const traco = { vis: {}, fis: {} };
      await correr(sim, de, TOTAL + EXTRA, traco, info);
      info.traco = traco; conferirGrade(info, sim, pista);
    });
  }
}
// d: Recomeçar e Sair com o preenchimento pendente, em cada fase do pedido
if (grupos.includes("d")) {
  const voltas = { comRIC: [0, 1, 4], semRIC: [0, 1, 2] };   // (rAF pendente; idle ou rAF de dentro; timeout)
  for (const [modo, lista] of Object.entries(voltas)) for (const acao of ["recomecar", "sair"]) for (const n of lista) for (const origem of comWorker === "1" ? ["abertura", "meio"] : [""]) {
    await caso(`d-${modo}-${acao}-fase${n}${origem && "-falha-" + origem}`, async (info) => {
      comOcioso(modo === "comRIC"); orcamento = 1; mensagens.length = 0;
      let sim;
      if (comWorker === "1") {
        threads.at(-1)?.emitir("messageerror", {});
        workerQuebraNaAbertura = origem === "abertura";
        sim = await abrir("cima4", "checkpoint");
        if (origem === "meio") { threads.at(-1).emitir("messageerror", {}); $("teste-recomecar").click(); sim = await esperarSim(sim); }
      } else sim = await abrir("cima4", "checkpoint");
      for (let i = 0; i < n; i++) {   // (sem a corrida: só o laço do preenchimento anda)
        T += 17; await fase(rafs); if (i < n - 1 || modo === "comRIC") { await fase(tempos, (p) => p.ms === 0); await fase(ociosos); }
      }
      const velhos = doPreenchimento();
      info.pendente = !!sim.completarCelulas; info.velhos = nomes(velhos);
      if (!info.pendente || !velhos.length) throw new Error("não havia preenchimento pendente para cancelar");
      if (acao === "sair") sair(); else { $("teste-recomecar").click(); await esperarSim(sim); }
      const vivos = new Set(doPreenchimento().map(([id]) => id));
      info.vivosDaAntiga = velhos.filter(([id]) => vivos.has(id)).length;
      info.pedidosAoFim = vivos.size;
      if (acao === "sair") { info.rafsAoSair = rafs.size; info.ociososAoSair = ociosos.size; info.temposZeroAoSair = [...tempos.values()].filter((p) => p.ms === 0).length; }
      else {
        const novo = teste.sim; orcamento = 1e9;
        for (let i = 0; i < 6 && novo.completarCelulas; i++) await quadroDoNavegador();
        info.novoEncheu = !novo.completarCelulas && hashDaGrade(novo.celulas) === gradeCheia.cima4;
      }
    });
  }
}
writeFileSync(saida, JSON.stringify({ temGrade, gradeCheia, fatias, resultados, avisos: avisos.slice(0, 5) }));
for (const w of threads) if (!w.morto) w.terminate();
process.exit(0);
