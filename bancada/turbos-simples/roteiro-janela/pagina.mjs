export function relogio(fixo) {
  const semente = 123456789;
  Math.random = () => (semente - 100000000 + .25) / 4194967295;
  if (!fixo) return;
  let agora = 1000, id = 0;
  let fila = new Map();
  performance.now = () => agora;
  window.requestAnimationFrame = callback => {
    fila.set(++id, callback);
    return id;
  };
  window.cancelAnimationFrame = chave => fila.delete(chave);
  window.f69Quadro = async dt => {
    agora += dt;
    const atual = fila;
    fila = new Map();
    for (const callback of atual.values()) await callback(agora);
  };
}

export async function abrir({ pista, worker, dpr, espalhar }) {
  await document.fonts.ready;
  const [B, F, Q, A] = await Promise.all([
    import("./blocos.js"), import("./fisica.js"),
    import("/apoio/queda/queda.mjs"), import("/apoio/queda/agendador.mjs"),
  ]);
  const definicao = B.PISTAS_OFICIAIS[pista] ??
    await fetch("/apoio/pistas-estresse/tudo-caro.json").then(r => r.json());
  const teste = window.testeDoEditor;
  const $ = id => document.getElementById(id);
  const f69 = window.f69;
  f69.F = F;
  f69.B = B;
  if (espalhar) f69.lugares = p => Q.lugaresEspalhados(F, p, 1000);
  teste.pausado = true;
  $("editor").hidden = true;
  $("teste-quantas").value = 1000;
  const erro = f69.aoTestar(definicao, () => {});
  if (erro) throw Error(erro);
  if (window.f69Quadro) {
    if (teste.sim) throw Error("A prova de carregamento requer a física ainda indisponível");
    await window.f69Quadro(16.75);
    const tela = $("teste-tela");
    const cx = new OffscreenCanvas(tela.width, tela.height).getContext("2d", { willReadFrequently: true });
    cx.drawImage(tela, 0, 0);
    const bytes = cx.getImageData(0, 0, tela.width, tela.height).data;
    f69.rgbaAbertura = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
  }
  const inicio = Date.now();
  while (!teste.sim || $("teste-largar").disabled) {
    if (teste.erro || Date.now() - inicio > 90000) throw Error($("teste-situacao").textContent);
    await new Promise(ok => setTimeout(ok, 5));
  }
  if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== 1000 ||
      $("teste-tela").width !== innerWidth * dpr || teste.modo !== "simples") {
    throw Error("Modo, número de bolinhas ou DPR inesperado");
  }
  f69.verPistaToda();
  teste.pausado = true;
  teste.aceitouLento = true;
  const analise = B.montarPista(definicao, { quantas: 1000 });
  if (!analise.ok) throw Error("Sem agenda de quedas");
  f69.cortes = A.agendar(analise, B, F.PASSO, { primeiraQueda: 12, intervalo: 24 }).cortes;
  return { cam: { ...teste.cam }, pistas: teste.pista.blocos.length, n: teste.sim.bolinhas.length };
}

export async function janela({ ms, queda, perfil }) {
  const teste = window.testeDoEditor;
  const f69 = window.f69;
  const nativo = performance.now.bind(performance);
  const quadros = [], cortes = [];
  let cortando;
  let proximo = 0;
  const esperar = async condicao => {
    const inicio = nativo();
    while (!condicao()) {
      if (teste.erro || nativo() - inicio > 20000) throw Error("O Testar não respondeu em janela");
      await new Promise(ok => setTimeout(ok, 5));
    }
  };
  document.getElementById("teste-largar").click();
  await esperar(() => teste.sim.largou);
  await new Promise(requestAnimationFrame);
  await new Promise(ok => setTimeout(ok, 300));
  await new Promise(requestAnimationFrame);
  teste.acumulado = 0;
  teste.ultimo = nativo();
  const inicio = nativo(), passos = teste.sim.passos;
  f69.quadro = (raf, sim) => {
    if (perfil && !quadros.length) console.timeStamp("f69-coletaInicio");
    const fim = nativo();
    quadros.push({ raf, fim, passo: sim.passos });
    if (queda && proximo < 6 && sim.passos - passos >= f69.cortes[proximo].fim && !cortando) {
      const { id, fim: previsto } = f69.cortes[proximo++];
      cortando = Promise.resolve(teste.motor ? teste.motor.derrubarBlocos(new Set([id])) : (f69.F.derrubarBlocos(sim, new Set([id])), true)).then(ok => {
        if (!ok || !sim.blocosCaidos.has(id)) throw Error("O corte foi perdido");
        cortes.push({ id, previsto, passo: sim.passos });
      }).finally(() => { cortando = null; });
    }
  };
  teste.pausado = false;
  await new Promise(ok => setTimeout(ok, ms));
  await esperar(() => quadros.length >= 5 && (!queda || cortes.length >= 2));
  if (perfil) console.timeStamp("f69-coletaFim");
  const decorrido = nativo() - inicio;
  f69.quadro = null;
  await cortando;
  teste.pausado = true;
  const intervalos = quadros.slice(1).map(({ fim }, i) => fim - quadros[i].fim).sort((a, b) => a - b);
  return { ms: decorrido, quadros, cortes, fps: quadros.length * 1000 / decorrido,
    p95: intervalos[Math.ceil(intervalos.length * .95) - 1], passos: quadros.at(-1).passo - passos,
    pausou: Boolean(teste.pausouSozinho), erro: Boolean(teste.erro) };
}

