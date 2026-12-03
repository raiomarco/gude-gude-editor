import { prepararQueda } from "./queda.mjs";
import { agendar } from "./agendador.mjs";

const [largura, altura] = [1280, 720];
const relogio = performance.now.bind(performance);
const modulo = (lado, nome) => import("/" + lado + "/" + nome);
const lerPista = async nome => (await fetch("/pistas/" + nome + ".json")).json();

export async function rodar({ id, n, vista, dpr, lado, limite, perfil, prova, janelas, estado, navegador, aquecimento }) {
  const { F, pista, sim, agenda, preparo } = await prepararQueda(f => modulo("base", f), lerPista, id, n);
  sim.bolinhas.forEach(b => { b.skin = 1 + b.id % 5; });
  const lados = prova ? ["base", "candidata"] : [lado];
  const cam = { x: (pista.caixa.x1 + pista.caixa.x2) / 2, y: (pista.caixa.y1 + pista.caixa.y2) / 2,
    zoom: Math.min(largura / (pista.caixa.x2 - pista.caixa.x1 + 200), altura / (pista.caixa.y2 - pista.caixa.y1 + 200)) };
  const telas = [];
  for (const versao of lados) {
    const D = await modulo(versao, "desenho.js");
    const canvas = document.createElement("canvas");
    canvas.width = largura * dpr;
    canvas.height = altura * dpr;
    canvas.style.cssText = `width:${largura}px;height:${altura}px;display:block`;
    document.body.append(canvas);
    const d = D.criarDesenho(pista, { tema: pista.tema });
    telas.push({ d, ctx: canvas.getContext("2d"), desenhar: D.desenharQuadro });
  }
  const medirTela = (t, agora, queda, fracao) => {
    t.d.queda = queda;
    t.desenhar(t.d, t.ctx, cam, largura * dpr, altura * dpr, dpr, sim, fracao, agora);
  };
  const desenhar = (agora, queda, fracao = 1) => {
    if (!prova) {
      globalThis.fases = perfil ? {} : null;
      const antes = relogio();
      medirTela(telas[0], agora, queda, fracao);
      const ms = relogio() - antes;
      const fases = globalThis.fases;
      globalThis.fases = null;
      return perfil ? { ms, fases } : { ms };
    }
    Object.defineProperty(performance, "now", { configurable: true, value: () => 10_000 + agora });
    try { for (const t of telas) medirTela(t, agora, queda, fracao); }
    finally { delete performance.now; }
  };
  if (vista === "segue") {
    const [x, y] = agenda.foco();
    Object.assign(cam, { x, y, zoom: 0.55 });
  }
  for (let i = aquecimento; i > 0; i--) {
    await new Promise(requestAnimationFrame);
    desenhar(-i * F.PASSO * 1000, null);
  }
  F.largar(sim);
  const quadros = [], pixels = [], fisica = [];
  const ler = prova && new OffscreenCanvas(largura * dpr, altura * dpr).getContext("2d", { willReadFrequently: true });
  const amostra = prova && momentosDaProva(agenda.cortes, limite);
  const ultimasJanelas = janelas && new Set([...amostra.keys()].flatMap(passo =>
    Array.from({ length: 4 }, (_, i) => passo - i)));
  const [w, h] = [largura * dpr, altura * dpr];
  let t0 = n ? null : 300;
  for (let k = 1; t0 === null || k <= t0 + limite; k++) {
    const inicio = relogio();
    F.passo(sim);
    if (t0 === null && sim.chegaram.length) t0 = sim.passos;
    if (k > 1200 && t0 === null) throw Error("Sem ganhador pelo checkpoint");
    const passo = t0 === null ? -1 : k - t0;
    const corte = agenda.avancar(sim, F, passo, true);
    const msFisica = relogio() - inicio;
    if (estado && passo >= 0) fisica.push(F.assinatura(sim));
    if (passo <= 0 || (ultimasJanelas && !corte && !ultimasJanelas.has(passo))) continue;
    const queda = agenda.quadro(sim, passo);
    if (vista === "segue") {
      const [x, y] = agenda.foco();
      Object.assign(cam, { x, y });
    }
    if (navegador === "raf") await new Promise(requestAnimationFrame);
    const fracao = prova && passo % 2 ? 0.375 : 1;
    const tempo = desenhar(k * F.PASSO * 1000, queda, fracao);
    if (!prova) quadros.push({ passo, corte, tremendo: queda.tremendo.length, msFisica, ...tempo });
    if (amostra?.has(passo)) {
      const [a, b] = telas.map(t => {
        ler.clearRect(0, 0, w, h);
        ler.drawImage(t.ctx.canvas, 0, 0);
        return ler.getImageData(0, 0, w, h).data;
      });
      const diff = diferenca(a, b, w);
      const sha = await Promise.all([a, b].map(async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex()));
      pixels.push({ passo, fase: amostra.get(passo), corte, fracao, ...diff, sha });
    }
    if (passo % 300 === 0) {
      await globalThis.andamento(passo);
      if (navegador === "lotes") await new Promise(requestAnimationFrame);
    }
  }
  const camada = telas[0].d.sombraDaPlataforma.canvas;
  const resultado = { id, n, vista, lado, dpr, limite, preparo, t0, quadros, pixels, fisica,
    assinatura: F.assinatura(sim), caidos: [...agenda.caidos], camada: [camada.width, camada.height],
    eventos: { chegadas: sim.chegaram.map(b => [b.id, b.tempo]), quedas: sim.quedas } };
  F.liberar(sim);
  return resultado;
}

