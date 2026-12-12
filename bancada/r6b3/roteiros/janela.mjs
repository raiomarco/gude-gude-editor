export async function miniaturas(operacao) {
  const { B } = window.f46;
  const D = await import("./desenho.js");
  const agora = window.f42RelogioReal;
  const def = structuredClone(B.PISTAS_OFICIAIS.cima4);
  const portal = B.blocoNovo("portal", 10001, 400, 0, 0);
  portal.params.corredor = 160;
  const comeco = B.blocoNovo("comeco_reto", 10002, 0, 0, 0);
  const portalS = { ...def, blocos: [comeco, portal, ...def.blocos.filter(b => !B.ehComeco(b.tipo))] };
  const canvas = document.createElement("canvas");
  canvas.width = 480 * devicePixelRatio;
  canvas.height = 260 * devicePixelRatio;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const montar = definicao => B.montarPista(structuredClone(definicao), { quantas: 300 }).pista;
  const montada = montar(def);
  const pintar = (pista, chave) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    D.desenharPistaPequena(ctx, pista, canvas.width, canvas.height, 10 * devicePixelRatio, chave);
  };
  const cartao = pista => {
    const c = window.f42Ed.cartaoDaPista(pista, false);
    c.style.cssText = "width:480px;display:block";
    document.body.append(c);
    return c;
  };
  async function fotoCartao(definicao) {
    const c = cartao(definicao);
    await window.f42Passo();
    const tela = c.querySelector("canvas");
    if (!tela.width || !tela.height) throw Error("Cartão vazio");
    const hash = await window.r5Hash(tela);
    c.remove();
    return hash;
  }
  if (operacao === "prova") {
    const provas = [];
    for (const jogo of ["2.9", "2.95", "2.9", "2.95"]) {
      const definicao = { ...portalS, jogo };
      const p = montar(definicao);
      if (p.paredes.length < 1000 || p.portais.length !== 1) throw Error("Pista abaixo do limiar do cache");
      const { centro } = p.portais[0], { entrada } = p.blocos.find(b => b.id === portal.id);
      const comprimento = Math.hypot(centro[0] - entrada.p[0], centro[1] - entrada.p[1]);
      if (jogo === "2.95" ? comprimento <= 600 : comprimento >= 200) throw Error("A versão não mudou o portal: " + comprimento);
      // O mesmo identificador externo em ambos os braços testa a chave interna.
      pintar(p, "mesma-lista");
      provas.push({ jogo, comprimento, miniatura: await window.r5Hash(canvas), cartao: await fotoCartao(definicao) });
    }
    for (const chave of ["miniatura", "cartao"]) {
      if (provas[0][chave] === provas[1][chave] || provas[0][chave] !== provas[2][chave] ||
          provas[1][chave] !== provas[3][chave]) throw Error("A geometria do portal vazou pela chave " + chave);
    }
    return provas;
  }
  const tomadas = [];
  for (let i = 0; i <= 8; i++) {
    const inicio = agora();
    let ms;
    if (operacao === "miniatura") {
      pintar(montada, "maratona");
      window.r5Pixels(canvas);
      ms = agora() - inicio;
    } else if (operacao === "abertura") {
      const desenho = D.criarDesenho(montada, { tema: montada.tema });
      ms = agora() - inicio;
      D.liberarDesenho(desenho);
    } else {
      const c = cartao(def);
      await window.f42Passo();
      window.r5Pixels(c.querySelector("canvas"));
      ms = agora() - inicio;
      c.remove();
    }
    tomadas.push({ i, ms });
  }
  return tomadas;
}

export async function maratona({ perfil, worker }) {
  const $ = id => document.getElementById(id);
  const { B, aoTestar } = window.f46, teste = window.testeDoEditor;
  const dormir = ms => new Promise(ok => setTimeout(ok, ms));
  const esperar = async pronto => {
    const limite = Date.now() + 90000;
    while (!pronto()) {
      if (teste.erro || Date.now() > limite) throw Error($("teste-situacao").textContent || "Tempo excedido");
      await dormir(5);
    }
  };
  Math.random = () => (123456789 - 100000000 + .25) / 4194967295;
  $("editor").hidden = true;
  $("teste-quantas").value = 1000;
  const erro = aoTestar(structuredClone(B.PISTAS_OFICIAIS.cima4), () => {});
  if (erro) throw Error(erro);
  document.querySelector('[data-modo="simples"]').click();
  await esperar(() => teste.sim && !$("teste-largar").disabled);
  if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== 1000 || document.visibilityState !== "visible") {
    throw Error("Motor, população ou janela fora do perfil");
  }
  teste.aceitouLento = true;
  $("teste-largar").click();
  await esperar(() => teste.sim.largou);
  await dormir(1500);
  const quadros = [];
  window.f46.quadro = (tempo, sim) => quadros.push([tempo, sim.passos]);
  await dormir(4500);
  window.f46.quadro = null;
  const duracao = quadros.at(-1)?.[0] - quadros[0]?.[0];
  const passos = quadros.at(-1)?.[1] - quadros[0]?.[1];
  if (!(duracao > 3500 && passos > 20) || teste.erro) throw Error("Maratona sem amostras suficientes");
  $("teste-voltar").click();
  return { perfil, worker, duracao, passos, quadros: quadros.length, fps: 1000 * (quadros.length - 1) / duracao,
    passosPorSegundo: 1000 * passos / duracao };
}

