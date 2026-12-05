export function instalarRelogio(injetar) {
  const semente = 123456789;
  Math.random = () => (semente - 100000000 + 0.25) / 4194967295;
  if (!injetar) return;
  let tempo = 1000, leituras = 0, custo = 0, ultimo = 0;
  let fila = new Map();
  performance.now = () => tempo + Math.min(++leituras - 1, 4) * custo;
  window.requestAnimationFrame = f => { fila.set(++ultimo, f); return ultimo; };
  window.cancelAnimationFrame = id => fila.delete(id);
  window.f46RAF = async (dt, custoDoPasso) => {
    tempo += dt;
    const atual = fila;
    fila = new Map();
    for (const callback of atual.values()) {
      leituras = 0;
      custo = custoDoPasso;
      await callback(tempo);
    }
    custo = leituras = 0;
  };
}

export async function provar({ pista, n, modo, queda, dpr, checkpoint, worker, extra, debug, intervaloReal }) {
  const { B, F, aoTestar } = window.f46;
  const hash = async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
  const teste = window.testeDoEditor;
  const $ = id => document.getElementById(id);
  const tela = $("teste-tela");
  const quadros = [], passos = new Set(), cobertura = {};
  let cortes = 0, amostra, quandoCaiu, pixelsDebug, traceDebug, fontesDebug, fontesNaHora;
  window.f46.esperas = window.f46.recuos = 0;
  window.f46.quadro = (agora, sim, fracao) => { amostra = { agora, passo: sim.passos, fracao }; };
  const pausado = () => document.querySelector('[data-teste="pausar"]').click();
  const lenta = () => document.querySelector('[data-teste="lenta"]').click();
  const esperar = async condicao => {
    for (let i = 0; !condicao(); i++) {
      if (teste.erro || i > 9000) throw Error($("teste-situacao").textContent || "O Testar não respondeu");
      await new Promise(ok => setTimeout(ok, 4));
    }
  };
  const definicao = extra
    ? await fetch(`/apoio/bancada/pistas-teste/${pista}.json`).then(r => r.json())
    : { ...B.PISTAS_OFICIAIS[pista] };
  if (checkpoint) {
    const { pista: montada } = B.montarPista(definicao);
    const { entrada } = montada.blocos.find(b => B.BLOCOS[b.tipo].final);
    const [x, y] = entrada.p;
    definicao.checkpoints = [[x - 35 * Math.cos(entrada.t), y - 35 * Math.sin(entrada.t)]];
  }
  $("editor").hidden = true;
  async function abrir() {
    $("teste-quantas").value = n;
    const erro = aoTestar(definicao, () => {});
    if (erro) throw Error(erro);
    await pronto();
  }
  async function pronto(anterior) {
    await esperar(() => teste.sim && teste.sim !== anterior && !$("teste-largar").disabled);
    if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== n || tela.width !== innerWidth * dpr) {
      throw Error(JSON.stringify({ n: teste.sim.bolinhas.length, modo, worker: Boolean(teste.motor), width: tela.width, dpr }));
    }
    document.querySelector(`[data-modo="${modo}"]`).click();
    $("teste-aviso-fechar").click();
  }
  async function largar() {
    $("teste-largar").click();
    await esperar(() => teste.sim.largou);
  }
  const copiar = document.createElement("canvas");
  copiar.width = tela.width || 1;
  copiar.height = tela.height || 1;
  const leitura = copiar.getContext("2d", { willReadFrequently: true });
  let etapasDebug = {};
  const snapshot = (canvas, nome) => {
    const c = new OffscreenCanvas(canvas.width, canvas.height);
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(canvas, 0, 0);
    etapasDebug[nome] = x.getImageData(0, 0, canvas.width, canvas.height).data;
  };

  async function quadro(fase, i, dt, custo = 0) {
    amostra = null;
    const antes = teste.sim.passos;
    const ctxDebug = debug && fase === "corrida" && i === 8 ? tela.getContext("2d") : null;
    window.f47Snapshot = ctxDebug ? snapshot : null;
    const drawImage = ctxDebug?.drawImage;
    if (ctxDebug) {
      traceDebug = [];
      fontesDebug = [];
      fontesNaHora = [];
      const indices = new Map();
      ctxDebug.drawImage = function (fonte, ...args) {
        if (!indices.has(fonte)) {
          indices.set(fonte, fontesDebug.length); fontesDebug.push(fonte);
          if (window.f47FontesNaHora && fonte.width === 520 && fonte.height === 520) {
            const c = new OffscreenCanvas(520, 520), x = c.getContext("2d", { willReadFrequently: true });
            x.drawImage(fonte, 0, 0); fontesNaHora[indices.get(fonte)] = x.getImageData(0, 0, 520, 520).data;
          }
        }
        const t = this.getTransform();
        traceDebug.push([fonte.width, fonte.height, indices.get(fonte), ...args,
          t.a, t.b, t.c, t.d, t.e, t.f, this.globalAlpha, this.globalCompositeOperation, this.filter]);
        return drawImage.call(this, fonte, ...args);
      };
    }
    try { await window.f46RAF(dt, custo); }
    finally { if (ctxDebug) ctxDebug.drawImage = drawImage; }
    if (!amostra) throw Error("Nenhum quadro desenhado em " + fase + "/" + i);
    const sim = teste.sim;
    if (custo && (sim.passos - antes !== 2 || amostra.fracao !== 0)) throw Error("O passo não respeitou a cota de 25 ms");
    if (copiar.width !== tela.width) copiar.width = tela.width;
    if (copiar.height !== tela.height) copiar.height = tela.height;
    leitura.globalCompositeOperation = "copy";
    leitura.drawImage(tela, 0, 0);
    const bytes = leitura.getImageData(0, 0, tela.width, tela.height).data;
    if (debug && fase === "corrida" && i === 8) pixelsDebug = new Uint8Array(bytes).toBase64();
    if (ctxDebug) {
      fontesNaHora = await Promise.all(fontesNaHora.map(async valor => valor && hash(valor)));
      fontesDebug = await Promise.all(fontesDebug.map(async fonte => {
        const c = new OffscreenCanvas(fonte.width, fonte.height);
        const x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(fonte, 0, 0);
        return [fonte.width, fonte.height, await hash(x.getImageData(0, 0, fonte.width, fonte.height).data)];
      }));
    }
    const rgba = await hash(bytes);
    const estado = worker ? sim.prova : F.assinatura(sim);
    if (!estado) throw Error("Sem assinatura do mundo do Worker");
    const pose = new Float64Array(sim.bolinhas.flatMap(b => [b.x, b.y, b.g, b.ax, b.ay, b.ag, +b.viva, +b.chegou]));
    const posicoes = await hash(pose);
    const chegada = sim.chegaram.map(b => [b.id, b.tempo, b.chegada]);
    const placar = ["tempo", "chegaram", "cairam"].map(k => $("teste-" + k).textContent);
    const eventos = ["quedas", "mortes", "saltos", "toquesNoPino", "choques"].map(k => sim[k]?.length || 0);
    const efeitos = {
      chegadas: sim.chegaram.length, sairam: sim.sairam.length,
      voando: sim.bolinhas.filter(b => b.voo && b.viva).length,
      noCano: sim.bolinhas.filter(b => b.tubo && b.viva).length,
      caixas: sim.caixas.filter(c => c.quebrou !== null).length,
      choques: sim.choques?.length || 0,
      portais: sim.bolinhas.filter(b => b.voo?.portal && b.viva).length,
      pedacos: (sim.pedacos || []).filter(p => sim.passos - (p.caiu ?? p.sumiu ?? sim.passos) < 40).length,
    };
    for (const [k, valor] of Object.entries(efeitos)) cobertura[k] = Math.max(cobertura[k] ?? 0, valor);
    passos.add(amostra.passo);
    const visual = debug && fase === "corrida" && i === 8 ? {
      cam: { ...teste.cam },
      bolinhas: await hash(new TextEncoder().encode(JSON.stringify(sim.bolinhas.map(b =>
        [b.id, b.skin, b.voo, b.tubo, b.quique, b.saiuDoCano])))),
      etapas: Object.fromEntries(await Promise.all(Object.entries(etapasDebug).map(async ([k, v]) => [k, await hash(v)]))),
    } : undefined;
    quadros.push({ fase, i, ...amostra, rgba, estado, posicoes, chegada, placar, eventos, efeitos, visual });
    if (intervaloReal) await new Promise(ok => setTimeout(ok, intervaloReal));
  }

  function seguir(i) {
    const b = teste.sim.bolinhas.find(b => b.viva) || teste.sim.bolinhas[0];
    Object.assign(teste.cam, { x: b.x + i * 0.375, y: b.y - 110.625, zoom: 0.49 });
  }
  const intervalo = [6.25, 16.6667, 29.125, 8.5, 21.125, 80, 11.75, 12.5];
  await abrir();
  const aberta = { ...teste.cam };
  const bloco = teste.pista.blocos.find(b => B.ehComeco(b.tipo));
  window.f46.queda = sim => {
    if (!queda || quandoCaiu === undefined) return null;
    const agora = sim.passos * F.PASSO;
    const caidos = sim.blocosCaidos || new Set();
    return { caidos, hora: new Map(caidos.size ? [[bloco.id, quandoCaiu]] : []), agora,
      tremendo: caidos.size ? [] : [{ id: bloco.id, forca: Math.min(1, (agora - quandoCaiu) * 4), h: 0.618 }] };
  };
  for (let i = 0; i < 3; i++) await quadro("porteira", i, 16.75);
  await largar();
  for (let i = 0; i < 48; i++) {
    if (i === 4) quandoCaiu = teste.sim.passos * F.PASSO;
    if (i === 10 && queda) {
      const ids = new Set([bloco.id]);
      quandoCaiu = teste.sim.passos * F.PASSO;
      if (worker) await teste.motor.derrubarBlocos(ids);
      else F.derrubarBlocos(teste.sim, ids);
      if (!teste.sim.blocosCaidos?.has(bloco.id)) throw Error("O corte foi perdido");
      cortes++;
    }
    if (i === 8) tela.dispatchEvent(new WheelEvent("wheel", { clientX: 641, clientY: 344, deltaY: -100, cancelable: true }));
    if (i >= 9 && i < 36) seguir(i);
    if (i === 36) Object.assign(teste.cam, aberta);
    if ([21, 29].includes(i)) lenta();
    if ([33, 36].includes(i)) pausado();
    await quadro("corrida", i, intervalo[i % intervalo.length], i === 5 ? 14 : 0);
  }
  const quadrosExtras = extra ? 320 : checkpoint ? 150 : 0;
  for (let i = 0; i < quadrosExtras; i++) {
    seguir(i);
    await quadro("efeitos", i, 67);
  }
  quandoCaiu = undefined;
  const anterior = teste.sim;
  $("teste-recomecar").click();
  await pronto(anterior);
  for (let i = 0; i < 3; i++) await quadro("recomeçar parado", i, intervalo[i]);
  await largar();
  for (let i = 0; i < 6; i++) await quadro("recomeçar solto", i, intervalo[i]);
  $("teste-voltar").click();
  if (teste.sim || !$("teste-externo").hidden) throw Error("Saiu do Testar com a rodada viva");
  await window.f46RAF(17, 0);  // Um quadro no editor antes de reabrir.
  await abrir();
  await quadro("voltou parado", 0, 17);
  await largar();
  for (let i = 0; i < 5; i++) await quadro("voltou solto", i, intervalo[i]);
  $("teste-voltar").click();
  return { quadros, cortes, esperas: window.f46.esperas, recuos: window.f46.recuos, passos: passos.size, cobertura, pixelsDebug, traceDebug, fontesDebug, fontesNaHora };
}

