// I182, provas com relógio de verdade no Chrome headless (software):
// - Prova 2 (Safari, sem requestIdleCallback): corrida anda, grade enche, sair no meio não deixa nada rodando
// - Prova 3 (Comportamento): sair no meio e entrar de novo, trocar de pista, Recomeçar 5x seguidas, trocar 2D/3D
// - Prova 4 (Controle de cancelamento): remover pararDePreencher (lados K e KS) tem de ser acusado
// Uso: node comportamento.mjs <saida.jsonl> [cenario|todos]
import { appendFileSync } from "node:fs";
import { BASE_DA_SONDA, PONTOS, REFS, abrir, navegador, pistaDeEstresse, servir } from "./comum.mjs";

const [saida, filtro = "todos"] = process.argv.slice(2);
if (!saida) throw new Error("uso: node comportamento.mjs <saida.jsonl> [cenario|todos]");

// Sonda com relógio de verdade: monitora simulações antigas, fatias/callbacks em simulações mortas,
// timers/rAF/idle ativos após sairDoTeste e coleta por WeakRef.
const SONDA_REAL =
  BASE_DA_SONDA +
  `(() => {
  const realRAF = window.requestAnimationFrame.bind(window);
  const realCAF = window.cancelAnimationFrame.bind(window);
  const realST = window.setTimeout.bind(window);
  const realCT = window.clearTimeout.bind(window);
  const realRIC = window.requestIdleCallback ? window.requestIdleCallback.bind(window) : null;
  const realCIC = window.cancelIdleCallback ? window.cancelIdleCallback.bind(window) : null;

  const ativos = { raf: new Set(), timeout: new Set(), idle: new Set() };
  window.requestAnimationFrame = (f) => {
    const id = realRAF((t) => { ativos.raf.delete(id); f(t); });
    ativos.raf.add(id);
    return id;
  };
  window.cancelAnimationFrame = (id) => { ativos.raf.delete(id); return realCAF(id); };
  window.setTimeout = (f, ms, ...a) => {
    const id = realST(() => { ativos.timeout.delete(id); f(...a); }, ms);
    ativos.timeout.add(id);
    return id;
  };
  window.clearTimeout = (id) => { ativos.timeout.delete(id); return realCT(id); };
  if (realRIC) {
    window.requestIdleCallback = (f, opts) => {
      const id = realRIC((p) => { ativos.idle.delete(id); f(p); }, opts);
      ativos.idle.add(id);
      return id;
    };
    window.cancelIdleCallback = (id) => { ativos.idle.delete(id); return realCIC(id); };
  }

  const mortas = new WeakSet();
  const C = (window.comp = {
    semIdle: typeof window.requestIdleCallback === "undefined",
    montadas: 0,
    trocas: [],
    refs: [],
    fatias: 0,
    linhas: 0,
    confirmadas: 0,
    fatiasEmMorta: 0,
    adiantarEmMorta: 0,
    pedirEmMorta: 0,
    quadrosEmMorta: 0,
    quadrosAposSair: 0,
    sairSnapshots: [],
    noTeste: false,
    aoFatia: null,
  });

  S.marca = (m) => { if (m === "entrada") C.noTeste = true; };
  S.montou = () => { C.montadas++; };
  S.troca = (sim) => {
    C.trocas.push({ parcial: !!sim.completarCelulas, fatias: C.fatias, linhas: C.linhas });
    mortas.add(sim);
    C.refs.push(new WeakRef(sim));
  };
  S.entrouAdiantar = (sim) => { if (mortas.has(sim)) C.adiantarEmMorta++; };
  S.entrouPedir = (sim) => { if (mortas.has(sim)) C.pedirEmMorta++; };
  S.fatia = (sim) => {
    C.fatias++;
    if (mortas.has(sim)) C.fatiasEmMorta++;
    if (C.aoFatia) C.aoFatia(C.fatias, sim);
  };
  S.linha = () => { C.linhas++; };
  S.confirmou = () => { C.confirmadas++; };
  S.fim = (teste) => {
    if (!C.noTeste) C.quadrosAposSair++;
    if (teste.sim && mortas.has(teste.sim)) C.quadrosEmMorta++;
  };
  S.saiu = () => {
    C.noTeste = false;
    C.sairSnapshots.push({
      idlePendentes: ativos.idle.size,
      rafPendentes: ativos.raf.size,
      timeoutPendentes: ativos.timeout.size,
    });
  };
  C.dormirReal = (ms) => new Promise((ok) => realST(ok, ms));
})();`;

