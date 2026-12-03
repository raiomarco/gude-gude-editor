import * as B from "/alvo/blocos.js";
import * as F from "/alvo/fisica.js";
import * as D from "/alvo/desenho.js";
import R from "/alvo/rapier2d-compat-0.14.0.es.js";
import { agendaDaProva, opcoesDaProva } from "./casos.mjs";

const LARGURA = 800, ALTURA = 500;
const SEMENTE = 123456789;

function quadro(agenda, sim, tela, cam, agora) {
  tela.desenho.queda = agenda.quadro(sim, sim.passos);
  const descritor = Object.getOwnPropertyDescriptor(performance, "now");
  Object.defineProperty(performance, "now", { configurable: true, value: () => agora });
  try {
    D.desenharQuadro(tela.desenho, tela.ctx, cam, LARGURA, ALTURA, 1, sim, 0.375, agora);
  } finally {
    if (descritor) Object.defineProperty(performance, "now", descritor);
    else delete performance.now;
  }
}

async function sha256(dados) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", dados)).toHex();
}

async function captura(tela) {
  return sha256(tela.ctx.getImageData(0, 0, LARGURA, ALTURA).data);
}

function selecionarQuadros(pista, agenda, fase) {
  const primeiro = agenda.cortes[0], ultimo = agenda.cortes.at(-1), tipos = new Set();
  const especiais = new Set(["canhao", "portal", "portal_saida", "funil3d", "roleta", "caixa"]);
  const selecionados = agenda.cortes.filter(corte => {
    const tipo = pista.blocos.find(b => b.id === corte.id).tipo;
    if (tipos.has(tipo) || !especiais.has(tipo)) return false;
    tipos.add(tipo);
    return true;
  });
  const fases = [["tremor", -15], ["fade", 8], ["fim-do-fade", 40]];
  return [...new Set([primeiro, ...selecionados, ultimo])].flatMap(corte =>
    fases.filter(([nome]) => !fase || nome === fase).map(([nome, delta]) => ({
      corte, nome, passo: corte.fim + delta,
    }))).sort((a, b) => a.passo - b.passo);
}

async function esperar(condicao) {
  const limite = performance.now() + 30_000;
  while (!condicao()) {
    if (performance.now() > limite) throw new Error("O Worker não entregou o retrato da queda");
    await new Promise(resolve => setTimeout(resolve, 0));
  }
}

const grade = sim => JSON.stringify([...sim.gradeDosPisos].sort(([a], [b]) => a - b));

async function provarFila(abrirMotor, pista, opcoes, primeira, gradeInicial) {
  const motor = abrirMotor(pista, opcoes);
  const local = F.criarSimulacao(R, pista, opcoes);
  try {
    await motor.pronto;
    if (motor.sim.blocosCaidos?.size || grade(motor.sim) !== gradeInicial) {
      throw new Error("A grade recebida na queda vazou para o reinício do Worker");
    }
    motor.largar();
    motor.avancar(2);
    const ids = new Set([primeira]);
    motor.derrubarBlocos(ids);
    motor.avancar(2);

    F.largar(local);
    F.passo(local);
    F.passo(local);
    F.derrubarBlocos(local, ids);
    F.passo(local);
    F.passo(local);
    await esperar(() => motor.sim.passos === 4 && motor.sim.blocosCaidos?.has(primeira));
    const campos = ["x", "y", "g", "ax", "ay", "ag", "viva"];
    if (grade(local) !== grade(motor.sim) ||
        local.bolinhas.some((b, i) => campos.some(k => b[k] !== motor.sim.bolinhas[i][k]))) {
      throw new Error("A queda entrou no passo errado da fila do Worker");
    }
  } finally {
    motor.fechar();
    F.liberar(local);
  }
}

