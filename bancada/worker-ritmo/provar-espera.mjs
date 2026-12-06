import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import vm from "node:vm";

const revisao = process.argv[2];
assert(revisao, "Informe o objeto Git da candidata");
const codigo = id => execFileSync("git", ["show", id + ":externo.js"], { encoding: "utf8" });
function quadro(id, worker, { custo, atraso, dt, pausado, lenta }) {
  const fonte = codigo(id);
  const nome = worker ? "desenharQuadroDoWorker" : "desenharQuadroDoTeste";
  const inicio = fonte.indexOf("function " + nome + "(agora)");
  assert(inicio >= 0);
  const fim = fonte.indexOf("\n}", inicio) + 2;
  assert(fim > inicio);
  let agora = 0, resultado, aviso;
  const PASSO = 1 / 60;
  const sim = { largou: true, passos: 0 };
  const teste = { sim, cam: {}, acumulado: 0, ultimo: 0, pausado, lenta };
  function passo() {
    agora += custo;
    sim.passos++;
  }
  teste.motor = {
    esperarAcao() {},
    avancar() {
      agora += custo;
      if (sim.passos === 0 && atraso) {
        return Promise.resolve().then(() => {
          agora += atraso;
          sim.passos++;
          return true;
        });
      }
      sim.passos++;
      return null;
    },
    adiantar() {},
  };
  const context = {
    dt, sim, teste, PASSO, passo, tela: {}, noCheckpoint: () => false,
    performance: { now: () => agora },
    pintarQuadroDoTeste: () => { resultado = { passos: sim.passos, fracao: teste.acumulado / PASSO }; },
    medirLentidao: ms => { aviso = ms; },
  };
  return Promise.resolve(vm.runInNewContext(
    fonte.slice(inicio - (worker ? "async ".length : 0), fim) + "\n" + nome + "(dt)", context,
  )).then(() => ({ ...resultado, aviso }));
}

const espera = { custo: 2, atraso: 40, dt: 64 };
const original = await quadro("b1aacce", false, espera);
const anterior = await quadro("b1aacce", true, espera);
const candidata = await quadro(revisao, true, espera);
assert.equal(anterior.passos, 1);
assert.equal(anterior.fracao, 0);
assert.deepEqual(candidata, { ...original, aviso: 46 });
console.log(JSON.stringify({ caso: "entrega 40 ms, física 2 ms", original, anterior, candidata }));
for (const opcoes of [
  { custo: 14, atraso: 40, dt: 64 },
  { custo: 2, atraso: 40, dt: 64, lenta: true },
  { custo: 2, atraso: 40, dt: 64, pausado: true },
]) {
  const a = await quadro("b1aacce", false, opcoes), b = await quadro(revisao, true, opcoes);
  assert.deepEqual([a.passos, a.fracao], [b.passos, b.fracao]);
  console.log(JSON.stringify({ opcoes, original: a, candidata: b }));
}
