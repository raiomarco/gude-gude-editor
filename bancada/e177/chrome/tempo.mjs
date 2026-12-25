// E177 no Chrome: mede abertura (clique até a corrida) e corrida (passos em 20 s com 1.000 bolinhas),
// SEMPRE com a CPU freada ANTES do clique em Testar. Chrome novo em cada tomada; bloco espelhado (A B B A).
// uso: node tempo.mjs <saida.jsonl> <abertura|corrida> <bloco|fisica> <braços> <pista> <motor> <cpu> <bolinhas> <segundos>
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BASE_DA_SONDA, REFS, abrir, atrasoAberturaMs, atrasoPassoMs, navegador, ps1, servir } from "./comum.mjs";
export const ordemDoBloco = (n, bracos) => { const v = bracos.length, r = (n - 1) % v, g = [...bracos.slice(r), ...bracos.slice(0, r)]; if (Math.floor((n - 1) / v) % 2) g.reverse(); return [...g.map((l) => l + 1), ...g.toReversed().map((l) => l + 2)]; };
export const DE = 60, MINIMO_DE_PASSOS = 60;   // (física por passo conta de DE em diante; exige ao menos MINIMO_DE_PASSOS depois)
export const FOTO = 60;

const SONDA = BASE_DA_SONDA + `(() => {
  const agora = S.relogio, D = window.dados = { marcas: {}, quadros: [], inicios: [], passosMs: [], longas: [], pausaria: 0, adiada: false, terminouGrade: false, confirmadas: null }, fotos = [];
  let ini = 0, passosAntes = 0, lida = null, fimEm = Infinity, largouPedido = false, encerrou = false, olho = null;
  const guardar = (l) => { for (const e of l) D.longas.push([e.startTime, e.duration]); };
  try { olho = new PerformanceObserver((l) => guardar(l.getEntries())); olho.observe({ type: "longtask" }); } catch {}
  S.marca = (k) => { D.marcas[k] ??= agora(); };
  S.montou = (sim) => {
    S.marca("montada");
    window.testeDoEditor.aceitouLento = true;
    D.adiada = Boolean(sim.completarCelulas && sim.celulas?.feitas);
  };
  S.pode = (sim) => sim.largou;   // (não gasta passos nem folga antes de Largar)
  S.andou = (sim, ms) => {
    S.passos++; if (!sim.largou) return;
    D.passosMs.push(ms);
    if (D.passosMs.length % ${FOTO} === 0) {
      const v = new Float64Array(sim.bolinhas.length * 3); let i = 0;
      for (const o of sim.bolinhas) { v[i++] = o.x; v[i++] = o.y; v[i++] = o.g; }
      fotos.push(v);
    }
  };
  S.inicio = () => { ini = agora(); D.inicios.push(ini); passosAntes = S.passos; S.fisica = 0; };
  const lerPixel = (tela) => { lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }); lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1); return lida.getImageData(0, 0, 1, 1).data[3]; };
  const resumir = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", v))].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
  const largarAgora = () => setTimeout(() => {
    S.marca("largar");
    document.getElementById("teste-largar").click();
    S.marca("largou");
    fimEm = D.marcas.largar + window.corridaMs;
  }, 0);
  S.fim = (teste, ctx) => {
    const t = agora();
    if (!teste.sim || encerrou) return;
    if (!largouPedido) {
      if (lerPixel(ctx.canvas) !== 255) throw new Error("tela vazia no 1º quadro");
      S.marca("lido");
      largouPedido = true;
      largarAgora();
    }
    if (S.fisica > 500 || teste.lentidao > 150) D.pausaria++;
    D.quadros.push([ini, S.passos - passosAntes, S.fisica, t - ini]);
    if (t >= fimEm) {
      encerrou = true;
      teste.rodando = false;
      if (olho) guardar(olho.takeRecords());
      const sim = teste.sim;
      D.terminouGrade = !sim.celulas?.feitas;
      D.confirmadas = sim.celulas?.feitas ? sim.celulas.feitas.reduce((a, b) => a + b, 0) : null;
      const saida = {
        ...D,
        modo: teste.modo, erro: teste.erro, pausado: teste.pausado, largou: sim.largou,
        isolada: crossOriginIsolated, bolinhas: sim.bolinhas.length,
        tela: [ctx.canvas.width, ctx.canvas.height], torta: Boolean(globalThis.TORTA),
      };
      Promise.all(fotos.map(resumir)).then((assinaturas) => window.aoFim({ ...saida, assinaturas }));
    }
  };
})();`;

