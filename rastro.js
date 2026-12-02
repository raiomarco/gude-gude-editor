// 02/12 — O rastro da proposta é tinta no piso. Os ladrilhos dele ficam
// separados dos da plataforma: andar com a parede não refaz a pista.
const TAMANHO = 1024, PIXELS = 256, MEIA_FAIXA = 110;
const COR = "#9c1533", OPACIDADE = 0.32;
const chave = (i, j) => `${i},${j}`;

function porQuadrado(x1, y1, x2, y2, fn) {
  for (let i = Math.floor(x1 / TAMANHO); i <= Math.floor(x2 / TAMANHO); i++) {
    for (let j = Math.floor(y1 / TAMANHO); j <= Math.floor(y2 / TAMANHO); j++) fn(i, j);
  }
}
export function recortarPelosPisos(ctx, pisos) {
  ctx.beginPath();
  for (const q of pisos) {
    ctx.moveTo(...q[0]);
    for (let i = 1; i < q.length; i++) ctx.lineTo(...q[i]);
    ctx.closePath();
  }
  ctx.clip();
}
function prepararTraco(ctx) {
  ctx.strokeStyle = COR;
  ctx.lineWidth = MEIA_FAIXA * 2;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
}
function tracarTrecho(ctx, s, inicio, fim) {
  const a = (Math.max(inicio, s.de) - s.de) / s.l, b = (Math.min(fim, s.ate) - s.de) / s.l;
  ctx.moveTo(s.x + a * s.dx, s.y + a * s.dy);
  ctx.lineTo(s.x + b * s.dx, s.y + b * s.dy);
}

// Hipótese para a bancada: todo quadro refaz o rastro e monta o recorte
// com os pisos da pista inteira. A geometria pintada é a mesma dos ladrilhos.
function redesenharRastro(ctx, parede, pisos, p) {
  ctx.save();
  recortarPelosPisos(ctx, pisos);
  ctx.globalAlpha = OPACIDADE;
  prepararTraco(ctx);
  for (const s of parede.segmentos) {
    if (s.de >= p) break;
    if (s.ate > parede.inicio) tracarTrecho(ctx, s, parede.inicio, p);
  }
  ctx.stroke();
  ctx.restore();
}
function prepararLadrilhos(parede, pisos) {
  const grade = new Map();
  for (const s of parede.segmentos) {
    if (s.ate <= parede.inicio) continue;
    const x = s.x + s.dx, y = s.y + s.dy, folga = MEIA_FAIXA + 4;
    porQuadrado(Math.min(s.x, x) - folga, Math.min(s.y, y) - folga,
      Math.max(s.x, x) + folga, Math.max(s.y, y) + folga, (i, j) => {
        const k = chave(i, j);
        if (!grade.has(k)) grade.set(k, { trechos: [], pisos: [], cursor: 0, pintado: parede.inicio, canvas: null });
        grade.get(k).trechos.push(s);
      });
  }
  for (const q of pisos) {
    const xs = q.map(([x]) => x), ys = q.map(([, y]) => y);
    porQuadrado(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (i, j) => {
      grade.get(chave(i, j))?.pisos.push(q);
    });
  }
  return grade;
}
function abrirLadrilho(t, x, y) {
  const c = document.createElement("canvas");
  c.width = c.height = PIXELS;
  t.canvas = c;
  t.ctx = c.getContext("2d");
  const z = PIXELS / TAMANHO;
  t.ctx.setTransform(z, 0, 0, z, -x * z, -y * z);
  recortarPelosPisos(t.ctx, t.pisos);
}
function pintarLadrilho(t, p) {
  if (t.pintado >= p || t.cursor >= t.trechos.length || t.trechos[t.cursor].de >= p) return;
  const { ctx, trechos } = t;
  prepararTraco(ctx);
  for (; t.cursor < trechos.length; t.cursor++) {
    const s = trechos[t.cursor];
    if (s.de >= p) break;
    tracarTrecho(ctx, s, t.pintado, p);
    if (s.ate > p) break;
  }
  // Tinta opaca no ladrilho e transparência na hora de mostrar. As
  // passadas não deixam o encontro de dois traços mais vermelho.
  ctx.stroke();
  t.pintado = p;
}
function desenharLadrilhos(ctx, parede, pisos, cam, w, h, p) {
  const grade = parede.ladrilhos ||= prepararLadrilhos(parede, pisos);
  const visiveis = parede.ladrilhosUsados ||= new Set();
  ctx.save();
  ctx.globalAlpha = OPACIDADE;
  porQuadrado(cam.x - w / 2, cam.y - h / 2, cam.x + w / 2, cam.y + h / 2, (i, j) => {
    const t = grade.get(chave(i, j));
    if (!t?.pisos.length || t.trechos[0].de >= p) return;
    const x = i * TAMANHO, y = j * TAMANHO;
    if (!t.canvas) abrirLadrilho(t, x, y);
    else visiveis.delete(t);
    visiveis.add(t);
    pintarLadrilho(t, p);
    ctx.drawImage(t.canvas, x, y, TAMANHO, TAMANHO);
  });
  ctx.restore();
  // A câmera pode ir até o fim da Maratona no zoom de perto. Guarda só
  // os ladrilhos recentes e refaz um recorte se ela voltar lá atrás.
  const limite = Math.max(64, (Math.ceil(w / TAMANHO) + 1) * (Math.ceil(h / TAMANHO) + 1));
  for (const t of visiveis) {
    if (visiveis.size <= limite) break;
    visiveis.delete(t);
    t.canvas = t.ctx = null;
    t.pintado = parede.inicio;
    t.cursor = 0;
  }
}

