// 02/12 — Projeção no caminho para quem consulta a mesma pista muitas
// vezes (por exemplo, o Top 10). Monte a consulta uma vez por pista.
export const LADO_DA_CELULA = 64, FOLGA_DA_PROJECAO = 1e-7;
const DIAGONAL = Math.SQRT2 * LADO_DA_CELULA;
const TAMANHO_DO_BALDE = 128;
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

// A janela acompanha o segmento anterior sem cruzar a pista inteira.
// Um salto para longe pode dar outro progresso que a projeção exata.
export function progressoNaJanela(segmentos, x, y, anterior, k = 8) {
  const fim = segmentos.length - 1;
  const de = anterior == null ? 0 : Math.max(0, anterior - k);
  const ate = anterior == null ? fim : Math.min(fim, anterior + k);
  let menor = Infinity, indice = de, andou = 0;
  for (let i = de; i <= ate; i++) {
    const s = segmentos[i], t = projetar(s, x, y);
    const d = Math.hypot(x - s.x - t * s.dx, y - s.y - t * s.dy);
    if (d < menor) { menor = d; indice = i; andou = s.de + t * s.l; }
  }
  return { indice, andou };
}

export function celulaDeProgresso(segmentos, grade, i, j) {
  const chave = `${i},${j}`, existente = grade.get(chave);
  if (existente) return existente;
  const lado = LADO_DA_CELULA, x = i * lado, y = j * lado;
  const candidatos = selecionarSegmentos(segmentos, i, j);
  let min = Infinity, max = -Infinity;
  for (const s of candidatos) {
    const a = projetar(s, s.dx >= 0 ? x : x + lado, s.dy >= 0 ? y : y + lado);
    const b = projetar(s, s.dx >= 0 ? x + lado : x, s.dy >= 0 ? y + lado : y);
    min = Math.min(min, s.de + a * s.l);
    max = Math.max(max, s.de + b * s.l);
  }
  min -= FOLGA_DA_PROJECAO; max += FOLGA_DA_PROJECAO;
  const cel = { i, j, candidatos, min, max, balde: baldeDeProgresso(min) };
  grade.set(chave, cel);
  return cel;
}

export const baldeDeProgresso = (p) => Math.floor(p / TAMANHO_DO_BALDE);
export function atualizarBaldesDeProgresso({ segmentos, grade, baldes, celulas }, itens, incluir) {
  for (const b of itens) {
    const antes = celulas[b.id], apta = incluir(b);
    const i = Math.floor(b.x / LADO_DA_CELULA), j = Math.floor(b.y / LADO_DA_CELULA);
    if (apta && antes?.i === i && antes.j === j) continue;
    const agora = apta ? celulaDeProgresso(segmentos, grade, i, j) : null;
    if (antes?.balde !== agora?.balde) {
      if (antes) {
        const lista = baldes.get(antes.balde);
        lista.delete(b);
        if (!lista.size) baldes.delete(antes.balde);
      }
      if (agora) {
        if (!baldes.has(agora.balde)) baldes.set(agora.balde, new Set());
        baldes.get(agora.balde).add(b);
      }
    }
    celulas[b.id] = agora;
  }
}

export const DURACAO_DA_FRENTE = 60; // segundos simulados após o primeiro ganhador
export function progressoDaFrente(comprimento, passosDesdeInicio, duracaoDoPasso, duracaoDaTravessia = DURACAO_DA_FRENTE) {
  const passosDaTravessia = Math.round(duracaoDaTravessia / duracaoDoPasso);
  return comprimento * Math.max(0, Math.min(1, passosDesdeInicio / passosDaTravessia));
}
export function indiceDaFrente(segmentos, indice, p) {
  let i = indice;
  while (i + 1 < segmentos.length && segmentos[i].ate < p) i++;
  while (i > 0 && segmentos[i - 1].ate >= p) i--;
  return i;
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
