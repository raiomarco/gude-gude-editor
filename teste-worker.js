// A página escolhe o passo visível. O Worker guarda o mundo real e pode
// calcular passos futuros entre quadros.
import { assinatura, criarSimulacao, criarSimulacaoDoTeste, derrubarBlocos, DURACAO_DO_QUIQUE, largar, liberar, limparMundoVazioDoTeste, lugaresNoCheckpoint, passo, prepararPista } from "./fisica.js";

const PASSO_DO_MARCO_ATIVO = 6, PASSO_DO_MARCO_OCIOSO = 12;
const LISTAS_SIM = ["chegaram", "sairam", "quedas", "mortes", "saltos", "toquesNoPino", "portadas", "batidas"];
let sim, pista, rapierPronto, pedido, revisao, acoes, ateAlvo = 0, produzindo = false, marcos = [], marcoPendente = false, temRecuo = false;
const enviados = { chegaram: 0, sairam: 0, quedas: 0, mortes: 0, saltos: 0, toquesNoPino: 0 };
const canal = new MessageChannel();

function agendarPasso() {
  if (produzindo || !sim || (!marcoPendente && sim.passos >= ateAlvo)) return;
  produzindo = true;
  canal.port2.postMessage(0);
}

canal.port1.onmessage = () => {
  produzindo = false;
  if (!pedido || !sim) return;
  try {
    const intervalo = temRecuo ? PASSO_DO_MARCO_ATIVO : pedido.marcos ? PASSO_DO_MARCO_OCIOSO : Infinity;
    if (sim.largou && (marcoPendente || sim.passos - (marcos.at(-1)?.passos ?? 0) >= intervalo)) {
      marcoPendente = false;
      if (marcos.at(-1)?.passos !== sim.passos && marcos.push(salvarMarco()) > 3) marcos.shift();
    }
    if (sim.passos < ateAlvo) { passo(sim); retrato("passo"); agendarPasso(); }
  } catch (erro) {
    ateAlvo = 0; marcoPendente = false;
    postMessage({ acao: "falhou", rodada: pedido.rodada, mensagem: String(erro) });
  }
};

