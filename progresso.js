// 02/12 — Projeção no caminho para quem consulta a mesma pista muitas
// vezes (por exemplo, o Top 10). Monte a consulta uma vez por pista.
export const LADO_DA_CELULA = 64, FOLGA_DA_PROJECAO = 1e-7;
const DIAGONAL = Math.SQRT2 * LADO_DA_CELULA;
export function segmentosDoCaminho(caminho) {
  const segmentos = [];
  let de = 0;
  for (let i = 1; i < caminho.length; i++) {
    const [x, y] = caminho[i - 1], [bx, by] = caminho[i];
    const dx = bx - x, dy = by - y, l2 = dx * dx + dy * dy || 1, l = Math.sqrt(l2);
    segmentos.push({ x, y, dx, dy, l2, l, de, ate: de + l });
    de += l;
  }
  return segmentos;
}
export function projetar(s, x, y) {
  return Math.max(0, Math.min(1, ((x - s.x) * s.dx + (y - s.y) * s.dy) / s.l2));
}
export function selecionarSegmentos(segmentos, i, j) {
  const cx = (i + 0.5) * LADO_DA_CELULA, cy = (j + 0.5) * LADO_DA_CELULA;
  let menor = Infinity;
  const distancias = segmentos.map((s) => {
    const t = projetar(s, cx, cy);
    const d = Math.hypot(cx - s.x - t * s.dx, cy - s.y - t * s.dy);
    menor = Math.min(menor, d);
    return d;
  });
  // Do centro para qualquer ponto da célula, um segmento pode se
  // aproximar meia diagonal e o vencedor no centro se afastar outro
  // tanto. Quem perde por mais que a diagonal nunca vence ali.
  const limite = menor + DIAGONAL + FOLGA_DA_PROJECAO;
  return segmentos.filter((_, k) => distancias[k] <= limite);
}

export function projetarProgresso(segmentos, x, y) {
  // Mesma conta e ordem de distanciaNoCaminho: no empate fica o primeiro.
  let menor = Infinity, onde = 0;
  for (const s of segmentos) {
    const t = projetar(s, x, y), d = Math.hypot(x - s.x - t * s.dx, y - s.y - t * s.dy);
    if (d < menor) { menor = d; onde = s.de + t * s.l; }
  }
  return onde;
}

export function criarProgressoNoCaminho(pista) {
  const segmentos = segmentosDoCaminho(pista?.caminho || []), grade = new Map();
  return ([x, y]) => {
    const i = Math.floor(x / LADO_DA_CELULA), j = Math.floor(y / LADO_DA_CELULA), chave = `${i},${j}`;
    let candidatos = grade.get(chave);
    if (!candidatos) {
      candidatos = selecionarSegmentos(segmentos, i, j);
      grade.set(chave, candidatos);
    }
    return projetarProgresso(candidatos, x, y);
  };
}

export function indiceDaFrente(segmentos, indice, p) {
  let i = indice;
  while (i + 1 < segmentos.length && segmentos[i].ate < p) i++;
  while (i > 0 && segmentos[i - 1].ate >= p) i--;
  return i;
}
