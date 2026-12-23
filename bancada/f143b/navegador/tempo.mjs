// F143b, tempo: do clique em Testar ao 1º quadro com bolinhas e os primeiros segundos de corrida. Chrome novo em cada tomada.
// uso: node tempo.mjs <saida.jsonl> <bloco> <braços> <pista> <2d|3d> <inicio|checkpoint> <placa|software> <taxa de CPU> [bolinhas=200] [espera até Largar, ms=0] [segundos de corrida=3]
// O bloco é espelhado (ex.: P D E E D P): cada versão tem duas tomadas e a deriva linear se anula. A ordem gira de bloco em bloco.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BASE_DA_SONDA, REFS, abrir, navegador, ps1, servir } from "./comum.mjs";
export const ordemDoBloco = (n, bracos) => { const v = bracos.length, r = (n - 1) % v, g = [...bracos.slice(r), ...bracos.slice(0, r)]; if (Math.floor((n - 1) / v) % 2) g.reverse(); return [...g.map((l) => l + 1), ...g.toReversed().map((l) => l + 2)]; };

const SONDA = BASE_DA_SONDA + `(() => {
  const agora = S.relogio, D = window.dados = { marcas: {}, quadros: [], inicios: [], fatias: [], folgas: [], longas: [], pausaria: 0 };
  const olho = new PerformanceObserver((l) => guardar(l.getEntries())), guardar = (l) => { for (const e of l) D.longas.push([e.startTime, e.duration]); };
  olho.observe({ type: "longtask" });
  let ini = 0, rafAgora = 0, passosAntes = 0, lida = null, fimEm = Infinity;
  S.marca = (k) => { D.marcas[k] ??= agora(); };
  // (a pausa por lentidão pararia a medida: fica dispensada em todos os braços, e D.pausaria conta os quadros em que ela viria)
  S.montou = (sim) => { S.marca("montada"); window.testeDoEditor.aceitouLento = true; if (!sim.completarCelulas) S.marca("gradeCheia"); };
  S.inicio = (t) => { ini = agora(); D.inicios.push(ini); rafAgora = t; passosAntes = S.passos; S.fisica = 0; };
  S.fatia = (sim, de) => { D.fatias.push([de, agora() - de]); if (!sim.completarCelulas) S.marca("gradeCheia"); };
  S.folga = (prazo) => { D.folgas.push([agora(), prazo.timeRemaining()]); };
  // (1 pixel por uma cópia: getImageData direto na tela pode fazer o Chrome largar o canvas acelerado)
  const lerPixel = (tela) => { lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }); lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1); return lida.getImageData(0, 0, 1, 1).data[3]; };
  S.fim = (teste, ctx) => {
    const t = agora();
    if (!teste.sim) { S.marca("semFisica"); return; }
    if (!D.marcas.lido) {
      if (lerPixel(ctx.canvas) !== 255) throw new Error("tela vazia no primeiro quadro");
      S.marca("lido");
      // Largar numa tarefa própria, como um clique: na hora ou depois da espera
      setTimeout(() => { S.marca("largar"); document.getElementById("teste-largar").click(); S.marca("largou"); if (!teste.sim.completarCelulas) S.marca("gradeCheia"); fimEm = D.marcas.largar + window.corridaMs; }, window.esperaMs);
    }
    if (S.fisica > 500 || teste.lentidao > 150) D.pausaria++;
    D.quadros.push([ini, rafAgora, S.passos - passosAntes, S.fisica, t - ini]);
    // (não espera a grade encher: num PC sem folga ela pode nunca encher)
    if (ini >= fimEm) {
      const cor = teste.modo, sim = teste.sim; teste.rodando = false;
      setTimeout(() => { guardar(olho.takeRecords()); let confirmadas = 0; for (const f of sim.celulas?.feitas || []) confirmadas += f; window.aoFim({ ...D, confirmadas, modo: cor, bolinhas: sim.bolinhas.length, largou: sim.largou, parcialNoFim: !!sim.completarCelulas, pausado: !!teste.pausado, erro: !!teste.erro, passosTotais: sim.passos, tela: [ctx.canvas.width, ctx.canvas.height], isolada: crossOriginIsolated }); }, 200);
    }
  };
})();`;
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function contas(r, segundos = 3) {
  const m = r.marcas, t0 = m.clique, ate = m.largar + segundos * 1000, corrida = r.quadros.filter((q) => q[0] > m.largar && q[0] <= ate);
  // 1º intervalo: do clique em Largar ao quadro seguinte; depois, de início a início de quadro
  const iv = corrida.map((q, i) => q[0] - (i ? corrida[i - 1][0] : m.largar)), o = [...iv].sort((a, b) => a - b);
  // do clique ao fim, com os quadros ainda sem bolinhas. No Início, a trava da P é a montagem, ANTES de Largar: «maior intervalo na corrida» não a vê,
  // e no ensaio o longtask também não a registrou (13 s de montagem na v2.97, maior bloqueio de 0,9 s).
  const todos = [t0, ...r.inicios.filter((t) => t > t0 && t <= ate)], vaos = todos.slice(1).map((t, i) => [todos[i], t - todos[i]]);
  const daMontagem = vaos.find((v) => v[0] <= m.montada && v[0] + v[1] >= m.montada), tarde = corrida.filter((q) => q[0] > m.largar + 3000), fis = (l) => { const p = l.reduce((s, q) => s + q[2], 0); return p ? l.reduce((s, q) => s + q[3], 0) / p : null; };
  const maior = (l) => Math.max(0, ...l.map((x) => x[1])), fat = r.fatias.filter((f) => f[0] >= m.largar && f[0] <= ate);
  return {
    "clique até o 1º quadro (ms)": m.lido - t0, "montagem da simulação (ms)": m.montada - m.montagem,
    "maior bloqueio até o 1º quadro (ms)": maior(r.longas.filter((l) => l[0] + l[1] >= t0 && l[0] < m.lido)),
    "maior bloqueio na corrida (ms)": maior(r.longas.filter((l) => l[0] >= m.lido && l[0] < ate)),
    "Largar (ms)": m.largou - m.largar,
    "maior intervalo desde o clique (ms)": Math.max(...vaos.map((v) => v[1])), "intervalo da montagem (ms)": daMontagem[1],
    "intervalo mediano (ms)": med(iv), "intervalo p95 (ms)": o[Math.min(o.length - 1, Math.ceil(0.95 * o.length) - 1)], "maior intervalo na corrida (ms)": o.at(-1),
    "p95 no 1º segundo (ms)": ((v) => v[Math.max(0, Math.ceil(0.95 * v.length) - 1)])(iv.filter((_, i) => corrida[i][0] <= m.largar + 1000).sort((a, b) => a - b)) ?? o.at(-1),
    "quadros acima de 33 ms": iv.filter((x) => x > 33.4).length, "quadros acima de 50 ms": iv.filter((x) => x > 50.1).length,
    "física por passo (ms)": fis(corrida), "física por passo depois de 3 s (ms)": fis(tarde),
    "quadros": iv.length, "passos de física": corrida.reduce((s, q) => s + q[2], 0),
    "grade cheia depois de montar (ms)": m.gradeCheia === undefined ? null : Math.max(0, m.gradeCheia - m.montada), "grade cheia depois de largar (ms)": m.gradeCheia === undefined ? null : Math.max(0, m.gradeCheia - m.largar),
    "folgas oferecidas na corrida": r.folgas.filter((f) => f[0] >= m.largar && f[0] <= ate).length, "folgas usadas na corrida": fat.length, "células confirmadas": r.confirmadas,
    "maior fatia na corrida (ms)": maior(fat), "soma das fatias na corrida (ms)": fat.reduce((s, f) => s + f[1], 0),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg, bracos, pista, modo, largada, motor, cpuArg, nArg = "200", esperaArg = "0", segArg = "3"] = process.argv.slice(2), bloco = Number(blocoArg), cpu = Number(cpuArg), bolinhas = largada === "checkpoint" ? 30 : Number(nArg), espera = Number(esperaArg), segundos = Number(segArg);
  if (!cpu || !/^[PCDE]{2,4}$/.test(bracos) || !(segundos > 0)) throw new Error("uso: node tempo.mjs <saida> <bloco> <braços> <pista> <2d|3d> <inicio|checkpoint> <placa|software> <cpu> [bolinhas] [espera] [segundos]");
  const srv = await servir([...bracos]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1"));
    for (const [i, tomada] of ordemDoBloco(bloco, bracos).entries()) {
      const lado = tomada[0], n = await navegador(motor);
      try {
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista, modo, largada, bolinhas }, `window.esperaMs = ${espera}; window.corridaMs = ${segundos * 1000};\n` + SONDA);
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
        if (r.bolinhas !== bolinhas || r.tela.join() !== "1280,720") throw new Error(`bolinhas ${r.bolinhas}, tela ${r.tela}`);
        const c = (x) => +x.toFixed(2), linha = { tipo: "tomada", bracos, bolinhas, espera, segundos, pista, modo, largada, motor, cpu, bloco, posicao: i + 1, tomada, lado, sha: REFS[lado], ...n.info, cargaAntes: carga, inicioMedida, fimMedida, res: contas(r, segundos), ...r,
          marcas: Object.fromEntries(Object.entries(r.marcas).map(([k, v]) => [k, c(v)])), quadros: r.quadros.map((q) => q.map(c)), inicios: r.inicios.map(c), folgas: r.folgas.map((q) => q.map(c)), fatias: r.fatias.map((q) => q.map(c)), longas: r.longas.map((q) => q.map(c)) };
        appendFileSync(saida, JSON.stringify(linha) + "\n");
      } finally { await n.b.close(); }
    }
  } finally { srv.fechar(); }
}
