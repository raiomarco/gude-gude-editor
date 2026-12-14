// A sonda estrita arena-batalha da v2.96 continua intacta. A cópia abaixo
// separa a trajetória do efeito de guardar o argumento de empurrar().
import assert from "node:assert/strict";
import { definicaoArena, sondaArena } from "./casos-v296.mjs";

export function definicaoLeitura(id, lerOriginal) {
  if (id === "leitura-portal") {
    const def = lerOriginal("portal-e-encontro");
    Object.assign(def.blocos.find(b => b.tipo === "portal_saida").params, { giro: 90, velocidade: 80 });
    return { ...def, nome: id, jogo: "2.97", bancada: { sondaV295: id } };
  }
  const def = definicaoArena("arena-batalha", lerOriginal);
  return { ...def, nome: id, bancada: { sondaV295: id } };
}

const par = v => [v.x, v.y];
export function sondaLeitura(id, p, F) {
  if (id === "leitura-portal") {
    const [a] = p.portais, s = p.saidasDePortal[a.saida];
    const [x, y] = a.centro, [dx, dy] = a.dir;
    assert(Math.abs(dx * s.dir[1] - dy * s.dir[0]) > 0.99);
    assert.equal(s.velocidade, 0.8);
    return {
      lugares: [[x - 30 * dx, y - 30 * dy]],
      preparar(sim) { sim.bolinhas[0].corpo.setLinvel({ x: 12, y: 2 }, true); },
      observar(sim) {
        if (!sim.portadas?.length) return;
        const b = sim.bolinhas[0], v = b.corpo.linvel();
        assert.equal(b.voo.portal, s);
        assert(v.x < -0.1 && v.y > 7);
        return { passo: sim.passos, saida: s.bloco, velocidade: par(v) };
      },
    };
  }
  if (id === "leitura-solo") {
    // Uma só bolinha. O controlador lê a velocidade guardada para decidir
    // um impulso no fim do primeiro passo. A referência é só diagnóstica.
    let retida, observacao;
    return {
      lugares: [[1710, 0]],
      preparar(sim) {
        const b = sim.bolinhas[0];
        b.corpo.setLinvel({ x: 18, y: 0 }, true);
        sim.batalha = {
          empurrar(_, v) { if (!sim.passos) retida = v; },
          depois() {
            if (sim.passos !== 1) return;
            const impulso = retida.x >= 18;
            observacao = { retida: par(retida), impulso };
            if (impulso) b.corpo.applyImpulse({ x: 0, y: b.massa }, true);
          },
        };
      },
      observar() { return observacao; },
    };
  }
  assert(["leitura-copia", "leitura-retida"].includes(id));
  const original = sondaArena("arena-batalha", p, F);
  const refs = [], registro = {};
  return {
    lugares: original.lugares,
    preparar(sim) {
      original.preparar(sim);
      const { empurrar, depois } = sim.batalha;
      sim.batalha = {
        empurrar(b, v) {
          if (!sim.passos) {
            refs.push(v);
            if (b.id) registro.naSegunda = refs.map(par);
            if (!b.id) registro.primeira = par(v);
          }
          empurrar(b, { x: v.x, y: v.y });
        },
        depois() {
          if (sim.passos === 1) {
            registro.mesmoObjeto = refs[0] === refs[1];
            registro.bufferDoPasso = refs[0] === sim.leituraDoPasso;
            registro.noFim = refs.map(par);
          }
          depois();
        },
      };
    },
    observar(sim) {
      const resultado = original.observar(sim);
      if (resultado) return id === "leitura-copia" ? resultado : registro;
    },
  };
}
