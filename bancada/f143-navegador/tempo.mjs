// F143, parte A: do clique em Testar ao 1º quadro com bolinhas e os 3 primeiros segundos de corrida. Um bloco de 6 tomadas, Chrome novo em cada.
// uso: node tempo.mjs <saida.jsonl> <bloco> <pista> <2d|3d> <inicio|checkpoint> <placa|software> <taxa de CPU>
// O bloco é espelhado (ex.: V P C C P V): cada versão tem duas tomadas e a deriva linear se anula. A ordem gira de bloco em bloco.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BASE_DA_SONDA, REFS, abrir, navegador, ps1, servir } from "./comum.mjs";
export const GIROS = ["VPC", "CPV", "PCV", "VCP", "CVP", "PVC"];
export const ordemDoBloco = (n) => { const g = [...GIROS[(n - 1) % 6]]; return [...g.map((l) => l + 1), ...g.toReversed().map((l) => l + 2)]; };

const SONDA = BASE_DA_SONDA + `(() => {
  const agora = S.relogio, D = window.dados = { marcas: {}, quadros: [], fatias: [], longas: [] };
  const olho = new PerformanceObserver((l) => guardar(l.getEntries())), guardar = (l) => { for (const e of l) D.longas.push([e.startTime, e.duration]); };
  olho.observe({ type: "longtask" });
  let ini = 0, rafAgora = 0, passosAntes = 0, lida = null, fimEm = Infinity;
  S.marca = (k) => { D.marcas[k] ??= agora(); };
  S.montou = (sim) => { S.marca("montada"); if (!sim.completarCelulas) S.marca("gradeCheia"); };
  S.inicio = (t) => { ini = agora(); rafAgora = t; passosAntes = S.passos; S.fisica = 0; };
  S.fatia = (sim, de) => { D.fatias.push([de, agora() - de]); if (!sim.completarCelulas) S.marca("gradeCheia"); };
  // (1 pixel por uma cópia: getImageData direto na tela pode fazer o Chrome largar o canvas acelerado)
  const lerPixel = (tela) => { lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }); lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1); return lida.getImageData(0, 0, 1, 1).data[3]; };
  S.fim = (teste, ctx) => {
    const t = agora();
    if (!teste.sim) { S.marca("semFisica"); return; }
    if (!D.marcas.lido) {
      if (lerPixel(ctx.canvas) !== 255) throw new Error("tela vazia no primeiro quadro");
      S.marca("lido");
      // Largar imediato, numa tarefa própria, como um clique
      setTimeout(() => { S.marca("largar"); document.getElementById("teste-largar").click(); S.marca("largou"); if (!teste.sim.completarCelulas) S.marca("gradeCheia"); fimEm = D.marcas.largar + 3000; }, 0);
    }
    D.quadros.push([ini, rafAgora, S.passos - passosAntes, S.fisica, t - ini]);
    // (3 s de corrida; depois segue até a grade encher, por até 30 s, só para saber quanto ela leva)
    if (ini >= fimEm && (!teste.sim.completarCelulas || ini >= fimEm + 30000)) {
      const cor = teste.modo, sim = teste.sim; teste.rodando = false;
      setTimeout(() => { guardar(olho.takeRecords()); window.aoFim({ ...D, modo: cor, bolinhas: sim.bolinhas.length, largou: sim.largou, parcialNoFim: !!sim.completarCelulas, pausado: !!teste.pausado, erro: !!teste.erro, passosTotais: sim.passos, tela: [ctx.canvas.width, ctx.canvas.height], isolada: crossOriginIsolated }); }, 200);
    }
  };
})();`;
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function contas(r) {
  const m = r.marcas, t0 = m.clique, ate = m.largar + 3000, corrida = r.quadros.filter((q) => q[0] > m.largar && q[0] <= ate);
  // 1º intervalo: do clique em Largar ao quadro seguinte; depois, de início a início de quadro
  const iv = corrida.map((q, i) => q[0] - (i ? corrida[i - 1][0] : m.largar)), o = [...iv].sort((a, b) => a - b);
  const maior = (l) => Math.max(0, ...l.map((x) => x[1])), fat = r.fatias.filter((f) => f[0] >= m.largar && f[0] <= ate);
  return {
    "clique até o 1º quadro (ms)": m.lido - t0, "montagem da simulação (ms)": m.montada - m.montagem,
    "maior bloqueio até o 1º quadro (ms)": maior(r.longas.filter((l) => l[0] + l[1] >= t0 && l[0] < m.lido)),
    "maior bloqueio na corrida (ms)": maior(r.longas.filter((l) => l[0] >= m.lido && l[0] < ate)),
    "Largar (ms)": m.largou - m.largar,
    "intervalo mediano (ms)": med(iv), "intervalo p95 (ms)": o[Math.min(o.length - 1, Math.ceil(0.95 * o.length) - 1)], "maior intervalo (ms)": o.at(-1),
    "p95 no 1º segundo (ms)": ((v) => v[Math.max(0, Math.ceil(0.95 * v.length) - 1)])(iv.filter((_, i) => corrida[i][0] <= m.largar + 1000).sort((a, b) => a - b)) ?? o.at(-1),
    "quadros acima de 33 ms": iv.filter((x) => x > 33.4).length, "quadros acima de 50 ms": iv.filter((x) => x > 50.1).length,
    "quadros": iv.length, "passos de física": corrida.reduce((s, q) => s + q[2], 0),
    "grade cheia depois de montar (ms)": m.gradeCheia === undefined ? null : Math.max(0, m.gradeCheia - m.montada), "grade cheia depois de largar (ms)": m.gradeCheia === undefined ? null : Math.max(0, m.gradeCheia - m.largar),
    "maior fatia na corrida (ms)": maior(fat), "soma das fatias na corrida (ms)": fat.reduce((s, f) => s + f[1], 0),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg, pista, modo, largada, motor, cpuArg] = process.argv.slice(2), bloco = Number(blocoArg), cpu = Number(cpuArg);
  if (!cpu) throw new Error("uso: node tempo.mjs <saida> <bloco> <pista> <2d|3d> <inicio|checkpoint> <placa|software> <cpu>");
  const srv = await servir(["V", "P", "C"]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1"));
    for (const [i, tomada] of ordemDoBloco(bloco).entries()) {
      const lado = tomada[0], n = await navegador(motor);
      try {
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista, modo, largada }, SONDA);
        if (!i) ps1("verificar-processos.ps1");
        await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
        await page.waitForTimeout(300);
        const inicioMedida = Date.now();
        const r = await page.evaluate(() => new Promise((ok, erro) => {
          window.aoFim = ok; setTimeout(() => erro(new Error("tempo esgotado: " + JSON.stringify(dados.marcas) + " " + document.getElementById("teste-situacao").textContent)), 90000);
          dados.longas.length = 0; S.marca("clique"); document.getElementById("ed-testar").click();
          if (!window.testeDoEditor.rodando) erro(new Error("o editor recusou o teste"));
        }));
        const fimMedida = Date.now();
        if (erros.length) throw new Error(erros.join("; "));
        if (r.modo !== (modo === "3d" ? "3d" : "simples") || r.erro || r.pausado || !r.largou || !r.isolada) throw new Error("estado inválido: " + JSON.stringify({ modo: r.modo, erro: r.erro, pausado: r.pausado, largou: r.largou }));
        if (r.bolinhas !== (largada === "checkpoint" ? 30 : 200) || r.tela.join() !== "1280,720") throw new Error(`bolinhas ${r.bolinhas}, tela ${r.tela}`);
        const c = (x) => +x.toFixed(2), linha = { tipo: "tomada", pista, modo, largada, motor, cpu, bloco, posicao: i + 1, tomada, lado, sha: REFS[lado], ...n.info, cargaAntes: carga, inicioMedida, fimMedida, res: contas(r), ...r,
          marcas: Object.fromEntries(Object.entries(r.marcas).map(([k, v]) => [k, c(v)])), quadros: r.quadros.map((q) => q.map(c)), fatias: r.fatias.map((q) => q.map(c)), longas: r.longas.map((q) => q.map(c)) };
        appendFileSync(saida, JSON.stringify(linha) + "\n");
      } finally { await n.b.close(); }
    }
  } finally { srv.fechar(); }
}
