// Projeta as bolinhas no caminho e enquadra a mais adiantada.
export function prepararCamera(pista) {
  let acumulado = 0;
  const segmentos = pista.caminho.slice(1).map(([bx, by], i) => {
    const [x, y] = pista.caminho[i], dx = bx - x, dy = by - y;
    const l2 = dx * dx + dy * dy, comprimento = Math.sqrt(l2);
    const seg = { x, y, dx, dy, inv: l2 ? 1 / l2 : 0, comprimento, acumulado,
      x1: Math.min(x, bx), x2: Math.max(x, bx), y1: Math.min(y, by), y2: Math.max(y, by) };
    acumulado += comprimento;
    return seg;
  });
  const lado = 256, grade = new Map();
  function projetar(b, trechos) {
    let menor = Infinity, progresso = 0;
    for (const s of trechos) {
      const x = b.x - s.x, y = b.y - s.y;
      const t = Math.max(0, Math.min(1, (x * s.dx + y * s.dy) * s.inv));
      const ex = x - t * s.dx, ey = y - t * s.dy, d = ex * ex + ey * ey;
      if (d < menor) { menor = d; progresso = s.acumulado + t * s.comprimento; }
    }
    return { menor, progresso };
  }
  let passo, lider;
  return (sim, cam, agora) => {
    if (!lider || sim.passos !== passo) {
      let melhor = -1;
      for (const b of sim.bolinhas) {
        if (!b.viva || b.chegou || b.tubo) continue;
        const x = Math.floor(b.x / lado), y = Math.floor(b.y / lado), chave = x * 1048576 + y;
        let trechos = grade.get(chave);
        if (!trechos) {
          trechos = segmentos.filter(s => s.x2 >= (x - 1) * lado && s.x1 <= (x + 2) * lado &&
            s.y2 >= (y - 1) * lado && s.y1 <= (y + 2) * lado);
          grade.set(chave, trechos);
        }
        const local = projetar(b, trechos);
        const { progresso } = local.menor < lado * lado ? local : projetar(b, segmentos);
        if (progresso > melhor) { melhor = progresso; lider = b; }
      }
      passo = sim.passos;
    }
    if (!lider) return cam;
    return { x: lider.x + 2.4375, y: lider.y - 38.625,
      zoom: .49 + .21 * Math.sin(agora / 470 + sim.passos / 29), lider: lider.id };
  };
}
