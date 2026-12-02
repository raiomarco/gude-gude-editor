// Gera os casos fixos do editor. Requer somente Node e os módulos do jogo.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import {
  BLOCOS, TEMA_DE_CIMA, blocoNovo, conexoesDoBloco, dentroDoPoligono,
  encaixar, montarPista, parametrosDoBloco, podeTestar, transformacao,
} from "../blocos.js";
import { MAXIMO_DE_BLOCOS, codificar, lerPista } from "../codigo.js";
import { PISTAS_ESTRESSE, SEMENTE } from "./pista.mjs";

const AUTOR = "Bancada";
const QUANTAS = 1000;
const MEIO = MAXIMO_DE_BLOCOS - 2;

function construir(nome, x, y, giro, corredor) {
  const comeco = blocoNovo("comeco", 1, x, y, giro);
  comeco.params = parametrosDoBloco("comeco", { ...comeco.params, largura: 1400, corredor });
  const pista = { nome, autor: AUTOR, tema: TEMA_DE_CIMA, modo: "cima", blocos: [comeco] };
  const soltos = [];
  // LCG da bancada, com semente fixa. A geometria do tronco independe do sorteio.
  let estado = SEMENTE;
  function lado() {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
    return estado < 2 ** 31 ? -1 : 1;
  }
  function ligar(tipo, params = {}, entrada = 0) {
    const b = blocoNovo(tipo, pista.blocos.length + 1);
    b.params = parametrosDoBloco(tipo, { ...b.params, ...params });
    const anterior = pista.blocos.at(-1);
    encaixar(b, "entrada", entrada, conexoesDoBloco(anterior, QUANTAS).saida, QUANTAS);
    pista.blocos.push(b);
    return b;
  }
  function sobre(base, tipo, params, avanco, lateral) {
    const [x, y] = transformacao(base).ponto([avanco, lateral]).map((v) => Math.round(v * 1000) / 1000);
    const b = blocoNovo(tipo, 0, x, y);
    Object.assign(b.params, params);
    soltos.push({ bloco: b, base: base.id });
  }
  function terminar() {
    ligar("final");
    for (const { bloco } of soltos) {
      bloco.id = pista.blocos.length + 1;
      pista.blocos.push(bloco);
    }
    return { pista, soltos };
  }
  return { lado, ligar, sobre, terminar };
}

// Roletas e funis são peças de largura fixa no motor (160 px de corredor).
// A folga mínima dá pás maiores. Os sinais mudam o sentido sem reduzir a velocidade.
const roleta = { raio: 700, pas: 8, voltas: 400, folga: 0.5 };
const funil = { raio: 600, mira: 100, pinos: 3 };

function tudoCaro() {
  const p = construir("Estresse - Tudo caro", -100000, 0, 0, 160);
  for (let i = 0; i < MEIO / 11; i++) {
    p.ligar("turbo", { comprimento: 1500, forca: 40 });
    const salao = p.ligar("salao", {
      largura: 1400, comprimento: 3000, entrada: 600, saida: 800,
      desvio: i % 2 ? -300 : 300, pinos: 1, espaco: 70, raio_pino: 24, pedras: 8,
    });
    p.sobre(salao, "caixa", { lado: 200, area_x: 6, pedacos: 20, tempo: 20 }, 460, 0);
    p.sobre(salao, "bumper", { raio: 120, forca: 30 }, 1250, p.lado() * 145);
    p.ligar("canhao", { distancia: 1600, velocidade: 40 });
    p.ligar("roleta", { ...roleta, sentido: p.lado() });
    p.ligar("funil3d", funil);
    p.ligar("bifurcacao", { comprimento: 2500, ilha: 600, ramo: 400 });
    p.ligar("divisao", { abertura: 800 });
    // A Junção inverte a Divisão, inclusive a ordem das entradas.
    p.ligar("juncao", { abertura: 800 }, 1);
    if (i === 8) p.ligar("curva", { raio: 1500, angulo: 180 });
    else if (i % 2) p.ligar("roleta", { ...roleta, sentido: p.lado() });
    else p.ligar("funil3d", funil);
  }
  return p.terminar();
}

function longa() {
  const p = construir("Estresse - Longa", -183000, -195000, 45, 600);
  // O zigue-zague de raio e ângulo máximos é o maior caminho por peça.
  // Cinco faixas diagonais aproveitam a maior distância dentro do campo.
  const faixas = [39, 39, 39, 39, 38];
  for (const [i, n] of faixas.entries()) {
    for (let j = 0; j < n; j++) {
      // Cinco trocas na ponta acrescentam desvio lateral às duas voltas
      // em que os zigue-zagues de faixas vizinhas se encaram.
      const vezes = i < 4 && i % 2 === 0 && j === n - 1 ? 5 : 6;
      p.ligar("zigue", { raio: 1200, angulo: 70, vezes });
    }
    if (i < faixas.length - 1) p.ligar("curva", { raio: 1500, angulo: 180, lado: i % 2 });
  }
  return p.terminar();
}

