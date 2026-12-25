// Prova dos consertos de revisão + caminho sem requestIdleCallback (Safari) + sair no meio do preenchimento + erro no meio.
// uso: node --expose-gc consertos.mjs <árvore-M> <ref>
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const [W, REF] = process.argv.slice(2);
const imp = (d, f) => import(pathToFileURL(`${d}/${f}`).href);
const [F, B, { default: R }, { montarPistaDaBancada }] = await Promise.all([
  imp(W, "fisica.js"), imp(W, "blocos.js"), imp(W, "rapier2d-compat-0.14.0.es.js"), imp(REF, "bancada/pista.mjs")
]);
await R.init();

const src = readFileSync(`${W}/externo.js`, "utf8");
const i0 = src.indexOf("let pararDePreencher = null");
const i1 = src.indexOf("function montarSimulacaoDoTeste");
assert(i0 >= 0 && i1 > i0, "preencherNaFolga ausente em externo.js");
const corpo = src.slice(i0, i1);

function criarAmbiente(comFolga) {
  const filas = { r: new Map(), i: new Map(), t: new Map() };
  let n = 0, cancelIdleChamado = 0;
  const p = (q) => (f) => (filas[q].set(++n, f), n);
  const c = (q) => (k) => filas[q].delete(k);
  const teste = { sim: null };
  const cancelIdle = comFolga ? c("i") : () => { cancelIdleChamado++; throw new Error("cancelIdleCallback chamado sem requestIdleCallback"); };
  const win = comFolga ? { requestIdleCallback: p("i") } : {};
  const api = new Function(
    "teste", "window", "requestAnimationFrame", "cancelAnimationFrame",
    "requestIdleCallback", "cancelIdleCallback", "setTimeout", "clearTimeout",
    corpo + "; return { preencherNaFolga, parar: () => pararDePreencher?.(), temParar: () => !!pararDePreencher };"
  )(teste, win, p("r"), c("r"), comFolga ? p("i") : undefined, cancelIdle, p("t"), c("t"));
  const roda = (q, ms = 5) => {
    const l = [...filas[q]];
    filas[q].clear();
    for (const [, f] of l) f({ timeRemaining: () => ms });
  };
  const sobras = () => filas.r.size + filas.i.size + filas.t.size;
  return { api, teste, filas, roda, sobras, getCancelIdleChamado: () => cancelIdleChamado };
}

const relatorio = { ok: true, casos: [] };
const registrar = (nome, dados) => relatorio.casos.push({ nome, ok: true, ...dados });

// 1. Cancelamento em cada etapa + liberação no GC (com e sem requestIdleCallback)
for (const comFolga of [true, false]) {
  const env = criarAmbiente(comFolga);
  const refs = [];
  const etapas = comFolga
    ? [[], ["r"], ["r", "i"], ["r", "i", "i"]]
    : [[], ["r"], ["r", "r"], ["r", "r", "t"], ["r", "r", "t", "r"]];
  for (const passos of etapas) {
    (() => {
      let vezes = 0;
      const s = { completarCelulas: () => { vezes++; } };
      env.teste.sim = s;
      refs.push(new WeakRef(s));
      env.api.preencherNaFolga(s);
      for (const q of passos) env.roda(q);
      env.api.parar();
      env.teste.sim = null;
      assert.equal(env.sobras(), 0, `sobrou pedido (comFolga=${comFolga}, passos=${passos})`);
      assert.equal(env.api.temParar(), false, "pararDePreencher não foi limpo");
    })();
  }
  for (let k = 0; k < 5; k++) { await new Promise((r) => setTimeout(r, 5)); globalThis.gc(); }
  const vivas = refs.filter((r) => r.deref()).length;
  assert.equal(vivas, 0, `vazou ${vivas} simulações (comFolga=${comFolga})`);
  assert.equal(env.getCancelIdleChamado(), 0);
  registrar(comFolga ? "cancelar-com-idle" : "cancelar-sem-idle-safari", { etapas: etapas.length, vivas, sobras: env.sobras() });

  // 2. Troca de simulação no meio do preenchimento (Recomeçar)
  let tocouVelha = 0, faltamNova = 3;
  const velha = { completarCelulas: () => { tocouVelha++; } };
  const nova = { completarCelulas: () => { if (!--faltamNova) nova.completarCelulas = null; } };
  env.teste.sim = velha;
  env.api.preencherNaFolga(velha);
  env.roda("r");
  if (!comFolga) env.roda("r"); // deixa setTimeout pendente no Safari
  env.api.parar(); // como montarSimulacaoDoTeste faz
  env.teste.sim = nova;
  env.api.preencherNaFolga(nova);
  for (let k = 0; k < 20 && nova.completarCelulas; k++) { env.roda("r"); env.roda("i"); env.roda("t"); }
  assert.equal(tocouVelha, 0, "tocou a simulação velha depois da troca");
  assert.equal(nova.completarCelulas, null, "não terminou a simulação nova");
  assert.equal(env.sobras(), 0, "sobrou pedido depois de terminar");
  assert.equal(env.api.temParar(), false, "pararDePreencher continuou preso após terminar");
  registrar(comFolga ? "trocar-sim-com-idle" : "trocar-sim-sem-idle-safari", { tocouVelha, terminouNova: true, sobras: env.sobras() });

  // 3. Preenchimento real da pista cima1 até o fim (inclusive Safari com orçamento ~2ms)
  const pRef = montarPistaDaBancada(B, "cima1");
  const sRef = F.criarMundo(R, pRef, { adiarCelulas: false });
  const pReal = montarPistaDaBancada(B, "cima1");
  const sReal = F.criarMundo(R, pReal, { adiarCelulas: true });
  assert(sReal.completarCelulas && sReal.celulas.feitas, "grade adiada não nasceu pendente");
  env.teste.sim = sReal;
  env.api.preencherNaFolga(sReal);
  let ciclos = 0;
  while (sReal.completarCelulas && ciclos < 5000) {
    ciclos++;
    env.roda("r");
    if (comFolga) {
      let n = 4; // simula folga curta
      const l = [...env.filas.i]; env.filas.i.clear();
      for (const [, f] of l) f({ timeRemaining: () => (n-- > 0 ? 5 : 0.5) });
    } else {
      env.roda("t");
    }
  }
  assert.equal(sReal.completarCelulas, null, `não completou cima1 (comFolga=${comFolga})`);
  assert.equal(sReal.celulas.feitas, null, "feitas não foi liberado ao completar");
  assert.equal(env.sobras(), 0);
  assert.equal(sReal.celulas.valores.length, sRef.celulas.valores.length);
  for (let k = 0; k < sRef.celulas.valores.length; k++) {
    assert.equal(sReal.celulas.valores[k], sRef.celulas.valores[k], `célula ${k} diferiu`);
  }
  F.liberar(sRef); F.liberar(sReal);
  registrar(comFolga ? "grade-real-com-idle" : "grade-real-sem-idle-safari", { pista: "cima1", ciclos, igualASincrona: true, feitasSolto: true });
}

