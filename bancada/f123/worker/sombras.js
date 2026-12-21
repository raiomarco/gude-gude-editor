import { BEIRADA, ESPESSURA } from "./fisica.js";

const preto = (a) => `rgba(0, 0, 0, ${a})`;

export function caminhoDosPisos(g, pisos) {
  g.beginPath();
  for (const p of pisos) { g.moveTo(...p[0]); for (let i = 1; i < p.length; i++) g.lineTo(...p[i]); g.closePath(); }
}
export function caminhoDasParedes(g, paredes, dx = 0, dy = 0) {
  g.beginPath();
  for (const [x1, y1, x2, y2] of paredes) { g.moveTo(x1 + dx, y1 + dy); g.lineTo(x2 + dx, y2 + dy); }
}
export const MARGEM = 1400;
export function camada(caixa, escala, desenhar) {
  const x0 = caixa.x1 - MARGEM, y0 = caixa.y1 - MARGEM, w = caixa.x2 - caixa.x1 + 2 * MARGEM, h = caixa.y2 - caixa.y1 + 2 * MARGEM;
  const s = Math.min(escala, Math.sqrt(9e6 / (w * h)));
  const c = typeof document === "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  const g = c.getContext("2d");
  g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
  desenhar(g, s);
  return { canvas: c, x0, y0, w, h };
}
export function pisosOrientados(pista) {
  // (todos no MESMO sentido — 02/12, ENCONTRO DE PISTAS: o chão é pintado num
  // caminho só, e dois pisos de sentidos contrários se sobrepondo se anulam:
  // ficava um buraco mostrando a lateral onde uma pista entra na outra)
  const area = (q) => { let a = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) a += (q[j][0] - q[i][0]) * (q[j][1] + q[i][1]); return a; };
  return (pista.pisos || pista.zonas.map((z) => z.poligono)).map((q) => (area(q) < 0 ? [...q].reverse() : q));
}
export function sombrasDoPiso(pista, v, pisos = pisosOrientados(pista)) {
  const L = [Math.cos((v.luz * Math.PI) / 180), Math.sin((v.luz * Math.PI) / 180)];
  // 2) As sombras no piso: o escurecido junto às paredes e a sombra das
  //    paredes, das pedras e dos pinos (só dentro do piso)
  return camada(pista.caixa, 0.6, (g, s) => {
    g.save();
    caminhoDosPisos(g, pisos);
    g.lineWidth = BEIRADA * 2; g.lineJoin = "round";
    g.clip();  // (o contorno grosso não entra no recorte: a beirada fica sem sombra, tudo bem)
    g.filter = `blur(${(6 * s).toFixed(2)}px)`;
    g.lineCap = "round"; g.lineJoin = "round";
    caminhoDasParedes(g, pista.paredes);
    g.strokeStyle = preto(0.28 * v.sombra + 0.06); g.lineWidth = ESPESSURA + 14; g.stroke();
    const sx = L[0] * v.parede * 0.9 * v.comprimento, sy = L[1] * v.parede * 0.9 * v.comprimento;
    g.filter = `blur(${(3 * s).toFixed(2)}px)`;
    caminhoDasParedes(g, pista.paredes, sx * 0.5, sy * 0.5);
    g.strokeStyle = preto(0.5 * v.sombra); g.lineWidth = ESPESSURA + v.parede * 0.6 * v.comprimento; g.stroke();
    g.fillStyle = preto(0.5 * v.sombra);
    for (const o of pista.obstaculos || []) { g.beginPath(); o.forEach((q, i) => (i ? g.lineTo(q[0] + sx, q[1] + sy) : g.moveTo(q[0] + sx, q[1] + sy))); g.closePath(); g.fill(); }
    const px = L[0] * v.poste * 0.9 * v.comprimento, py = L[1] * v.poste * 0.9 * v.comprimento;
    g.beginPath();
    for (const [x, y, r] of pista.postes || []) { g.moveTo(x + px * 0.6 + r * 1.1, y + py * 0.6); g.arc(x + px * 0.6, y + py * 0.6, r * 1.1, 0, Math.PI * 2); }
    g.fill();
    g.restore();
  });
}
