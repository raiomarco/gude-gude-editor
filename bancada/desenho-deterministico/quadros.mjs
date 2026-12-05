import { prepararQueda } from '/apoio/queda/queda.mjs';
import { agendar } from '/apoio/queda/agendador.mjs';

const relogio = performance.now.bind(performance);

function retratoBolinha({ corpo, colisor, ...b }) {
  return { ...b, velocidade: b.voo?.livre ? corpo.linvel() : null };
}

async function gravar(base, pista, n, quadros, w, h, cena, vista) {
  const importar = f => import(`/${base}/${f}`);
  const ler = f => fetch(`/apoio/${f === 'tudo-caro' ? 'pistas-estresse' : 'pistas-teste'}/${f}.json`).then(r => r.json());
  const roteiro = {
    f40: { primeiraQueda: 12, intervalo: 24, passosPorQuadro: 2, aquecimento: 0 },
    a8: { primeiraQueda: 5, intervalo: 8, passosPorQuadro: 1, aquecimento: 12 },
    f35: { primeiraQueda: 8, intervalo: 10, passosPorQuadro: 1, aquecimento: 4 },
  }[cena];
  const { passosPorQuadro, aquecimento } = roteiro;
  const { pista: p, sim, F, agenda } = await prepararQueda(importar, ler, pista, n, roteiro);
  const ativa = !vista.endsWith('-normal');
  const toda = vista.startsWith('toda');
  const { x1, y1, x2, y2 } = p.caixa;
  const zoomToda = Math.min(w / (x2 - x1 + 200), h / (y2 - y1 + 200));
  const camToda = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: zoomToda };
  const [x, y] = agenda.cortes[0].foco;
  const eventos = new WeakMap();
  let proximoEvento = 0;
  const fita = [];
  const cobertura = { cortes: 0, tremor: 0, fade: 0, parado: 0, zoom: 0, arrasto: 0, aquecimento, indicesCortes: [] };
  F.largar(sim);
  sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
  try {
    if (cena === 'a8') for (let i = 0; i < (ativa ? 71 : 60); i++) F.passo(sim);
    let grade = structuredClone(sim.gradeDosPisos);
    for (let i = -aquecimento; i < quadros; i++) {
      let corte = false;
      for (let j = 0; i >= 0 && j < passosPorQuadro; j++) {
        F.passo(sim);
        if (ativa && agenda.avancar(sim, F, i * passosPorQuadro + j + 1, true)) corte = true;
      }
      if (corte) grade = structuredClone(sim.gradeDosPisos);
      const ag = ativa && i >= 0 ? agenda.quadro(sim, (i + 1) * passosPorQuadro) : null;
      const queda = ag && { ...ag, caidos: new Set(ag.caidos), hora: new Map(ag.hora) };
      const fase = vista === 'roteiro' ? i < 3 || i >= 20 ? 'parado' : i < 10 ? 'zoom' : 'arrasto' : null;
      if (i >= 0) {
        cobertura[fase ?? (toda ? 'parado' : vista.includes('arrasto') ? 'arrasto' : 'zoom')]++;
        cobertura.cortes += Number(corte);
        if (corte) cobertura.indicesCortes.push(i);
        cobertura.tremor += Number(ag?.tremendo.length > 0);
        cobertura.fade += Number(ag && [...ag.hora.values()].some(hora => ag.agora - hora < .25));
      }
      const fatorZoom = i < 3 || i >= 20 ? 1 : i < 10 ? 1.12 ** Math.min(i - 2, 11 - i) : 1.12;
      let cam = { ...camToda, zoom: zoomToda * fatorZoom };
      if (fase === 'arrasto') {
        const t = (i - 9) / 10;
        cam = { x: camToda.x + (x - camToda.x) * t + 11.137 * t,
          y: camToda.y + (y - camToda.y) * t - 4.873 * t,
          zoom: cam.zoom + (.38 - cam.zoom) * t * t };
      }
      if (toda) cam = camToda;
      if (fase === null && !toda) {
        const t = Math.max(0, i + 1);
        const anda = vista.includes('arrasto'), aproxima = vista.includes('zoom');
        cam = { x: x + (anda ? t * 29.375 : 0.137), y: y + (anda ? t * 8.625 : -0.315),
          zoom: aproxima ? 0.3 + 0.22 * (1 + Math.sin(t / 4.6)) : 0.473 };
      }
      const { passos, bolinhas, chegaram, mortes, quedas, choques, pedacos, rotores, caixas, bumpers, porteira } = sim;
      const estado = structuredClone({
        passos, bolinhas: bolinhas.map(retratoBolinha), chegaram: chegaram.map(b => b.id),
        mortes, choques, pedacos: pedacos.map(({ corpo, colisor, ...b }) => b),
        rotores: rotores.map(({ corpo, ...r }) => r), caixas: caixas.map(({ colisor, ...c }) => c),
        bumpers, porteira: Boolean(porteira),
        quedas: quedas.map(q => {
          if (!eventos.has(q)) eventos.set(q, proximoEvento++);
          return { ...q, chave: eventos.get(q) };
        }),
      });
      // Os canhões são objetos da pista. O desenhador compara suas referências.
      for (const b of estado.bolinhas) {
        if (b.voo?.canhao) b.voo.canhao = bolinhas[b.id].voo.canhao;
      }
      const passoRelogio = cena === 'f40' ? i * passosPorQuadro : i + aquecimento;
      fita.push({ cam, queda, estado, grade, aquecendo: i < 0, agora: 1800 + passoRelogio * (1000 / 60) });
    }
    return { p, fita, cobertura, assinatura: F.assinatura(sim) };
  } finally {
    F.liberar(sim);
  }
}

