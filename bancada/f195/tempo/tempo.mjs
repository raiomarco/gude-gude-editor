// F195 no Chrome: mede 1ª e 2ª abertura do Testar 2D (clique até 1º quadro e até simulação pronta),
// com a CPU freada ANTES do clique em Testar. Chrome novo por tomada; bloco espelhado (A B B A).
// uso: node tempo.mjs <saida.jsonl> <bloco|ensaio> <braços> <pista> <placa|software> <cpu> [bolinhas=200]
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BASE_DA_SONDA, COM_ATRASO, COM_CAMADA_JA, REFS, abrir, atrasoAberturaMs, navegador, ps1, servir } from "./comum.mjs";

export const ordemDoBloco = (n, bracos) => {
  const v = bracos.length, r = (n - 1) % v, g = [...bracos.slice(r), ...bracos.slice(0, r)];
  if (Math.floor((n - 1) / v) % 2) g.reverse();
  return [...g.map((l) => l + 1), ...g.toReversed().map((l) => l + 2)];
};

const SONDA = BASE_DA_SONDA + `(() => {
  const agora = S.relogio;
  const longas = [];
  let olho = null;
  const guardar = (l) => { for (const e of l) longas.push([e.startTime, e.duration]); };
  try { olho = new PerformanceObserver((l) => guardar(l.getEntries())); olho.observe({ type: "longtask" }); } catch {}
  let lida = null;
  const lerPixel = (tela) => {
    lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1);
    return lida.getImageData(0, 0, 1, 1).data[3];
  };
  const resumoBolinhas = async (sim) => {
    const v = new Float64Array(sim.bolinhas.length * 3);
    let i = 0;
    for (const o of sim.bolinhas) { v[i++] = o.x; v[i++] = o.y; v[i++] = o.g; }
    const buf = await crypto.subtle.digest("SHA-256", v);
    return [...new Uint8Array(buf)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
  };

  let cur = null, resolveCur = null, montagensTotal = 0;

  S.camadaMontada = () => {
    montagensTotal++;
    if (cur && cur.marcas.primeiraMontagem === undefined) cur.marcas.primeiraMontagem = agora();
  };
  S.atrasarAntes = () => {
    if (!cur || cur.jaAtrasou) return false;
    cur.jaAtrasou = true;
    return true;
  };
  S.viuCamada = (usou) => {
    if (!cur) return;
    if (cur.primeiroQuadroCamada === null) cur.primeiroQuadroCamada = usou;
    if (usou) cur.usouCamadaAlgumaVez = true;
  };
  S.montou = () => {
    if (!cur) return;
    if (cur.marcas.montada === undefined) cur.marcas.montada = agora();
  };
  S.inicio = () => {
    if (!cur) return;
    cur.quadros++;
  };
  S.fim = (teste, ctx) => {
    if (!cur || cur.concluida) return;
    const t = agora();
    if (cur.marcas.primeiroQuadro === undefined) {
      if (lerPixel(ctx.canvas) !== 255) throw new Error("tela vazia no 1º quadro");
      cur.marcas.primeiroQuadro = t;
      cur.montagensNoPrimeiroQuadro = montagensTotal - cur.m0;
      cur.tinhaSimNoPrimeiroQuadro = Boolean(teste.sim);
    }
    const pronta = Boolean(teste.sim && !document.getElementById("teste-largar").disabled);
    if (pronta && cur.marcas.simPronta === undefined) {
      if (lerPixel(ctx.canvas) !== 255) throw new Error("tela vazia na simulação pronta");
      cur.marcas.simPronta = t;
      cur.montagensAtePronta = montagensTotal - cur.m0;
      cur.concluida = true;
      if (olho) guardar(olho.takeRecords());
      const t0 = cur.marcas.clique, tFim = cur.marcas.simPronta;
      const bloq = longas.filter((l) => l[0] + l[1] >= t0 && l[0] <= tFim);
      cur.maiorBloqueio = bloq.length ? Math.max(...bloq.map((l) => l[1])) : 0;
      cur.estado = {
        modo: teste.modo, erro: teste.erro, pausado: teste.pausado, isolada: crossOriginIsolated,
        bolinhas: teste.sim.bolinhas.length, tela: [ctx.canvas.width, ctx.canvas.height],
        usouWorker: Boolean(teste.motor),
      };
      const done = resolveCur, dados = cur;
      resumoBolinhas(teste.sim).then((ass) => { dados.assinatura = ass; done(dados); });
    }
  };

  window.medirAbertura = (prazoMs) => new Promise((ok, erro) => {
    longas.length = 0;
    cur = {
      m0: montagensTotal,
      marcas: { clique: agora() },
      quadros: 0,
      jaAtrasou: false,
      primeiroQuadroCamada: null,
      usouCamadaAlgumaVez: false,
      montagensNoPrimeiroQuadro: 0,
      montagensAtePronta: 0,
      tinhaSimNoPrimeiroQuadro: false,
      maiorBloqueio: 0,
      concluida: false,
    };
    resolveCur = ok;
    const timer = setTimeout(() => {
      if (!cur.concluida) erro(new Error("tempo esgotado na abertura: " + JSON.stringify(cur.marcas) + " " + document.getElementById("teste-situacao").textContent));
    }, prazoMs);
    const origOk = ok;
    resolveCur = (v) => { clearTimeout(timer); origOk(v); };
    document.getElementById("ed-testar").click();
    if (!window.testeDoEditor.rodando) { clearTimeout(timer); erro(new Error("o editor recusou o teste")); }
  });
})();`;

