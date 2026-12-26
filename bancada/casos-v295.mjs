// As sondas usam pistas montadas e corpos reais do Rapier, inclusive ao comparar com a v2.9.
import assert from "node:assert/strict";
import { definicaoArena, sondaArena } from "./casos-v296.mjs";
import { definicaoLeitura, sondaLeitura } from "./casos-v297.mjs";

const novos = new Map([
  ["bumper-espelho", ["bumper-e-caixa", "2.95"]],
  ["bumper-lado", ["bumper-e-caixa", "2.9"]],
  ["portal-s", ["portal-e-encontro", "2.95"]],
  ["portal-legado", ["portal-e-encontro", "2.9"]],
  ["parede-em-pedacos", ["bumper-e-caixa", "2.95"]],
  ["ccd-rapidas", ["bumper-e-caixa", "2.95"]],
]);

export function definicaoV295(id, lerOriginal) {
  if (id.startsWith("leitura-")) return definicaoLeitura(id, lerOriginal);
  if (id.startsWith("arena-")) return definicaoArena(id, lerOriginal);
  const caso = novos.get(id);
  if (!caso) return null;
  const [original, jogo] = caso;
  const def = { ...lerOriginal(original), nome: id, jogo, bancada: { sondaV295: id } };
  if (id.startsWith("portal")) {
    def.blocos = def.blocos.filter(b => b.id !== 2 && b.id !== 7);
    const portal = def.blocos.find(b => b.id === 3);
    portal.x = 400;
    portal.params.corredor = 160;
  } else {
    def.blocos = def.blocos.filter(b => b.tipo !== "caixa" && (id.startsWith("bumper") || b.tipo !== "bumper"));
  }
  return def;
}

export function sondaV295(id, p, F) {
  if (id.startsWith("leitura-")) return sondaLeitura(id, p, F);
  if (id.startsWith("arena-")) return sondaArena(id, p, F);
  const arredondar = n => Number(n.toFixed(5));
  if (id.startsWith("bumper")) {
    const [u] = p.bumpers, [x, y] = u.centro;
    return {
      lugares: [[x - u.raio - F.RAIO - 3, y + 5]],
      preparar(sim) { sim.bolinhas[0].corpo.setLinvel({ x: 12, y: 0 }, true); },
      observar(sim) {
        const b = sim.bolinhas[0];
        if (b.passoDoBumper !== sim.passos) return;
        const v = b.corpo.linvel(), dx = b.x - x, dy = b.y - y;
        return { passo: sim.passos, vx: arredondar(v.x), vy: arredondar(v.y),
          radial: arredondar((dx * v.x + dy * v.y) / Math.hypot(dx, dy)) };
      },
    };
  }
  if (id.startsWith("portal")) {
    const [portal] = p.portais;
    const bloco = p.blocos.find(b => b.id === portal.bloco);
    const [x, y] = portal.centro, [dx, dy] = portal.dir;
    const entrada = p.blocos.find(b => b.tipo === "comeco_reto").saida;
    assert.equal(entrada.W, 800);
    assert.deepEqual(entrada.p, bloco.entrada.p);
    assert.equal(portal.W, 160);
    assert(portal.saida >= 0);
    return {
      lugares: [[x - 30 * dx, y - 30 * dy]],
      preparar(sim) { sim.bolinhas[0].corpo.setLinvel({ x: 12 * dx, y: 12 * dy }, true); },
      observar(sim) {
        if (!sim.portadas?.length) return;
        const [ex, ey] = bloco.entrada.p;
        return { comprimento: arredondar(Math.hypot(x - ex, y - ey)), passo: sim.passos,
          azul: sim.bolinhas[0].voo?.azul?.bloco, rosa: sim.bolinhas[0].voo?.portal?.bloco };
      },
    };
  }
  if (id === "parede-em-pedacos") {
    const i = p.paredes.findIndex(([x1, y1, x2, y2], j) =>
      p.blocoDaParede[j] === 2 && Math.hypot(x2 - x1, y2 - y1) >= 900);
    assert(i >= 0, "a reta precisa de uma parede longa");
    return {
      lugares: [[1650, 0]],
      preparar() {},
      observar(sim) {
        const peca = sim.pecas[i], partes = peca.partes ?? [peca];
        const antes = partes.map(parte => parte.colisor.isEnabled());
        F.derrubarBlocos(sim, new Set([2]));
        const depois = partes.map(parte => parte.colisor.isEnabled());
        assert(antes.every(Boolean) && depois.every(ligada => !ligada) && peca.caida);
        return { antes, depois };
      },
    };
  }
  assert.equal(id, "ccd-rapidas");
  const velocidades = [[8, 16, 24], [24, 8, 16]];
  const aplicar = (sim, vs) => sim.bolinhas.forEach((b, i) => b.corpo.setLinvel({ x: vs[i], y: 0 }, true));
  let primeiro;
  return {
    lugares: [[1650, -45], [1650, 0], [1650, 45]],
    preparar(sim) { aplicar(sim, velocidades[0]); },
    observar(sim) {
      const ccd = sim.bolinhas.map(b => b.corpo.isCcdEnabled());
      if (sim.passos === 1) {
        primeiro = ccd;
        aplicar(sim, velocidades[1]);
      }
      if (sim.passos === 2) return { velocidades, habilitado: [primeiro, ccd] };
    },
  };
}
