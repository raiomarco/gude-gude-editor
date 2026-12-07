// A página escolhe o passo visível. O Worker guarda o mundo real e pode
// calcular passos futuros entre quadros.
import { assinatura, criarSimulacao, derrubarBlocos, DURACAO_DO_QUIQUE, largar, liberar, passo } from "./fisica.js";

let sim, pista, rapierPronto, pedido, revisao, acoes;
const enviados = { chegaram: 0, sairam: 0, quedas: 0, mortes: 0, saltos: 0, toquesNoPino: 0 };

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
    ...(pedido.intervaloAssinatura && (acao === "pronto" || acao === "passo") && passos % pedido.intervaloAssinatura === 0
      ? { assinaturaDemo: [passos, assinatura(sim)] } : {}),
    ...(enviarGrade && { gradeDosPisos: sim.gradeDosPisos }),
  }, [numeros.buffer]);
}

function aplicarAcao(acao) {
  if (acao.acao === "largar") largar(sim);
  else derrubarBlocos(sim, new Set(acao.ids));
}

// Um corte interativo vale na fronteira já mostrada. Se a previsão
// atravessou essa fronteira, refaz o caminho determinístico até ela.
function voltarAoPasso(alvo) {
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
    if (m.acao === "criar") {
      pedido = m;
      if (m.pista) pista = m.pista;
      rapierPronto ??= import("./rapier2d-compat-0.14.0.es.js").then(async ({ default: rapier }) => {
        await rapier.init();
        return rapier;
      });
      const rapier = await rapierPronto;
      if (pedido !== m) return;
      if (sim) liberar(sim);
      for (const lista of Object.keys(enviados)) enviados[lista] = 0;
      revisao = 0;
      acoes = [];
      sim = criarSimulacao(rapier, pista, m.opcoes);
      retrato("pronto", m.enviarGrade);
      return;
    }
    if (!pedido || m.rodada !== pedido.rodada) return;
    if (m.acao === "liberar") {
      pedido = null;
      if (sim) liberar(sim);
      sim = null;
    } else if (m.acao === "produzir" && sim && m.revisao === revisao) {
      while (sim.passos < m.ate) {
        passo(sim);
        retrato("passo");
      }
    } else if ((m.acao === "largar" || m.acao === "corte") && sim) {
      const cortou = m.acao === "corte";
      const recuou = sim.passos > m.passo;
      if (recuou) voltarAoPasso(m.passo);
      revisao = m.revisao;
      acoes.push({ acao: m.acao, ids: m.ids, passo: m.passo });
      aplicarAcao(m);
      Object.assign(enviados, m.enviados);
      retrato("acao", m.enviarGrade || cortou || recuou, cortou || recuou);
    } else if (m.acao === "assinatura" && sim) {
      postMessage({ acao: "assinatura", rodada: pedido.rodada, passos: sim.passos, assinatura: assinatura(sim) });
    }
  } catch (erro) {
    postMessage({ acao: "falhou", rodada: m.rodada, mensagem: String(erro) });
  }
};