export async function provar({ worker, queda, corteOcupado }) {
  function blocoComBolinhas(teste, B) {
    const { sim, pista } = teste;
    const ocupacao = new Map();
    for (const b of sim.bolinhas) {
      if (!b.viva || b.voo || b.tubo) continue;
      const donos = new Set();
      for (let i = 0; i < pista.pisos.length; i++) {
        const id = pista.blocoDoPiso[i];
        if (!sim.blocosCaidos?.has(id) && B.dentroDoPoligono(b.x, b.y, pista.pisos[i])) donos.add(id);
      }
      if (donos.size !== 1) continue;
      const [id] = donos;
      ocupacao.set(id, (ocupacao.get(id) ?? 0) + 1);
    }
    const final = pista.blocos.find(b => B.BLOCOS[b.tipo].final)?.id;
    const [id] = [...ocupacao].filter(([id]) => id !== final).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? [];
    if (id === undefined) throw Error("O corte de cobertura precisa de um bloco ocupado");
    return id;
  }

  const teste = window.testeDoEditor;
  const f69 = window.f69;
  const tela = document.getElementById("teste-tela");
  const $$ = id => document.getElementById(id);
  const copia = new OffscreenCanvas(tela.width, tela.height);
  const ctx = copia.getContext("2d", { willReadFrequently: true });
  const hash = async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
  const cam = { ...teste.cam };
  const quadros = [], cortes = [];
  let retrato, quedasAntesDoCorteOcupado;
  f69.quadro = (agora, sim, fracao) => { retrato = { agora, passo: sim.passos, fracao }; };
  const esperar = async condicao => {
    const inicio = Date.now();
    while (!condicao()) {
      if (teste.erro || Date.now() - inicio > 20000) throw Error("O Testar não respondeu na fita de pixels");
      await new Promise(ok => setTimeout(ok, 4));
    }
  };
  async function quadro(fase, dt) {
    retrato = null;
    await window.f69Quadro(dt);
    if (!retrato || teste.erro) throw Error("O quadro fixo não foi desenhado");
    const sim = teste.sim, assinatura = worker ? sim.provaF69 : f69.F.assinatura(sim);
    if (!assinatura) throw Error("Sem assinatura da física");
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(tela, 0, 0);
    const rgba = await hash(ctx.getImageData(0, 0, tela.width, tela.height).data);
    const poses = new Float64Array(sim.bolinhas.flatMap(b =>
      [b.id, b.x, b.y, b.ax, b.ay, b.g, b.ag, +b.viva, +b.chegou]));
    const fisica = await hash(poses);
    const placar = ["teste-chegaram", "teste-cairam", "teste-tempo"].map(id => $$(id).textContent);
    quadros.push({ fase, ...retrato, rgba, assinatura, fisica, placar,
      vivos: sim.bolinhas.filter(b => b.viva).length,
      voos: sim.bolinhas.filter(b => b.viva && b.voo).length,
      pulos: sim.bolinhas.filter(b => b.viva && !b.voo && !b.tubo &&
        f69.F.alturaDoQuique(sim, b, retrato.fracao) > 0).length,
      caidos: [...(sim.blocosCaidos ?? [])], quedas: sim.quedas.length });
  }
  for (let i = 0; i < 3; i++) await quadro("porteira", 70);
  $$("teste-largar").click();
  await esperar(() => teste.sim.largou);
  teste.ultimo = performance.now();
  teste.pausado = false;
  for (let i = 0; i < 48; i++) {
    if (queda && [8, 21, 34].includes(i)) {
      let id = f69.cortes[cortes.length].id;
      if (corteOcupado && i === 34) {
        id = blocoComBolinhas(teste, f69.B);
        quedasAntesDoCorteOcupado = teste.sim.quedas.length;
      }
      const ids = new Set([id]);
      if (worker) await teste.motor.derrubarBlocos(ids);
      else f69.F.derrubarBlocos(teste.sim, ids);
      if (!teste.sim.blocosCaidos.has(id)) throw Error("O corte foi perdido na prova");
      cortes.push({ id, passo: teste.sim.passos });
    }
    if (i === 8) tela.dispatchEvent(new WheelEvent("wheel", { clientX: 641, clientY: 344, deltaY: -100, cancelable: true }));
    if (i >= 9 && i < 35) {
      const b = teste.sim.bolinhas.find(b => b.viva) ?? teste.sim.bolinhas[0];
      Object.assign(teste.cam, { x: b.x + i * .375, y: b.y - 110.625, zoom: .49 });
    } else if (i === 35) Object.assign(teste.cam, cam);
    await quadro(i < 8 || i >= 35 ? "pista toda" : i === 8 ? "roda" : "vista próxima móvel",
      [6.25, 16.6667, 29.125, 8.5, 21.125, 67, 11.75, 12.5][i % 8]);
  }
  if (quedasAntesDoCorteOcupado !== undefined) {
    for (let i = 0; i < 15; i++) await quadro("após corte em piso ocupado", 33.3333);
    if (quadros.at(-1).quedas <= quedasAntesDoCorteOcupado) {
      throw Error("Nenhuma bolinha caiu após o corte em piso ocupado");
    }
  }
  teste.pausado = true;
  const turbos = teste.pista.turbos;
  for (const i of new Set([0, turbos.length >> 1, turbos.length - 1])) {
    const t = turbos[i];
    if (!t) continue;
    for (const zoom of [.04, .13, .49, 1.15]) {
      Object.assign(teste.cam, {
        x: t.origem[0] + t.dir[0] * t.comprimento * .5 + 2.4375,
        y: t.origem[1] + t.dir[1] * t.comprimento * .5 - 1.0625,
        zoom,
      });
      await quadro("turbo de perto", 17.125);
    }
  }
  return { quadros, cortes, abertura: f69.rgbaAbertura };
}
