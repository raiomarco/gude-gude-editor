export function relogio({ custo, instalarRAF }) {
  window.r5Custo = custo;
  window.f42RelogioReal = performance.now.bind(performance);
  HTMLCanvasElement.prototype.setPointerCapture = () => {};
  window.r5Pixels = tela => {
    const copia = new OffscreenCanvas(tela.width, tela.height).getContext("2d", { willReadFrequently: true });
    copia.globalCompositeOperation = "copy";
    copia.drawImage(tela, 0, 0);
    return copia.getImageData(0, 0, tela.width, tela.height).data;
  };
  window.r5Hash = async tela => new Uint8Array(await crypto.subtle.digest("SHA-256", window.r5Pixels(tela))).toHex();
  if (!instalarRAF) return;
  Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
  let tempo = 1000, id = 0, fila = new Map();
  performance.now = () => tempo;
  window.requestAnimationFrame = f => { fila.set(++id, f); return id; };
  window.cancelAnimationFrame = i => fila.delete(i);
  window.f42ReiniciarRelogio = () => { tempo = 1000; fila.clear(); };
  window.f42Passo = async (dt = 1000 / 60) => {
    tempo += dt;
    const atual = fila;
    fila = new Map();
    for (const fn of atual.values()) await fn(tempo);
  };
}

export async function provarAbertura() {
  const { B, aoTestar } = window.f46;
  const teste = window.testeDoEditor;
  const tela = document.getElementById("teste-tela");
  document.getElementById("editor").hidden = true;
  document.getElementById("teste-quantas").value = 1000;
  const erro = aoTestar(B.PISTAS_OFICIAIS.cima4, () => {});
  if (erro) throw Error(erro);
  const quadros = [];
  for (let i = 0; i < 3; i++) {
    await window.f42Passo(1000 / 60);
    if (teste.sim) throw Error("O mundo chegou antes do quadro de carregamento");
    quadros.push({ nome: "carregamento/" + i, rgba: await window.r5Hash(tela) });
  }
  return quadros;
}

export async function provarParNoEditor() {
  const def = await fetch("r5-porta.json").then(r => r.json());
  const ed = window.f42Ed, editor = window.editorDeCima;
  const tela = document.getElementById("ed-tela");
  const quadros = [];
  const tirar = async nome => {
    await window.f42Passo();
    quadros.push({ nome, marcados: [...editor.marcados], camera: { ...editor.cam }, rgba: await window.r5Hash(tela) });
  };
  function clicar(x, y) {
    const r = tela.getBoundingClientRect();
    for (const [tipo, buttons] of [["pointerdown", 1], ["pointerup", 0]]) {
      tela.dispatchEvent(new PointerEvent(tipo, { pointerId: 1, pointerType: "mouse", button: 0, buttons,
        bubbles: true, clientX: r.left + x, clientY: r.top + y }));
    }
  }
  ed.abrirDefinicao(def);
  for (let i = 0; i < 4; i++) await window.f42Passo();
  Object.assign(editor.cam, { x: 1780, y: 0, zoom: 0.7 });
  await tirar("par sem seleção");
  const { botoes: [botao], portas: [porta] } = editor.analise.pista;
  clicar(...ed.paraTela(...botao.centro));
  if (!editor.marcados.has(botao.bloco)) throw Error("Não selecionou o botão sobre a pista");
  await tirar("botão selecionado");
  const numero = ed.numerosNaTela().find(k => k.ambar && !k.noRosa);
  if (!numero) throw Error("Sem número do botão selecionado");
  clicar(numero.x + numero.L / 2, numero.y + numero.L / 2);
  await tirar("atalho até a porta");
  if (!editor.marcados.has(porta.bloco)) throw Error("Atalho não selecionou a porta do par");
  return quadros;
}

export async function medirFluxo(gesto) {
  const $ = id => document.getElementById(id);
  const def = await fetch("r5-porta.json").then(r => r.json());
  const teste = window.testeDoEditor;
  $("teste-quantas").value = 30;
  if (gesto === "montagens") window.f42Ed.abrirDefinicao(def);
  window.r5Montagens = 0;
  let sim = teste.sim, criacoes = 0;
  Object.defineProperty(teste, "sim", {
    get: () => sim,
    set(valor) { sim = valor; if (valor) criacoes++; },
  });
  const tempo = window.f42RelogioReal;
  const inicio = tempo();
  if (gesto === "montagens") $("ed-testar").click();
  else {
    window.f46.aoTestar(def, () => {});
    $("teste-recomecar").click();
  }
  const limite = Date.now() + 30000;
  while ((!teste.sim || $("teste-largar").disabled) && Date.now() < limite) {
    await new Promise(resolve => setTimeout(resolve, 4));
  }
  if (!teste.sim || teste.erro) throw Error($("teste-situacao").textContent || "O Testar não abriu");
  const ms = tempo() - inicio;
  if (gesto === "corrida-de-carga") await new Promise(resolve => setTimeout(resolve, 120));
  $("teste-voltar").click();
  return { ms, montagens: window.r5Montagens, criacoes };
}