export async function renderizarCaso(id, definicao, n, noWorker, fase) {
  const analise = B.montarPista(definicao ?? B.PISTAS_OFICIAIS[id], { quantas: 1000 });
  if (!analise.ok) throw new Error(JSON.stringify(analise.erros));
  const { pista } = analise, opcoes = opcoesDaProva(id, pista, F, n, SEMENTE);
  const agenda = agendaDaProva(analise, B, F);
  let sim, motor, abrirMotor;
  await R.init();
  if (noWorker) {
    const { abrirMotorDoTeste } = await import("/alvo/teste-no-worker.js");
    abrirMotor = (p, op) => abrirMotorDoTeste(p, op, () => { throw new Error("O Worker falhou durante a queda"); });
    motor = abrirMotor(pista, opcoes);
    await motor.pronto;
    ({ sim } = motor);
    if (typeof motor.derrubarBlocos !== "function") throw new Error("O motor do Worker não recebe a queda de blocos");
  } else {
    sim = F.criarSimulacao(R, pista, opcoes);
    sim.bolinhas.forEach(b => { b.skin = 1 + b.id % 5; });
  }
  if (sim.bolinhas.length !== n) throw new Error("Faltaram bolinhas");
  const motorDaAgenda = motor ? { derrubarBlocos: (_, ids) => motor.derrubarBlocos(ids) } : F;
  const fotos = selecionarQuadros(pista, agenda, fase), quadros = [];
  const gradeInicial = motor && grade(sim);
  const { x1, x2, y1, y2 } = pista.caixa;
  const toda = { x: (x1 + x2) / 2, y: (y1 + y2) / 2,
    zoom: Math.min(LARGURA / (x2 - x1 + 200), ALTURA / (y2 - y1 + 200)) };
  const alvos = new Map(pista.blocos.map(b => [b.id, b.caminho.at(Math.floor(b.caminho.length / 2))]));
  for (const peca of [...pista.canhoes, ...pista.funis, ...pista.rotores, ...pista.saidasDePortal, ...pista.caixas]) {
    alvos.set(peca.bloco, peca.de ?? peca.centro);
  }
  for (const azul of pista.portais) {
    const [a, b, c, d] = azul.linha;
    alvos.set(azul.bloco, [(a + c) / 2, (b + d) / 2]);
  }
  const primeiraCamera = { x: agenda.cortes[0].foco[0], y: agenda.cortes[0].foco[1], zoom: 0.65 };
  const telas = Object.fromEntries(["toda", "perto"].map(vista => {
    const canvas = document.createElement("canvas");
    canvas.width = LARGURA;
    canvas.height = ALTURA;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    return [vista, { ctx, desenho: D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema }) }];
  }));
  try {
    for (const [vista, tela] of Object.entries(telas)) {
      for (const agora of [1100, 1240, 1241, 1242]) quadro(agenda, sim, tela, vista === "toda" ? toda : primeiraCamera, agora);
    }
    if (motor) motor.largar();
    else F.largar(sim);
    let foto = 0, corte = 0;
    while (foto < fotos.length) {
      const proximo = Math.min(agenda.cortes[corte]?.fim ?? Infinity, fotos[foto].passo);
      if (motor) {
        while (sim.passos < proximo) {
          const ate = Math.min(sim.passos + 4, proximo);
          motor.avancar(ate - sim.passos);
          await esperar(() => sim.passos === ate);
        }
      } else while (sim.passos < proximo) F.passo(sim);
      if (agenda.cortes[corte]?.fim === proximo) {
        const idDoBloco = agenda.cortes[corte++].id;
        agenda.avancar(sim, motorDaAgenda, proximo, true);
        if (motor) await esperar(() => sim.blocosCaidos?.has(idDoBloco));
      }
      while (fotos[foto]?.passo === proximo) {
        const { corte: alvo, nome } = fotos[foto++];
        const [x, y] = alvos.get(alvo.id) ?? alvo.foco;
        const perto = { x, y, zoom: 0.65 };
        const estado = agenda.quadro(sim, proximo);
        if (nome === "tremor" ? !estado.tremendo.some(t => t.id === alvo.id) : !sim.blocosCaidos?.has(alvo.id)) {
          throw new Error(`${nome} ausente no passo ${proximo}, bloco ${alvo.id}`);
        }
        const grades = [...sim.gradeDosPisos].sort(([a], [b]) => a - b);
        const flags = [sim.rotores, sim.caixas, sim.bumpers].map(pecas => pecas.map(p => !!p.caiu));
        const estadoFisico = await sha256(new TextEncoder().encode(JSON.stringify([[...(sim.blocosCaidos ?? [])], grades, flags])));
        for (const [vista, tela] of Object.entries(telas)) {
          try {
            quadro(agenda, sim, tela, vista === "toda" ? toda : perto, 1400 + sim.passos * F.PASSO * 1000);
          } catch (erro) {
            throw new Error(`${id}/${n} ${nome} no passo ${proximo}, bloco ${alvo.id}, câmera ${vista}: ${erro}`, { cause: erro });
          }
          quadros.push({ passo: proximo, bloco: alvo.id, fase: nome, vista, estado: estadoFisico, pixels: await captura(tela) });
        }
      }
    }
    if (motor) {
      motor.fechar();
      await provarFila(abrirMotor, pista, opcoes, agenda.cortes[0].id, gradeInicial);
    }
    return quadros;
  } finally {
    if (motor) motor.fechar();
    else F.liberar(sim);
    for (const { ctx } of Object.values(telas)) ctx.canvas.width = 1;
  }
}