// Na pista toda, centenas de drawImage custam mais que a tinta. Guarda
// uma única imagem em escala de mapa e usa os ladrilhos quando aproxima.
function prepararMapa(parede, pisos, caixa) {
  const { x1, y1, x2, y2 } = caixa, w = x2 - x1, h = y2 - y1;
  const z = Math.min(0.08, 1536 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * z); canvas.height = Math.ceil(h * z);
  const g = canvas.getContext("2d");
  const zx = canvas.width / w, zy = canvas.height / h;
  g.setTransform(zx, 0, 0, zy, -x1 * zx, -y1 * zy);
  recortarPelosPisos(g, pisos);
  const cursor = parede.segmentos.findIndex((s) => s.ate > parede.inicio);
  return { canvas, ctx: g, trechos: parede.segmentos, cursor, pintado: parede.inicio };
}
function desenharMapa(ctx, parede, pisos, caixa, p) {
  const { x1, y1, x2, y2 } = caixa;
  const mapa = parede.mapa ||= prepararMapa(parede, pisos, caixa);
  pintarLadrilho(mapa, p);
  ctx.save();
  ctx.globalAlpha = OPACIDADE;
  ctx.drawImage(mapa.canvas, x1, y1, x2 - x1, y2 - y1);
  ctx.restore();
}

// 02/12 — Monta o recorte e a grade quando abre o Testar. A tinta só
// começa a aparecer quando a parede anda, e os ladrilhos ainda abrem sob demanda.
export function prepararRastro(parede, { pisos, caixa }) {
  if (parede?.rastro !== "ladrilhos" || !pisos?.length) return;
  parede.ladrilhos ||= prepararLadrilhos(parede, pisos);
  if (caixa?.x2 > caixa?.x1 && caixa.y2 > caixa.y1) parede.mapa ||= prepararMapa(parede, pisos, caixa);
}

export function desenharRastro(ctx, parede, pista, cam, w, h, p) {
  const { pisos, caixa } = pista;
  if (p <= parede.inicio || !pisos?.length) return;
  if (parede.rastro === "inteiro") redesenharRastro(ctx, parede, pisos, p);
  else if (cam.zoom < 0.08 && caixa?.x2 > caixa?.x1 && caixa.y2 > caixa.y1) desenharMapa(ctx, parede, pisos, caixa, p);
  else desenharLadrilhos(ctx, parede, pisos, cam, w, h, p);
}