export async function medirDesenho() {
  const { B, F } = window.f46;
  const D = await import("./desenho.js");
  const { default: R } = await import("./rapier2d-compat-0.14.0.es.js");
  await R.init();
  const def = B.PISTAS_OFICIAIS.cima4;
  const { pista } = B.montarPista(def);
  const sim = F.criarSimulacao(R, pista, { quantas: 200, semente: 123456789 });
  const tela = document.createElement("canvas"), miniatura = document.createElement("canvas");
  tela.width = 960; tela.height = 640;
  miniatura.width = 240; miniatura.height = 130;
  document.body.append(tela, miniatura);
  const g = tela.getContext("2d"), mini = miniatura.getContext("2d");
  const tempo = window.f42RelogioReal;
  const preparar = [], zoom = [], miniaturas = [];
  let d;
  for (let i = 0; i < 5; i++) {
    const antes = tempo();
    d = D.criarDesenho(pista, { tema: pista.tema });
    preparar.push(tempo() - antes);
  }
  const { x1, x2, y1, y2 } = pista.caixa;
  const cam = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: 0.85 };
  for (let i = 0; i < 12; i++) {
    cam.zoom = i % 2 ? 0.85 : 1.025;
    const antes = tempo();
    D.desenharQuadro(d, g, cam, tela.width, tela.height, 1, sim, 0.375, 1000 + i * 16.6667);
    window.r5Pixels(tela);
    if (i >= 4) zoom.push(tempo() - antes);
  }
  for (let i = 0; i < 7; i++) {
    const antes = tempo();
    mini.clearRect(0, 0, 240, 130);
    D.desenharPistaPequena(mini, pista, 240, 130, 10, def);
    window.r5Pixels(miniatura);
    if (i >= 2) miniaturas.push(tempo() - antes);
  }
  F.liberar(sim);
  return { preparar, zoom, miniaturas };
}

