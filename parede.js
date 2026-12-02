// 02/12 — Parede da morte do Testar. O minuto e o gatilho vêm do relato
// do Marco. O resto da regra fica a confirmar pelo VOD/Felps.
import { LADO_DA_CELULA as LADO, atualizarBaldesDeProgresso, baldeDeProgresso, celulaDeProgresso, criarIndiceDeProgresso, indiceDaFrente,
  progressoDaFrente, progressoNaJanela, projetarProgresso as progresso, segmentosDoCaminho } from "./progresso.js";

const celulaDaParede = (parede, i, j) => celulaDeProgresso(parede.segmentos, parede.grade, i, j, parede.selecionar);
function ficouAtras(parede, b, cel) {
  if (cel) {
    if (cel.min >= parede.atual) return false;
    if (cel.max < parede.atual) return true;
  }
  return consultarProgresso(parede, b, cel) < parede.atual;
}
export function consultarProgresso(parede, b, cel = null) {
  const { estrategia, segmentos } = parede, { x, y } = b;
  if (estrategia === "ingenua" && parede.consultaIngenua) return parede.consultaIngenua([x, y]);
  if (estrategia === "janela") {
    // 02/12 — A janela usa o segmento da última consulta. Sem uma busca
    // global, seguir o trecho antigo é uma escolha de regra em saltos.
    const encontrado = progressoNaJanela(segmentos, x, y, parede.ultimos[b.id]);
    parede.ultimos[b.id] = encontrado.indice;
    return encontrado.andou;
  }
  if (estrategia === "raster") {
    const i = Math.floor(x / LADO), j = Math.floor(y / LADO);
    const amostras = parede.raster.get(`${i},${j}`);
    if (amostras) return amostras[Math.floor((y - j * LADO) / 16) * 4 + Math.floor((x - i * LADO) / 16)];
  }
  if (!cel && parede.grade) cel = celulaDaParede(parede, Math.floor(x / LADO), Math.floor(y / LADO));
  return progresso(cel ? cel.candidatos : segmentos, x, y);
}

function montarRaster(parede, pisos) {
  // 02/12 — Só os quadrados com chão ganham amostras de 16 px. Guardar toda
  // a caixa da Maratona gastaria memória também nas áreas vazias.
  const grade = new Map();
  for (const p of pisos) {
    const xs = p.map(([x]) => x), ys = p.map(([, y]) => y);
    for (let i = Math.floor(Math.min(...xs) / LADO); i <= Math.floor(Math.max(...xs) / LADO); i++) {
      for (let j = Math.floor(Math.min(...ys) / LADO); j <= Math.floor(Math.max(...ys) / LADO); j++) {
        const chave = `${i},${j}`;
        if (grade.has(chave)) continue;
        const { candidatos } = celulaDaParede(parede, i, j), amostras = new Float32Array(16);
        for (let k = 0; k < 16; k++) amostras[k] = progresso(candidatos, i * LADO + (k % 4) * 16 + 8, j * LADO + (k >>> 2) * 16 + 8);
        grade.set(chave, amostras);
        parede.grade.delete(chave);
      }
    }
  }
  return grade;
}
const podeMorrer = (b) => b.viva && !b.voo && !b.tubo;

// 02/12 — A grade é calculada na primeira visita a cada quadrado e depois
// vale para toda a corrida. Os baldes acompanham a troca de quadrado: dá
// para pular quem está longe da parede mesmo se ela avançar vários baldes
// num passo ou se uma bolinha voltar por um quique. A ordem das mortes é
// sempre a dos IDs, igual à varredura direta.
function mortesNosBaldes(sim, parede, eliminar) {
  const { baldes, celulas } = parede;
  const limite = baldeDeProgresso(parede.atual), mortes = [];
  for (const [balde, lista] of baldes) {
    if (balde > limite) continue;
    for (const b of lista) if (ficouAtras(parede, b, celulas[b.id])) mortes.push(b);
  }
  mortes.sort((a, b) => a.id - b.id);
  for (const b of mortes) eliminar(sim, b, parede);
}