// 4. Erro no meio do preenchimento (1x e 2x seguidas): fila recomeça e completa igual à boa
{
  const pista = () => ({ zonas: [{ poligono: [[0, 0], [600, 0], [600, 600], [0, 600]], dir: [0, 1] }], paredes: [], largada: null });
  const boa = F.criarMundo(R, pista(), { adiarCelulas: true });
  boa.completarCelulas();
  const p = pista();
  const a = F.criarMundo(R, p, { adiarCelulas: true });
  const h = Math.hypot;
  let chamadas = 0, falhas = 0;
  // Falha depois de algumas chamadas (no meio da grade)
  for (let tent = 0; tent < 2; tent++) {
    chamadas = 0;
    Math.hypot = (...args) => { if (++chamadas === 50) throw new Error("plantado-meio"); return h(...args); };
    try { a.completarCelulas(); } catch (e) { if (e.message === "plantado-meio") falhas++; else throw e; }
    Math.hypot = h;
    assert(a.completarCelulas !== null, "completarCelulas sumiu após erro");
    assert(a.celulas.feitas !== null, "feitas sumiu após erro");
  }
  // 3ª tentativa numa nova simulação na mesma pista (Recomeçar) completa tudo igual
  const b = F.criarMundo(R, p, { adiarCelulas: true });
  b.completarCelulas?.();
  assert.equal(b.completarCelulas, null);
  assert.equal(b.celulas.feitas, null);
  assert.deepEqual(Array.from(b.celulas.valores), Array.from(boa.celulas.valores));
  // E a simulação `a` também se limpa ao chamar completarCelulas
  a.completarCelulas?.();
  assert.equal(a.completarCelulas, null);
  F.liberar(boa); F.liberar(a); F.liberar(b);
  registrar("erro-no-meio-preenchimento", { falhasPlantadas: falhas, igualABoa: true, feitasSolto: true });
}

// 5. Sair no meio do preenchimento + Recomeçar na mesma pista retoma e completa
{
  const p = montarPistaDaBancada(B, "cima1");
  const sRef = F.criarMundo(R, montarPistaDaBancada(B, "cima1"), { adiarCelulas: false });
  const s1 = F.criarMundo(R, p, { adiarCelulas: true });
  let linhas = 0;
  s1.completarCelulas(() => ++linhas >= 15);
  assert(s1.completarCelulas !== null, "deveria estar parcial");
  F.liberar(s1); // saiu no meio!
  const s2 = F.criarMundo(R, p, { adiarCelulas: true });
  assert(s2.completarCelulas !== null, "recomeçar deveria herdar o que falta");
  s2.completarCelulas();
  assert.equal(s2.completarCelulas, null);
  assert.equal(s2.celulas.feitas, null);
  for (let k = 0; k < sRef.celulas.valores.length; k++) assert.equal(s2.celulas.valores[k], sRef.celulas.valores[k]);
  F.liberar(sRef); F.liberar(s2);
  registrar("sair-no-meio-e-recomecar", { linhasAntesDeSair: linhas, igualASincrona: true });
}

// 6. Pista vazia (sem zonas) com adiarCelulas: true
{
  const s = F.criarMundo(R, { zonas: [], paredes: [], largada: null }, { adiarCelulas: true });
  assert.equal(s.celulas, null);
  assert.equal(s.completarCelulas, undefined);
  F.liberar(s);
  registrar("pista-sem-zonas", { celulasNull: true });
}

console.log(JSON.stringify(relatorio, null, 2));
