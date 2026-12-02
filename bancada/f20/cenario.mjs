// 02/12 — Começa adiante como na F8/F10, para medir o começo sem uma rajada
// de mortes. O relógio de laboratório é disparado depois de 300 passos.
export async function corrida(importar, { tipo, id, n, modo, perfil = false, verificar = false, passos = 3600, gatilho = "forcado" }) {
  const F = await importar("fisica.js"), B = await importar("blocos.js");
  const parede = tipo === "parede";
  const P = await importar(parede ? "parede.js" : "mapa-caindo.js");
  const L = await importar(parede ? "bancada/parede/lugares.mjs" : "bancada/lugares-na-frente.mjs");
  const R = (await importar("rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const analise = B.montarPista(B.PISTAS_OFICIAIS[id], { quantas: 1000 });
  if (!analise.ok) throw Error(JSON.stringify(analise.erros.slice(0, 3)));
  const pista = analise.pista;
  const lugares = L.lugaresNaFrente(pista, n);
  if (gatilho === "ganhador") {
    const { entrada } = pista.blocos.find((b) => B.BLOCOS[b.tipo].final);
    const [x, y] = entrada.p;
    const [perto] = F.lugaresNoCheckpoint(pista, [x - 100 * Math.cos(entrada.t), y - 100 * Math.sin(entrada.t)], 1);
    lugares[0] = perto;
  }
  let marcas, celulas = [0, 0], rastro;
  if (perfil) {
    globalThis.f20Marcar = (fase) => { marcas[fase] = performance.now(); };
    globalThis.f20Celula = (ms) => { celulas[0]++; celulas[1] += ms; };
    globalThis.f20Rastro = (fase, ms) => { rastro[fase] = ms; };
  }
  const tPreparo = verificar ? 0 : performance.now();
  const imediato = gatilho === "largada";
  const sim = F.criarSimulacao(R, pista, { quantas: n, lugares, semente: 123456789,
    ...(parede ? { parede: { estrategia: "baldes", rastro: "ladrilhos", timerNaLargada: imediato } }
      : { mapaCaindo: { versao: "otimizada", imediato } }) });
  const preparo = verificar ? undefined : performance.now() - tPreparo;
  let preparoRastro;
  if (sim.bolinhas.length !== n) throw Error("Largada incompleta");
  const efeito = sim[parede ? "parede" : "mapaCaindo"];
  let desenhar;
  if (modo) {
    const D = await importar("desenho.js"), { desenharSimples } = await importar("externo.js");
    if (parede) {
      const { prepararRastro } = await importar("rastro.js");
      const inicio = performance.now();
      prepararRastro?.(efeito, pista);
      preparoRastro = performance.now() - inicio;
    }
    const w = 1280, h = 720, canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    document.body.replaceChildren(canvas);
    const ctx = canvas.getContext("2d");
    const { x1, x2, y1, y2 } = pista.caixa;
    const cam = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: Math.min(w / (x2 - x1 + 200), h / (y2 - y1 + 200)) };
    if (modo.endsWith("/segue")) Object.assign(cam, { x: pista.caminho[0][0], y: pista.caminho[0][1], zoom: 0.55 });
    const desenho = modo.startsWith("3d") && D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema });
    sim.bolinhas.forEach((b) => { b.skin = 1 + b.id % 5; });
    desenhar = (agora) => {
      if (desenho) {
        D.desenharQuadro(desenho, ctx, cam, w, h, 1, sim, 0.5, agora, parede && sim.parede?.visivel &&
          ((g) => D.desenharParedeDaMorte(g, sim, cam, w / cam.zoom, h / cam.zoom, 0.5)));
      } else if (parede) desenharSimples(sim, 0.5, 1, agora, cam, ctx);
      else desenharSimples(sim, 0.5, 1, agora, ctx, cam, w, h);
    };
    for (let k = 0; k < 12; k++) desenhar(await new Promise(requestAnimationFrame));
  }
  F.largar(sim);

  const fisica = [], desenho = [], assinaturas = [], partes = [], aquecimento = [];
  let k0 = gatilho === "forcado" ? 301 : imediato ? 1 : null, primeiroCorte = null, ganhador = null;
  // Na vitória, a parede nasce no passo zero do relógio. O passo 3600
  // do relógio também entra na conferência do trajeto inteiro.
  const total = passos + (parede && gatilho === "ganhador" ? 1 : 0);
  for (let k = 1; k0 === null || k < k0 + total; k++) {
    if (k > 960 && k0 === null) throw Error("Sem ganhador para disparar o relógio");
    if (k === 301 && gatilho === "forcado") {
      if (parede) { sim.parede = efeito; efeito.timerNaLargada = true; sim.passoDaLargada = sim.passos; }
      else F.iniciarMapaCaindo(sim);
    }
    if (perfil) { marcas = {}; celulas = [0, 0]; rastro = {}; }
    const t = verificar ? 0 : performance.now();
    F.passo(sim);
    const ms = verificar ? 0 : performance.now() - t;
    if (sim.chegaram.length) ganhador ??= k;
    if (gatilho === "forcado" && k < k0 && (parede ? efeito.visivel : efeito.inicio !== null)) {
      throw Error("O primeiro ganhador disparou antes do passo escolhido para o A/B");
    }
    if (k0 === null && (parede ? efeito.visivel : efeito.inicio !== null)) k0 = k;
    const desde = k0 === null ? -1 : k - k0;
    if (!parede && efeito.apagados) primeiroCorte ??= desde + 1;
    if (verificar) assinaturas.push([
      F.assinatura(sim), sim.mortes?.length ?? 0, sim.quedas.length, sim.chegaram.length,
      parede ? efeito.atual : efeito.apagados,
    ]);
    if (perfil && desde < 0) {
      const chave = parede ? "parede" : "mapa";
      aquecimento.push(marcas["apos-" + chave] - marcas["antes-" + chave]);
    }
    if (desde >= 0 && !verificar) {
      fisica.push(ms);
      if (perfil && desde < 60) {
        const antes = marcas[parede ? "antes-parede" : "antes-mapa"];
        const depois = marcas[parede ? "apos-parede" : "apos-mapa"];
        partes.push({ passo: desde + 1, antes: antes - t, efeito: depois - antes, baldes: (marcas["apos-baldes"] - antes) || 0,
          depois: t + ms - depois, celulas, rastro });
      }
    }
    if (desenhar && (desde >= 0 && desde < 60 || desde < 0 && (k - 1) % 30 === 0)) {
      const agora = await new Promise(requestAnimationFrame);
      const td = performance.now();
      desenhar(agora);
      const duracao = performance.now() - td;
      if (desde >= 0) desenho.push(duracao);
    }
  }
  if (passos === 3600 && (parede ? efeito.atual !== efeito.fim : efeito.apagados !== efeito.ordem.length)) {
    throw Error("A frente ficou atrás do fim do caminho aos 60 s");
  }
  const assinatura = F.assinatura(sim), eventos = verificar && [sim.mortes || [], sim.quedas, sim.chegaram.map((b) => [b.id, b.tempo])];
  F.liberar(sim);
  return { preparo, preparoRastro, fisica, desenho, partes, aquecimento, assinaturas, assinatura, eventos, primeiroCorte, ganhador };
}
