// Gera os casos fixos do editor. Requer somente Node e os módulos do jogo.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import {
  BLOCOS, TAMANHO_DO_CAMPO, TEMA_DE_CIMA, blocoNovo, conexoesDoBloco, dentroDoPoligono,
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
const roleta = { raio: 590, pas: 8, voltas: 400, folga: 0.5, saida: 0 };
const funil = { raio: 600, mira: 100, pinos: 3 };

function tudoCaro() {
  const p = construir("Estresse - Tudo caro", -14000, -13000, 0, 160);
  for (let i = 0; i < MEIO / 11; i++) {
    p.ligar("turbo", { comprimento: 600, forca: 40 });
    const salao = p.ligar("salao", {
      largura: 1000, comprimento: 1000, entrada: 300, saida: 350,
      desvio: i % 2 ? -300 : 300, pinos: 1, espaco: 70, raio_pino: 24, pedras: 8,
    });
    p.sobre(salao, "caixa", { lado: 200, area_x: 6, pedacos: 20, tempo: 20 }, 460, 0);
    p.sobre(salao, "bumper", { raio: 120, forca: 30 }, 700, p.lado() * 145);
    p.ligar("canhao", { distancia: 950, velocidade: 40 });
    p.ligar("roleta", { ...roleta, sentido: p.lado() });
    p.ligar("funil3d", funil);
    p.ligar("bifurcacao", { comprimento: 900, ilha: 320, ramo: 270 });
    p.ligar("divisao", { abertura: 800 });
    // A Junção inverte a Divisão, inclusive a ordem das entradas.
    p.ligar("juncao", { abertura: 800 }, 1);
    if (i % 2 && i < MEIO / 11 - 1) p.ligar("curva", { raio: 1450, angulo: 180, lado: (i >> 1) % 2 });
    else p.ligar("roleta", { ...roleta, sentido: p.lado() });
  }
  return p.terminar();
}

// A v2.0 limita o campo a 32.000 px por eixo. As voltas distribuem o mesmo
// orçamento de 200 peças sem abandonar as pás, bacias e mudanças de direção.
function serpentina(p, faixas, raio, trecho) {
  for (const [i, n] of faixas.entries()) {
    for (let j = 0; j < n; j++) trecho(j, i);
    if (i < faixas.length - 1) p.ligar("curva", { raio, angulo: 180, lado: i % 2 });
  }
  return p.terminar();
}

function longa() {
  const p = construir("Estresse - Longa", -12000, -13000, 0, 600);
  return serpentina(p, [...Array(9).fill(17), 18, 17], 1280, () =>
    p.ligar("zigue", { raio: 310, angulo: 20, vezes: 6 }));
}

function diagonal() {
  const p = construir("Estresse - Diagonal", -14000, -14000, 45, 600);
  for (let i = 0; i < MEIO; i++) p.ligar("reta", { comprimento: 210 });
  return p.terminar();
}

function roletas() {
  const p = construir("Estresse - Roletas", -13000, -13000, 0, 160);
  return serpentina(p, [...Array(11).fill(16), 11], 1060, () => {
    p.ligar("roleta", { ...roleta, sentido: p.lado() });
  });
}

function funis() {
  const p = construir("Estresse - Funis", -12500, -13500, 0, 160);
  return serpentina(p, [...Array(9).fill(14), ...Array(4).fill(15)], 1050, (j) =>
    p.ligar("funil3d", { ...funil, raio: 485, mira: j % 2 ? -100 : 100 }));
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
  validarCaminho(id, montarPista(pista, { quantas: QUANTAS, campo: TAMANHO_DO_CAMPO }), soltos);
  const codigo = codificar(pista, AUTOR);
  const lida = lerPista(codigo);
  const json = JSON.stringify(pista, null, 2);
  assert.equal(lida.pista.blocos.length, pista.blocos.length, `${id}: perdeu peças ao ler o código`);
  assert.equal(codificar(lida.pista, AUTOR), codigo, `${id}: código instável`);
  assert.ok(lida.analise.ok, `${id}: código fora do campo ou inválido`);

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
for (const id of process.argv.length > 2 ? process.argv.slice(2) : PISTAS_ESTRESSE) gerar(id, montadores[id]);
