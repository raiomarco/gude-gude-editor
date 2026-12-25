// W186 Prova 3: requestIdleCallback e grade incompleta (adiarCelulas: true) em relógio real.
// Verifica existência nativa de requestIdleCallback no navegador, testa tanto o caminho nativo
// quanto sem requestIdleCallback (simulando Safari/WebKit quando o WebKit não pôde subir),
// provando: corrida anda com grade incompleta, grade enche até completar com física idêntica à v2.97,
// e sair no meio não deixa timer/callback nem simulação rodando.
// Controles: K e KS (pararDePreencher removido -> acusa trabalho pendente após sair).
// Uso: node bancada/w186/prova3-grade.mjs <saida.json> [--motor firefox]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { BASE, CAND, abrirNavegador, abrirPagina, definicao, lerLado, servir, SO_SEMENTE } from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: { motor: { type: "string", default: "firefox" } },
});

const SONDA_GRADE = (removerIdle) => `
${SO_SEMENTE}
window.gSonda = {
  ricNativo: typeof window.requestIdleCallback,
  removerIdle: ${removerIdle ? "true" : "false"},
  ricAtivos: new Set(),
  rafAtivos: new Set(),
  toAtivos: new Set(),
  fatias: 0,
  dormir: (ms) => new Promise((ok) => _st(ok, ms)),
};
const _st = window.setTimeout.bind(window);
const _ct = window.clearTimeout.bind(window);
const _raf = window.requestAnimationFrame.bind(window);
const _caf = window.cancelAnimationFrame.bind(window);
const _ric = window.requestIdleCallback ? window.requestIdleCallback.bind(window) : null;
const _cic = window.cancelIdleCallback ? window.cancelIdleCallback.bind(window) : null;

if (${removerIdle ? "true" : "false"}) {
  try { delete window.requestIdleCallback; } catch {}
  try { delete window.cancelIdleCallback; } catch {}
  window.requestIdleCallback = undefined;
  window.cancelIdleCallback = undefined;
} else if (_ric) {
  window.requestIdleCallback = (cb, opts) => {
    const id = _ric((deadline) => {
      gSonda.ricAtivos.delete(id);
      gSonda.fatias++;
      cb(deadline);
    }, opts);
    gSonda.ricAtivos.add(id);
    return id;
  };
  window.cancelIdleCallback = (id) => {
    gSonda.ricAtivos.delete(id);
    return _cic(id);
  };
}

window.requestAnimationFrame = (cb) => {
  const id = _raf((t) => {
    gSonda.rafAtivos.delete(id);
    cb(t);
  });
  gSonda.rafAtivos.add(id);
  return id;
};
window.cancelAnimationFrame = (id) => {
  gSonda.rafAtivos.delete(id);
  return _caf(id);
};
window.setTimeout = (cb, ms = 0, ...args) => {
  const id = _st((...a) => {
    gSonda.toAtivos.delete(id);
    if (ms === 0) gSonda.fatias++;
    cb(...a);
  }, ms, ...args);
  if (ms === 0) gSonda.toAtivos.add(id);
  return id;
};
window.clearTimeout = (id) => {
  gSonda.toAtivos.delete(id);
  return _ct(id);
};
`;

const specs = {
  V: lerLado(BASE),
  C: lerLado(CAND),
  K: { ref: CAND, quitarParar: true },
};

const srv = await servir(specs);
const { b, info } = await abrirNavegador(o.motor);

async function assinaturaBase(pista, passosAlvo, sementeAlvo, tempoDaLargada) {
  const p = await abrirPagina(b, srv, "V", { initScript: null, esperarSonda: false });
  const h = await p.page.evaluate(async ([def, id, passosAlvo, sementeAlvo, tempoDaLargada]) => {
    const { montarPista, PISTAS_OFICIAIS } = await import("./blocos.js");
    const { PASSO, criarSimulacao, largar, passo, assinatura, liberar } = await import("./fisica.js");
    const { default: RAPIER } = await import("./rapier2d-compat-0.14.0.es.js");
    await RAPIER.init();
    const analise = montarPista(def || PISTAS_OFICIAIS[id], { quantas: 1000 });
    const sim = criarSimulacao(RAPIER, analise.pista, { quantas: 200, semente: sementeAlvo, lugares: null });
    const partida = tempoDaLargada === null ? -1 : Math.round(tempoDaLargada / PASSO);
    for (let i = 0; i < passosAlvo; i++) {
      if (i === partida) largar(sim);
      passo(sim);
    }
    const ass = assinatura(sim);
    liberar(sim);
    return ass;
  }, [definicao(pista), pista, passosAlvo, sementeAlvo, tempoDaLargada]);
  await p.ctx.close();
  return h;
}

const casos = [];

