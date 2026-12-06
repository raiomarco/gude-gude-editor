import { caminhosDaPista, desenharBandeira, desenharCanhaoSimples, desenharChaoDaPista, desenharFaixasDaChegada, desenharFunilSimples, desenharParedesDaPista, desenharPortaisSimples, desenharSoltosSimples, fazerCamadas, paletaDoTema } from "./desenho.js";
import { RAIO, alturaDoQuique, alturaNoAr } from "./fisica.js";
import { CORES } from "./bolinhas.js";

const css = ([r, g, b], a = 1) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
export const SIM_VAZIO = { bolinhas: [], pedacos: [], rotores: [], caixas: null, porteira: false, passos: 0, largou: false, chegaram: [], sairam: [], tempo: 0 };

export function pintarBandeirasDoTeste(ctx, lista, cam, dpr, largura, altura) {
  if (!lista.length) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const b of lista) {
    const [sx, sy] = pontoNaTelaDoTeste(...b.p, cam, largura, altura);
    desenharBandeira(ctx, sx, sy, b.acesa ? (b.qual < 0 ? "#22c55e" : "#f59e0b") : "rgba(148, 163, 184, 0.75)", b.nome, b.acesa);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export function pontoNaTelaDoTeste(x, y, cam, largura, altura) {
  return [(x - cam.x) * cam.zoom + largura / 2, (y - cam.y) * cam.zoom + altura / 2];
}

const camadasDoTeste = fazerCamadas();
export function pintarBaseSimples(ctx, p, dpr, agora, cam) {
  const paleta = paletaDoTema(p.tema), z = cam.zoom * dpr, w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = css(paleta.terreno); ctx.fillRect(0, 0, w, h);
  ctx.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  // TESTE LEVE (03/12, pedido do usuário: "bem leve para PCs mais fracos"): o chão
  // e as paredes vêm PRONTOS, como no editor (fazerCamadas/caminhosDaPista em
  // editor.js) — antes o chão era montado 2 vezes por quadro (pintar e recortar
  // o turbo) e as paredes pintadas de novo a cada quadro
  const caminhos = caminhosDaPista(p), camadas = camadasDoTeste(p, paleta, p.tema, cam.zoom, dpr, agora);
  if (camadas) { ctx.drawImage(camadas.chao, camadas.x, camadas.y, camadas.w, camadas.h); ctx.lineJoin = "round"; ctx.lineCap = "round"; }
  else desenharChaoDaPista(ctx, caminhos, paleta);
  const segundos = agora / 1000;
  // (o turbo só aparece onde tem pista: recortado pelo chão — pedido do usuário, 30/11)
  if (p.turbos.length) { ctx.save(); ctx.clip(caminhos.pisos); }
  for (const t of p.turbos) {
    ctx.fillStyle = "rgba(245, 158, 11, 0.40)";
    ctx.beginPath(); t.poligono.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(...t.origem); ctx.rotate(t.angulo);
    ctx.fillStyle = "rgba(245, 158, 11, 0.95)";
    const ande = (segundos * 60) % 40;
    for (let x = 14 + ande - 40; x < t.comprimento - 18; x += 40) { if (x < 6) continue; ctx.beginPath(); ctx.moveTo(x, -12); ctx.lineTo(x + 14, 0); ctx.lineTo(x, 12); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  if (p.turbos.length) ctx.restore();
  if (camadas) ctx.drawImage(camadas.paredes, camadas.x, camadas.y, camadas.w, camadas.h);
  else desenharParedesDaPista(ctx, caminhos, paleta, 1.5 / cam.zoom);
}

// SIMPLES: o mesmo jeito do editor (sem sombra, sem relevo) + as bolinhas
export function desenharSimples(ctx, p, sim, fracao, dpr, agora, cam, base = null) {
  if (base) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(base, 0, 0);
    const z = cam.zoom * dpr, { width, height } = ctx.canvas;
    ctx.setTransform(z, 0, 0, z, width / 2 - cam.x * z, height / 2 - cam.y * z);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
  } else pintarBaseSimples(ctx, p, dpr, agora, cam);
  const paleta = paletaDoTema(p.tema), segundos = agora / 1000;
  // BUMPER e CAIXA: a caixa só até quebrar; depois, os pedaços (como a física)
  const inteiras = (p.caixas || []).filter((_, i) => !sim.caixas || !sim.caixas[i] || sim.caixas[i].quebrou === null);
  desenharSoltosSimples(ctx, { bumpers: p.bumpers, caixas: inteiras }, paleta, cam.zoom, false);
  // PORTAL (02/12): o Azul e o Rosa como no editor, sem a seta do Rosa (ela é só para montar)
  desenharPortaisSimples(ctx, p, cam.zoom, segundos, null, false);
  const agoraNaFisica = sim.passos + fracao;
  for (const pd of sim.pedacos || []) {
    if (pd.sumiu !== null || (pd.caiu !== null && agoraNaFisica - pd.caiu > 20)) continue;
    const parado = pd.corpo === null;
    const x = parado ? pd.x : pd.ax + (pd.x - pd.ax) * fracao, y = parado ? pd.y : pd.ay + (pd.y - pd.ay) * fracao;
    ctx.save(); ctx.translate(x, y); ctx.rotate(pd.g || 0);
    ctx.beginPath(); pd.forma.forEach(([fx, fy], i) => (i ? ctx.lineTo(fx, fy) : ctx.moveTo(fx, fy))); ctx.closePath();
    ctx.fillStyle = "#c08443"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#7a4f24"; ctx.stroke();
    ctx.restore();
  }
  // ROLETA: as pás no ângulo da física
  for (const ro of sim.rotores || []) {
    const ang = (ro.anterior ?? ro.angulo ?? 0) + ((ro.angulo ?? 0) - (ro.anterior ?? ro.angulo ?? 0)) * fracao;
    ctx.strokeStyle = css(paleta.paredeTopo); ctx.fillStyle = css(paleta.paredeTopo); ctx.lineWidth = ro.espessura;
    ctx.beginPath();
    for (let j = 0; j < ro.pas; j++) { const a = (j * Math.PI * 2) / ro.pas + ang; ctx.moveTo(ro.centro[0] + Math.cos(a) * ro.cubo, ro.centro[1] + Math.sin(a) * ro.cubo); ctx.lineTo(ro.centro[0] + Math.cos(a) * ro.braco, ro.centro[1] + Math.sin(a) * ro.braco); }
    ctx.stroke(); ctx.beginPath(); ctx.arc(ro.centro[0], ro.centro[1], ro.cubo, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of p.funis || []) desenharFunilSimples(ctx, f, paleta, cam.zoom);
  // CANHÃO (o mesmo desenho do editor) e as colunas do FINAL: ARCO
  for (const c of p.canhoes || []) desenharCanhaoSimples(ctx, c, paleta);
  if (p.arco) {
    ctx.fillStyle = css(paleta.paredeTopo);
    for (const [x, y] of [p.arco.a, p.arco.b]) { ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); }
  }
  if (p.chegada) desenharFaixasDaChegada(ctx, p.chegada, p.chegadaAtras);
  if (sim.porteira && p.porteira) { ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(p.porteira[0], p.porteira[1]); ctx.lineTo(p.porteira[2], p.porteira[3]); ctx.stroke(); }
  // as bolinhas (só a cor de cada uma); as do CANHÃO, no ar, por cima de
  // tudo, um pouco maiores e com a sombra no chão
  // (as do chão JUNTAS POR COR: um preenchimento por cor, não um por bolinha —
  // 03/12, teste leve; quem está no pulinho vem por cima, com a sombra)
  const voando = [], pulando = [], porCor = new Map();
  for (const b of sim.bolinhas) {
    if (!b.viva || b.tubo) continue;
    const x = b.ax + (b.x - b.ax) * fracao, y = b.ay + (b.y - b.ay) * fracao;
    if (b.voo) { voando.push([b, x, y]); continue; }
    // (o pulinho de quem bateu forte e a parede segurou: sombra no chão, bolinha em cima)
    const hq = b.quique ? alturaDoQuique(sim, b, fracao) * 0.9 : 0;
    if (hq) { pulando.push([b, x, y, hq]); continue; }
    const cor = CORES[b.skin] || CORES[1];
    let g = porCor.get(cor);
    if (!g) porCor.set(cor, (g = new Path2D()));
    g.moveTo(x + RAIO, y); g.arc(x, y, RAIO, 0, Math.PI * 2);
  }
  for (const [cor, g] of porCor) { ctx.fillStyle = cor; ctx.fill(g); }
  for (const [b, x, y, hq] of pulando) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)"; ctx.beginPath(); ctx.arc(x, y, RAIO, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CORES[b.skin] || CORES[1];
    ctx.beginPath(); ctx.arc(x, y - hq, RAIO, 0, Math.PI * 2); ctx.fill();
  }
  for (const [b, x, y] of voando) {
    const { h, arco } = alturaNoAr(sim, b, fracao), f = Math.min(1, arco / Math.max(1, b.voo.altura || 120));
    const sobe = h * 0.9;   // (a altura da física: canhão, pulinho da parede ou queda depois de um choque no ar)
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)"; ctx.beginPath(); ctx.arc(x, y, RAIO, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CORES[b.skin] || CORES[1];
    ctx.beginPath(); ctx.arc(x, y - sobe, RAIO * (1 + 0.3 * f), 0, Math.PI * 2); ctx.fill();
  }
}
