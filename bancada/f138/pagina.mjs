// Funções executadas dentro da página do Chromium para as provas da F138.
export function iniciar(fixar) {
  Math.random = () => (123456789 - 100000000 + 0.5) / 4194967295;
  window.__f138Fila = new Map();
  let id = 0;
  window.requestAnimationFrame = (f) => {
    if (!fixar) return 1;
    window.__f138Fila.set(++id, f);
    return id;
  };
  window.cancelAnimationFrame = (i) => window.__f138Fila.delete(i);
  window.__f138Hash = async () => {
    const c = document.getElementById("ed-tela");
    const g = c.getContext("2d");
    const rgba = g.getImageData(0, 0, c.width, c.height).data;
    let temPixel = false;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i] || rgba[i + 1] || rgba[i + 2]) { temPixel = true; break; }
    }
    if (!temPixel) throw new Error("Canvas #ed-tela vazio");
    const dig = await crypto.subtle.digest("SHA-256", rgba);
    return [...new Uint8Array(dig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  if (fixar) {
    window.__f138Now = 1000;
    performance.now = () => window.__f138Now;
    Date.now = () => 1700000000000;
  }
}

export function prepararPista(def) {
  if (window.__f138Now !== undefined) window.__f138Now = 1000;
  window.f138.abrirDefinicao(def);
  window.f138.ajustarTela();
  const ed = window.editorDeCima;
  ed.marcados.clear();
  window.f138.pairando = null;
  window.f138.mostrarPainel();
  const p = ed.analise.pista;
  const tela = document.getElementById("ed-tela");
  const r = tela.getBoundingClientRect();
  const mid = p.blocos[Math.floor(p.blocos.length / 2)];
  const f0 = mid.formas[0];
  let sx = 0, sy = 0;
  for (const pt of f0) { sx += pt[0]; sy += pt[1]; }
  let pontoBloco = [sx / f0.length, sy / f0.length];
  if (!window.B.dentroDoPoligono(pontoBloco[0], pontoBloco[1], f0) && mid.caminho && mid.caminho.length >= 2) {
    const c = mid.caminho, a = c[Math.floor(c.length / 2) - 1], b = c[Math.floor(c.length / 2)];
    pontoBloco = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  let canhao = null;
  if (p.canhoes.length) {
    const c = p.canhoes[0];
    const L = c.velocidade * 30 * c.duracao;
    canhao = { bloco: c.bloco, de: c.de, dir: c.dir, L, altura: c.altura || 120, ax: c.de[0] + c.dir[0] * L, ay: c.de[1] + c.dir[1] * L };
  }
  let choque = null;
  if (ed.analise.choques && ed.analise.choques.length) {
    const q = ed.analise.choques[0];
    const alto = Math.min(...q.contorno.map((pt) => pt[1]));
    choque = { blocoA: q.a.bloco, blocoB: q.b.bloco, centro: q.centro, alto };
  }
  return {
    caixa: p.caixa,
    blocosIds: ed.rascunho.blocos.map((b) => b.id),
    midId: mid.id,
    midCaixa: mid.caixa,
    pontoBloco,
    canhao,
    choque,
    telaCss: { x: r.left, y: r.top, w: r.width, h: r.height },
  };
}

export async function desenharECapturar({ x, y, zoom, sel, tempo = 1200 }) {
  const ed = window.editorDeCima;
  ed.cam.x = x;
  ed.cam.y = y;
  ed.cam.zoom = zoom;
  ed.marcados.clear();
  if (sel) for (const id of sel) ed.marcados.add(id);
  window.f138.mostrarPainel();
  window.__f138Now = tempo;
  window.f138.quadro(tempo);
  const tela = document.getElementById("ed-tela");
  const hash = await window.__f138Hash();
  return {
    hash,
    cam: { x: ed.cam.x, y: ed.cam.y, zoom: ed.cam.zoom, w: tela.width, h: tela.height },
  };
}

export async function capturarQuadroAtual(tempo = 1200) {
  const ed = window.editorDeCima;
  const tela = document.getElementById("ed-tela");
  window.__f138Now = tempo;
  window.f138.quadro(tempo);
  const hash = await window.__f138Hash();
  return {
    hash,
    cam: { x: ed.cam.x, y: ed.cam.y, zoom: ed.cam.zoom, w: tela.width, h: tela.height },
    arrasteTipo: window.f138.arraste?.tipo || null,
  };
}

export function medirQuadro({ x, y, zoom, sel, aquecer = 5, quadros = 40 }) {
  const ed = window.editorDeCima;
  const g = document.getElementById("ed-tela").getContext("2d");
  g.getImageData(0, 0, 1, 1);
  ed.cam.x = x;
  ed.cam.y = y;
  ed.cam.zoom = zoom;
  ed.marcados.clear();
  if (sel) for (const id of sel) ed.marcados.add(id);
  window.f138.mostrarPainel();
  let t = 1200;
  for (let i = 0; i < aquecer; i++) {
    ed.cam.x = x + (i & 1 ? 1 : -1);
    window.f138.quadro(t);
    t += 300;
  }
  g.getImageData(0, 0, 1, 1);
  const t0 = performance.now();
  for (let i = 0; i < quadros; i++) {
    ed.cam.x = x + (i & 1 ? 1 : -1);
    window.f138.quadro(t);
    t += 300;
  }
  const total = performance.now() - t0;
  return total / quadros;
}