export async function medir(duracao) {
  const teste = window.testeDoEditor;
  const { sim } = teste;
  document.getElementById("teste-largar").click();
  const antes = performance.now();
  while (!sim.largou) {
    if (teste.erro || performance.now() - antes > 10000) throw Error("Largar não soltou as bolinhas");
    await new Promise(ok => setTimeout(ok, 4));
  }
  await new Promise(ok => {
    const liberar = agora => {
      if (agora < antes - 25) { requestAnimationFrame(liberar); return; }
      teste.acumulado = 0;
      teste.ultimo = agora;
      teste.pausado = false;
      ok();
    };
    requestAnimationFrame(liberar);
  });
  const quadros = [];
  window.f46.quadro = (agora, estado) => { quadros.push([agora, estado.passos]); };
  const passos = sim.passos, t0 = performance.now();
  await new Promise(ok => setTimeout(ok, duracao));
  while (quadros.length < 2 && performance.now() < t0 + 10000) await new Promise(requestAnimationFrame);
  const ms = performance.now() - t0;
  window.f46.quadro = null;
  const intervalos = quadros.slice(1).map(([t], i) => t - quadros[i][0]).sort((a, b) => a - b);
  const avancou = (quadros.at(-1)?.[1] ?? passos) - passos;
  return { ms, passos: avancou, quadros: quadros.length,
    fps: quadros.length * 1000 / ms, ritmo: avancou * (1000 / 60) / ms,
    p95: intervalos[Math.ceil(intervalos.length * 0.95) - 1],
    erro: Boolean(teste.erro), pausou: Boolean(teste.pausouSozinho) };
}