function retrato(acao, enviarGrade = false, cortou = false) {
  const tamanho = 7 * sim.bolinhas.length + 2 * sim.rotores.length + sim.caixas.length + sim.bumpers.length +
    sim.botoes.length + 4 * sim.portas.length;
  const numeros = new Float64Array(tamanho);
  const extras = [], eventos = {};
  let i = 0;
  for (const b of sim.bolinhas) {
    numeros[i++] = b.x; numeros[i++] = b.y; numeros[i++] = b.g;
    numeros[i++] = b.ax; numeros[i++] = b.ay; numeros[i++] = b.ag;
    numeros[i++] = b.viva ? 1 : b.chegou ? 2 : 0;
    const { voo, tubo, quique, saiuDoCano } = b;
    const pulinho = quique && sim.passos - quique.passo < DURACAO_DO_QUIQUE ? quique : null;
    const saiu = sim.passos - saiuDoCano < 15 ? saiuDoCano : undefined;
    if (b.viva && (voo || tubo || pulinho || saiu !== undefined)) {
      // A previsão de pouso do 3D usa a velocidade do voo após o choque.
      const v = voo?.livre && !voo.portal ? b.corpo.linvel() : null;
      extras.push({
        id: b.id, quique: pulinho, saiuDoCano: saiu, v,
        voo: voo && { ...voo, canhao: sim.canhoes.indexOf(voo.canhao),
          portal: voo.portal ? sim.pista.saidasDePortal.indexOf(voo.portal) : undefined,
          azul: voo.azul ? sim.pista.portais.indexOf(voo.azul) : undefined },
        tubo: tubo && { ...tubo, funil: sim.funis.indexOf(tubo.funil) },
      });
    }
  }
  for (const r of sim.rotores) { numeros[i++] = r.angulo; numeros[i++] = r.anterior; }
  for (const c of sim.caixas) numeros[i++] = c.quebrou ?? NaN;
  for (const u of sim.bumpers) numeros[i++] = u.batida;
  for (const b of sim.botoes) numeros[i++] = b.apertado ?? NaN;
  for (const p of sim.portas) {
    numeros[i++] = p.inicio ?? NaN;
    numeros[i++] = p.parou ?? NaN;
    numeros[i++] = p.deslize;
    numeros[i++] = p.anterior;
  }

  for (const lista of Object.keys(enviados)) {
    const itens = sim[lista];
    if (itens && itens.length > enviados[lista]) {
      eventos[lista] = itens.slice(enviados[lista]);
      enviados[lista] = itens.length;
    }
  }
  // (as chegadas do desenho usam as MESMAS bolinhas do retrato, na ordem
  // da linha de chegada; nunca mandar o corpo do Rapier junto)
  if (eventos.chegaram) eventos.chegaram = eventos.chegaram.map(({ id, chegada, tempo }) => ({ id, chegada, tempo }));
  if (eventos.sairam) eventos.sairam = eventos.sairam.map(({ id }) => id);

  const pedacos = [];
  for (const { corpo, forma, x, y, ax, ay, g, inicio, cai, caiu, sumiu } of sim.pedacos) {
    if (sim.passos - (caiu ?? sumiu ?? sim.passos) < 40) {
      pedacos.push({ corpo: corpo ? true : null, forma, x, y, ax, ay, g, inicio, cai, caiu, sumiu });
    }
  }
  const { passos, tempo, tempoDaLargada, largou } = sim;
  const totalDeChoques = sim.totalDeChoques ?? 0;
  const queda = cortou ? {
    blocosCaidos: sim.blocosCaidos,
    pecasCaidas: Object.fromEntries(["rotores", "caixas", "bumpers", "botoes", "portas"].map(k => [k, sim[k].map(p => !!p.caiu)])),
  } : {};
  postMessage({
    acao, rodada: pedido.rodada, revisao, passos, tempo, tempoDaLargada, largou, porteira: !!sim.porteira,
    numeros, extras, eventos, pedacos, totalDeChoques, choques: sim.choques, ...queda,
    ...(acao === "pronto" && pedido.opcoes.checkpoint && { lugares: pedido.opcoes.lugares }),
    ...(enviarGrade && { gradeDosPisos: sim.gradeDosPisos }),
  }, [numeros.buffer]);
}

function aplicarAcao(acao) {
  if (acao.acao === "largar") largar(sim);
  else derrubarBlocos(sim, new Set(acao.ids));
}

function estadoDaPeca(p) {
  return (p.ligada ? 1 : 0) | (p.caida ? 2 : 0);
}
function restaurarEstadoDaPeca(p, estado) {
  p.ligada = (estado & 1) !== 0;
  if (estado & 2) p.caida = true; else delete p.caida;
}
// A ordem das peças e das cápsulas de cada parede fica fixa por corrida.
function salvarPecas(pecas) {
  let total = 0;
  for (const p of pecas) total += p.partes?.length ?? 1;
  const handles = new Float64Array(total), estados = new Uint8Array(total);
  let i = 0;
  for (const p of pecas) {
    if (p.partes) {
      for (const parte of p.partes) {
        estados[i] = estadoDaPeca(parte);
        handles[i++] = parte.colisor.handle;
      }
    } else {
      estados[i] = estadoDaPeca(p);
      handles[i++] = p.colisor.handle;
    }
  }
  return { handles, estados, porPeca: Uint8Array.from(pecas, estadoDaPeca) };
}
function restaurarPecas(pecas, mundo, { handles, estados, porPeca }) {
  let i = 0;
  for (let j = 0; j < pecas.length; j++) {
    const p = pecas[j];
    restaurarEstadoDaPeca(p, porPeca[j]);
    if (p.partes) {
      for (const parte of p.partes) {
        restaurarEstadoDaPeca(parte, estados[i]);
        parte.colisor = mundo.getCollider(handles[i++]);
      }
    } else p.colisor = mundo.getCollider(handles[i++]);
  }
}

