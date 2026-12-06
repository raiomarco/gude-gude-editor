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

export async function provar({ worker, offscreen, modo, queda, pista, diagnostico, sonda, dadosVisuais }) {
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
    const registro = { quadro, passo: foto.passo, fracao: foto.fracao, estado, pose, caiu, rgba: foto.rgba, ...(diagnostico && { png: foto.png, apresentado: foto.apresentado, cam: { ...teste.cam } }) };
    if (foto.rgbaDaBase) registro.rgbaDaBase = foto.rgbaDaBase;
    if (dadosVisuais) {
      const dados = {
        agora: foto.agora, cam: [teste.cam.x, teste.cam.y, teste.cam.zoom], caidos: [...(sim.blocosCaidos || [])], porteira: !!sim.porteira,
        rotores: sim.rotores.map(r => [r.angulo, r.anterior, !!r.caiu]),
        bolinhas: sim.bolinhas.map(b => [b.id, b.skin, b.tubo?.inicio, b.voo?.inicio, b.quique?.inicio, b.saiuDoCano,
          b.voo ? F.alturaNoAr(sim, b, foto.fracao) : null, b.quique ? F.alturaDoQuique(sim, b, foto.fracao) : null]),
      };
      registro.dadosVisuais = await hash(new TextEncoder().encode(JSON.stringify(dados)));
    }
    if (sonda) {
      const largura = tela.width, altura = tela.height, dpr = devicePixelRatio;
      const desenho = f57.desenharSimples;
      const operacoes = new Set(["fill", "fillRect", "stroke", "strokeRect", "drawImage", "fillText", "strokeText", "clearRect"]);
      let bitmapDaBase;
      if (sonda === "cauda") {
        const base = Object.assign(document.createElement("canvas"), { width: largura, height: altura });
        f57.pintarBaseSimples(base.getContext("2d"), teste.pista, dpr, foto.agora, teste.cam);
        bitmapDaBase = await createImageBitmap(base);
      }
      let chamadas;
      function pintar(tipo, limite, clip = true, opcoes) {
        let c = document.createElement("canvas");
        c.width = largura;
        c.height = altura;
        if (tipo === "transferido") c = c.transferControlToOffscreen();
        if (tipo === "offscreen") c = new OffscreenCanvas(largura, altura);
        const g = c.getContext("2d", opcoes);
        if (bitmapDaBase) {
          if (tipo === "html") {
            f57.pintarBaseSimples(g, teste.pista, dpr, foto.agora, teste.cam);
          } else {
            g.drawImage(bitmapDaBase, 0, 0);
            const escala = teste.cam.zoom * dpr;
            g.setTransform(escala, 0, 0, escala, largura / 2 - teste.cam.x * escala, altura / 2 - teste.cam.y * escala);
            g.lineJoin = "round";
            g.lineCap = "round";
          }
        }
        let passo = 0;
        const historico = [];
        const proxy = new Proxy(g, {
          get(alvo, nome) {
            const valor = Reflect.get(alvo, nome, alvo);
            if (typeof valor !== "function") return valor;
            return (...args) => {
              if (nome === "clip" && !clip) return;
              if (operacoes.has(nome)) {
                const origem = new Error().stack.split("\n").slice(2, 4).map(x => x.trim().replace(location.origin, ""));
                historico.push({ nome, origem });
                if (++passo > limite) return;
              }
              return valor.apply(alvo, args);
            };
          },
          set(alvo, nome, valor) { return Reflect.set(alvo, nome, valor, alvo); },
        });
        desenho(proxy, teste.pista, sim, foto.fracao, dpr, foto.agora, teste.cam, bitmapDaBase ? false : null);
        chamadas = historico;
        leitura.globalCompositeOperation = "copy";
        leitura.drawImage(c, 0, 0);
        return leitura.getImageData(0, 0, largura, altura).data;
      }
      function diferenca(a, b) {
        let pixels = 0, exemplo;
        for (let i = 0; i < a.length; i += 4) {
          if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue;
          pixels++;
          exemplo ??= { x: (i / 4) % largura, y: Math.floor(i / 4 / largura), a: [...a.subarray(i, i + 4)], b: [...b.subarray(i, i + 4)] };
        }
        return { pixels, exemplo };
      }
      const a = pintar("html", Infinity), b = pintar("offscreen", Infinity);
      const total = diferenca(a, b);
      if (total.pixels) {
        const antes = bitmapDaBase ? diferenca(pintar("html", 0), pintar("offscreen", 0)) : null;
        let primeiro;
        if (antes?.pixels) {
          primeiro = { ato: 0, nome: "cópia da base", ...antes };
        } else {
          // A varredura até o candidato da bissecção detecta diferenças encobertas depois.
          let inicio = 0, fim = chamadas.length;
          const difere = n => diferenca(pintar("html", n), pintar("offscreen", n)).pixels;
          while (fim - inicio > 1) {
            const meio = (inicio + fim) >> 1;
            if (difere(meio)) fim = meio; else inicio = meio;
          }
          let ato = 1;
          while (ato < fim && !difere(ato)) ato++;
          primeiro = { ato, ...chamadas[ato - 1], ...diferenca(pintar("html", ato), pintar("offscreen", ato)) };
        }
        registro.sonda = { total, primeiro,
          semClip: diferenca(pintar("html", Infinity, false), pintar("offscreen", Infinity, false)).pixels,
          transferido: diferenca(a, pintar("transferido", Infinity)).pixels };
        if (bitmapDaBase) {
          registro.sonda.opcoes = {};
          for (const [nome, opcoes] of Object.entries({ opaco: { alpha: false }, leitura: { willReadFrequently: true },
            dessincronizado: { desynchronized: true } })) {
            registro.sonda.opcoes[nome] = diferenca(a, pintar("transferido", Infinity, true, opcoes)).pixels;
          }
        }
      }
      bitmapDaBase?.close();
    }
    quadros.push(registro);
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
  const bitmaps = f57.bitmaps = [];
  f57.completos = 0;
  f57.quadro = (agora, passo) => { quadros.push([performance.now(), passo]); };
  await new Promise(ok => setTimeout(ok, ms));
  const decorrido = performance.now() - t0;
  f57.quadro = null;
  f57.bitmaps = null;
  if (teste.erro || teste.pausouSozinho || quadros.length < 2) {
    throw Error(JSON.stringify({
      quadros: quadros.length, erro: Boolean(teste.erro), pausouSozinho: Boolean(teste.pausouSozinho),
      aviso: document.getElementById("teste-situacao").textContent,
    }));
  }
  const cadencia = quadros.slice(1).map(([t], i) => t - quadros[i][0]).sort((a, b) => a - b);
  const passos = sim.passos - passos0;
  bitmaps.sort((a, b) => a - b);
  return { ms: decorrido, passos, quadros: quadros.length, fps: quadros.length * 1000 / decorrido,
    ritmo: passos * (1000 / 60) / decorrido, p95: cadencia[Math.ceil(cadencia.length * .95) - 1],
    ...(bitmaps.length && { bitmaps: bitmaps.length, completos: f57.completos, bitmapMedianaMs: bitmaps[Math.floor(bitmaps.length / 2)],
      bitmapP95Ms: bitmaps[Math.ceil(bitmaps.length * .95) - 1] }) };
}
