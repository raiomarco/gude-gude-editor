import { montarPista, PISTAS_OFICIAIS } from "../../blocos.js";

const PISTAS = ["cima1", "cima2", "cima3", "cima4"];
const MODULO = "rapier2d-compat-0.14.0.es.js";
const LADO_CELULA = 64;

function gradeDeParedes(paredes) {
  const grade = new Map();
  for (const [i, [ax, ay, bx, by]] of paredes.entries()) {
    const dx = bx - ax, dy = by - ay, comprimento = Math.hypot(dx, dy);
    if (!comprimento) continue;
    const parede = { i, ax, ay, ux: dx / comprimento, uy: dy / comprimento, comprimento };
    for (let x = Math.floor(Math.min(ax, bx) / LADO_CELULA); x <= Math.floor(Math.max(ax, bx) / LADO_CELULA); x++) {
      for (let y = Math.floor(Math.min(ay, by) / LADO_CELULA); y <= Math.floor(Math.max(ay, by) / LADO_CELULA); y++) {
        const chave = x * 65536 + y;
        if (!grade.has(chave)) grade.set(chave, []);
        grade.get(chave).push(parede);
      }
    }
  }
  return grade;
}

function sondarParedes(F, sim) {
  const grade = gradeDeParedes(sim.pista.paredes);
  const meiaParede = F.ESPESSURA / 2;
  const cruzamentos = { total: 0, exemplos: [] };
  const pipeline = sim.mundo.physicsPipeline;
  const passoRapier = pipeline.step.bind(pipeline);
  pipeline.step = (...args) => {
    passoRapier(...args);
    // Aqui o Rapier já andou, mas a lógica de salto, cano e pás ainda não moveu ninguém.
    for (const b of sim.bolinhas) {
      if (!b.viva || b.tubo || b.voo) continue;
      const p = b.corpo.translation(), x = p.x * F.ESCALA, y = p.y * F.ESCALA;
      if (Math.abs(x - b.ax) + Math.abs(y - b.ay) < F.ESPESSURA) continue;
      for (let i = Math.floor(Math.min(b.ax, x) / LADO_CELULA); i <= Math.floor(Math.max(b.ax, x) / LADO_CELULA); i++) {
        for (let j = Math.floor(Math.min(b.ay, y) / LADO_CELULA); j <= Math.floor(Math.max(b.ay, y) / LADO_CELULA); j++) {
          const paredes = grade.get(i * 65536 + j);
          if (!paredes) continue;
          for (const p of paredes) {
            if (!sim.pecas[p.i].ligada) continue;
            const antes = p.ux * (b.ay - p.ay) - p.uy * (b.ax - p.ax);
            const depois = p.ux * (y - p.ay) - p.uy * (x - p.ax);
            if (antes * depois >= 0 || Math.min(Math.abs(antes), Math.abs(depois)) < meiaParede) continue;
            const t = antes / (antes - depois);
            const cx = b.ax + t * (x - b.ax), cy = b.ay + t * (y - b.ay);
            // Conta a interseção só na célula em que ocorreu.
            if (Math.floor(cx / LADO_CELULA) !== i || Math.floor(cy / LADO_CELULA) !== j) continue;
            const aoLongo = p.ux * (cx - p.ax) + p.uy * (cy - p.ay);
            if (aoLongo <= 0 || aoLongo >= p.comprimento) continue;
            cruzamentos.total++;
            if (cruzamentos.exemplos.length < 5) {
              cruzamentos.exemplos.push({ id: b.id, passo: sim.passos + 1, parede: p.i, antes, depois });
            }
          }
        }
      }
    }
  };
  return cruzamentos;
}

export async function sondar(variante, { paredes = false, pistas = PISTAS, lotes = [200, 1000], segundos = 60, publicar = () => {} } = {}) {
  const RAPIER = (await import(`./${variante}/${MODULO}`)).default;
  await RAPIER.init();
  const F = await import(`./${variante}/fisica.js`);
  const resultados = [];
  for (const pista of pistas) {
    const montada = montarPista(PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista;
    for (const bolinhas of lotes) {
      const sim = F.criarSimulacao(RAPIER, montada, { quantas: bolinhas, semente: 123456789 });
      try {
        const cruzamentos = paredes ? sondarParedes(F, sim) : undefined;
        const assinaturas = [];
        const passosPorSegundo = Math.round(1 / F.PASSO);
        F.largar(sim);
        for (let segundo = 0; segundo < segundos; segundo++) {
          for (let passo = 0; passo < passosPorSegundo; passo++) F.passo(sim);
          assinaturas.push(F.assinatura(sim));
        }
        const resultado = { pista, bolinhas, assinaturas, cruzamentos };
        publicar(resultado);
        resultados.push(resultado);
      } finally {
        F.liberar(sim);
      }
    }
  }
  return resultados;
}
