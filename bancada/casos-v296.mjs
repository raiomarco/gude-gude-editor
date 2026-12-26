// A árvore pública tem os ganchos de arena em fisica.js, mas não traz arena.js.
// A reta, os turbos, a caixa e os corpos são reais. Só o controle da batalha é da prova.
import assert from "node:assert/strict";

const caixas = new Set(["arena-fixa", "arena-quique-zero", "arena-quebra"]);
export function definicaoArena(id, lerOriginal) {
  const def = lerOriginal("bumper-e-caixa");
  def.blocos = def.blocos.filter(b => b.tipo !== "bumper" && (b.tipo !== "caixa" || caixas.has(id)));
  if (id === "arena-turbo" || id === "arena-batalha") {
    for (const [bloco, x] of [[6, 1680], [7, 1800]]) {
      def.blocos.push({ id: bloco, tipo: "turbo_solto", x, y: 0,
        params: { giro: 0, comprimento: 240, largura: 100, forca: 12 } });
    }
  }
  // O conferidor da v2.95 já monta a pista e chama a sonda antes de criar o mundo.
  return { ...def, nome: id, jogo: "2.96", bancada: { sondaV295: id } };
}

const numero = v => Number(v.toFixed(6));
const velocidade = (b, x) => b.corpo.setLinvel({ x, y: 0 }, true);

export function sondaArena(id, p, F) {
  if (id === "arena-batalha") {
    const recebidas = [], ccd = [];
    let empurroes = 0, depois = 0;
    return {
      lugares: [[1710, -28], [1710, 28]],
      preparar(sim) {
        assert.equal(sim.batalha, null);
        velocidade(sim.bolinhas[0], 18);
        velocidade(sim.bolinhas[1], 4);
        sim.batalha = {
          empurrar(b, v) {
            assert.equal(b.id, recebidas.length);
            assert.equal(sim.passos, depois);
            const { x, y } = b.corpo.linvel();
            assert.deepEqual([v.x, v.y], [x, y]);
            recebidas.push({ v, x, y });
            if (!sim.passos) ccd.push(b.corpo.isCcdEnabled());
            // Na batalha o impulso do alvo substitui o do turbo e o da pista.
            const turbo = F.turboEmbaixo(sim, b);
            b.corpo.applyImpulse({ x: 0, y: (b.id ? -1 : 1) * b.massa * F.PASSO * (turbo ? 2 : 1) }, true);
            empurroes++;
          },
          depois() {
            assert.equal(sim.passos, ++depois);
            assert.equal(recebidas.length, 2);
            // Uma leitura reutilizada pelo motor não pode escapar para o controlador.
            for (const { v, x, y } of recebidas) assert.deepEqual([v.x, v.y], [x, y]);
            recebidas.length = 0;
          },
        };
      },
      observar(sim) {
        assert.equal(depois, sim.passos);
        if (sim.passos === 60) return { empurroes, depois, ccd };
      },
    };
  }

  if (id === "arena-tamanho") {
    p.tamanhoDaBolinha = 2;
    let raio, massa, contato;
    return {
      lugares: [[1800, 0], [1860, 0]],
      preparar(sim) {
        const [a, b] = sim.bolinhas;
        raio = numero(a.colisor.radius() * F.ESCALA);
        massa = numero(a.massa);
        assert.equal(raio, 2 * F.RAIO);
        velocidade(a, 8); velocidade(b, -8);
        sim.batalha = { empurrar() {}, depois() {} };
      },
      observar(sim) {
        if (!contato && sim.bolinhas[0].corpo.linvel().x < 0) contato = sim.passos;
        if (sim.passos === 20) F.derrubarBlocos(sim, new Set([2]));
        if (contato && sim.quedas.length === 2) return { raio, massa, contato, quedas: sim.quedas.map(q => q.passo) };
      },
    };
  }

  if (id === "arena-turbo") {
    const consultas = [];
    return {
      lugares: [[1860, 0]],
      preparar(sim) {
        sim.batalha = { empurrar() {}, depois() {} };
      },
      observar(sim) {
        const b = sim.bolinhas[0];
        const sob = ponto => {
          const t = F.turboEmbaixo(sim, ponto);
          if (t === null) return null;
          assert(p.turbos.includes(t));
          return t.bloco;
        };
        consultas.push([sob({x: 1710, y: 0}), sob(b), sob({x: 1950, y: 0}), sob({x: 1860, y: 58}), sob({x: -400, y: 0})]);
        if (sim.passos === 3) return { consultas };
        F.derrubarBlocos(sim, new Set([sim.passos === 1 ? 6 : 7]));
      },
    };
  }

  assert(caixas.has(id), id);
  const [c] = p.caixas;
  const fixa = id !== "arena-quebra";
  c.angulo = 0;
  if (fixa) Object.assign(c, { fixa: true, quique: id === "arena-fixa" ? 0.9 : 0 });
  let quique, volta;
  return {
    lugares: [[c.centro[0] - c.lado / 2 - F.RAIO - 4, c.centro[1]]],
    preparar(sim) {
      quique = numero(sim.caixas[0].colisor.restitution());
      assert.equal(quique, c.quique ?? 0.2);
      velocidade(sim.bolinhas[0], 12);
      sim.batalha = { empurrar() {}, depois() {} };
    },
    observar(sim) {
      const caixa = sim.caixas[0];
      if (!fixa) {
        if (caixa.quebrou !== null) return { quique, quebrou: caixa.quebrou, pedacos: sim.pedacos.length };
        return;
      }
      assert.equal(caixa.quebrou, null);
      const vx = sim.bolinhas[0].corpo.linvel().x;
      if (!volta && vx < 0) volta = { passo: sim.passos, vx: numero(vx) };
      if (sim.passos === 20 && volta) {
        assert(caixa.colisor.isEnabled());
        F.derrubarBlocos(sim, new Set([c.bloco]));
        assert(!caixa.colisor.isEnabled());
        return { quique, volta, quebrou: caixa.quebrou, caiu: caixa.caiu };
      }
    },
  };
}
