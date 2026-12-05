import { agendar } from "./agendador.mjs";

const SEMENTE = 123456789;
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const arred = (v) => v === null || v === undefined ? null : +v.toFixed(3);
function resumo(tempos) {
  if (!tempos.length) return null;
  const ordenados = tempos.toSorted((a, b) => a - b);
  const p = (f) => arred(ordenados[Math.max(0, Math.ceil(ordenados.length * f) - 1)]);
  return { n: tempos.length, media: arred(media(tempos)), p50: p(0.5), p95: p(0.95), p99: p(0.99),
    max: p(1), acima16: tempos.filter((ms) => ms > 16.67).length };
}

export async function medirQueda(imp, lerPista, { id, n, ligada, navegador, prova = false, limite = 0 }, progresso = () => {}) {
  const { F, pista, sim, agenda, preparo } = await prepararQueda(imp, lerPista, id, n);
  const telas = [];
  if (navegador) {
    const D = await imp("desenho.js"), E = await imp("externo.js");
    const { x1, x2, y1, y2 } = pista.caixa, w = 1280, h = 720;
    sim.bolinhas.forEach((b) => { b.skin = 1 + b.id % 5; });
    for (const modo of ["3d", "simples"]) for (const vista of ["toda", "segue"]) {
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h; canvas.style.cssText = "width: 25%; height: auto";
      document.body.append(canvas);
      const ctx = canvas.getContext("2d", { willReadFrequently: prova });
      const d = modo === "3d" ? D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema }) : null;
      const cam = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: Math.min(w / (x2 - x1 + 200), h / (y2 - y1 + 200)) };
      const desenhar = (agora, queda) => {
        if (vista === "segue") { const [x, y] = agenda.foco(); Object.assign(cam, { x, y, zoom: 0.55 }); }
        if (d) {
          d.queda = queda;
          D.desenharQuadro(d, ctx, cam, w, h, 1, sim, 1, agora);
        } else E.desenharSimplesDaBancada(sim, ctx, cam, pistaSimples(pista, sim.blocosCaidos), agora);
      };
      telas.push({ modo, vista, desenhar, ctx, tempos: [], pixels: [] });
    }
    for (let i = 0; i < 6; i++) {
      await new Promise(requestAnimationFrame);
      for (const t of telas) desenharQuadro(t, prova ? 1_100 + i * 16.67 : 1_100, null, prova);
    }
  }
  F.largar(sim);
  const fisica = [], cortes = [], estados = [];
  let t0 = n ? null : 300;
  let partida, primeiro;
  const total = limite || agenda.total;
  for (let k = 1; t0 === null || k <= t0 + total; k++) {
    const antes = performance.now();
    F.passo(sim);
    if (t0 === null && sim.chegaram.length) t0 = sim.passos;
    if (k > 1200 && t0 === null) throw Error("Sem ganhador pelo checkpoint");
    const decorrido = t0 === null ? -1 : k - t0;
    const antesCorte = performance.now(), cortou = agenda.avancar(sim, F, decorrido, ligada);
    const depoisCorte = performance.now();
    if (cortou) cortes.push({ passo: decorrido, ms: arred(depoisCorte - antesCorte) });
    if (decorrido === 0) partida = depoisCorte - antes;
    if (decorrido > 0) fisica.push(depoisCorte - antes);
    if (prova && decorrido >= 0) estados.push(F.assinatura(sim));
    if (telas.length && decorrido > 0 && (decorrido - 1) % 60 === 0) {
      await new Promise(requestAnimationFrame);
      const queda = ligada ? agenda.quadro(sim, decorrido) : null;
      for (const t of telas) {
        const td = performance.now();
        desenharQuadro(t, k * F.PASSO * 1000 + 1_100, queda, prova);
        t.tempos.push(performance.now() - td);
        if (prova) t.pixels.push(await hashPixels(t.ctx));
      }
    }
    if (decorrido > 0 && decorrido % 600 === 0) progresso(decorrido / 60);
  }
  if (!limite && cortes.length !== agenda.cortes.length) throw Error("A agenda não completou os cortes");
  const assinatura = F.assinatura(sim), vivas = sim.bolinhas.filter((b) => b.viva).length;
  const saida = { id, n, ligada, t0, preparo: arred(preparo), partida: arred(partida),
    primeiro: resumo(fisica.slice(0, 60)), minuto: resumo(fisica),
    cortes: { total: cortes.length, primeiro: cortes[0], tempos: resumo(cortes.map((c) => c.ms)) },
    desenho: Object.fromEntries(telas.map((t) => [t.modo + "/" + t.vista, resumo(t.tempos)])),
    assinatura, vivas, ...(prova ? {
      estados, pixels: telas.map((t) => [t.modo, t.vista, t.pixels]),
      eventos: { quedas: sim.quedas, chegadas: sim.chegaram.map((b) => [b.id, b.tempo]) },
      blocosCaidos: Array.from(agenda.caidos),
    } : {}),
  };
  F.liberar(sim);
  for (const t of telas) { t.ctx.canvas.width = 1; t.ctx.canvas.remove(); }
  return saida;
}

