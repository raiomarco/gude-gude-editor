// F143b, página: gestos com a grade pela metade, com o relógio de verdade. Só a candidata (S = sem requestIdleCallback, como no Safari).
// uso: node pagina.mjs <saida.jsonl> <recomecar|trocar|sair> <placa|software> <taxa de CPU> [pista=tudo-caro] [modo=2d] [D|S=D]
// O gesto sai depois da fatia 1, 4 ou 9 ou, se não houver folga, no quadro 5, 20 ou 45. Passa se: sem erro na página ou no console, nenhuma fatia numa simulação já trocada,
// o mundo dela liberado, cada célula em 0 ou certa quando a grade não encheu, e a grade completa igual, célula a célula, à montada de uma vez.
import { appendFileSync } from "node:fs";
import { BASE_DA_SONDA, REFS, abrir, navegador, servir } from "./comum.mjs";
const [saida, gesto, motor, cpuArg, pista = "tudo-caro", modo = "2d", lado = "D"] = process.argv.slice(2), cpu = Number(cpuArg);
if (!cpu || !["recomecar", "trocar", "sair"].includes(gesto)) throw new Error("uso: node pagina.mjs <saida> <recomecar|trocar|sair> <motor> <cpu>");
const SONDA = BASE_DA_SONDA + `(() => {
  const P = window.pagina = { trocas: [], refs: [], fatiasEmMorta: 0, quadrosEmMorta: 0, fatias: 0, quadros: 0, alvo: 0, fez: false, gesto: null }, mortas = new WeakSet();
  S.troca = (sim) => { P.trocas.push({ parcial: !!sim.completarCelulas, fatias: P.fatias }); mortas.add(sim); P.refs.push(new WeakRef(sim)); };
  S.fatia = (sim) => { P.fatias++; if (mortas.has(sim)) P.fatiasEmMorta++; if (P.fatias === P.alvo) agir(); };
  const agir = () => { if (!P.fez) { P.fez = true; setTimeout(P.gesto, 0); } };
  S.fim = (teste) => { if (teste.sim && ++P.quadros === P.alvo * 5) agir(); if (teste.sim && mortas.has(teste.sim)) P.quadrosEmMorta++; };
})();`;
const srv = await servir([lado]); let falhas = 0, exercitou = 0;
try {
  for (const alvo of [1, 4, 9]) {
    const n = await navegador(motor);
    try {
      const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista, modo, largada: gesto === "trocar" ? "checkpoint" : "inicio" }, SONDA), cdp = await ctx.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
      const r = await page.evaluate(async ({ gesto, alvo }) => {
        const P = window.pagina, teste = window.testeDoEditor, $ = (i) => document.getElementById(i), dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const ate = async (f, oque) => { const t = performance.now(); while (!f()) { if (performance.now() - t > 30000) throw new Error("não chegou: " + oque); await dormir(10); } };
        let feito = false; P.alvo = alvo;
        P.gesto = () => {
          if (gesto === "recomecar") $("teste-recomecar").click();
          else if (gesto === "sair") { $("teste-voltar").click(); setTimeout(() => { $("ed-testar").click(); feito = true; }, 100); return; }
          else {
            // clique na 2ª bandeira (o ponteiro sintético não pode ser capturado: só isso é dispensado)
            const tela = $("teste-tela"), [x, y] = teste.checkpoints[1], antes = teste.comeco; tela.setPointerCapture = () => {};
            const e = { pointerId: 1, pointerType: "mouse", button: 0, bubbles: true, clientX: (x - teste.cam.x) * teste.cam.zoom + innerWidth / 2 + 5, clientY: (y - teste.cam.y) * teste.cam.zoom + innerHeight / 2 - 20 };
            tela.dispatchEvent(new PointerEvent("pointerdown", { ...e, buttons: 1 })); tela.dispatchEvent(new PointerEvent("pointerup", e));
            if (teste.comeco === antes) P.naoTrocou = true;
          }
          feito = true;
        };
        $("ed-testar").click();
        await ate(() => feito, "gesto"); if (P.naoTrocou) throw new Error("o clique na bandeira não trocou o checkpoint");
        await ate(() => teste.sim, "simulação nova"); $("teste-largar").click();
        const parcialAoLargar = !!teste.sim.completarCelulas;
        // (sem folga ela não enche: espera no máximo 5 s, confere o que há e termina na marra)
        const t5 = performance.now(); while (teste.sim.completarCelulas && performance.now() - t5 < 5000) await dormir(50);
        await dormir(1500);
        const encheuSozinha = !teste.sim.completarCelulas, antesDeCompletar = teste.sim.celulas.valores.slice();
        teste.sim.completarCelulas?.();
        const F = await import("./fisica.js"), B = await import("./blocos.js"), R = (await import("./rapier2d-compat-0.14.0.es.js")).default;
        const outra = F.criarMundo(R, B.montarPista(teste.def, { quantas: 1000 }).pista), a = teste.sim.celulas, b = outra.celulas, difs = {};
        for (const k of Object.keys(b)) if (ArrayBuffer.isView(b[k])) { let d = a[k]?.length === b[k].length ? 0 : -1; if (!d) for (let i = 0; i < b[k].length; i++) if (a[k][i] !== b[k][i]) d++; difs[k] = d; }
        let parciaisErradas = 0, prontas = 0; for (let i = 0; i < antesDeCompletar.length; i++) if (antesDeCompletar[i]) { prontas++; if (antesDeCompletar[i] !== b.valores[i]) parciaisErradas++; }
        F.liberar(outra);
        return { difs, encheuSozinha, parciaisErradas, prontas, parcialAoLargar, passos: teste.sim.passos, erroDoTeste: !!teste.erro, pausado: !!teste.pausado, trocas: P.trocas, fatias: P.fatias, fatiasEmMorta: P.fatiasEmMorta, quadrosEmMorta: P.quadrosEmMorta };
      }, { gesto, alvo });
      await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage");
      const antigas = await page.evaluate(() => pagina.refs.map((r) => { const s = r.deref(); return s ? (s.mundo ? "VIVA" : "liberada, ainda na memória") : "coletada"; }));
      const problemas = [...erros, ...(r.parciaisErradas ? [`${r.parciaisErradas} células parciais erradas`] : []), ...(r.fatiasEmMorta || r.quadrosEmMorta ? ["simulação antiga ainda trabalhando"] : []), ...(antigas.includes("VIVA") ? ["mundo antigo não liberado"] : []),
        ...(r.difs.valores === 0 && r.difs.atalhos === 0 ? [] : ["grade final diferente: " + JSON.stringify(r.difs)]), ...(r.erroDoTeste || r.pausado || !r.passos ? ["o teste parou"] : [])];
      if (problemas.length) falhas++; else if (r.trocas[0]?.parcial) exercitou++;
      appendFileSync(saida, JSON.stringify({ tipo: "pagina", gesto, alvo, pista, modo, motor, cpu, lado, sha: REFS[lado], hora: new Date().toISOString(), ...n.info, ...r, antigas, problemas }) + "\n");
      console.log(`${lado} ${gesto} no alvo ${alvo}, ${motor} ${cpu}x${r.trocas[0]?.parcial ? "" : " (grade já cheia no gesto)"}: ${problemas.length ? "PROBLEMA: " + problemas.join("; ") : "OK"}; antigas: ${antigas.join(", ")}`);
    } finally { await n.b.close(); }
  }
} finally { srv.fechar(); }
if (!falhas && !exercitou) console.log("PROVA VAZIA: a grade já estava cheia em todos os gestos");
process.exitCode = falhas || !exercitou ? 1 : 0;