async function conferirGradeSincrona(page) {
  return await page.evaluate(async () => {
    const teste = window.testeDoEditor;
    const encheuSozinha = !teste.sim.completarCelulas;
    const antes = teste.sim.celulas.valores.slice();
    teste.sim.completarCelulas?.();
    const F = await import("./fisica.js");
    const B = await import("./blocos.js");
    const R = (await import("./rapier2d-compat-0.14.0.es.js")).default;
    const outra = F.criarMundo(R, B.montarPista(teste.def, { quantas: 1000 }).pista);
    const a = teste.sim.celulas;
    const b = outra.celulas;
    let difValores = 0, parciaisErradas = 0, parciaisProntas = 0;
    if (!a || !b || a.valores.length !== b.valores.length) {
      difValores = -1;
    } else {
      for (let i = 0; i < b.valores.length; i++) {
        if (antes[i]) {
          parciaisProntas++;
          if (antes[i] !== b.valores[i]) parciaisErradas++;
        }
        if (a.valores[i] !== b.valores[i]) difValores++;
      }
    }
    const feitasNula = a.feitas === null;
    const completarNulo = !teste.sim.completarCelulas;
    F.liberar(outra);
    return { encheuSozinha, parciaisProntas, parciaisErradas, difValores, feitasNula, completarNulo, celulas: b.valores.length };
  });
}

async function checarReferencias(page, cdp) {
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  return await page.evaluate(() =>
    window.comp.refs.map((r) => {
      const s = r.deref();
      if (!s) return "coletada";
      return s.mundo ? "VIVA" : "liberada";
    }),
  );
}