export async function provarPorta({ modo, worker, intervalo }) {
  const { F } = window.f46;
  const $ = id => document.getElementById(id);
  const definicao = await fetch("r5-porta.json").then(r => r.json());
  const teste = window.testeDoEditor, tela = $("teste-tela");
  const quadros = [];
  const esperar = async condicao => {
    const limite = Date.now() + 30000;
    while (!condicao()) {
      if (teste.erro || Date.now() > limite) throw Error($("teste-situacao").textContent || "O Testar não respondeu");
      await new Promise(ok => setTimeout(ok, 4));
    }
  };
  const abrir = async anterior => {
    await esperar(() => teste.sim && teste.sim !== anterior && !$("teste-largar").disabled);
    if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== 30) throw Error("Motor ou quantidade incorreta");
    document.querySelector('[data-modo="' + modo + '"]').click();
    $("teste-aviso-fechar").click();
    teste.pausado = true;
    Object.assign(teste.cam, { x: 1780, y: 0, zoom: 0.9 });
  };
  const tirar = async nome => {
    teste.acumulado = F.PASSO * 0.375;
    await window.f42Passo();
    const sim = teste.sim;
    const portas = sim.portas.map(p => [p.inicio, p.parou, p.deslize, p.anterior, !!p.caiu]);
    const fisica = worker ? sim.portasNaFisica : sim.portas.map(p => [p.corpo.translation().x, p.corpo.translation().y, p.corpo.isEnabled()]);
    const botoes = sim.botoes.map(b => [b.apertado, !!b.caiu]);
    const poses = sim.bolinhas.map(b => [b.x, b.y, b.g, b.ax, b.ay, b.ag, b.viva, b.chegou]);
    quadros.push({ nome, passo: sim.passos, rgba: await window.r5Hash(tela), portas, botoes, fisica, poses,
      assinatura: worker ? sim.prova : F.assinatura(sim) });
    if (intervalo) await new Promise(ok => setTimeout(ok, intervalo));
  };
  const avancar = async ate => {
    const { sim, motor } = teste;
    while (!ate()) {
      if (sim.passos >= 1000) throw Error("Estado da porta não foi exercitado");
      if (worker) {
        motor.adiantar();
        const pendente = motor.avancar();
        if (pendente && !await pendente) throw Error("O Worker parou durante a prova");
      } else {
        F.passo(sim);
      }
    }
  };

  $("teste-quantas").value = 30;
  window.f42Ed.abrirDefinicao(definicao);
  $("ed-testar").click();
  await abrir();
  await tirar("fechada");
  $("teste-largar").click();
  await esperar(() => teste.sim.largou);
  await avancar(() => teste.sim.botoes[0].apertado !== null);
  await tirar("acionada");
  await avancar(() => Math.abs(teste.sim.portas[0].deslize) >= 60);
  await tirar("abrindo/zoom perto");
  teste.cam.zoom = 0.52;
  teste.cam.x += 70;
  await avancar(() => teste.sim.portas[0].parou !== undefined);
  await tirar("aberta/zoom longe");
  const ids = new Set([4, 5]);
  if (worker) await teste.motor.derrubarBlocos(ids);
  else F.derrubarBlocos(teste.sim, ids);
  if (!teste.sim.portas[0].caiu || !teste.sim.botoes[0].caiu) throw Error("Corte não atingiu as peças");
  await tirar("caída");
  const anterior = teste.sim;
  $("teste-recomecar").click();
  await abrir(anterior);
  if (teste.sim.botoes[0].apertado !== null || teste.sim.portas[0].deslize !== 0) throw Error("Recomeçar reaproveitou a porta em movimento");
  await tirar("recomeçou");
  if (modo === "simples") {
    teste.cam.zoom = 0.24;
    for (let i = 0; i < 12; i++) await window.f42Passo();
    await tirar("camada pronta");
    $("teste-voltar").click();
    $("ed-testar").click();
    await abrir();
    teste.cam.zoom = 0.24;
    await tirar("reabriu com a mesma pista");
    for (let i = 0; i < 12; i++) await window.f42Passo();
    await tirar("camada pronta de novo");
  }
  $("teste-voltar").click();
  if (teste.sim || !$("teste-externo").hidden || $("editor").hidden) throw Error("O Testar não voltou ao editor");
  return quadros;
}

export async function motorDaFita(worker, pista, quantas, F) {
  const opcoes = { quantas, semente: 123456789 };
  if (worker) {
    const { abrirMotorDoTeste } = await import("./teste-no-worker.js");
    let falhou = false;
    const motor = abrirMotorDoTeste(pista, opcoes, () => { falhou = true; });
    await motor.pronto;
    for (const b of motor.sim.bolinhas) b.skin = 1 + (b.id % 5);
    return {
      sim: motor.sim,
      largar: () => motor.largar(),
      passo: async () => {
        const espera = motor.avancar();
        if ((espera && !await espera) || falhou) throw Error("O Worker da fita interrompeu um passo");
      },
      assinatura: () => motor.sim.prova,
      liberar: () => motor.fechar(),
    };
  }
  const { default: R } = await import("./rapier2d-compat-0.14.0.es.js");
  await R.init();
  const sim = F.criarSimulacao(R, pista, opcoes);
  for (const b of sim.bolinhas) b.skin = 1 + (b.id % 5);
  return { sim, largar: () => F.largar(sim), passo: () => F.passo(sim),
    assinatura: () => F.assinatura(sim), liberar: () => F.liberar(sim) };
}

export async function provarEvento({ pista: id, worker, dpr, intervalo }) {
  const { motorDaFita } = await import("./pagina.mjs");
  const { B, F } = window.f46;
  const D = await import("./desenho.js");
  const def = await fetch("r5-" + id + ".json").then(r => r.json());
  const { pista } = B.montarPista(def);
  const motor = await motorDaFita(worker, pista, 200, F), { sim } = motor;
  await motor.largar();
  const ocorreu = id === "portal-e-encontro" ? b => b.voo?.portal : b => b.tubo;
  let bolinha;
  for (let i = 0; i < 3600 && !bolinha; i++) {
    await motor.passo();
    bolinha = sim.bolinhas.find(ocorreu);
  }
  if (!bolinha) throw Error("A peça não foi exercitada em " + id);
  const tela = document.createElement("canvas");
  tela.width = 900 * dpr; tela.height = 570 * dpr;
  document.body.append(tela);
  const g = tela.getContext("2d"), desenho = D.criarDesenho(pista, { tema: pista.tema });
  const cam = { x: bolinha.x, y: bolinha.y, zoom: 0.72 };
  const quadros = [];
  for (let i = 0; i < 8; i++) {
    const fracao = 0.375;
    D.desenharQuadro(desenho, g, cam, tela.width, tela.height, dpr, sim, fracao, 1000 + i * 16.6667);
    quadros.push({ nome: id + "/" + i, passo: sim.passos, camera: { ...cam }, rgba: await window.r5Hash(tela), assinatura: motor.assinatura() });
    if (intervalo) await new Promise(ok => setTimeout(ok, intervalo));
    await motor.passo();
    cam.x = bolinha.x;
    cam.y = bolinha.y;
  }
  motor.liberar();
  return quadros;
}