try {
  // 1) Corrida começa com grade incompleta, anda e enche até completar (com idle nativo e sem idle)
  for (const [nome, pista, modo, removerIdle] of [
    ["com-idle-tudo-caro-2d", "tudo-caro", "simples", false],
    ["sem-idle-tudo-caro-2d", "tudo-caro", "simples", true],
    ["sem-idle-cima4-3d", "cima4-corte", "3d", true],
  ]) {
    const p = await abrirPagina(b, srv, "C", { initScript: SONDA_GRADE(removerIdle) });
    const r = await p.page.evaluate(async ([def, id, modo]) => {
      const $ = (x) => document.getElementById(x);
      w186.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
      await gSonda.dormir(50);
      $("ed-testar").click();
      const ate = async (fn, lim = 30000) => {
        const t0 = performance.now();
        while (!fn()) {
          if (performance.now() - t0 > lim) throw new Error("timeout esperando condição");
          await gSonda.dormir(10);
        }
      };
      await ate(() => window.testeDoEditor?.sim);
      const comecouIncompleta = typeof testeDoEditor.sim.completarCelulas === "function";
      if (modo === "3d") document.querySelector('[data-modo="3d"]').click();
      $("teste-largar").click();
      // Espera andar pelo menos 120 passos E a grade terminar de encher
      await ate(() => testeDoEditor.sim.passos >= 120 && !testeDoEditor.sim.completarCelulas);
      document.querySelector('[data-teste="pausar"]').click();
      await gSonda.dormir(60);
      const s = testeDoEditor.sim;
      const { assinatura } = await import("./fisica.js");
      const snap = {
        ricNativo: gSonda.ricNativo,
        ricNaPagina: typeof window.requestIdleCallback,
        comecouIncompleta,
        encheu: !s.completarCelulas,
        passos: s.passos,
        semente: s.semente,
        tempoDaLargada: s.tempoDaLargada,
        assinatura: assinatura(s),
        fatias: gSonda.fatias,
      };
      $("teste-voltar").click();
      await gSonda.dormir(200);
      snap.aposSair = {
        sim: !!testeDoEditor.sim,
        rodando: !!testeDoEditor.rodando,
        ricAtivos: gSonda.ricAtivos.size,
        to0Ativos: gSonda.toAtivos.size,
      };
      return snap;
    }, [definicao(pista), pista, modo]);
    const erros = [...p.erros];
    await p.ctx.close();

    const hashV = await assinaturaBase(pista, r.passos, r.semente, r.tempoDaLargada);
    const passou = r.comecouIncompleta && r.encheu && r.passos >= 120 && r.assinatura === hashV &&
      !r.aposSair.sim && !r.aposSair.rodando && r.aposSair.ricAtivos === 0 && r.aposSair.to0Ativos === 0 &&
      erros.length === 0;
    casos.push({ nome, pista, modo, removerIdle, ...r, hashV, assinaturaIgual: r.assinatura === hashV, erros, passou });
  }

  // 2) Sair no meio do preenchimento: não deixa nada rodando (normal e controle K/KS)
  for (const [nome, lado, removerIdle, controleEsperado] of [
    ["sair-no-meio-com-idle", "C", false, false],
    ["sair-no-meio-sem-idle", "C", true, false],
    ["controle-K-com-idle", "K", false, true],
    ["controle-KS-sem-idle", "K", true, true],
  ]) {
    const p = await abrirPagina(b, srv, lado, { initScript: SONDA_GRADE(removerIdle) });
    const r = await p.page.evaluate(async ([def]) => {
      const $ = (x) => document.getElementById(x);
      w186.abrir(def);
      await gSonda.dormir(50);
      $("ed-testar").click();
      const t0 = performance.now();
      while (!window.testeDoEditor?.sim) {
        if (performance.now() - t0 > 30000) throw new Error("timeout montar");
        await gSonda.dormir(2);
      }
      const simRef = testeDoEditor.sim;
      let chamadasDepois = 0;
      if (typeof simRef.completarCelulas === "function") {
        const orig = simRef.completarCelulas.bind(simRef);
        simRef.completarCelulas = (...a) => {
          if (!testeDoEditor.sim) chamadasDepois++;
          return orig(...a);
        };
      }
      // Espera ao menos 1 fatia rodar (garante que o agendador entrou no ciclo de preenchimento)
      const tF = performance.now();
      while (gSonda.fatias === 0 && typeof simRef.completarCelulas === "function" && performance.now() - tF < 2000) {
        await gSonda.dormir(2);
      }
      const incompletaAoSair = typeof simRef.completarCelulas === "function";
      $("teste-voltar").click();
      const logoApos = {
        sim: !!testeDoEditor.sim,
        rodando: !!testeDoEditor.rodando,
        ricAtivos: gSonda.ricAtivos.size,
        to0Ativos: gSonda.toAtivos.size,
        rafAtivos: gSonda.rafAtivos.size,
      };
      await gSonda.dormir(400);
      return {
        ricNativo: gSonda.ricNativo,
        ricNaPagina: typeof window.requestIdleCallback,
        fatiasAntesDeSair: gSonda.fatias,
        incompletaAoSair,
        logoApos,
        chamadasDepois,
        ricFinal: gSonda.ricAtivos.size,
        to0Final: gSonda.toAtivos.size,
      };
    }, [definicao("tudo-caro")]);
    const erros = [...p.erros];
    await p.ctx.close();

    const vazou = r.logoApos.ricAtivos > 0 || r.logoApos.to0Ativos > 0 || r.chamadasDepois > 0 || (removerIdle && r.logoApos.rafAtivos > 1);
    const passou = controleEsperado
      ? (r.incompletaAoSair && vazou)
      : (r.incompletaAoSair && !r.logoApos.sim && !r.logoApos.rodando && !vazou && erros.length === 0);
    casos.push({ nome, lado, removerIdle, controleEsperado, ...r, vazou, erros, passou });
  }
} finally {
  await b.close();
  srv.fechar();
}

const passou = casos.every((c) => c.passou);
const obj = {
  prova: "prova3-grade",
  ...info,
  base: BASE,
  candidata: CAND,
  ricNativo: casos[0]?.ricNativo,
  casos,
  passou,
};
writeFileSync(saida, JSON.stringify(obj, null, 2) + "\n");
console.log("prova3-grade", o.motor, "ricNativo:", obj.ricNativo, casos.map((c) => `${c.nome}:${c.passou ? "OK" : "FAIL"}`).join(" "), passou ? "PASSOU" : "REPROVOU");
process.exitCode = passou ? 0 : 1;
