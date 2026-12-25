// N173, roletas: a corrida no Testar em 2D, 1.000 bolinhas, a partir do Início. Chrome novo em cada tomada.
// uso: node tempo.mjs <saida.jsonl> <bloco> <braços> <pista> <placa|software> <taxa de CPU> <segundos de corrida>
//      node tempo.mjs <saida.jsonl> fisica BX <pista> <motor> <cpu> <segundos>     controle da assinatura: a X tem de sair DIFERENTE (sai 0 se saiu)
// Vem de aud/janela-2412-dados:bancada/f143b/navegador/tempo.mjs. O bloco é espelhado (B N N B) e a versão que abre se alterna.
// Diferente da origem: 60 passos antes de Largar, sempre; a CPU só é freada depois da montagem; tempo de cada passo, e não de cada quadro; assinatura da física a cada 60 passos.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BASE_DA_SONDA, PASSOS_ANTES, REFS, abrir, atrasoMs, navegador, ps1, servir } from "./comum.mjs";
export const ordemDoBloco = (n, bracos) => { const v = bracos.length, r = (n - 1) % v, g = [...bracos.slice(r), ...bracos.slice(0, r)]; if (Math.floor((n - 1) / v) % 2) g.reverse(); return [...g.map((l) => l + 1), ...g.toReversed().map((l) => l + 2)]; };
export const DE = 120, MINIMO_DE_PASSOS = 60;   // (a física por passo conta do passo DE em diante; com menos que isto depois dele a tomada não serve)
const FOTO = 60;   // (passos entre duas assinaturas)