const CENARIOS = {
  // === PROVA 2: Sem requestIdleCallback (Safari) ===
  "safari-corrida-tc-2d": {
    grupo: "safari",
    lado: "F",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(15); } };
        $("ed-testar").click();
        await ate(() => teste.sim, "simulação");
        const parcialNoInicio = !!teste.sim.completarCelulas;
        $("teste-largar").click();
        const passosAntes = teste.sim.passos;
        await ate(() => !teste.sim.completarCelulas, "grade encher sem requestIdleCallback", 45000);
        await C.dormirReal(400);
        return {
          semIdle: C.semIdle,
          parcialNoInicio,
          encheuSozinha: !teste.sim.completarCelulas,
          passosAntes,
          passosFim: teste.sim.passos,
          fatias: C.fatias,
          linhas: C.linhas,
          confirmadas: C.confirmadas,
          erroTeste: !!teste.erro,
        };
      });
      const grade = await conferirGradeSincrona(page);
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (!r.semIdle) problemas.push("requestIdleCallback não estava apagado");
      if (!r.parcialNoInicio) problemas.push("grade já nasceu cheia");
      if (!r.encheuSozinha || !grade.completarNulo || !grade.feitasNula) problemas.push("grade não encheu sozinha");
      if (grade.difValores !== 0) problemas.push("grade diferente da síncrona: " + grade.difValores);
      if (r.passosFim <= r.passosAntes + 15) problemas.push(`corrida não andou (${r.passosAntes} -> ${r.passosFim})`);
      if (r.fatias < 2) problemas.push("poucas fatias no fallback Safari: " + r.fatias);
      if (r.erroTeste) problemas.push("teste.erro = true");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando");
      return { ...r, grade, refs, problemas };
    },
  },

  "safari-corrida-cima4-3d": {
    grupo: "safari",
    lado: "F",
    pista: "cima4",
    modo: "3d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 45000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(15); } };
        $("ed-testar").click();
        await ate(() => teste.sim, "simulação");
        const parcialNoInicio = !!teste.sim.completarCelulas;
        $("teste-largar").click();
        const passosAntes = teste.sim.passos;
        await ate(() => !teste.sim.completarCelulas, "grade encher em cima4 3D sem requestIdleCallback", 60000);
        await C.dormirReal(400);
        return {
          semIdle: C.semIdle,
          parcialNoInicio,
          encheuSozinha: !teste.sim.completarCelulas,
          passosAntes,
          passosFim: teste.sim.passos,
          fatias: C.fatias,
          linhas: C.linhas,
          confirmadas: C.confirmadas,
          erroTeste: !!teste.erro,
        };
      });
      const grade = await conferirGradeSincrona(page);
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (!r.semIdle) problemas.push("requestIdleCallback não estava apagado");
      if (!r.parcialNoInicio) problemas.push("grade já nasceu cheia");
      if (!r.encheuSozinha || !grade.completarNulo || !grade.feitasNula) problemas.push("grade não encheu sozinha");
      if (grade.difValores !== 0) problemas.push("grade diferente da síncrona: " + grade.difValores);
      if (r.passosFim <= r.passosAntes + 10) problemas.push(`corrida não andou (${r.passosAntes} -> ${r.passosFim})`);
      if (r.fatias < 2) problemas.push("poucas fatias no fallback Safari: " + r.fatias);
      if (r.erroTeste) problemas.push("teste.erro = true");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando");
      return { ...r, grade, refs, problemas };
    },
  },

  "safari-sair-meio": {
    grupo: "safari",
    lado: "F",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };
        let saiuNoMeio = false;
        C.aoFatia = (n, sim) => {
          if (n === 2 && sim.completarCelulas && !saiuNoMeio) {
            saiuNoMeio = true;
            C.aoFatia = null;
            // agenda sair no mesmo tick do callback (enquanto ainda falta encher)
            Promise.resolve().then(() => $("teste-voltar").click());
          }
        };
        $("ed-testar").click();
        await ate(() => saiuNoMeio && !teste.rodando && !teste.sim, "sair no meio do preenchimento");
        const fatiasAoSair = C.fatias;
        const linhasAoSair = C.linhas;
        await C.dormirReal(1000);
        return {
          semIdle: C.semIdle,
          saiuNoMeio,
          trocas: C.trocas,
          fatiasAoSair,
          fatiasAposEspera: C.fatias,
          linhasAoSair,
          linhasAposEspera: C.linhas,
          fatiasEmMorta: C.fatiasEmMorta,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          quadrosEmMorta: C.quadrosEmMorta,
          quadrosAposSair: C.quadrosAposSair,
          sairSnapshots: C.sairSnapshots,
          simAtiva: !!teste.sim,
          rodando: !!teste.rodando,
        };
      });
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (!r.semIdle) problemas.push("requestIdleCallback não estava apagado");
      if (!r.trocas[0]?.parcial) problemas.push("não saiu com a grade parcial");
      if (r.fatiasAposEspera !== r.fatiasAoSair || r.linhasAposEspera !== r.linhasAoSair) problemas.push("preenchimento continuou após sair");
      if (r.fatiasEmMorta || r.adiantarEmMorta || r.pedirEmMorta || r.quadrosEmMorta || r.quadrosAposSair) {
        problemas.push(`atividade sobrando após sair: fatias=${r.fatiasEmMorta}, adiantar=${r.adiantarEmMorta}, pedir=${r.pedirEmMorta}, quadros=${r.quadrosAposSair}`);
      }
      if (r.simAtiva || r.rodando) problemas.push("teste ainda rodando após sair");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando");
      return { ...r, refs, problemas };
    },
  },

  // === PROVA 3: Comportamento com relógio de verdade (Chrome normal com requestIdleCallback) ===
  "sair-e-entrar": {
    grupo: "comportamento",
    lado: "C",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };
        let saiu = false;
        const dispararSaida = () => {
          if (saiu) return;
          saiu = true;
          C.aoFatia = null;
          Promise.resolve().then(() => $("teste-voltar").click());
        };
        C.aoFatia = (n, sim) => { if (n === 1 && sim.completarCelulas) dispararSaida(); };
        $("ed-testar").click();
        await ate(() => teste.sim, "montar para sair");
        const tEsp = performance.now();
        while (!saiu && performance.now() - tEsp < 600) await C.dormirReal(20);
        if (!saiu && teste.sim?.completarCelulas) dispararSaida();
        await ate(() => saiu && !teste.rodando && !teste.sim, "sair no meio");
        const snapSair = C.sairSnapshots[0];
        await C.dormirReal(350);
        const sobrasAntesReentrar = {
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          fatiasEmMorta: C.fatiasEmMorta,
          quadrosAposSair: C.quadrosAposSair,
        };
        // Entra de novo no Testar
        $("ed-testar").click();
        await ate(() => teste.sim, "reentrar no Testar");
        const parcialAoReentrar = !!teste.sim.completarCelulas;
        $("teste-largar").click();
        const t5 = performance.now();
        while (teste.sim.completarCelulas && performance.now() - t5 < 6000) await C.dormirReal(40);
        await C.dormirReal(400);
        return {
          trocas: C.trocas,
          snapSair,
          sobrasAntesReentrar,
          parcialAoReentrar,
          passos: teste.sim.passos,
          fatiasEmMorta: C.fatiasEmMorta,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          erroTeste: !!teste.erro,
        };
      });
      const grade = await conferirGradeSincrona(page);
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (!r.trocas[0]?.parcial) problemas.push("não saiu com grade parcial");
      if (r.snapSair?.idlePendentes > 0) problemas.push("requestIdleCallback ficou pendente ao sair: " + r.snapSair.idlePendentes);
      if (r.fatiasEmMorta || r.adiantarEmMorta || r.pedirEmMorta || r.sobrasAntesReentrar.quadrosAposSair) {
        problemas.push("callback/trabalho em simulação morta");
      }
      if (!r.parcialAoReentrar) problemas.push("não recomeçou com grade parcial ao reentrar");
      if (grade.difValores !== 0 || grade.parciaisErradas !== 0 || !grade.feitasNula || !grade.completarNulo) problemas.push("grade final incorreta: " + JSON.stringify(grade));
      if (r.passos < 10 || r.erroTeste) problemas.push("corrida não andou após reentrar");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando");
      return { ...r, grade, refs, problemas };
    },
  },

  "trocar-pista": {
    grupo: "comportamento",
    lado: "C",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const B = await import("./blocos.js");
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };

        const testarESairNoMeio = async () => {
          let saiu = false;
          const fatiasBase = C.fatias;
          const disparar = () => {
            if (saiu) return;
            saiu = true;
            C.aoFatia = null;
            Promise.resolve().then(() => $("teste-voltar").click());
          };
          C.aoFatia = (n, sim) => { if (n >= fatiasBase + 1 && sim.completarCelulas) disparar(); };
          $("ed-testar").click();
          await ate(() => teste.sim, "montar pista");
          const tEsp = performance.now();
          while (!saiu && performance.now() - tEsp < 600) await C.dormirReal(20);
          if (!saiu && teste.sim?.completarCelulas) disparar();
          await ate(() => saiu && !teste.rodando && !teste.sim, "sair no meio da pista");
          await C.dormirReal(250);
        };

        // 1. Tudo Caro -> sair no meio
        await testarESairNoMeio();
        // 2. Trocar para cima4 -> sair no meio
        window.checkpointsDaBancada = [];
        window.abrirNaBancada(B.PISTAS_OFICIAIS.cima4);
        await testarESairNoMeio();
        // 3. Trocar para cima1 -> largar e completar
        window.abrirNaBancada(B.PISTAS_OFICIAIS.cima1);
        $("ed-testar").click();
        await ate(() => teste.sim, "simulação de cima1");
        $("teste-largar").click();
        const t5 = performance.now();
        while (teste.sim.completarCelulas && performance.now() - t5 < 6000) await C.dormirReal(40);
        await C.dormirReal(300);
        return {
          trocas: C.trocas,
          sairSnapshots: C.sairSnapshots,
          passos: teste.sim.passos,
          fatiasEmMorta: C.fatiasEmMorta,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          quadrosEmMorta: C.quadrosEmMorta,
          erroTeste: !!teste.erro,
        };
      });
      const grade = await conferirGradeSincrona(page);
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (r.trocas.length < 2 || !r.trocas.every((t) => t.parcial)) problemas.push("trocas não pegaram grade parcial: " + JSON.stringify(r.trocas));
      if (r.sairSnapshots.some((s) => s.idlePendentes > 0)) problemas.push("idle pendente ao sair: " + JSON.stringify(r.sairSnapshots));
      if (r.fatiasEmMorta || r.adiantarEmMorta || r.pedirEmMorta || r.quadrosEmMorta) problemas.push("trabalho em simulação antiga");
      if (grade.difValores !== 0 || grade.parciaisErradas !== 0 || !grade.feitasNula || !grade.completarNulo) problemas.push("grade final incorreta: " + JSON.stringify(grade));
      if (r.passos < 10 || r.erroTeste) problemas.push("corrida final não andou");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando");
      return { ...r, grade, refs, problemas };
    },
  },

  "recomecar-5x": {
    grupo: "comportamento",
    lado: "C",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };
        $("ed-testar").click();
        await ate(() => teste.sim, "simulação inicial");
        for (let k = 1; k <= 5; k++) {
          const antes = teste.sim;
          $("teste-recomecar").click();
          await ate(() => teste.sim && teste.sim !== antes, "recomeço " + k);
          await C.dormirReal(40);
        }
        $("teste-largar").click();
        const t5 = performance.now();
        while (teste.sim.completarCelulas && performance.now() - t5 < 6000) await C.dormirReal(40);
        await C.dormirReal(400);
        return {
          montadas: C.montadas,
          trocas: C.trocas,
          passos: teste.sim.passos,
          fatiasEmMorta: C.fatiasEmMorta,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          quadrosEmMorta: C.quadrosEmMorta,
          erroTeste: !!teste.erro,
        };
      });
      const grade = await conferirGradeSincrona(page);
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (r.montadas !== 6 || r.trocas.length !== 5) problemas.push(`esperava 6 montagens e 5 trocas, obteve ${r.montadas}/${r.trocas.length}`);
      if (!r.trocas.some((t) => t.parcial)) problemas.push("nenhum dos 5 recomeços pegou a grade parcial");
      if (r.fatiasEmMorta || r.adiantarEmMorta || r.pedirEmMorta || r.quadrosEmMorta) {
        problemas.push(`atividade em simulação antiga: fatias=${r.fatiasEmMorta}, adiantar=${r.adiantarEmMorta}, pedir=${r.pedirEmMorta}`);
      }
      if (grade.difValores !== 0 || grade.parciaisErradas !== 0 || !grade.feitasNula || !grade.completarNulo) problemas.push("grade final incorreta: " + JSON.stringify(grade));
      if (r.passos < 10 || r.erroTeste) problemas.push("corrida final não andou");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando: " + JSON.stringify(refs));
      return { ...r, grade, refs, problemas };
    },
  },

  "trocar-2d-3d": {
    grupo: "comportamento",
    lado: "C",
    pista: "cima4",
    modo: "2d",
    cpu: 1,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };
        const clicarModo = (m) => document.querySelector(`[data-modo="${m}"]`).click();
        $("ed-testar").click();
        await ate(() => teste.sim, "simulação cima4");
        $("teste-largar").click();
        const modos = [];
        for (const m of ["3d", "simples", "3d", "simples", "3d", "simples"]) {
          clicarModo(m);
          modos.push({ pedido: m, efetivo: teste.modo, parcial: !!teste.sim.completarCelulas });
          await C.dormirReal(180);
        }
        const t5 = performance.now();
        while (teste.sim.completarCelulas && performance.now() - t5 < 6000) await C.dormirReal(40);
        await C.dormirReal(300);
        return {
          modos,
          passos: teste.sim.passos,
          modoFinal: teste.modo,
          fatiasEmMorta: C.fatiasEmMorta,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          erroTeste: !!teste.erro,
        };
      });
      const grade = await conferirGradeSincrona(page);
      const refs = await checarReferencias(page, cdp);
      const problemas = [];
      if (!r.modos.every((m) => m.pedido === m.efetivo)) problemas.push("troca de modo falhou: " + JSON.stringify(r.modos));
      if (!r.modos.some((m) => m.parcial)) problemas.push("trocas 2D/3D não ocorreram durante o preenchimento");
      if (r.fatiasEmMorta || r.adiantarEmMorta || r.pedirEmMorta) problemas.push("trabalho em simulação morta");
      if (grade.difValores !== 0 || grade.parciaisErradas !== 0 || !grade.feitasNula || !grade.completarNulo) problemas.push("grade final incorreta: " + JSON.stringify(grade));
      if (r.passos < 10 || r.erroTeste) problemas.push("corrida parou");
      if (refs.includes("VIVA")) problemas.push("simulação viva sobrando");
      return { ...r, grade, refs, problemas };
    },
  },

  // === PROVA 4: Controle de cancelamento removido (lados K e KS) ===
  "ctrl-cancel-idle": {
    grupo: "controle",
    lado: "K",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    controleEsperado: true,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };
        let saiu = false;
        const disparar = () => {
          if (saiu) return;
          saiu = true;
          C.aoFatia = null;
          Promise.resolve().then(() => $("teste-voltar").click());
        };
        C.aoFatia = (n, sim) => { if (n === 1 && sim.completarCelulas) disparar(); };
        $("ed-testar").click();
        await ate(() => teste.sim, "montar controle K");
        const tEsp = performance.now();
        while (!saiu && performance.now() - tEsp < 600) await C.dormirReal(20);
        if (!saiu && teste.sim?.completarCelulas) disparar();
        await ate(() => saiu && !teste.rodando && !teste.sim, "sair no meio (controle K)");
        await C.dormirReal(600);
        return {
          trocas: C.trocas,
          sairSnapshots: C.sairSnapshots,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          fatiasEmMorta: C.fatiasEmMorta,
        };
      });
      const refs = await checarReferencias(page, cdp);
      const detectou =
        (r.sairSnapshots[0]?.idlePendentes || 0) > 0 || r.adiantarEmMorta > 0 || r.pedirEmMorta > 0 || r.fatiasEmMorta > 0;
      const problemas = detectou ? [] : ["CONTROLE CEGO: remoção de pararDePreencher (requestIdleCallback) não foi acusada"];
      return { ...r, refs, detectou, problemas };
    },
  },

  "ctrl-cancel-safari": {
    grupo: "controle",
    lado: "KS",
    pista: "tudo-caro",
    modo: "2d",
    cpu: 1,
    controleEsperado: true,
    async executar(page, cdp) {
      const r = await page.evaluate(async () => {
        const C = window.comp, teste = window.testeDoEditor, $ = (i) => document.getElementById(i);
        const ate = async (f, oque, lim = 30000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > lim) throw new Error("timeout: " + oque); await C.dormirReal(10); } };
        let saiu = false;
        C.aoFatia = (n, sim) => {
          if (n === 1 && sim.completarCelulas && !saiu) {
            saiu = true;
            C.aoFatia = null;
            Promise.resolve().then(() => $("teste-voltar").click());
          }
        };
        $("ed-testar").click();
        await ate(() => saiu && !teste.rodando && !teste.sim, "sair no meio (controle KS)");
        await C.dormirReal(600);
        return {
          semIdle: C.semIdle,
          trocas: C.trocas,
          sairSnapshots: C.sairSnapshots,
          adiantarEmMorta: C.adiantarEmMorta,
          pedirEmMorta: C.pedirEmMorta,
          fatiasEmMorta: C.fatiasEmMorta,
        };
      });
      const refs = await checarReferencias(page, cdp);
      const snap = r.sairSnapshots[0] || {};
      const detectou =
        (snap.rafPendentes || 0) > 0 || (snap.timeoutPendentes || 0) > 0 || r.adiantarEmMorta > 0 || r.pedirEmMorta > 0 || r.fatiasEmMorta > 0;
      const problemas = detectou ? [] : ["CONTROLE CEGO: remoção de pararDePreencher (Safari) não foi acusada"];
      return { ...r, refs, detectou, problemas };
    },
  },
};