// Isola o apagamento no canvas de origem. A leitura é feita em outro canvas
// para o Chromium não trocar o backend do canvas de sombra sob teste.
export async function rodarCamada({ id, limite, visual }) {
  const B = await modulo("base", "blocos.js");
  const analise = B.montarPista(B.PISTAS_OFICIAIS[id] || await lerPista(id), { quantas: 1000 });
  if (!analise.ok) throw Error(JSON.stringify(analise.erros));
  const { pista } = analise, agenda = agendar(analise, B, 1 / 60);
  const amostras = await Promise.all(["base", "candidata"].map(async lado => {
    const D = await modulo(lado, "desenho.js");
    const d = D.criarDesenho(pista, { tema: pista.tema, ...visual });
    return { d, tirar: D.tirarBlocoDoDesenho, canvas: d.sombraDaPlataforma.canvas };
  }));
  const { width: w, height: h } = amostras[0].canvas;
  const ler = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  const compor = canvas => { ler.clearRect(0, 0, w, h); ler.drawImage(canvas, 0, 0); };
  const cortes = [];
  for (const { id: bloco, fim: passo } of agenda.cortes.slice(0, limite)) {
    let ref;
    const tempos = [];
    for (const { d, tirar, canvas } of amostras) {
      compor(canvas);
      const a = relogio();
      tirar(d, bloco, 1, 1, {}, false);
      const b = relogio();
      compor(canvas);
      const c = relogio();
      const rgba = ler.getImageData(0, 0, w, h).data;
      tempos.push({ apagar: b - a, compor: c - b });
      if (ref) cortes.push({ bloco, passo, ...diferenca(ref, rgba, w), base: tempos[0], candidata: tempos[1] });
      ref = rgba;
    }
  }
  return { id, camada: [w, h], cortes };
}

function momentosDaProva(cortes, limite) {
  const marcas = new Map();
  const ate = cortes.filter(c => c.fim <= limite);
  const alvos = new Set([...ate.slice(0, 4), ...ate.slice(-4), ...ate.filter((_, i) => i % 23 === 0)]);
  for (const { fim } of alvos) {
    for (const [delta, fase] of [[-1, "tremor"], [0, "corte"], [9, "fade"], [16, "depois"]]) {
      const passo = fim + delta;
      if (passo >= 1 && passo <= limite) marcas.set(passo, fase);
    }
  }
  marcas.set(limite, marcas.get(limite) || "fim");
  return marcas;
}

function diferenca(a, b, largura) {
  let pixels = 0;
  const canais = [0, 0, 0, 0], caixa = [largura, a.length / 4 / largura, -1, -1];
  const u = new Uint32Array(a.buffer), v = new Uint32Array(b.buffer);
  for (let i = 0; i < u.length; i++) {
    if (u[i] === v[i]) continue;
    pixels++;
    const x = i % largura, y = Math.floor(i / largura);
    caixa[0] = Math.min(caixa[0], x); caixa[1] = Math.min(caixa[1], y);
    caixa[2] = Math.max(caixa[2], x); caixa[3] = Math.max(caixa[3], y);
    for (let c = 0; c < 4; c++) canais[c] = Math.max(canais[c], Math.abs(a[4 * i + c] - b[4 * i + c]));
  }
  return { pixels, canais, caixa: pixels ? caixa : null, percentual: 100 * pixels / u.length };
}
