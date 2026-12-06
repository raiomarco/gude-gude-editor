// A prova controla o RAF da página. O relógio interno do desenho remoto usa o
// mesmo timestamp, sem depender do tempo que a fila ou a rasterização levou.
export function instalarRelogio(prova) {
  window.f57 = {};
  Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
  if (!prova) return;
  window.f57.rafReal = window.requestAnimationFrame.bind(window);
  let tempo = 1000, id = 0, fila = new Map();
  performance.now = () => tempo;
  window.requestAnimationFrame = f => { fila.set(++id, f); return id; };
  window.cancelAnimationFrame = id => fila.delete(id);
  window.f57.raf = async dt => {
    tempo += dt;
    const atual = fila;
    fila = new Map();
    for (const callback of atual.values()) await callback(tempo);
  };
}

export async function abrir({ pista, bolinhas, modo, worker }) {
  const { B, aoTestar } = window.f57;
  const $ = id => document.getElementById(id);
  $("editor").hidden = true;
  $("teste-quantas").value = bolinhas;
  const definicao = { ...B.PISTAS_OFICIAIS[pista], checkpoints: [] };
  const erro = aoTestar(definicao, () => {});
  if (erro) throw Error(erro);
  for (let i = 0; !window.testeDoEditor.sim || $("teste-largar").disabled; i++) {
    if (i > 3000 || window.testeDoEditor.erro) throw Error($("teste-situacao").textContent);
    await new Promise(ok => setTimeout(ok, 4));
  }
  if (Boolean(testeDoEditor.motor) !== worker || testeDoEditor.sim.bolinhas.length !== bolinhas) throw Error("Motor ou tamanho de pelotão incorreto");
  document.querySelector(`[data-modo="${modo}"]`).click();
  $("teste-aviso-fechar").click();
}