function contas(a1, a2) {
  const c = (x) => (Number.isFinite(x) ? +x.toFixed(3) : null);
  return {
    "1ª: clique até 1º quadro (ms)": c(a1.marcas.primeiroQuadro - a1.marcas.clique),
    "1ª: clique até simulação pronta (ms)": c(a1.marcas.simPronta - a1.marcas.clique),
    "2ª: clique até 1º quadro (ms)": c(a2.marcas.primeiroQuadro - a2.marcas.clique),
    "2ª: clique até simulação pronta (ms)": c(a2.marcas.simPronta - a2.marcas.clique),
    "1ª: até teste.sim pronto (ms)": c(a1.marcas.montada - a1.marcas.clique),
    "2ª: até teste.sim pronto (ms)": c(a2.marcas.montada - a2.marcas.clique),
    "1ª: maior bloqueio (ms)": c(a1.maiorBloqueio),
    "2ª: maior bloqueio (ms)": c(a2.maiorBloqueio),
    "1ª: montagens até pronta": a1.montagensAtePronta,
    "2ª: montagens até pronta": a2.montagensAtePronta,
    "1ª: 1º quadro usou camada": a1.primeiroQuadroCamada ? 1 : 0,
    "2ª: 1º quadro usou camada": a2.primeiroQuadroCamada ? 1 : 0,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg, bracos, pista, motor, cpuArg, bolArg = "200"] = process.argv.slice(2);
  const doEnsaio = blocoArg === "ensaio";
  const bloco = doEnsaio ? 1 : Number(blocoArg), cpu = Number(cpuArg), bolinhas = Number(bolArg);
  if (!saida || !bloco || !cpu || !(bolinhas > 0) || !/^[VCIABMJK]{2,4}$/.test(bracos || "")) {
    throw new Error("uso: node tempo.mjs <saida.jsonl> <bloco|ensaio> <braços> <pista> <placa|software> <cpu> [bolinhas=200]");
  }
  const srv = await servir([...bracos]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1"));
    const ordem = doEnsaio ? [...bracos].map((l) => l + 1) : ordemDoBloco(bloco, bracos);
    for (const [i, tomada] of ordem.entries()) {
      const lado = tomada[0], n = await navegador(motor);
      try {
        const atrMs = COM_ATRASO.has(lado) ? atrasoAberturaMs(cpu) : 0;
        const init = `window.ATRASO_MS = ${atrMs};\n` + SONDA;
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista, bolinhas }, init);
        if (!i && process.platform === "win32") ps1("verificar-processos.ps1");
        // CRÍTICO: CPU freada ANTES do clique em Testar, tanto na 1ª quanto na 2ª abertura!
        const cdp = await ctx.newCDPSession(page);
        if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
        await page.waitForTimeout(300);

        const inicioMedida = Date.now();
        const a1 = await page.evaluate(() => window.medirAbertura(120000));
        // Espera 250 ms para tudo assentar (inclusive camada da base após 150 ms) antes de voltar ao editor
        await page.waitForTimeout(250);
        await page.evaluate(() => document.getElementById("teste-voltar").click());
        await page.waitForTimeout(300);
        const a2 = await page.evaluate(() => window.medirAbertura(120000));
        const atrasos = await page.evaluate(() => globalThis.ATRASOS || 0);
        const fimMedida = Date.now();

        if (erros.length) throw new Error(erros.join("; "));
        for (const [k, a] of [["1ª", a1], ["2ª", a2]]) {
          const e = a.estado;
          if (e.modo !== "simples" || e.erro || e.pausado || !e.isolada || e.bolinhas !== bolinhas || e.tela.join() !== "1280,720") {
            throw new Error(`estado inválido na ${k} abertura: ${JSON.stringify(e)}`);
          }
          // Prova não-vazia: C/M têm de usar camada já no 1º quadro; V/I/A/B/J/K não podem usar camada no 1º quadro.
          const esperado = COM_CAMADA_JA.has(lado);
          if (a.primeiroQuadroCamada !== esperado) {
            throw new Error(`PROVA VAZIA (${lado}, ${k}): primeiroQuadroCamada=${a.primeiroQuadroCamada}, esperado=${esperado}`);
          }
          if (!(a.marcas.primeiroQuadro > a.marcas.clique) || !(a.marcas.simPronta >= a.marcas.primeiroQuadro)) {
            throw new Error(`marcas inválidas (${lado}, ${k}): ${JSON.stringify(a.marcas)}`);
          }
        }
        if (COM_ATRASO.has(lado) && atrasos !== 2) throw new Error(`atraso plantado rodou ${atrasos}x em vez de 2x`);

        const linha = {
          tipo: "tomada", bracos, pista, motor, cpu, bolinhas,
          bloco: doEnsaio ? "ensaio" : bloco, posicao: i + 1, tomada, lado, sha: REFS[lado],
          atrasoMs: atrMs, ...n.info, cargaAntes: carga, inicioMedida, fimMedida,
          res: contas(a1, a2),
          ab1: { marcas: a1.marcas, quadros: a1.quadros, tinhaSimNoPrimeiroQuadro: a1.tinhaSimNoPrimeiroQuadro, montagensNoPrimeiroQuadro: a1.montagensNoPrimeiroQuadro, montagensAtePronta: a1.montagensAtePronta, usouWorker: a1.estado.usouWorker, assinatura: a1.assinatura },
          ab2: { marcas: a2.marcas, quadros: a2.quadros, tinhaSimNoPrimeiroQuadro: a2.tinhaSimNoPrimeiroQuadro, montagensNoPrimeiroQuadro: a2.montagensNoPrimeiroQuadro, montagensAtePronta: a2.montagensAtePronta, usouWorker: a2.estado.usouWorker, assinatura: a2.assinatura },
        };
        appendFileSync(saida, JSON.stringify(linha) + "\n");
      } finally { await n.b.close(); }
    }
  } finally { srv.fechar(); }
}
