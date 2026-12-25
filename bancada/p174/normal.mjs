// P158: tira da análise, dos dois lados, só o que é interno de uma candidata e não é resultado.
//   choques[].par (gosma sob demanda): a conta guardada do par de canhões. Sai.
//   choques[].contorno: na v2.97 nasce pronto; na candidata, na primeira pintura. Vale o que estiver guardado; sem ele, o que a pintura faria.
//   chaoDosBlocos (lados-perto, só na T): o chão guardado para a montagem seguinte. Sai.
export function semInternos(E) {
  const { chaoDosBlocos, ...an } = E.analise;
  return { ...an, choques: an.choques && an.choques.map(({ par, contorno, ...q }) => ({ ...q, contorno: contorno ?? par?.contorno ?? E.contornoDeGosma(q.pontos, q.centro[0], q.centro[1], q.a.bloco * 7 + q.b.bloco) })) };
}
