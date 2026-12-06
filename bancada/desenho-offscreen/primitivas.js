export const largura = 420;
export const altura = 220;
export const nomeDaFonte = "tabler-icons";
export const fonte = 'url("/icones/fonts/tabler-icons.woff2") format("woff2")';

export function criarTextura(criar) {
  const tela = criar(29, 37);
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#ce933b";
  ctx.fillRect(0, 0, 29, 37);
  ctx.fillStyle = "rgba(19, 95, 172, 0.7)";
  ctx.beginPath();
  ctx.arc(15.3, 17.5, 11.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.clearRect(2, 11, 4, 9);
  return tela;
}

function caminho(ctx) {
  ctx.beginPath();
  ctx.moveTo(31.31, 17.5);
  ctx.bezierCurveTo(69.2, 2.4, 89.4, 45.5, 49.1, 66.1);
  ctx.arcTo(6.4, 72.5, 8.1, 33.2, 12.45);
  ctx.closePath();
}

const composicoes = ["source-over", "darken", "destination-in", "multiply", "destination-out", "source-atop"];
export const primitivas = {
  "drawImage(PNG)"(ctx, { imagem }) {
    ctx.drawImage(imagem, 0, 3, 27, 29, 17.25, 8.45, 88.55, 31.9);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(imagem, 7.05, 95.75, 60.4, 78.3);
  },
  "drawImage(canvas)"(ctx, { textura }) {
    ctx.drawImage(textura, 0, 3, 27, 29, 17.25, 8.45, 88.55, 31.9);
    ctx.globalAlpha = 0.61;
    ctx.drawImage(textura, 7.05, 95.75, 60.4, 78.3);
  },
  paths(ctx) {
    caminho(ctx);
    ctx.fillStyle = "rgba(239, 103, 51, .71)";
    ctx.fill();
    ctx.lineWidth = 2.65;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#41a6da";
    ctx.stroke();
    const p = new Path2D("M 122.6 26.4 Q 150.8 182.58 240.5 48.2 L 132.5 153.1 Z");
    ctx.fill(p, "evenodd");
    ctx.stroke(p);
  },
  gradientes(ctx) {
    const linear = ctx.createLinearGradient(2.37, 5.1, 186.2, 98.91);
    linear.addColorStop(0, "#3a771f");
    linear.addColorStop(.46, "rgba(205, 89, 116, .65)");
    linear.addColorStop(1, "transparent");
    ctx.fillStyle = linear;
    ctx.fillRect(5.2, 6.1, 241.3, 121.9);
    const radial = ctx.createRadialGradient(120, 57.3, 2.5, 140.5, 70.6, 70.3);
    radial.addColorStop(0, "#fffdeb");
    radial.addColorStop(1, "rgba(47, 16, 165, 0.15)");
    ctx.fillStyle = radial;
    ctx.fillRect(83.1, 23.8, 145.2, 115.7);
  },
  shadowBlur(ctx) {
    ctx.shadowColor = "rgba(95, 247, 255, .75)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 7.6;
    ctx.shadowOffsetY = 3.4;
    ctx.fillStyle = "#bcba4f";
    caminho(ctx);
    ctx.fill();
  },
  "filter blur"(ctx) {
    ctx.filter = "blur(6.35px)";
    if (ctx.filter !== "blur(6.35px)") throw Error("Filtro 2D indisponível");
    ctx.fillStyle = "rgba(71, 120, 143, .67)";
    caminho(ctx);
    ctx.fill();
  },
  composições(ctx, { criar, dpr }) {
    for (const [i, operacao] of composicoes.entries()) {
      const c = criar(60 * dpr, 100 * dpr);
      const g = c.getContext("2d");
      g.scale(dpr, dpr);
      g.fillStyle = "rgba(225, 66, 174, .72)";
      g.fillRect(5.6, 10.7, 40.5, 40.5);
      g.globalCompositeOperation = operacao;
      g.fillStyle = "rgba(29, 191, 239, .62)";
      g.beginPath();
      g.arc(34.3, 37.2, 18.1, 0, 2 * Math.PI);
      g.fill();
      ctx.drawImage(c, 58 * i + 4, 9, 60, 100);
    }
  },
  "texto (system-ui)"(ctx) {
    ctx.textBaseline = "top";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.fillStyle = "#eaeeff";
    ctx.fillText("Início 0123456789 — Maratona", 11.6, 15.7);
  },
  "texto (FontFace)"(ctx) {
    ctx.textBaseline = "top";
    ctx.font = '44px "tabler-icons"';
    ctx.fillStyle = "#ffcd43";
    ctx.fillText("\uf67a", 15.25, 17.7);
  },
  "createPattern(canvas)"(ctx, { textura }) {
    const repetir = ctx.createPattern(textura, "repeat");
    repetir.setTransform(new DOMMatrix().translate(4.3, 13.7).rotate(23).scale(.77));
    ctx.fillStyle = repetir;
    ctx.fillRect(5.3, 11.5, 123.9, 187.5);
  },
  "createPattern(PNG)"(ctx, { imagem }) {
    pintarPadraoDeImagem(ctx, imagem);
  },
  "createPattern(ImageBitmap)"(ctx, { bitmap }) {
    pintarPadraoDeImagem(ctx, bitmap);
  },
};

function pintarPadraoDeImagem(ctx, imagem) {
  ctx.fillStyle = ctx.createPattern(imagem, "repeat");
  ctx.fillRect(143.3, 15.85, 211.2, 163.45);
}

export function pintar(tela, nome, recursos) {
  const ctx = tela.getContext("2d");
  ctx.scale(recursos.dpr, recursos.dpr);
  primitivas[nome](ctx, recursos);
  return ctx;
}