function criarReprodutor(p, n) {
  // O desenhador usa a identidade da simulação e das bolinhas entre quadros.
  const velocidades = new Array(n);
  const bolinhas = Array.from({ length: n }, (_, i) => ({ corpo: { linvel: () => velocidades[i] } }));
  const sim = { pista: p, bolinhas };
  const quedas = new Map();
  return ({ estado, grade }) => {
    const { bolinhas: imagens, chegaram, quedas: eventos, ...resto } = structuredClone(estado);
    for (const imagem of imagens) {
      const { id, velocidade, voo } = imagem;
      if (voo?.canhao) voo.canhao = estado.bolinhas[id].voo.canhao;
      velocidades[id] = velocidade;
      const b = bolinhas[id];
      for (const chave of Object.keys(b)) {
        if (chave !== 'corpo' && !(chave in imagem)) b[chave] = undefined;
      }
      Object.assign(b, imagem);
    }
    Object.assign(sim, resto, {
      gradeDosPisos: grade,
      chegaram: chegaram.map(id => bolinhas[id]),
      quedas: eventos.map(({ chave, ...q }) => {
        if (!quedas.has(chave)) quedas.set(chave, q);
        return Object.assign(quedas.get(chave), q);
      }),
    });
    return sim;
  };
}

export async function preparar({ base, ids, pista, n, quadros, w, h, dpr, flush, refazer, cena, vista }) {
  const { p, fita, cobertura, assinatura } = await gravar(base, pista, n, quadros, w, h, cena, vista);
  const modulos = new Map(await Promise.all(ids.map(async id => [id, await import(`/${id}/desenho.js`)])));
  const largura = w * dpr, altura = h * dpr;
  document.body.style.margin = 0;
  const criarTela = (sobrepor = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    if (sobrepor) {
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
    }
    document.body.append(canvas);
    return canvas.getContext('2d', { willReadFrequently: false });
  };
  const ctx = criarTela();
  const pixel = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });

  function criarTomada(id, ctx, guardarQuadros = false) {
    const D = modulos.get(id);
    const { canvas } = ctx;
    const desenho = D.criarDesenho(p, { ...D.VISUAL_PADRAO, tema: p.tema });
    const reproduzir = criarReprodutor(p, n);
    const caidos = new Set(), hora = new Map();
    const quadrosMs = [];
    let emitirMs = 0, flushMs = 0;
    return {
      desenhar(i, quadro) {
        const sim = reproduzir(quadro);
        if (quadro.queda && cena !== 'f40') {
          for (const id of quadro.queda.caidos) {
            caidos.add(id);
            hora.set(id, quadro.queda.hora.get(id));
          }
          desenho.queda = { ...quadro.queda, caidos, hora };
        } else desenho.queda = quadro.queda;
        if (refazer && [1, 2, 20, 21].includes(i)) {
          for (const ladrilho of desenho.ladrilhos.values()) ladrilho.velho = true;
        }
        const t0 = relogio();
        D.desenharQuadro(desenho, ctx, quadro.cam, largura, altura, dpr, sim, .375, quadro.agora);
        const t1 = relogio();
        if (flush === 'pixel') {
          pixel.drawImage(canvas, largura >> 1, altura >> 1, 1, 1, 0, 0, 1, 1);
          pixel.getImageData(0, 0, 1, 1);
        }
        const t2 = relogio();
        if (quadro.aquecendo) return;
        emitirMs += t1 - t0;
        flushMs += t2 - t1;
        if (guardarQuadros) quadrosMs.push(t2 - t0);
      },
      tempos: () => ({ emitirMs, flushMs, paredeMs: emitirMs + flushMs, ...(guardarQuadros && { quadrosMs }) }),
      liberar() {
        D.liberarDesenho(desenho);
        ctx.reset();
      },
    };
  }

  function reproduzirQuadros(tomadas, rodada) {
    let agora = 0;
    Object.defineProperty(performance, 'now', { configurable: true, value: () => agora });
    try {
      for (const [i, quadro] of fita.entries()) {
        agora = quadro.agora;
        const ordem = (rodada + i) % tomadas.length;
        for (let j = 0; j < tomadas.length; j++) {
          tomadas[(ordem + j) % tomadas.length].desenhar(i, quadro);
        }
      }
      return tomadas.map(tomada => tomada.tempos());
    } finally {
      delete performance.now;
    }
  }

  window.f40Criar = id => {
    const tomada = criarTomada(id, ctx);
    window.f40Fila = () => reproduzirQuadros([tomada], 0)[0];
    window.f40Liberar = () => {
      tomada.liberar();
      delete window.f40Fila;
      delete window.f40Liberar;
    };
  };
  window.f40Entrelaçar = (ids, rodada) => {
    const telas = ids.map(() => criarTela(true));
    const tomadas = ids.map((id, i) => criarTomada(id, telas[i], true));
    try {
      return reproduzirQuadros(tomadas, rodada);
    } finally {
      for (const tomada of tomadas) tomada.liberar();
      for (const tela of telas) { tela.canvas.width = 0; tela.canvas.remove(); }
    }
  };
  window.f40Prova = async id => {
    const tomada = criarTomada(id, ctx);
    const leitura = new OffscreenCanvas(largura, altura).getContext('2d', { willReadFrequently: true });
    const hashes = [];
    try {
      for (const [i, quadro] of fita.entries()) {
        Object.defineProperty(performance, 'now', { configurable: true, value: () => quadro.agora });
        try { tomada.desenhar(i, quadro); } finally { delete performance.now; }
        leitura.globalCompositeOperation = 'copy';
        leitura.drawImage(ctx.canvas, 0, 0);
        const rgba = leitura.getImageData(0, 0, largura, altura).data;
        hashes.push(new Uint8Array(await crypto.subtle.digest('SHA-256', rgba)).toHex());
      }
      return hashes;
    } finally {
      tomada.liberar();
    }
  };
  return { cobertura, assinatura };
}