export function criarParedeDaMorte(sim, {
  estrategia = "baldes", retirada = "imediata", fade = "original",
  timerNaLargada = false, avanco = null, consultaIngenua = null,
  rota = "indice", rastro = "ladrilhos",
} = {}) {
  const segmentos = segmentosDoCaminho(sim.pista.caminho || []);
  if (!segmentos.length) return null;
  const parede = {
    segmentos, fim: segmentos.at(-1).ate, inicio: 0, atual: 0, anterior: 0, visivel: false,
    estrategia, retirada, fade, timerNaLargada, passoInicial: null, avanco, consultaIngenua,
    caminho: sim.pista.caminho, rota, rastro, indice: 0,
    grade: ["grade", "baldes", "raster"].includes(estrategia) ? new Map() : null,
    ultimos: estrategia === "janela" ? [] : null,
    baldes: estrategia === "baldes" ? new Map() : null,
    celulas: estrategia === "baldes" ? [] : null,
    selecionar: estrategia === "baldes" ? criarIndiceDeProgresso(segmentos) : null,
    corpos: retirada === "imediata" ? null : [], primeiroCorpo: 0,
  };
  // 02/12 — Já tem os lugares da largada. Enche os primeiros baldes aqui,
  // inclusive para o teste em que o minuto começa junto com a corrida.
  if (parede.baldes && sim.bolinhas) atualizarBaldesDeProgresso(parede, sim.bolinhas, podeMorrer);
  if (estrategia === "raster") parede.raster = montarRaster(parede, sim.pista.pisos || []);
  return parede;
}

export function avancarParedeDaMorte(sim, parede, eliminar, duracaoDoPasso) {
  // Limpa 16 por passo na versão com fila, inclusive depois da última
  // morte. Os que estão na fila já saíram das colisões neste ponto.
  if (parede.retirada === "fila") {
    const ate = Math.min(parede.primeiroCorpo + 16, parede.corpos.length);
    for (; parede.primeiroCorpo < ate; parede.primeiroCorpo++) {
      sim.mundo.removeRigidBody(parede.corpos[parede.primeiroCorpo]);
      parede.corpos[parede.primeiroCorpo] = null;
    }
    if (ate === parede.corpos.length) { parede.corpos.length = 0; parede.primeiroCorpo = 0; }
  }
  if (!sim.largou) return;
  // 02/12 — Enquanto ninguém chega, as trocas de quadrado já vão entrando
  // nos baldes. Quando a frente aparece, não tem uma fila inteira para pôr.
  if (parede.baldes) atualizarBaldesDeProgresso(parede, sim.bolinhas, podeMorrer);
  // 02/12, regra repassada pelo Marco: a chegada da primeira bolinha
  // dispara o minuto. No laboratório também dá para disparar ao largar.
  if (parede.passoInicial === null) {
    if (!parede.timerNaLargada && !sim.chegaram.length) return;
    parede.passoInicial = parede.timerNaLargada ? sim.passoDaLargada : sim.passos;
  }
  const desde = sim.passos - parede.passoInicial;
  parede.visivel = true;
  parede.anterior = parede.atual;
  parede.atual = parede.avanco ? Math.min(parede.fim, parede.avanco(desde)) : progressoDaFrente(parede.fim, desde, duracaoDoPasso);
  if (parede.estrategia === "baldes") {
    mortesNosBaldes(sim, parede, eliminar);
    return;
  }
  for (const b of sim.bolinhas) {
    if (!podeMorrer(b)) continue;
    const cel = parede.estrategia === "grade" && celulaDaParede(parede, Math.floor(b.x / LADO), Math.floor(b.y / LADO));
    if (ficouAtras(parede, b, cel)) eliminar(sim, b, parede);
  }
}

export function pontoDaParede(parede, fracao) {
  const p = parede.anterior + (parede.atual - parede.anterior) * fracao;
  const { segmentos } = parede;
  if (parede.rota === "linear") {
    // 02/12 — Hipótese para a bancada: começa da primeira aresta e
    // refaz os comprimentos até encontrar a frente do rastro.
    let de = 0;
    for (let i = 1; i < parede.caminho.length; i++) {
      const [x, y] = parede.caminho[i - 1], [bx, by] = parede.caminho[i];
      const dx = bx - x, dy = by - y, l = Math.sqrt(dx * dx + dy * dy || 1);
      if (de + l >= p) return pontoNoAvanco({ x, y, dx, dy, l, de }, p);
      de += l;
    }
  }
  // A frente anda para a direita na lista. Se a bancada mudar a posição
  // para trás entre amostras, volta só o quanto precisar.
  parede.indice = indiceDaFrente(segmentos, parede.indice, p);
  return pontoNoAvanco(segmentos[parede.indice], p);
}
function pontoNoAvanco(s, p) {
  const t = (p - s.de) / s.l;
  return { p, x: s.x + t * s.dx, y: s.y + t * s.dy, nx: -s.dy / s.l, ny: s.dx / s.l };
}