function salvarMarco() {
  const fila = sim.celulasPorRefazer;
  return {
    passos: sim.passos, tempo: sim.tempo, largou: sim.largou, tempoDaLargada: sim.tempoDaLargada,
    totalDeChoques: sim.totalDeChoques, faltaApertar: sim.faltaApertar, pecasPertoProntas: sim.pecasPertoProntas,
    mundo: sim.mundo.takeSnapshot(), porteira: sim.porteira ? sim.porteira.handle : null,
    pecas: salvarPecas(sim.pecas),
    bolinhas: sim.bolinhas.map((b) => ({
      ...b, corpo: b.corpo ? b.corpo.handle : null, colisor: b.colisor.handle,
      chegada: b.chegada && { ...b.chegada }, quique: b.quique && { ...b.quique },
      tubo: b.tubo && { ...b.tubo }, voo: b.voo && { ...b.voo, livre: b.voo.livre && { ...b.voo.livre } },
    })),
    bumpers: Float64Array.from(sim.bumpers, (u) => u.batida),
    caixas: sim.caixas.map((c) => ({ quebrou: c.quebrou, quem: c.quem, colisor: c.colisor ? c.colisor.handle : null })),
    pedacos: sim.pedacos.map((p) => ({ ...p, corpo: p.corpo ? p.corpo.handle : null, colisor: p.corpo ? p.colisor.handle : null })),
    rotores: sim.rotores.map((r) => ({ corpo: r.corpo.handle, angulo: r.angulo, anterior: r.anterior })),
    botoes: sim.botoes.map((u) => u.apertado),
    portas: sim.portas.map((p) => ({ corpo: p.corpo.handle, inicio: p.inicio, parou: p.parou, deslize: p.deslize, anterior: p.anterior })),
    celulas: fila ? { fila: fila.slice(), feitas: sim.celulasFeitas || 0, valores: sim.celulas.valores.slice() } : null,
    listas: LISTAS_SIM.map((k) => sim[k] ? sim[k].length : -1),
    choques: sim.choques?.slice(), enviados: { ...enviados },
  };
}

function restaurarMarco(m) {
  sim.mundo.free();
  const mundo = sim.mundo = sim.RAPIER.World.restoreSnapshot(m.mundo);
  Object.assign(sim, { passos: m.passos, tempo: m.tempo, largou: m.largou, tempoDaLargada: m.tempoDaLargada,
    totalDeChoques: m.totalDeChoques, porteira: m.porteira !== null ? mundo.getCollider(m.porteira) : null,
    posicoesDoPasso: -1 });
  for (const k of ["faltaApertar", "pecasPertoProntas"]) if (m[k] === undefined) delete sim[k]; else sim[k] = m[k];
  restaurarPecas(sim.pecas, mundo, m.pecas);
  sim.bolinhas.forEach((alvo, i) => {
    const orig = m.bolinhas[i], col = alvo.colisor;
    for (const k of Object.keys(alvo)) if (!(k in orig)) delete alvo[k];
    Object.assign(alvo, orig, {
      corpo: orig.corpo !== null ? mundo.getRigidBody(orig.corpo) : null,
      colisor: orig.corpo !== null ? mundo.getCollider(orig.colisor) : col,
      chegada: orig.chegada && { ...orig.chegada }, quique: orig.quique && { ...orig.quique },
      tubo: orig.tubo && { ...orig.tubo }, voo: orig.voo && { ...orig.voo, livre: orig.voo.livre && { ...orig.voo.livre } },
    });
  });
  sim.bumpers.forEach((u, i) => { u.batida = m.bumpers[i]; });
  sim.caixas.forEach((c, i) => {
    const mc = m.caixas[i]; c.quebrou = mc.quebrou; c.colisor = mc.colisor !== null ? mundo.getCollider(mc.colisor) : null;
    if (mc.quem === undefined) delete c.quem; else c.quem = mc.quem;
  });
  sim.pedacos = m.pedacos.map((p) => ({
    ...p, corpo: p.corpo !== null ? mundo.getRigidBody(p.corpo) : null, colisor: p.corpo !== null ? mundo.getCollider(p.colisor) : null,
  }));
  sim.rotores.forEach((r, i) => { const mr = m.rotores[i]; r.corpo = mundo.getRigidBody(mr.corpo); r.angulo = mr.angulo; r.anterior = mr.anterior; });
  sim.botoes.forEach((u, i) => { u.apertado = m.botoes[i]; });
  sim.portas.forEach((p, i) => {
    const mp = m.portas[i]; Object.assign(p, { corpo: mundo.getRigidBody(mp.corpo), inicio: mp.inicio, deslize: mp.deslize, anterior: mp.anterior });
    if (mp.parou === undefined) delete p.parou; else p.parou = mp.parou;
  });
  if (m.celulas) { sim.celulasPorRefazer = m.celulas.fila.slice(); sim.celulasFeitas = m.celulas.feitas; sim.celulas.valores.set(m.celulas.valores); }
  else { sim.celulasPorRefazer = null; sim.celulasFeitas = 0; }
  LISTAS_SIM.forEach((k, i) => { if (m.listas[i] < 0) delete sim[k]; else if (sim[k]) sim[k].length = m.listas[i]; });
  if (m.choques === undefined) delete sim.choques; else sim.choques = m.choques.slice();
  sim.pertoDaBoca?.clear();
  Object.assign(enviados, m.enviados);
}