export async function provarV295({ caso, dpr, worker }) {
  const { B, F } = window.f46;
  const D = await import("./desenho.js");
  const arquivo = caso === "portal-s" ? "portal-e-encontro" : "bumper-e-caixa";
  const def = await fetch("r5-" + arquivo + ".json").then(r => r.json());
  def.jogo = "2.95";
  if (caso === "portal-s") {
    def.blocos = def.blocos.filter(b => b.id !== 2 && b.id !== 7);
    const portal = def.blocos.find(b => b.id === 3);
    portal.x = 400;
    portal.params.corredor = 160;
  } else {
    def.blocos = def.blocos.filter(b => b.tipo !== "caixa" && (caso === "bumper-espelho" || b.tipo !== "bumper"));
  }
  const p = B.montarPista(def).pista;
  let x, y, lugares, velocidade, indice;
  if (caso === "portal-s") {
    const portal = p.portais[0], [dx, dy] = portal.dir;
    [x, y] = portal.centro;
    const { entrada } = p.blocos.find(b => b.id === portal.bloco);
    if (Math.hypot(x - entrada.p[0], y - entrada.p[1]) !== 710 || portal.W !== 160) throw Error("A pista não tem o S de 710 px");
    lugares = [[x - 30 * dx, y - 30 * dy]];
    velocidade = { x: 12 * dx, y: 12 * dy };
  } else if (caso === "bumper-espelho") {
    const [u] = p.bumpers;
    [x, y] = u.centro;
    lugares = [[x - u.raio - F.RAIO - 3, y + 5]];
    velocidade = { x: 12, y: 0 };
  } else {
    indice = p.paredes.findIndex(([x1, y1, x2, y2], i) =>
      p.blocoDaParede[i] === 2 && Math.hypot(x2 - x1, y2 - y1) >= 900);
    if (indice < 0) throw Error("A pista não tem uma parede longa");
    [x, y] = [1650, 0];
    lugares = [[x, y]];
  }
  const opcoes = { lugares, quantas: 1, semente: 123456789, r6Velocidade: velocidade, r6Parede: indice };
  let sim, motor;
  if (worker) {
    const { abrirMotorDoTeste } = await import("./teste-no-worker.js");
    motor = abrirMotorDoTeste(p, opcoes, () => { throw Error("O Worker da sonda falhou"); });
    await motor.pronto;
    sim = motor.sim;
    if (!await motor.largar()) throw Error("O Worker da sonda não largou");
  } else {
    const { default: R } = await import("./rapier2d-compat-0.14.0.es.js");
    await R.init();
    sim = F.criarSimulacao(R, p, opcoes);
    F.largar(sim);
    if (velocidade) sim.bolinhas[0].corpo.setLinvel(velocidade, true);
  }
  const tela = document.body.appendChild(document.createElement("canvas"));
  tela.width = 900 * dpr;
  tela.height = 570 * dpr;
  const ctx = tela.getContext("2d"), desenho = D.criarDesenho(p, { tema: p.tema });
  desenho.limparSuperficie = worker;
  const quadros = [];
  let viuPortal = false, refletiu = false;
  try {
    for (let passo = 0; passo < 12; passo++) {
      if (passo === 4 && indice !== undefined) {
        if (worker) {
          window.f46.recuos = 0;
          motor.adiantar();
          await motor.derrubarBlocos(new Set([2]));
          if (window.f46.recuos !== 1) throw Error("O corte não voltou ao marco da parede segmentada");
        } else F.derrubarBlocos(sim, new Set([2]));
      }
      const b = sim.bolinhas[0];
      const velocidadeX = worker ? sim.velocidadeNaSonda : b.corpo?.linvel().x;
      if (caso === "bumper-espelho" && velocidadeX < -12) refletiu = true;
      if (b.voo?.portal) {
        if (b.voo.azul !== p.portais[0] || b.voo.portal !== p.saidasDePortal[0]) throw Error("O retrato não religou os portais da pista");
        viuPortal = true;
      }
      let partes;
      if (indice !== undefined) {
        const peca = sim.pecas?.[indice];
        partes = worker ? sim.partesNaSonda : peca.partes.map(q => q.colisor.isEnabled());
        if (partes.length !== 3 || !partes.every(q => q === (passo < 4))) throw Error("Estado de uma parte da parede mudou");
        desenho.queda = { caidos: sim.blocosCaidos ?? new Set(), hora: new Map([[2, 4 * F.PASSO]]), agora: passo * F.PASSO, tremendo: [] };
      }
      const camera = { x: b.voo?.portal ? b.x : x, y: b.voo?.portal ? b.y : y, zoom: .65 };
      D.desenharQuadro(desenho, ctx, camera, tela.width, tela.height, dpr, sim, .375, 1000 + passo * 16.67);
      quadros.push({ caso, passo, camera, partes, velocidadeX, portal: b.voo?.portal?.bloco, azul: b.voo?.azul?.bloco,
        assinatura: worker ? sim.prova : F.assinatura(sim), rgba: await window.r5Hash(tela) });
      if (worker) {
        const aguardar = motor.avancar();
        if (aguardar && !await aguardar) throw Error("O Worker perdeu o passo da sonda");
      } else F.passo(sim);
    }
    if (caso === "portal-s" && !viuPortal) throw Error("A sonda não atravessou o portal");
    if (caso === "bumper-espelho" && !refletiu) throw Error("O bumper não refletiu a bolinha");
    return quadros;
  } finally {
    if (worker) motor.fechar();
    else F.liberar(sim);
    tela.remove();
  }
}