export async function prepararQueda(imp, lerPista, id, n, janela, cache) {
  const F = await imp("fisica.js"), B = await imp("blocos.js");
  const R = (await imp("rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const inicioPreparo = performance.now();
  const analise = cache?.analise ?? B.montarPista(B.PISTAS_OFICIAIS[id] || await lerPista(id), { quantas: 1000 });
  if (!analise.ok) throw Error(JSON.stringify(analise.erros.slice(0, 3)));
  const pista = analise.pista;
  const lugares = cache?.lugares ?? (n ? lugaresEspalhados(F, pista, n - 1) : []);
  if (n && !cache?.lugares) {
    const { chegada } = pista, { entrada } = pista.blocos.find((b) => B.BLOCOS[b.tipo].final);
    const x = (chegada[0] + chegada[2]) / 2 - 50 * Math.cos(entrada.t);
    const y = (chegada[1] + chegada[3]) / 2 - 50 * Math.sin(entrada.t);
    const [ganhador] = F.lugaresNoCheckpoint(pista, [x, y], 1);
    if (!ganhador) throw Error("Final sem lugar para o checkpoint");
    lugares.push(ganhador);
  }
  if (cache) Object.assign(cache, { analise, lugares });
  const sim = F.criarSimulacao(R, pista, { quantas: n, lugares, semente: SEMENTE });
  if (sim.faltaram) throw Error(`Faltaram ${sim.faltaram} bolinhas`);
  const agenda = agendar(analise, B, F.PASSO, janela), preparo = performance.now() - inicioPreparo;
  return { F, pista, sim, agenda, preparo };
}

function lugaresEspalhados(F, pista, quantas) {
  const caminho = pista.caminho, distancias = [0], lugares = [], ocupados = new Map();
  for (let i = 1; i < caminho.length; i++) {
    const [x, y] = caminho[i], [a, b] = caminho[i - 1];
    distancias.push(distancias[i - 1] + Math.hypot(x - a, y - b));
  }
  const lado = 2.2 * F.RAIO, fim = distancias.at(-1);
  let trecho = 1;
  for (let i = 0; i < 64; i++) {
    const d = fim * (0.20 + 0.60 * i / 63);
    while (distancias[trecho] < d) trecho++;
    const [x, y] = caminho[trecho - 1], [a, b] = caminho[trecho];
    const f = (d - distancias[trecho - 1]) / (distancias[trecho] - distancias[trecho - 1]);
    const pontos = F.lugaresNoCheckpoint(pista, [x + (a - x) * f, y + (b - y) * f], 32);
    for (const q of pontos) {
      const [px, py] = q, j = Math.floor(px / lado), k = Math.floor(py / lado);
      let livre = true;
      for (let dj = -1; dj <= 1 && livre; dj++) for (let dk = -1; dk <= 1 && livre; dk++) {
        const perto = ocupados.get(`${j + dj},${k + dk}`);
        livre = !perto?.some(([u, v]) => Math.hypot(u - px, v - py) < lado);
      }
      if (!livre) continue;
      const chave = `${j},${k}`;
      if (!ocupados.has(chave)) ocupados.set(chave, []);
      ocupados.get(chave).push(q);
      lugares.push(q);
    }
  }
  if (lugares.length < quantas) throw Error(`Há ${lugares.length} posições separadas para ${quantas} bolinhas`);
  return Array.from({ length: quantas }, (_, i) => lugares[Math.floor(i * lugares.length / quantas)]);
}

function desenharQuadro(tela, agora, queda, prova) {
  if (!prova) return tela.desenhar(agora - 1_100, queda);
  // O próprio desenhador consulta o relógio para a cota de ladrilhos.
  // Para comparar pixels, base e candidata recebem o mesmo relógio.
  Object.defineProperty(performance, "now", { configurable: true, value: () => agora });
  try { tela.desenhar(agora - 1_100, queda); }
  finally { delete performance.now; }
}

// O editor não expõe d.queda na vista simples. Na bancada ela usa a mesma
// função do editor sobre as peças que ainda existem, sem animar a queda.
export function pistaSimples(pista, caidos) {
  if (!caidos?.size) return pista;
  const recorte = { ...pista };
  for (const [tipo, dono] of [["pisos", "blocoDoPiso"], ["paredes", "blocoDaParede"],
    ["obstaculos", "blocoDoObstaculo"], ["postes", "blocoDoPoste"]]) {
    recorte[tipo] = pista[tipo].filter((_, i) => !caidos.has(pista[dono][i]));
  }
  for (const tipo of ["turbos", "portais", "saidasDePortal", "bumpers", "caixas", "funis", "canhoes"]) {
    recorte[tipo] = pista[tipo].filter((p) => !caidos.has(p.bloco));
  }
  return recorte;
}

async function hashPixels(ctx) {
  const { width, height } = ctx.canvas, dados = ctx.getImageData(0, 0, width, height).data;
  return new Uint8Array(await crypto.subtle.digest("SHA-256", dados)).toHex();
}