// Um corte interativo vale na fronteira já mostrada. Se a previsão
// atravessou essa fronteira, refaz o caminho determinístico até ela.
function voltarAoPasso(alvo) {
  const marco = marcos.findLast((q) => q.passos <= alvo);
  if (marco) {
    restaurarMarco(marco);
    while (sim.passos < alvo) passo(sim);
    return;
  }
  const rapier = sim.RAPIER;
  liberar(sim);
  sim = criarSimulacao(rapier, pista, pedido.opcoes);
  let i = 0;
  for (let n = 0; n <= alvo; n++) {
    while (acoes[i]?.passo === n) aplicarAcao(acoes[i++]);
    if (n < alvo) passo(sim);
  }
}

self.onmessage = async ({ data: m }) => {
  try {
    if (m.acao === "preparar") {
      if (!pedido) {
        pista = m.pista;
        prepararPista(pista);
      }
      return;
    }
    if (m.acao === "criar") {
      pedido = m;
      postMessage({ acao: "iniciou", rodada: m.rodada });
      if (m.pista) pista = m.pista;
      rapierPronto ??= import("./rapier2d-compat-0.14.0.es.js").then(async ({ default: rapier }) => {
        await rapier.init();
        return rapier;
      });
      const rapier = await rapierPronto;
      if (pedido !== m) return;
      if (sim) liberar(sim);
      for (const lista of Object.keys(enviados)) enviados[lista] = 0;
      revisao = 0; ateAlvo = 0; acoes = []; marcos = []; marcoPendente = false; temRecuo = false;
      const { checkpoint, quantas } = m.opcoes;
      if (checkpoint) m.opcoes.lugares = lugaresNoCheckpoint(pista, checkpoint, quantas, prepararPista(pista));
      sim = criarSimulacaoDoTeste(rapier, pista, m.opcoes);
      retrato("pronto", m.enviarGrade);
      return;
    }
    if (!pedido || m.rodada !== pedido.rodada) return;
    if (m.acao === "liberar") {
      pedido = null; ateAlvo = 0; marcos = []; marcoPendente = false;
      if (sim) liberar(sim);
      sim = null;
      if (m.sair) limparMundoVazioDoTeste();
    } else if (m.acao === "produzir" && sim && m.revisao === revisao) {
      ateAlvo = Math.max(ateAlvo, m.ate);
      agendarPasso();
    } else if ((m.acao === "largar" || m.acao === "corte") && sim) {
      ateAlvo = 0;
      const cortou = m.acao === "corte";
      if (!cortou) pedido.marcos = Boolean(m.marcos);
      const recuou = sim.passos > m.passo;
      if (recuou) { temRecuo = true; voltarAoPasso(m.passo); }
      revisao = m.revisao;
      acoes.push({ acao: m.acao, ids: m.ids, passo: m.passo });
      aplicarAcao(m);
      Object.assign(enviados, m.enviados);
      marcos = [];
      marcoPendente = temRecuo || (!cortou && Boolean(pedido.marcos));
      retrato("acao", m.enviarGrade || cortou || recuou, cortou || recuou);
      agendarPasso();
    } else if (m.acao === "assinatura" && sim) {
      postMessage({ acao: "assinatura", rodada: pedido.rodada, passos: sim.passos, assinatura: assinatura(sim) });
    }
  } catch (erro) {
    postMessage({ acao: "falhou", rodada: m.rodada, mensagem: String(erro) });
  }
};