export async function provar({ worker, offscreen, modo, queda, pista, diagnostico }) {
  const teste = window.testeDoEditor, { B, F } = window.f57;
  const $ = id => document.getElementById(id);
  const tela = $("teste-tela"), aberta = { ...teste.cam };
  const bloco = teste.pista.blocos.find(b => B.ehComeco(b.tipo));
  const copia = document.createElement("canvas");
  copia.width = tela.width; copia.height = tela.height;
  const leitura = copia.getContext("2d", { willReadFrequently: true });
  const hash = async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
  const quadros = [];
  let quandoCaiu, caiu = false;
  f57.queda = sim => {
    if (!queda || quandoCaiu === undefined) return null;
    const agora = sim.passos * F.PASSO;
    const caidos = sim.blocosCaidos || new Set();
    return { caidos, hora: new Map(caidos.size ? [[bloco.id, quandoCaiu]] : []), agora,
      tremendo: caidos.size ? [] : [{ id: bloco.id, forca: Math.min(1, (agora - quandoCaiu) * 4), h: 0.618 }] };
  };
  if (offscreen) {
    // A fonte e o módulo do Worker carregam em paralelo com a física.
    for (let i = 0; !teste.desenhoRemoto?.tela || teste.desenhoRemoto?.tela.hidden; i++) {
      if (i > 200 || !teste.desenhoRemoto) throw Error("O primeiro quadro remoto não chegou");
      f57.pintou = null;
      await f57.raf(0);
      if (f57.pintou) {
        // Começa a fita depois de o primeiro quadro ficar disponível na
        // superfície remota. O controle recebe o mesmo aquecimento abaixo.
        await f57.pintou;
        break;
      }
      await new Promise(ok => setTimeout(ok, 10));
    }
  } else {
    await f57.raf(0);
  }
  for (let quadro = 0; quadro < 24; quadro++) {
    if (quadro === 3) {
      $("teste-largar").click();
      for (let i = 0; !teste.sim.largou; i++) {
        if (i > 3000 || teste.erro) throw Error("Bolinhas não largaram");
        await new Promise(ok => setTimeout(ok, 4));
      }
    }
    if (quadro === 6 && queda) quandoCaiu = teste.sim.passos * F.PASSO;
    if (quadro === 10 && queda) {
      const ids = new Set([bloco.id]);
      quandoCaiu = teste.sim.passos * F.PASSO;
      if (worker) await teste.motor.derrubarBlocos(ids);
      else F.derrubarBlocos(teste.sim, ids);
      caiu = teste.sim.blocosCaidos?.has(bloco.id);
      if (!caiu) throw Error("O corte foi perdido");
    }
    if (quadro === 5) tela.dispatchEvent(new WheelEvent("wheel", { clientX: 641, clientY: 344, deltaY: -100, cancelable: true }));
    if (quadro === 7) {
      // Entrada sintética equivalente a pressionar e mover a câmera.
      tela.setPointerCapture = () => {};
      tela.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 500, clientY: 420 }));
    }
    if (quadro >= 7 && quadro <= 9) tela.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 520 + quadro * 7, clientY: 430 - quadro }));
    if (quadro === 10) tela.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 596, clientY: 420 }));
    if (quadro >= 13 && quadro < 18) {
      const b = teste.sim.bolinhas.find(b => b.viva) || teste.sim.bolinhas[0];
      Object.assign(teste.cam, { x: b.x + quadro * .375, y: b.y - 110.625, zoom: .49 });
    }
    if (quadro === 18) Object.assign(teste.cam, aberta);
    let foto;
    f57.quadro = (agora, passo, fracao, r) => { foto = { agora, passo, fracao, ...r }; };
    f57.pintou = null;
    f57.amostra = diagnostico && [0, 8, 20].includes(quadro);
    await f57.raf(20);
    await f57.pintou;
    if (!foto || teste.erro || teste.modo !== modo) throw Error(`Sem quadro ${pista}/${modo}/${quadro}: ${$("teste-situacao").textContent}`);
    const sim = teste.sim;
    if (sim.passos !== foto.passo) throw Error("Desenho fora do passo selecionado");
    const estado = worker ? sim.prova : F.assinatura(sim);
    if (!estado || (offscreen && estado !== foto.estado)) throw Error("Física do desenho não acompanha a página");
    if (!offscreen) {
      leitura.globalCompositeOperation = "copy";
      leitura.drawImage(f57.telaLocal || tela, 0, 0);
      foto.rgba = await hash(leitura.getImageData(0, 0, tela.width, tela.height).data);
      if (f57.amostra) foto.png = copia.toDataURL().split(",")[1];
    }
    if (offscreen && f57.amostra) {
      await new Promise(ok => f57.rafReal(() => f57.rafReal(ok)));
      leitura.globalCompositeOperation = "copy";
      leitura.drawImage(teste.desenhoRemoto.tela, 0, 0);
      foto.apresentado = await hash(leitura.getImageData(0, 0, tela.width, tela.height).data);
    }
    const pose = await hash(new Float64Array(sim.bolinhas.flatMap(b => [b.x, b.y, b.g, b.ax, b.ay, b.ag, +b.viva, +b.chegou])));
    quadros.push({ quadro, passo: foto.passo, fracao: foto.fracao, estado, pose, caiu, rgba: foto.rgba, ...(diagnostico && { png: foto.png, apresentado: foto.apresentado, cam: { ...teste.cam } }) });
  }
  return quadros;
}

export async function medir({ ms, offscreen }) {
  const teste = window.testeDoEditor, { sim } = teste;
  const tPronto = performance.now();
  while (offscreen && teste.desenhoRemoto?.tela.hidden !== false) {
    if (!teste.desenhoRemoto || performance.now() - tPronto > 15000) throw Error("Superfície remota invisível");
    await new Promise(ok => setTimeout(ok, 8));
  }
  document.getElementById("teste-largar").click();
  const antes = performance.now();
  while (!sim.largou) {
    if (teste.erro || performance.now() - antes > 15000) throw Error("Bolinhas não largaram");
    await new Promise(ok => setTimeout(ok, 4));
  }
  const quadros = [];
  const passos0 = sim.passos, t0 = performance.now();
  f57.quadro = (agora, passo) => { quadros.push([performance.now(), passo]); };
  await new Promise(ok => setTimeout(ok, ms));
  const decorrido = performance.now() - t0;
  f57.quadro = null;
  if (teste.erro || teste.pausouSozinho || quadros.length < 2) {
    throw Error(JSON.stringify({
      quadros: quadros.length, erro: Boolean(teste.erro), pausouSozinho: Boolean(teste.pausouSozinho),
      aviso: document.getElementById("teste-situacao").textContent,
    }));
  }
  const cadencia = quadros.slice(1).map(([t], i) => t - quadros[i][0]).sort((a, b) => a - b);
  const passos = sim.passos - passos0;
  return { ms: decorrido, passos, quadros: quadros.length, fps: quadros.length * 1000 / decorrido,
    ritmo: passos * (1000 / 60) / decorrido, p95: cadencia[Math.ceil(cadencia.length * .95) - 1] };
}