const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const maior = (l) => (l.length ? Math.max(...l.map((x) => x[1])) : 0);

function contas(r, segundos) {
  const m = r.marcas, t0 = m.clique, ate = m.largar + segundos * 1000;
  const todos = [t0, ...(r.inicios || []).filter((t) => t > t0 && t <= ate)];
  const vaos = todos.slice(1).map((t, i) => t - todos[i]);
  const corrida = r.quadros.filter((q) => q[0] > m.largar && q[0] <= ate);
  const iv = corrida.map((q, i) => q[0] - (i ? corrida[i - 1][0] : m.largar)), o = [...iv].sort((a, b) => a - b);
  const passos = corrida.reduce((s, q) => s + q[1], 0);
  return {
    "clique até o 1º quadro (ms)": m.lido - t0,
    "maior intervalo desde o clique (ms)": vaos.length ? Math.max(...vaos) : m.lido - t0,
    "montagem da simulação (ms)": m.montada - m.montagem,
    "Largar (ms)": m.largou - m.largar,
    "maior bloqueio até o 1º quadro (ms)": maior(r.longas.filter((l) => l[0] + l[1] >= t0 && l[0] < m.lido)),
    "intervalo mediano (ms)": iv.length ? med(iv) : null,
    "intervalo P95 (ms)": o.length ? o[Math.min(o.length - 1, Math.ceil(0.95 * o.length) - 1)] : null,
    "maior intervalo na corrida (ms)": o.at(-1) ?? null,
    "passos andados": passos,
    "quadros": iv.length,
    "passos por quadro": iv.length ? passos / iv.length : null,
    "física por passo, corrida toda (ms)": passos ? corrida.reduce((s, q) => s + q[2], 0) / passos : null,
    "grade cheia depois de montar (ms)": m.gradeCheia === undefined ? null : Math.max(0, m.gradeCheia - m.montada),
    "células confirmadas": r.confirmadas,
  };
}
export function ondeDifere(a, b) { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return (i + 1) * FOTO; return null; }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, tipo, blocoArg, bracos, pista, motor, cpuArg, bolArg, segArg] = process.argv.slice(2);
  const daFisica = blocoArg === "fisica", doEnsaio = blocoArg === "ensaio", bloco = daFisica || doEnsaio ? 1 : Number(blocoArg), cpu = Number(cpuArg), bolinhas = Number(bolArg), segundos = Number(segArg);
  if (!["abertura", "corrida"].includes(tipo) || !bloco || !cpu || !(bolinhas > 0) || !(segundos > 0) || !/^[VBNIAX]{2,5}$/.test(bracos || "") || daFisica !== /X/.test(bracos)) {
    throw new Error("uso: node tempo.mjs <saida> <abertura|corrida> <bloco|ensaio|fisica> <braços> <pista> <placa|software> <cpu> <bolinhas> <segundos>");
  }
  const srv = await servir([...bracos]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1")), feitas = []; let acusada = null;
    const ordem = daFisica || doEnsaio ? [...bracos].map((l) => l + 1) : ordemDoBloco(bloco, bracos);
    for (const [i, tomada] of ordem.entries()) {
      const lado = tomada[0], n = await navegador(motor);
      try {
        const atrAb = lado === "A" && tipo === "abertura" ? atrasoAberturaMs(cpu) : 0;
        const atrPs = lado === "A" && tipo === "corrida" ? atrasoPassoMs(cpu) : 0;
        const init = `window.corridaMs = ${segundos * 1000}; window.ATRASO_ABERTURA_MS = ${atrAb}; window.ATRASO_PASSO_MS = ${atrPs};\n` + SONDA;
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista, bolinhas }, init);
        if (!i) ps1("verificar-processos.ps1");
        // CRÍTICO: CPU freada ANTES do clique em Testar, tanto na abertura quanto na corrida!
        await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
        await page.waitForTimeout(300);
        const inicioMedida = Date.now();
        const r = await page.evaluate((prazoMs) => new Promise((ok, erro) => {
          window.aoFim = ok;
          setTimeout(() => erro(new Error("tempo esgotado: " + JSON.stringify(dados.marcas) + " " + document.getElementById("teste-situacao").textContent)), prazoMs);
          dados.longas.length = 0;
          S.marca("clique");
          document.getElementById("ed-testar").click();
          if (!window.testeDoEditor.rodando) erro(new Error("o editor recusou o teste"));
        }), segundos * 1000 + 90000);
        const fimMedida = Date.now();
        if (erros.length) throw new Error(erros.join("; "));
        if (r.modo !== "simples" || r.erro || r.pausado || !r.largou || !r.isolada || r.bolinhas !== bolinhas || r.tela.join() !== "1280,720") {
          throw new Error("estado inválido: " + JSON.stringify({ ...r, quadros: 0, passosMs: 0, assinaturas: 0, longas: 0 }));
        }
        // Prova não-vazia: N tem de começar adiada (e confirmar se não terminou); V/B/I/A/X não podem ser adiadas.
        if (r.adiada !== (lado === "N")) throw new Error(`PROVA VAZIA: ${lado} com adiada = ${r.adiada}`);
        if (lado === "N" && !r.terminouGrade && !(r.confirmadas > 0)) throw new Error("PROVA VAZIA: N não terminou a grade nem confirmou células");
        if (tipo === "corrida" && r.passosMs.length < DE + (daFisica ? 0 : MINIMO_DE_PASSOS)) throw new Error(`só ${r.passosMs.length} passos: poucos para comparar a física`);
        if (tipo === "abertura" && !(r.marcas.lido > r.marcas.clique)) throw new Error("marca de abertura inválida");
        for (const f of feitas) {
          const p = ondeDifere(f.assinaturas, r.assinaturas);
          if (p !== null) {
            acusada = `${f.tomada} e ${tomada} se separam até o passo ${p}`;
            if (!daFisica) throw new Error("FÍSICA DIFERENTE: " + acusada);
          }
        }
        if (daFisica && r.torta !== (lado === "X")) throw new Error("o erro plantado não rodou");
        const c = (x) => +x.toFixed(3);
        const linha = {
          tipo: "tomada", lote: tipo, bracos, pista, motor, cpu, segundos, bolinhas,
          bloco: daFisica ? "fisica" : doEnsaio ? "ensaio" : bloco, posicao: i + 1, tomada, lado, sha: REFS[lado],
          atrasoAberturaMs: atrAb, atrasoPassoMs: atrPs, ...n.info, cargaAntes: carga, inicioMedida, fimMedida,
          res: contas(r, segundos), ...r,
          marcas: Object.fromEntries(Object.entries(r.marcas).map(([k, v]) => [k, c(v)])),
          quadros: r.quadros.map((q) => q.map(c)), inicios: r.inicios.map(c), passosMs: r.passosMs.map(c), longas: r.longas.map((l) => l.map(c)),
        };
        appendFileSync(saida, JSON.stringify(linha) + "\n");
        feitas.push(linha);
      } finally { await n.b.close(); }
    }
    if (daFisica) { console.log(acusada ? "ACUSADA: " + acusada : "NÃO ACUSOU a física torta"); process.exitCode = acusada ? 0 : 1; }
  } finally { srv.fechar(); }
}