const SONDA = BASE_DA_SONDA + `(() => {
  const agora = S.relogio, D = window.dados = { marcas: {}, quadros: [], passosMs: [], pausaria: 0 }, fotos = [];
  let ini = 0, passosAntes = 0, lida = null, fimEm = Infinity, avisou = false;
  S.marca = (k) => { D.marcas[k] ??= agora(); };
  // (a pausa por lentidão pararia a medida: fica dispensada em todos os braços, e D.pausaria conta os quadros em que ela viria)
  S.montou = () => { S.marca("montada"); window.testeDoEditor.aceitouLento = true; };
  // antes de Largar a simulação também anda: aqui, sempre ${PASSOS_ANTES} passos, e espera
  S.pode = (sim) => sim.largou || S.passos < ${PASSOS_ANTES};
  S.andou = (sim, ms) => {
    S.passos++; if (!sim.largou) return;
    D.passosMs.push(ms);
    if (D.passosMs.length % ${FOTO} === 0) { const v = new Float64Array(sim.bolinhas.length * 3); let i = 0; for (const o of sim.bolinhas) { v[i++] = o.x; v[i++] = o.y; v[i++] = o.g; } fotos.push(v); }
  };
  S.inicio = () => { ini = agora(); passosAntes = S.passos; S.fisica = 0; };
  // (1 pixel por uma cópia: getImageData direto na tela pode fazer o Chrome largar o canvas acelerado)
  const lerPixel = (tela) => { lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }); lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1); return lida.getImageData(0, 0, 1, 1).data[3]; };
  const resumir = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", v))].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
  window.largarAgora = () => setTimeout(() => { S.marca("largar"); document.getElementById("teste-largar").click(); S.marca("largou"); fimEm = D.marcas.largar + window.corridaMs; }, 0);
  S.fim = (teste, ctx) => {
    const t = agora();
    if (!teste.sim) return;
    if (!avisou && S.passos === ${PASSOS_ANTES}) { avisou = true; if (lerPixel(ctx.canvas) !== 255) throw new Error("tela vazia antes de largar"); window.aoFicarPronta(); }
    if (S.fisica > 500 || teste.lentidao > 150) D.pausaria++;
    D.quadros.push([ini, S.passos - passosAntes, S.fisica, t - ini]);
    if (ini >= fimEm) {
      const sim = teste.sim, modo = teste.modo, caixa = document.getElementById("teste-situacao").textContent; teste.rodando = false; fimEm = Infinity;
      setTimeout(async () => window.aoFim({ ...D, assinaturas: await Promise.all(fotos.map(resumir)), modo, caixa, bolinhas: sim.bolinhas.length, chegaram: sim.chegaram.length, sairam: sim.sairam.length, largou: sim.largou, pausado: !!teste.pausado, erro: !!teste.erro, torta: !!globalThis.TORTA,
        rotores: sim.rotores.length, casas: sim.casasDasRoletas ? (sim.casasDasRoletas.casas ? "por casa" : "todas") : null, tela: [ctx.canvas.width, ctx.canvas.height], isolada: crossOriginIsolated }), 200);
    }
  };
})();`;
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// O que sai de uma tomada sozinha. A física por passo da regra é outra: precisa do mesmo trecho de passos nas tomadas do bloco (decidir.mjs).
export function contas(r, segundos) {
  const m = r.marcas, ate = m.largar + segundos * 1000, corrida = r.quadros.filter((q) => q[0] > m.largar && q[0] <= ate);
  const iv = corrida.map((q, i) => q[0] - (i ? corrida[i - 1][0] : m.largar)), o = [...iv].sort((a, b) => a - b), passos = corrida.reduce((s, q) => s + q[1], 0);
  return {
    "intervalo mediano (ms)": med(iv), "intervalo P95 (ms)": o[Math.ceil(0.95 * o.length) - 1], "maior intervalo (ms)": o.at(-1),
    "passos andados": passos, "quadros": iv.length, "passos por quadro": passos / iv.length,
    "física por passo, corrida toda (ms)": corrida.reduce((s, q) => s + q[2], 0) / passos, "resto do quadro, mediana (ms)": med(corrida.map((q) => q[3] - q[2])), "montagem (ms)": m.montada - m.montagem,
  };
}
// Onde a física de duas tomadas se separa: null = iguais em todas as fotos que as duas têm
export function ondeDifere(a, b) { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return (i + 1) * FOTO; return null; }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg, bracos, pista, motor, cpuArg, segArg] = process.argv.slice(2), daFisica = blocoArg === "fisica", bloco = daFisica ? 1 : Number(blocoArg), cpu = Number(cpuArg), segundos = Number(segArg), bolinhas = 1000;
  if (!bloco || !cpu || !(segundos > 0) || !/^[BNIAX]{2,4}$/.test(bracos || "") || daFisica !== /X/.test(bracos)) throw new Error("uso: node tempo.mjs <saida> <bloco|fisica> <braços> <pista> <placa|software> <cpu> <segundos>");
  const srv = await servir([...bracos]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1")), feitas = []; let acusada = null;
    for (const [i, tomada] of (daFisica ? [...bracos].map((l) => l + 1) : ordemDoBloco(bloco, bracos)).entries()) {
      const lado = tomada[0], n = await navegador(motor);
      try {
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista, bolinhas }, `window.corridaMs = ${segundos * 1000}; window.ATRASO_MS = 0; window.pronta = new Promise((ok) => { window.aoFicarPronta = ok; });\n` + SONDA);
        if (!i) ps1("verificar-processos.ps1");
        const prazo = (ms, oque) => `new Promise((_, erro) => setTimeout(() => erro(new Error("tempo esgotado: ${oque} " + JSON.stringify(dados.marcas) + " " + document.getElementById("teste-situacao").textContent)), ${ms}))`;
        // montagem e os 60 passos com a CPU solta: são iguais nas versões e não entram na conta
        await page.evaluate(`(() => { document.getElementById("ed-testar").click(); if (!window.testeDoEditor.rodando) throw new Error("o editor recusou o teste"); return Promise.race([pronta, ${prazo(120000, "montagem")}]); })()`);
        await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
        await page.waitForTimeout(500);
        const inicioMedida = Date.now();
        const r = await page.evaluate(`(() => { dados.quadros.length = 0; window.ATRASO_MS = ${lado === "A" ? atrasoMs(cpu) : 0}; const fim = new Promise((ok) => { window.aoFim = ok; }); largarAgora(); return Promise.race([fim, ${prazo(segundos * 1000 + 60000, "corrida")}]); })()`);
        const fimMedida = Date.now();
        if (erros.length) throw new Error(erros.join("; "));
        if (r.modo !== "simples" || r.erro || r.pausado || !r.largou || !r.isolada || r.bolinhas !== bolinhas || r.tela.join() !== "1280,720") throw new Error("estado inválido: " + JSON.stringify({ ...r, quadros: 0, passosMs: 0, assinaturas: 0 }));
        // a N tem de usar o caminho novo (casas), e as outras não podem tê-lo
        if (r.casas !== (lado === "N" ? "por casa" : null)) throw new Error(`PROVA VAZIA: ${lado} com casas = ${r.casas}`);
        if (r.passosMs.length < DE + (daFisica ? 0 : MINIMO_DE_PASSOS)) throw new Error(`só ${r.passosMs.length} passos: poucos para comparar a física`);
        for (const f of feitas) { const p = ondeDifere(f.assinaturas, r.assinaturas); if (p !== null) { acusada = `${f.tomada} e ${tomada} se separam até o passo ${p}`; if (!daFisica) throw new Error("FÍSICA DIFERENTE: " + acusada); } }
        if (daFisica && r.torta !== (lado === "X")) throw new Error("o erro plantado não rodou");
        const c = (x) => +x.toFixed(3), linha = { tipo: "tomada", lote: "roletas", bracos, pista, motor, cpu, segundos, bolinhas, bloco: daFisica ? "fisica" : bloco, posicao: i + 1, tomada, lado, sha: REFS[lado], atrasoMs: lado === "A" ? atrasoMs(cpu) : 0, ...n.info, cargaAntes: carga, inicioMedida, fimMedida, res: contas(r, segundos), ...r,
          marcas: Object.fromEntries(Object.entries(r.marcas).map(([k, v]) => [k, c(v)])), quadros: r.quadros.map((q) => q.map(c)), passosMs: r.passosMs.map(c) };
        appendFileSync(saida, JSON.stringify(linha) + "\n"); feitas.push(linha);
      } finally { await n.b.close(); }
    }
    if (daFisica) { console.log(acusada ? "ACUSADA: " + acusada : "NÃO ACUSOU a física torta"); process.exitCode = acusada ? 0 : 1; }
  } finally { srv.fechar(); }
}
