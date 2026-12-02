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

// 02/12 — Para os baldes da parede, guarda as caixas dos trechos uma vez.
// Quando chega uma bolinha num quadrado novo, só mede os trechos que a
// caixa não deixa descartar. A ordem segue a do caminho, inclusive no empate.
export function criarIndiceDeProgresso(segmentos) {
  function montar(de, ate) {
    if (ate - de <= 8) {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (let k = de; k < ate; k++) {
        const { x, y, dx, dy } = segmentos[k], bx = x + dx, by = y + dy;
        x1 = Math.min(x1, x, bx); y1 = Math.min(y1, y, by);
        x2 = Math.max(x2, x, bx); y2 = Math.max(y2, y, by);
      }
      return { x1, y1, x2, y2, de, ate };
    }
    const meio = (de + ate) >>> 1, a = montar(de, meio), b = montar(meio, ate);
    return { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1),
      x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2), a, b };
  }
  const raiz = montar(0, segmentos.length);
  const escala = Math.max(Math.abs(raiz.x1), Math.abs(raiz.y1), Math.abs(raiz.x2), Math.abs(raiz.y2));
  return (i, j) => {
    const x = (i + 0.5) * LADO_DA_CELULA, y = (j + 0.5) * LADO_DA_CELULA;
    // A caixa só serve para pular trabalho. Dá folga para o arredondamento
    // das pontas e da distância à caixa, sem afrouxar a seleção dos trechos.
    const folga = FOLGA_DA_PROJECAO + 16 * Number.EPSILON * Math.max(escala, Math.abs(x), Math.abs(y));
    const distanciaDaCaixa = (c) => Math.hypot(Math.max(0, c.x1 - x, x - c.x2), Math.max(0, c.y1 - y, y - c.y2));
    const distanciaDoTrecho = (s) => {
      const t = projetar(s, x, y);
      return Math.hypot(x - s.x - t * s.dx, y - s.y - t * s.dy);
    };
    let menor = Infinity;
    function maisPerto(c, distancia) {
      if (distancia > menor + folga) return;
      if (!c.a) {
        for (let k = c.de; k < c.ate; k++) menor = Math.min(menor, distanciaDoTrecho(segmentos[k]));
        return;
      }
      const a = distanciaDaCaixa(c.a), b = distanciaDaCaixa(c.b);
      if (a <= b) { maisPerto(c.a, a); maisPerto(c.b, b); }
      else { maisPerto(c.b, b); maisPerto(c.a, a); }
    }
    maisPerto(raiz, distanciaDaCaixa(raiz));
    const limite = menor + DIAGONAL + FOLGA_DA_PROJECAO;
    const candidatos = [];
    function recolher(c) {
      if (distanciaDaCaixa(c) > limite + folga) return;
      if (c.a) { recolher(c.a); recolher(c.b); return; }
      for (let k = c.de; k < c.ate; k++) {
        const s = segmentos[k];
        if (distanciaDoTrecho(s) <= limite) candidatos.push(s);
      }
    }
    recolher(raiz);
    return candidatos;
  };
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

export function celulaDeProgresso(segmentos, grade, i, j, selecionar = null) {
  const chave = `${i},${j}`, existente = grade.get(chave);
  if (existente) return existente;
  const lado = LADO_DA_CELULA, x = i * lado, y = j * lado;
  const candidatos = selecionar ? selecionar(i, j) : selecionarSegmentos(segmentos, i, j);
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
export function atualizarBaldesDeProgresso({ segmentos, grade, baldes, celulas, selecionar }, itens, incluir) {
  for (const b of itens) {
    const antes = celulas[b.id], apta = incluir(b);
    if (!apta && !antes) continue;
    const i = Math.floor(b.x / LADO_DA_CELULA), j = Math.floor(b.y / LADO_DA_CELULA);
    if (apta && antes?.i === i && antes.j === j) continue;
    const agora = apta ? celulaDeProgresso(segmentos, grade, i, j, selecionar) : null;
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