const nomes = filtro === "todos" ? Object.keys(CENARIOS) : filtro.split(",");
for (const n of nomes) if (!CENARIOS[n]) throw new Error("cenário desconhecido: " + n);

const ladosNecessarios = [...new Set(nomes.map((n) => CENARIOS[n].lado))];
const srv = await servir(ladosNecessarios);
let falhas = 0;

try {
  for (const nome of nomes) {
    const def = CENARIOS[nome];
    const n = await navegador();
    try {
      const { page, ctx, erros } = await abrir(n.b, srv.origem, def.lado, { pista: def.pista, modo: def.modo, largada: "inicio" }, SONDA_REAL);
      const cdp = await ctx.newCDPSession(page);
      if (def.cpu && def.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: def.cpu });
      const t0 = Date.now();
      const res = await def.executar(page, cdp);
      const problemas = [...erros, ...res.problemas];
      const ok = problemas.length === 0;
      if (!ok) falhas++;
      const reg = {
        tipo: "comportamento",
        cenario: nome,
        grupo: def.grupo,
        lado: def.lado,
        sha: REFS[def.lado],
        pista: def.pista,
        modo: def.modo,
        cpu: def.cpu || 1,
        controleEsperado: !!def.controleEsperado,
        ok,
        resultado: def.controleEsperado ? (ok ? "CONTROLE_ACUSADO" : "CONTROLE_CEGO") : ok ? "OK" : "FALHA",
        ms: Date.now() - t0,
        hora: new Date().toISOString(),
        ...n.info,
        ...res,
        problemas,
      };
      appendFileSync(saida, JSON.stringify(reg) + "\n");
      console.log(`${nome} (${def.lado}): ${reg.resultado} (${reg.ms} ms)${problemas.length ? " -> " + problemas.join("; ") : ""}`);
    } finally {
      await n.b.close();
    }
  }
} finally {
  srv.fechar();
}

process.exitCode = falhas ? 1 : 0;