function diagonal() {
  const p = construir("Estresse - Diagonal", -199900, -199900, 45, 600);
  // 198 retas de 3.000 px ultrapassariam o campo. Distribui o corte no percurso.
  for (let i = 0; i < MEIO; i++) p.ligar("reta", { comprimento: i < 155 ? 2850 : 2840 });
  return p.terminar();
}

function roletas() {
  const p = construir("Estresse - Roletas", -193000, 0, 0, 160);
  for (let i = 0; i < MEIO; i++) p.ligar("roleta", { ...roleta, sentido: p.lado() });
  return p.terminar();
}

function funis() {
  const p = construir("Estresse - Funis", -195000, 0, 0, 160);
  for (let i = 0; i < MEIO; i++) {
    const saida = i === 0 ? 45 : i === 1 ? -45 : 0;
    p.ligar("funil3d", { ...funil, mira: i % 2 ? -100 : 100, saida });
  }
  return p.terminar();
}

function validarCaminho(id, analise, soltos) {
  assert.ok(podeTestar(analise) && !analise.erros.length,
    `${id}: ${JSON.stringify(analise.erros.slice(0, 12))}`);
  assert.deepEqual(analise.avisos, [], `${id}: encaixes soltos`);
  const { pista, ligacoes } = analise;
  const seguinte = new Map(ligacoes.filter(([, , saida]) => saida === 0));
  const porId = new Map(pista.blocos.map((b) => [b.id, b]));
  const caminho = [];
  const vistos = new Set();
  let b = pista.blocos.find((b) => b.tipo === "comeco");
  for (; b && !vistos.has(b.id); b = porId.get(seguinte.get(b.id))) {
    vistos.add(b.id);
    assert.ok(BLOCOS[b.tipo].final || b.caminho.length, `${id}: bloco ${b.id} sem caminho`);
    for (const ponto of b.caminho) {
      const anterior = caminho.at(-1);
      if (!anterior || Math.hypot(ponto[0] - anterior[0], ponto[1] - anterior[1]) > 0.5) caminho.push(ponto);
    }
    if (BLOCOS[b.tipo].final) break;
  }
  assert.ok(b && BLOCOS[b.tipo].final, `${id}: o caminho não chega ao Final`);
  const [x, y] = caminho.at(-1);
  assert.ok(Math.hypot(x - b.entrada.p[0], y - b.entrada.p[1]) < 1.5,
    `${id}: o último ponto do caminho não coincide com a entrada do Final`);
  assert.equal(vistos.size + soltos.length, MAXIMO_DE_BLOCOS, `${id}: caminho incompleto`);
  assert.deepEqual(pista.caminho, caminho, `${id}: caminho montado difere dos encaixes`);
  for (const { bloco, base } of soltos) {
    assert.ok(vistos.has(base) && pista.pisos.some((piso, i) =>
      pista.blocoDoPiso[i] === base && dentroDoPoligono(bloco.x, bloco.y, piso)),
    `${id}: ${bloco.tipo} ${bloco.id} fora do piso do bloco ${base}`);
  }
}

function gerar(id, montar) {
  const { pista, soltos } = montar();
  assert.equal(pista.blocos.length, MAXIMO_DE_BLOCOS);
  validarCaminho(id, montarPista(pista, { quantas: QUANTAS }), soltos);
  const codigo = codificar(pista, AUTOR);
  const lida = lerPista(codigo);
  const { versao, ...definicao } = lida.pista;
  const json = JSON.stringify(pista, null, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(definicao)), JSON.parse(json), `${id}: ida e volta mudou a definição`);
  assert.equal(codificar(lida.pista, AUTOR), codigo, `${id}: código instável`);
  validarCaminho(id, lida.analise, soltos);

  const tipos = {};
  for (const b of pista.blocos) tipos[b.tipo] = (tipos[b.tipo] || 0) + 1;
  const { caminho, caixa } = lida.analise.pista;
  const comprimento = caminho.slice(1).reduce((soma, [x, y], i) =>
    soma + Math.hypot(x - caminho[i][0], y - caminho[i][1]), 0);
  const pasta = new URL("pistas-estresse/", import.meta.url);
  mkdirSync(pasta, { recursive: true });
  writeFileSync(new URL(`${id}.json`, pasta), `${json}\n`);
  writeFileSync(new URL(`${id}.txt`, pasta), `${codigo}\n`);
  console.log(JSON.stringify({
    pista: id, tipos, caminho_px: Math.round(comprimento),
    caixa_px: [Math.round(caixa.x2 - caixa.x1), Math.round(caixa.y2 - caixa.y1)],
  }));
}

const montadores = { "tudo-caro": tudoCaro, longa, diagonal, roletas, funis };
for (const id of PISTAS_ESTRESSE) gerar(id, montadores[id]);
