// Retrato só de campos que os dois pintores e o placar leem. As peças da
// pista mantêm identidade (canhão, portal e funil). Cada bolinha mantém
// identidade durante o replay, porque o pintor guarda voos em um Map.
const campos = ["id", "skin", "viva", "chegou", "x", "y", "ax", "ay", "g", "ag", "tempo", "chegada", "saiuDoCano", "quique"];
export function retratar(sim) {
  const { pista, passos, tempo, tempoDaLargada, largou, porteira } = sim;
  return {
    pista, passos, tempo, tempoDaLargada, largou, porteira: !!porteira,
    gradeDosPisos: sim.gradeDosPisos && new Map(sim.gradeDosPisos),
    bolinhas: sim.bolinhas.map(b => {
      const dados = Object.fromEntries(campos.map(k => [k, b[k]]));
      const voo = b.voo && { ...b.voo, livre: b.voo.livre && { ...b.voo.livre } };
      const v = voo?.livre && !voo.portal ? b.corpo.linvel() : null;
      return { ...dados, voo, tubo: b.tubo && { ...b.tubo }, v };
    }),
    chegaram: sim.chegaram.map(b => b.id), sairam: sim.sairam.map(b => b.id),
    quedas: sim.quedas.slice(), mortes: sim.mortes?.slice(), choques: sim.choques?.slice(),
    rotores: sim.rotores.map(({ corpo, ...r }) => r),
    caixas: sim.caixas.map(({ quebrou, caiu }) => ({ quebrou, caiu })),
    bumpers: sim.bumpers.map(({ batida, caiu }) => ({ batida, caiu })),
    pedacos: sim.pedacos.map(({ corpo, colisor, ...p }) => ({ ...p, corpo: corpo ? true : null })),
  };
}

export function aplicar(retrato, sim) {
  const { bolinhas, chegaram, sairam, ...resto } = retrato;
  Object.assign(sim, resto);
  sim.bolinhas ||= bolinhas.map(() => ({ corpo: { linvel() { return this.v; } } }));
  for (const [i, { v, ...b }] of bolinhas.entries()) {
    Object.assign(sim.bolinhas[i], b);
    sim.bolinhas[i].corpo.v = v;
  }
  sim.chegaram = chegaram.map(id => sim.bolinhas[id]);
  sim.sairam = sairam.map(id => sim.bolinhas[id]);
}
