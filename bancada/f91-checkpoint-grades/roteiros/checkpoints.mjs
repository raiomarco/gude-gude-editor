import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync, writeFileSync} from "node:fs";
import {Worker} from "node:worker_threads";
import {montarPista} from "../a/blocos.js";

const catalogo = JSON.parse(readFileSync(new URL("../pistas.json", import.meta.url)));
const id = process.argv[2];
const caso = catalogo.find(p => p.id === id) ?? (id === "fallback" && catalogo.find(p => p.id === "cima1"));
assert(caso && !caso.erros);
const fallback = id === "fallback";
const faixa = fallback ? 0.25 : undefined;
const pontos = fallback ? [[300, 47.75]] : caso.def.checkpoints;
const passos = 300, quantas = 30, semente = 123456789;
const assertNumeros = (a, b, onde) => {
  assert.equal(a.length, b.length, onde);
  for (let i = 0; i < a.length; i++) assert(Object.is(a[i], b[i]), `${onde}, elemento ${i}: ${a[i]} vs. ${b[i]}`);
};
const estado = sim => [sim.passos, ...sim.bolinhas.flatMap(b => [b.id, b.x, b.y])];
function prepararPista() {
  const {pista} = montarPista(caso.def, {quantas: 1000});
  if (fallback) {
    const poligono = [[-2000,-200], [2000,-200], [2000,300], [-2000,300]];
    Object.assign(pista, {
      zonas: [{poligono, tipo: "fixa", dir: [1,0]}], pisos: [poligono],
      paredes: [[-1000,65,1000,65]], blocoDaParede: [0], ladoDasParedes: [0],
      limites: {x1:-2500, x2:2500, y1:-500, y2:500},
    });
  }
  return pista;
}

async function simularWorker(dir, pista, lugares, esperado, j) {
  const url = new URL("../" + dir + "/", import.meta.url);
  const worker = new Worker(new URL("worker.mjs", import.meta.url), {workerData: url.href});
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("Tempo excedido no Worker " + dir)), 120000);
      const enviar = (acao, campos = {}) => worker.postMessage({acao, rodada: 1, ...campos});
      worker.on("error", reject);
      worker.on("message", m => {
        try {
          if (m.acao === "falhou") throw Error(m.mensagem);
          if (m.acao === "carregado") enviar("criar", {pista, faixa, opcoes: {quantas, semente, lugares}});
          if (m.acao === "pronto" || m.acao === "passo") {
            const v = esperado[m.passos];
            assert(v);
            assertNumeros(m.estadoDaProva, v.estado, `${dir}/${id}/${j} Worker passo ${m.passos}`);
            assert(Object.is(m.assinaturaDaProva, v.assinatura));
          }
          if (m.acao === "pronto") enviar("largar", {revisao: 1, passo: 0, marcos: false});
          if (m.acao === "acao") enviar("produzir", {revisao: 1, ate: passos});
          if (m.acao === "passo" && m.passos === passos) { clearTimeout(timer); resolve(); }
        } catch (erro) {
          clearTimeout(timer);
          reject(erro);
        }
      });
    });
  } finally {
    await worker.terminate();
  }
}

for (const [base, candidata, workers] of [["a","b",["e","f"]], ["c","d",["c","d"]]]) {
  const resultados = [];
  for (const dir of [base, candidata]) {
    const F = await import(new URL("../" + dir + "/fisica.js", import.meta.url));
    const R = (await import(new URL("../" + dir + "/rapier2d-compat-0.14.0.es.js", import.meta.url))).default;
    await R.init();
    if (fallback) F.RAMPA.faixa = faixa;
    const pista = prepararPista();
    for (const [j, ponto] of pontos.entries()) {
      let sim, lugares;
      if (dir === base) {
        lugares = F.lugaresNoCheckpoint(pista, ponto, quantas);
        sim = F.criarSimulacao(R, pista, {quantas, semente, lugares});
      } else {
        sim = base === "a" ? F.criarMundo(R, pista) : null;
        const grades = sim || F.prepararPista(pista);
        if (fallback) {
          assert(!grades.gradeDasParedes.get(6 * 65536));
          assert(65 - ponto[1] < 17.5);
          // A parede próxima fica fora da célula. Na volta abaixo, qualquer
          // tentativa de consultar a grade reprova a comprovação do fallback.
          const sonda = {...grades, gradeDasParedes: {get() { throw Error("Grade estreita consultada"); }}};
          assertNumeros(F.lugaresNoCheckpoint(pista, ponto, quantas, sonda).flat(), resultados[j].lugares.flat(), "sonda do fallback");
          assert(!resultados[j].lugares.some(p => Object.is(p[0], ponto[0]) && Object.is(p[1], ponto[1])));
        }
        lugares = F.lugaresNoCheckpoint(pista, ponto, quantas, grades);
        assertNumeros(lugares.flat(), resultados[j].lugares.flat(), `${dir}/${id}/${j} lugares`);
        if (sim) F.colocarBolinhas(sim, {quantas, semente, lugares});
        else sim = F.criarSimulacao(R, pista, {quantas, semente, lugares});
      }
      assert(lugares.length > 0);
      const obtido = [];
      for (let i = 0; i <= passos; i++) {
        const assinatura = F.assinatura(sim), atual = estado(sim);
        if (dir === candidata) {
          const esperado = resultados[j].obtido[i];
          assertNumeros(atual, esperado.estado, `${dir}/${id}/${j} passo ${i}`);
          assert(Object.is(assinatura, esperado.assinatura));
        }
        obtido.push({estado: atual, assinatura});
        if (i === 0) F.largar(sim);
        if (i < passos) F.passo(sim);
      }
      F.liberar(sim);
      sim = null;
      globalThis.gc?.();
      if (dir === base) resultados.push({lugares, obtido});
      await simularWorker(workers[dir === base ? 0 : 1], pista, lugares, obtido, j);
      if (dir === candidata) {
        console.log(JSON.stringify({base, candidata, workers, id, bandeira: j + 1, ponto, quantas: lugares.length,
          passos, fallback, assinaturaFinal: obtido.at(-1).assinatura,
          sha256: createHash("sha256").update(JSON.stringify(obtido)).digest("hex")}));
      }
    }
  }
}
