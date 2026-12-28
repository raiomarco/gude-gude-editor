import { PISTAS } from "./gude-catalogo.mjs";
import { carregarMotor, montarECodificar } from "../gude-pista.mjs";

const id = process.argv[2] || "fliperama";
const { RAPIER, fisica, blocos } = await carregarMotor();
const montada = await montarECodificar(PISTAS[id]);
const pista = montada.analise.pista;
const sim = fisica.criarSimulacao(RAPIER, pista, { quantas: 200, semente: 1001 });
fisica.largar(sim);
const quedas = [];
const visto = new Set();
for (let k = 0; k < Math.round(180 / fisica.PASSO); k++) {
  fisica.passo(sim);
  for (const b of sim.sairam) {
    if (visto.has(b.id)) continue;
    visto.add(b.id);
    let melhor = null, d = Infinity;
    for (const peca of pista.blocos) {
      if (!peca.caixa) continue;
      const cx = (peca.caixa.x1 + peca.caixa.x2) / 2, cy = (peca.caixa.y1 + peca.caixa.y2) / 2;
      const dd = (b.x - cx) ** 2 + (b.y - cy) ** 2;
      if (dd < d) { d = dd; melhor = peca; }
    }
    quedas.push({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), peca: melhor && `${melhor.tipo}#${melhor.id}` });
  }
  if (sim.chegaram.length + sim.sairam.length >= sim.bolinhas.length) break;
}
const por = {};
for (const q of quedas) por[q.peca] = (por[q.peca] || 0) + 1;
console.log(JSON.stringify({ chegaram: sim.chegaram.length, cairam: sim.sairam.length, porPeca: por, amostra: quedas.slice(0, 12) }, null, 2));
fisica.liberar(sim);
for (const b of montada.definicao.blocos) {
  if (["salao_pinos", "canhao", "roleta", "final", "comeco_reto"].includes(b.tipo)) {
    console.log(JSON.stringify({ id: b.id, tipo: b.tipo, x: b.x, y: b.y, giro: b.params.giro }));
  }
}