export async function provarDesenho({ worker, dpr, intervalo }) {
  const { motorDaFita } = await import("./pagina.mjs");
  const { B, F } = window.f46;
  const D = await import("./desenho.js"), A = await import("./arte.js");
  const quadros = [];
  for (const definicao of [await fetch("r5-porta.json").then(r => r.json()), B.PISTAS_OFICIAIS.cima4]) {
    const { pista } = B.montarPista(definicao);
    const motor = await motorDaFita(worker, pista, 30, F), { sim } = motor;
    const tela = document.createElement("canvas");
    tela.width = 900 * dpr;
    tela.height = 570 * dpr;
    document.body.append(tela);
    const g = tela.getContext("2d");
    const { x1, x2, y1, y2 } = pista.caixa;
    const cam = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: 0.5 };
    const surpresa = document.createElement("canvas");
    surpresa.width = surpresa.height = 64;
    const tinta = surpresa.getContext("2d");
    tinta.fillStyle = "#394666";
    tinta.fillRect(0, 0, 64, 64);
    tinta.fillStyle = "#78a48c";
    tinta.fillRect(0, 0, 32, 32);
    // A base do Felps não inclui arquivos de arte. Decodifica um PNG local
    // com transparência para exercitar a mesma entrada de imagem do tema.
    tinta.clearRect(40, 10, 16, 30);
    const png = new Image();
    png.src = surpresa.toDataURL("image/png");
    await png.decode();
    const desenho = D.criarDesenho(pista, { tema: pista.tema });
    await motor.largar();
    for (let i = 0; i < 13; i++) {
      if (i === 4) {
        for (const nome of ["chao", "piso", "parede", "parede_lado", "lateral", "pino", "rotor", "turbo", "pouso", "canhao"]) A.usarPrevia(pista.tema, nome, A.telaDaImagem(png, nome));
      }
      if (i === 8) A.verTradicional(true);
      if (i === 10) { A.limparPrevias(); A.verTradicional(false); }
      cam.zoom = [0.83, 1.025, 0.28, 0.22, 0.5][i % 5];
      cam.x += 2;
      await motor.passo();
      await window.f42Passo();
      D.desenharQuadro(desenho, g, cam, tela.width, tela.height, dpr, sim, 0.375, performance.now());
      quadros.push({ nome: pista.nome + "/3d/" + i, camera: { ...cam }, rgba: await window.r5Hash(tela) });
      if (intervalo) await new Promise(ok => setTimeout(ok, intervalo));
    }
    tela.width = 240 * dpr;
    tela.height = 130 * dpr;
    for (const tema of ["classico", "vulcanico", "neon"]) {
      for (let i = 0; i < 3; i++) {
        g.clearRect(0, 0, tela.width, tela.height);
        D.desenharPistaPequena(g, { ...pista, tema }, tela.width, tela.height, 10 * dpr, definicao);
        quadros.push({ nome: pista.nome + "/miniatura/" + tema + "/" + i, rgba: await window.r5Hash(tela) });
      }
    }
    motor.liberar();
    tela.remove();
  }
  return quadros;
}

export async function medirPreparo() {
  const { B } = window.f46;
  const teste = window.testeDoEditor;
  const $ = id => document.getElementById(id);
  const { preparar } = await import("./r5-editor.mjs");
  window.f42Ed.abrirDefinicao(preparar(200, B));
  const analise = window.editorDeCima.analise;
  if (!B.podeTestar(analise)) throw Error(analise.erros.map(e => e.texto).join(" "));
  $("teste-quantas").value = 200;
  await new Promise(ok => setTimeout(ok, 1100));
  const inicio = performance.now();
  $("ed-testar").click();
  while (!teste.sim || $("teste-largar").disabled) {
    if (teste.erro || performance.now() - inicio > 45000) throw Error("O Testar não ficou pronto");
    await new Promise(ok => setTimeout(ok, 4));
  }
  return { ms: performance.now() - inicio };
}
