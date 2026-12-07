export function relogio({ fixo, caminhos }) {
  const semente = 123456789;
  Math.random = () => (semente - 100000000 + .25) / 4194967295;
  if (!fixo) return;
  if (caminhos) {
    const marcas = new WeakMap();
    window.f73MarcasDeCaminho = marcas;
    const enfileirar = (objeto, dados) => {
      const anterior = marcas.get(objeto) ?? [2166136261, 0];
      const texto = JSON.stringify(dados);
      let [h, n] = anterior;
      for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
      marcas.set(objeto, [h, n + 1]);
    };
    const normalizar = valor => marcas.get(valor) ?? (valor instanceof DOMMatrixReadOnly
      ? Array.from(valor.toFloat64Array()) : valor);
    const Original = Path2D;
    window.Path2D = new Proxy(Original, {
      construct(classe, args) {
        const caminho = Reflect.construct(classe, args);
        enfileirar(caminho, args.map(normalizar));
        return caminho;
      },
    });
    for (const nome of ["addPath", "closePath", "moveTo", "lineTo", "bezierCurveTo", "quadraticCurveTo", "arc", "arcTo", "ellipse", "rect", "roundRect"]) {
      const executar = Original.prototype[nome];
      Original.prototype[nome] = function (...args) {
        enfileirar(this, [nome, ...args.map(normalizar)]);
        return Reflect.apply(executar, this, args);
      };
    }
    const addColorStop = CanvasGradient.prototype.addColorStop;
    CanvasGradient.prototype.addColorStop = function (...args) {
      enfileirar(this, args);
      return Reflect.apply(addColorStop, this, args);
    };
  }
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

export async function abrir({ pista, worker, dpr, espalhar, queda, somenteAbertura }) {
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
  f69.gastoDosLadrilhos = 2;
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
    if (somenteAbertura) {
      return { rgba: f69.rgbaAbertura, cam: { ...teste.cam }, w: tela.width, h: tela.height,
        assinaturaRaster: f69.assinaturaRaster };
    }
  }
  const inicio = Date.now();
  while (!teste.sim || $("teste-largar").disabled) {
    if (teste.erro || Date.now() - inicio > 90000) throw Error($("teste-situacao").textContent);
    await new Promise(ok => setTimeout(ok, 5));
  }
  document.querySelector('[data-modo="3d"]').click();
  f69.camera = (await import("/apoio/camera.mjs")).prepararCamera(teste.pista);
  if (Boolean(teste.motor) !== worker || teste.sim.bolinhas.length !== 1000 ||
      $("teste-tela").width !== innerWidth * dpr || teste.modo !== "3d") {
    throw Error("Modo, número de bolinhas ou DPR inesperado");
  }
  f69.verPistaToda();
  teste.pausado = true;
  teste.aceitouLento = true;
  const analise = f69.analise ?? B.montarPista(definicao, { quantas: 1000 });
  if (!analise.ok) throw Error("Sem agenda de quedas");
  const foco = f69.camera(teste.sim, teste.cam, 1000);
  const distancia = ({ foco: [x, y] }) => Math.hypot(x - foco.x, y - foco.y);
  f69.cortes = A.agendar(analise, B, F.PASSO).cortes
    .sort((a, b) => distancia(a) - distancia(b)).slice(0, 6)
    .map(({ id }, i) => ({ id, fim: 12 + i * 24 }));
  const hora = new Map();
  f69.registrarQueda = (sim, id) => hora.set(id, sim.passos * F.PASSO);
  f69.queda = sim => queda && sim.largou ? {
    caidos: sim.blocosCaidos, hora, agora: sim.passos * F.PASSO, tremendo: f69.tremendo ?? [],
  } : null;
  return { cam: { ...teste.cam }, pistas: teste.pista.blocos.length, paredes: teste.pista.paredes.length,
    n: teste.sim.bolinhas.length };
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
  f69.acompanhar = true;
  await new Promise(requestAnimationFrame);
  await new Promise(ok => setTimeout(ok, 300));
  await new Promise(requestAnimationFrame);
  teste.acumulado = 0;
  teste.ultimo = nativo();
  if (window.f73Atlas) window.f73Atlas.length = 0;
  const inicio = nativo(), passos = teste.sim.passos;
  f69.quadro = (raf, sim) => {
    if (teste.modo !== "3d") throw Error("O Testar saiu do 3D");
    if (perfil && !quadros.length) console.timeStamp("f69-coletaInicio");
    const fim = nativo();
    quadros.push({ raf, fim, passo: sim.passos, cam: f69.camaraFinal });
    if (queda && proximo < 6 && sim.passos - passos >= f69.cortes[proximo].fim && !cortando) {
      const { id, fim: previsto } = f69.cortes[proximo++];
      cortando = teste.motor.derrubarBlocos(new Set([id])).then(ok => {
        if (!ok || !sim.blocosCaidos.has(id)) throw Error("O corte foi perdido");
        f69.registrarQueda(sim, id);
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
    pausou: Boolean(teste.pausouSozinho), erro: Boolean(teste.erro), atlas: window.f73Atlas };
}

export async function provar({ worker, queda, corteOcupado, dt, capturar, diagnostico, imagens, leituras, limparQuadro }) {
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
  const quadros = [], cortes = [];
  let retrato, quedasAntesDoCorteOcupado, captura, canhao, diagnosticoDoQuadro, imagensDoQuadro, leiturasDoQuadro;
  f69.quadro = (agora, sim, fracao) => { retrato = { agora, passo: sim.passos, fracao }; };
  const esperar = async condicao => {
    const inicio = Date.now();
    while (!condicao()) {
      if (teste.erro || Date.now() - inicio > 20000) throw Error("O Testar não respondeu na fita de pixels");
      await new Promise(ok => setTimeout(ok, 4));
    }
  };
  f69.esperar = esperar;
  if (diagnostico !== undefined) f69.instrumentarQuadro = (d, ctx, sim) => {
    if (quadros.length !== diagnostico) return ctx;
    const comandos = [];
    imagensDoQuadro = new Map();
    const argumentos = valor => {
      if (valor === null || typeof valor !== "object") return valor;
      if ("width" in valor && "height" in valor) {
        if (!imagensDoQuadro.has(valor)) imagensDoQuadro.set(valor, imagensDoQuadro.size);
        return [valor.constructor.name, valor.width, valor.height, imagensDoQuadro.get(valor)];
      }
      const marca = window.f73MarcasDeCaminho?.get(valor);
      return marca ? [valor.constructor.name, ...marca] : valor.constructor.name;
    };
    diagnosticoDoQuadro = {
      comandos,
      pincel: Object.fromEntries(["globalAlpha", "globalCompositeOperation", "filter", "imageSmoothingEnabled",
        "imageSmoothingQuality", "fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "shadowBlur",
        "shadowColor"].map(nome => [nome, argumentos(ctx[nome])])),
      eventos: JSON.parse(JSON.stringify({
        caidos: [...(sim.blocosCaidos ?? [])], grade: [...(sim.gradeDosPisos ?? [])],
        queda: sim.quedas, morte: sim.mortes, choque: sim.choques,
        pedacos: sim.pedacos.map(({ corpo, forma, x, y, ax, ay, g, inicio, cai, caiu, sumiu }) =>
          ({ corpo: !!corpo, forma, x, y, ax, ay, g, inicio, cai, caiu, sumiu })),
        caixas: sim.caixas.map(p => [!!p.caiu, p.quebrou]),
        bumpers: sim.bumpers.map(p => [!!p.caiu, p.batida]),
        rotores: sim.rotores.map(p => [!!p.caiu, p.angulo, p.anterior]),
        voos: sim.bolinhas.filter(b => b.voo).map(({ id, voo }) => {
          const { canhao, portal, azul, ...dados } = voo;
          return [id, dados, canhao?.bloco, portal?.bloco, azul?.bloco];
        }),
        caches: [d.ladrilhos?.size, d.ladrilhosFixos?.size, [...(d.semBlocos ?? [])], [...(d.fotos?.keys() ?? [])]],
      })),
    };
    return new Proxy(ctx, {
      get(alvo, nome) {
        const funcao = alvo[nome];
        if (typeof funcao !== "function") return funcao;
        return (...args) => {
          comandos.push([nome, ...args.map(argumentos)]);
          return Reflect.apply(funcao, alvo, args);
        };
      },
      set(alvo, nome, valor) {
        comandos.push(["=", nome, argumentos(valor)]);
        alvo[nome] = valor;
        return true;
      },
    });
  };
  async function cortar(id) {
    const ids = new Set([id]);
    if (worker) {
      await teste.motor.derrubarBlocos(ids);
      await esperar(() => teste.sim.blocosCaidos?.has(id));
    }
    else f69.F.derrubarBlocos(teste.sim, ids);
    if (!teste.sim.blocosCaidos.has(id)) throw Error("O corte foi perdido na prova");
    f69.registrarQueda(teste.sim, id);
    cortes.push({ id, passo: teste.sim.passos });
  }
  async function quadro(fase, dt) {
    retrato = null;
    if (capturar !== undefined) window.f73Canhao = null;
    if (limparQuadro !== undefined) f69.limparQuadro = quadros.length === limparQuadro;
    f69.gastoDosLadrilhos = quadros.length % 16 < 8 ? 2 : 9;
    await window.f69Quadro(dt);
    if (!retrato || teste.erro || teste.modo !== "3d") {
      throw Error(`O quadro fixo ${quadros.length} não foi desenhado. ${$$("teste-situacao").textContent}`);
    }
    const sim = teste.sim, assinatura = worker ? sim.provaF69 : f69.F.assinatura(sim);
    if (!assinatura) throw Error("Sem assinatura da física");
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(tela, 0, 0);
    const rgba = await hash(ctx.getImageData(0, 0, tela.width, tela.height).data);
    if (quadros.length === capturar) {
      canhao = window.f73Canhao;
      captura = new Uint8Array(await (await copia.convertToBlob()).arrayBuffer()).toBase64();
    }
    if (quadros.length === diagnostico && imagens) {
      const superficie = new OffscreenCanvas(1, 1);
      const leitura = superficie.getContext("2d", { willReadFrequently: true });
      diagnosticoDoQuadro.imagens = [];
      for (const [imagem, id] of imagensDoQuadro) {
        superficie.width = imagem.width;
        superficie.height = imagem.height;
        leitura.drawImage(imagem, 0, 0);
        diagnosticoDoQuadro.imagens.push({ id, largura: imagem.width, altura: imagem.height,
          hash: await hash(leitura.getImageData(0, 0, imagem.width, imagem.height).data) });
      }
    }
    if (quadros.length === leituras) {
      const largura = tela.width, altura = tela.height;
      const lerCopia = () => {
        ctx.drawImage(tela, 0, 0);
        return hash(ctx.getImageData(0, 0, largura, altura).data);
      };
      const aposTarefa = await new Promise(ok => setTimeout(() => ok(lerCopia()), 0));
      const bitmap = await createImageBitmap(tela);
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const porBitmap = await hash(ctx.getImageData(0, 0, largura, altura).data);
      const direto = await hash(tela.getContext("2d").getImageData(0, 0, largura, altura).data);
      leiturasDoQuadro = { rgba, aposTarefa, porBitmap, direto, aposDireto: await lerCopia() };
    }
    const poses = new Float64Array(sim.bolinhas.flatMap(b =>
      [b.id, b.x, b.y, b.ax, b.ay, b.g, b.ag, +b.viva, +b.chegou]));
    const fisica = await hash(poses);
    const placar = ["teste-chegaram", "teste-cairam", "teste-tempo"].map(id => $$(id).textContent);
    const { x, y, zoom } = f69.camaraFinal ?? teste.cam;
    quadros.push({ fase, ...retrato, rgba, assinatura, fisica, placar, cam: { x, y, zoom },
      vivos: sim.bolinhas.filter(b => b.viva).length,
      voos: sim.bolinhas.filter(b => b.viva && b.voo).length,
      pulos: sim.bolinhas.filter(b => b.viva && !b.voo && !b.tubo &&
        f69.F.alturaDoQuique(sim, b, retrato.fracao) > 0).length,
      caidos: [...(sim.blocosCaidos ?? [])], quedas: sim.quedas.length });
  }
  for (let i = 0; i < 3; i++) await quadro("porteira", 70);
  $$("teste-largar").click();
  await esperar(() => teste.sim.largou);
  f69.acompanhar = true;
  teste.ultimo = performance.now();
  teste.pausado = false;
  const instantes = [8, 21, 34];
  for (let i = 0; i < 48; i++) {
    if (queda) {
      const indice = cortes.length, falta = instantes[indice] - i;
      if (falta === 0) {
        let id = f69.cortes[indice].id;
        if (corteOcupado && i === 34) {
          id = blocoComBolinhas(teste, f69.B);
          quedasAntesDoCorteOcupado = teste.sim.quedas.length;
        }
        await cortar(id);
      }
      f69.tremendo = falta > 0 && falta <= 7
        ? [{ id: f69.cortes[indice].id, forca: 1 - falta / 8, h: indice * 0.618 }]
        : [];
    }
    await quadro("segue a frente da corrida", dt ?? [6.25, 16.6667, 29.125, 8.5, 21.125, 67, 11.75, 12.5][i % 8]);
  }
  if (quedasAntesDoCorteOcupado !== undefined) {
    for (let i = 0; i < 15; i++) await quadro("após corte em piso ocupado", 33.3333);
    if (quadros.at(-1).quedas <= quedasAntesDoCorteOcupado) {
      throw Error("Nenhuma bolinha caiu após o corte em piso ocupado");
    }
  }
  f69.acompanhar = false;
  Object.assign(teste.cam, f69.camaraFinal);
  f69.camaraFinal = null;
  for (let i = 0; i < 12; i++) {
    if (queda && i === 6) {
      const quarto = f69.cortes.find(({ id }) => !teste.sim.blocosCaidos.has(id));
      await cortar(quarto.id);
    }
    await quadro("câmera parada com a corrida em curso", 16.6667);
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
  return { quadros, cortes, abertura: f69.rgbaAbertura, captura, canhao, diagnostico: diagnosticoDoQuadro, leituras: leiturasDoQuadro };
}

export async function malhaDoAtlas() {
  const lados = await Promise.all([import("/base/desenho.js"), import("/candidata/desenho.js")]);
  const telas = lados.map(() => new OffscreenCanvas(260, 56).getContext("2d", { willReadFrequently: true }));
  const divergencias = [];
  let copias = 0, parciais = 0, repinturas = 0;
  for (let s = 3; s <= 48; s++) {
    for (const fracaoDoTamanho of [.125, .875]) {
      const z = (s - 3 + fracaoDoTamanho) / 21;
      const estado = lados.map(() => ({ atlas: null, atlasPorZoom: new Map() }));
      const esperado = lados[0].atlasDasBolinhas(estado[0], z);
      let anterior = 0;
      for (const f of [0, 15, 16, 31, 63, 95, 127, 0, 15]) {
        const g = f / 128 * Math.PI * 2;
        const solicitadas = Array.from({ length: 5 }, (_, i) => [{ skin: i + 1, g, ag: g }]);
        const candidato = lados[1].atlasDasBolinhas(estado[1], z, solicitadas, .375, "motor");
        if (candidato.parcial) {
          parciais++;
          if (anterior && candidato.parcial.rasterizadas !== anterior) repinturas++;
          anterior = candidato.parcial.rasterizadas;
        }
        for (const esc of [.55, .85, 1, 1.125]) {
          for (const [i, atlas] of [esperado, candidato].entries()) {
            const ctx = telas[i];
            ctx.clearRect(0, 0, 260, 56);
            ctx.fillStyle = "#2c4160"; ctx.fillRect(0, 0, 260, 56);
            for (let n = 0; n < 5; n++) {
              ctx.drawImage(atlas.canvas, (f % 16) * s, (n * 8 + Math.floor(f / 16)) * s, s, s,
                n * 51 + .4375, 1.6875, s * esc, s * esc);
            }
          }
          const [a, b] = telas.map(ctx => ctx.getImageData(0, 0, 260, 56).data);
          const dif = a.findIndex((v, i) => v !== b[i]);
          copias += 5;
          if (dif >= 0) divergencias.push({ s, z, f, esc, dif, a: a[dif], b: b[dif] });
        }
      }
      for (const { atlas } of estado) { atlas.canvas.width = 0; atlas.canvas.height = 0; }
    }
  }
  return { copias, parciais, repinturas, divergencias };
}
