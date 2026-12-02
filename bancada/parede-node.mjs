// Uso: node --expose-gc bancada/parede-node.mjs corrida|corrida-real|consulta|rota|rajada|conferir pista método
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { montarPista, distanciaNoCaminho } from "../blocos.js";
import * as F from "../fisica.js";
import { avancarParedeDaMorte, consultarProgresso, criarParedeDaMorte, pontoDaParede } from "../parede.js";
import { DURACAO_DA_FRENTE } from "../progresso.js";
import RAPIER from "../rapier2d-compat-0.14.0.es.js";
import { definicao, METODOS, opcoesDaParede, PASSOS_DO_ESTRESSE, SEMENTE, tempos } from "./parede-cenarios.mjs";

const [modo, id, metodo] = process.argv.slice(2);
const analise = montarPista(definicao(id), { quantas: 1000 });
assert.equal(analise.ok, true, JSON.stringify(analise.erros.slice(0, 2)));
const { pista } = analise;
const hash = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const remover = (sim, b) => sim.mundo.removeRigidBody(b.corpo);
let r;

if (modo === "consulta" || modo === "conferir") {
  // 1000 pontos caminham juntos em bateladas curtas, mas espalhados pela
  // pista toda. Em parte deles, o desvio lateral cruza o meio de duas
  // fileiras para exercitar a escolha do segmento em percursos paralelos.
  const sorte = F.sorteador(SEMENTE), s = criarParedeDaMorte({ pista }).segmentos;
  const origens = Array.from({ length: 1000 }, (_, id) => ({ id, i: Math.floor(sorte() * s.length), t: sorte(),
    lado: (sorte() - 0.5) * (id < 100 ? 3200 : 150) }));
  const amostras = Array.from({ length: 32 }, (_, k) => origens.map(({ id, i, t, lado }) => {
    const { x, y, dx, dy, l } = s[i], deslocamento = lado + k * 2;
    return { id, x: x + dx * t + (dx * k - dy * deslocamento) / l, y: y + dy * t + (dy * k + dx * deslocamento) / l };
  }));
  if (modo === "consulta") {
    global.gc?.();
    const antes = process.memoryUsage(), t = performance.now();
    const parede = criarParedeDaMorte({ pista }, opcoesDaParede(pista, metodo));
    const preparo = performance.now() - t;
    global.gc?.();
    const depois = process.memoryUsage();
    const duracoes = [], res = new Float64Array(1000);
    let primeira;
    for (const a of amostras) {
      const inicio = performance.now();
      for (const b of a) res[b.id] = consultarProgresso(parede, b);
      const ms = performance.now() - inicio;
      if (primeira === undefined) primeira = ms;
      else duracoes.push(ms);
    }
    r = { ...tempos(duracoes), preparo, primeira, assinatura: hash([...res]), celulas: parede.raster?.size,
      bytesAmostras: parede.raster?.size * 16 * 4 || 0, bytesHeap: depois.heapUsed - antes.heapUsed,
      bytesArrayBuffers: depois.arrayBuffers - antes.arrayBuffers };
  } else {
    const referencia = amostras.map((a) => a.map(({ x, y }) => distanciaNoCaminho(pista, [x, y])));
    let saltos = 0;
    for (let k = 1; k < referencia.length; k++) {
      for (let j = 0; j < 1000; j++) if (Math.abs(referencia[k][j] - referencia[k - 1][j]) > 1000) saltos++;
    }
    const comparacoes = {};
    for (const m of ["acumulada", "janela", "b", "c", "raster"]) {
      const parede = criarParedeDaMorte({ pista }, opcoesDaParede(pista, m));
      let diferentes = 0, lados = 0, deslocamentoMaximo = 0, primeira = null;
      amostras.forEach((a, k) => {
        const linha = parede.fim * (k + 0.5) / amostras.length;
        for (const b of a) {
          const ref = referencia[k][b.id], v = consultarProgresso(parede, b), d = Math.abs(v - ref);
          if (d) { diferentes++; deslocamentoMaximo = Math.max(deslocamentoMaximo, d); }
          if ((ref < linha) !== (v < linha)) { lados++; primeira ||= { ...b, k, linha, ref, v }; }
        }
      });
      comparacoes[m] = { diferentes, lados, deslocamentoMaximo, primeira };
    }
    r = { saltos, comparacoes };
  }
} else if (modo === "rota") {
  const parede = criarParedeDaMorte({ pista }, { rota: metodo, timerNaLargada: true });
  const sim = { pista, bolinhas: [], largou: true, passoDaLargada: 0, passos: 0 };
  const eliminar = () => assert.fail("sem bolinhas");
  const n = Math.round(DURACAO_DA_FRENTE / F.PASSO), duracoes = [], comeco = [], fim = [];
  let soma = 0;
  for (let k = 1; k <= n; k++) {
    sim.passos = k;
    const inicio = performance.now();
    avancarParedeDaMorte(sim, parede, eliminar, F.PASSO);
    const p = pontoDaParede(parede, 1);
    const ms = performance.now() - inicio;
    soma += p.x + p.y;
    duracoes.push(ms);
    if (k <= n / 4) comeco.push(ms);
    if (k > n * 0.75) fim.push(ms);
  }
  r = { ...tempos(duracoes), comeco: tempos(comeco), fim: tempos(fim), soma, pontos: pista.caminho.length, distancia: parede.fim };
} else {
  await RAPIER.init();
  if (modo === "corrida" || modo === "corrida-real") {
    const sim = F.criarSimulacao(RAPIER, pista, { quantas: 1000, semente: SEMENTE, parede: opcoesDaParede(pista, metodo, modo === "corrida-real") });
    assert.equal(sim.bolinhas.length, 1000);
    F.largar(sim);
    const duracoes = [], mortesPorPasso = [], mortesPorSegundo = [], assinaturas = [];
    let total = 0, anterior = 0, porSegundo = 0;
    for (let k = 1; k <= PASSOS_DO_ESTRESSE; k++) {
      const inicio = performance.now();
      F.passo(sim);
      duracoes.push(performance.now() - inicio);
      total = sim.mortes?.length || 0;
      mortesPorPasso.push(total - anterior);
      anterior = total;
      if (k % 15 === 0) assinaturas.push(F.assinatura(sim));
      if (k % 60 === 0) { mortesPorSegundo.push(total - porSegundo); porSegundo = total; }
    }
    r = { ...tempos(duracoes), mortesPorSegundo, total, pico: Math.max(...mortesPorPasso), rajada: mortesPorPasso[136],
      msRajada: duracoes[136], vivos: sim.bolinhas.filter((b) => b.viva).length,
      assinatura: assinaturas.at(-1), assinaturas, eventos: hash(sim.mortes) };
    F.liberar(sim);
  } else if (modo === "rajada") {
    // Passo 137, com 1000 bolinhas coexistindo no Rapier e contatos já
    // estabelecidos. O cronômetro inclui só as remoções/desativações.
    const sim = F.criarSimulacao(RAPIER, pista, { quantas: 1000, semente: SEMENTE });
    F.largar(sim);
    for (let k = 0; k < 137; k++) F.passo(sim);
    const [tipo, n] = metodo.split("-");
    const selecionar = sim.bolinhas.filter((b) => b.viva).sort((a, b) => (a.x - b.x) || (a.id - b.id)).slice(0, Number(n));
    assert.equal(selecionar.length, Number(n));
    const inicio = performance.now();
    if (tipo === "remover") for (const b of selecionar) remover(sim, b);
    else for (const b of selecionar) b.corpo.setEnabled(false);
    r = { ms: performance.now() - inicio };
    F.liberar(sim);
  } else throw Error("Modo desconhecido: " + modo);
}
console.log(JSON.stringify({ modo, pista: id, metodo, ...r }));
