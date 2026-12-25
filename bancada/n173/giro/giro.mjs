// N173, giro da F144: só o ponto 1, o que piorou no T1 (+17 a +53 ms, 3 de 3 blocos) e ficou sem conclusão no G1 e no G2 (16 blocos, ruído de 23 ms).
// uso: node giro.mjs <saida.jsonl> <bloco> <VPC|PIA> <placa|software> <cpu>        Tudo Caro; a regra que decide está em ../decidir.mjs
// A SONDA é a de aud/janela-2412-dados:bancada/f144-navegador/tempo.mjs, sem mudança; os gestos são os do giro.mjs de lá, sem o trace do Chrome e sem os outros pontos.
// Cada tomada, num Chrome novo: aquece no ponto 0, gira e desfaz no ponto 0 (como no T1: o ponto 1 é o segundo visitado) e gira e desfaz 6 vezes no ponto 1.
// A 1ª vez é a medida do T1 e do G1. As 6 juntas dão uma mediana por tomada, com menos ruído: é ela que decide.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ATRASO_MS, BASE_DA_SONDA, REFS, abrir, navegador, ps1, servir, sitio } from "./comum.mjs";
import { ordemDoBloco } from "../roletas/tempo.mjs";
export const PISTA = "tudo-caro", VEZES = 6, SITIOS = 4;
const SONDA = BASE_DA_SONDA + `(() => {
  const agora = S.relogio; let m = null, fim = null, lida = null;
  // (1 pixel por uma cópia: getImageData direto na tela pode fazer o Chrome largar o canvas acelerado)
  const lerPixel = (tela) => { lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }); lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1); return lida.getImageData(0, 0, 1, 1).data[3]; };
  for (const tipo of ["pointerup", "keydown", "click"]) window.addEventListener(tipo, (e) => { if (m && !m.vezes && (tipo === "click") === m.testar && e.isTrusted) { m.evento = e.timeStamp; m.chegou = agora(); } }, true);
  S.reanalisou = (de, ate) => { if (m) { m.vezes++; m.reanalisar += ate - de; } };
  const acabar = (tela) => { const alfa = lerPixel(tela), t = agora(), x = m, f = fim; m = fim = null; if (alfa !== 255 || x.evento === null) f.erro(new Error("quadro vazio ou sem evento")); else f.ok({ total: t - x.evento, fila: x.chegou - x.evento, reanalisar: x.reanalisar, vezes: x.vezes, montou: x.montou && x.montou - x.evento }); };
  S.pintou = (ctx) => { if (m && !m.testar && m.vezes) acabar(ctx.canvas); };
  S.montou = () => { if (m) m.montou = agora(); };
  S.testou = (teste, ctx) => { if (m && m.testar && teste.sim) acabar(ctx.canvas); };
  window.armar = (testar) => { m = { testar, vezes: 0, reanalisar: 0, evento: null, chegou: null, montou: null }; window.medida = new Promise((ok, erro) => { fim = { ok, erro }; setTimeout(() => erro(new Error("sem quadro em 60 s: " + document.getElementById("ed-situacao")?.textContent)), 60000); }); window.medida.catch(() => {}); };
  window.estado = async () => { const d = new TextEncoder().encode(JSON.stringify([bancada.blocos, bancada.analise.pista.paredes, bancada.analise.pista.ladoDasParedes, bancada.analise.erros])); return [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join(""); };
})();`;
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
async function tomada(page) {
  const l = [], acao = async (nome, sit, vez, tecla) => {
    await page.waitForTimeout(250);   // (como no tempo.mjs da F144: a camada pronta é refeita 150 ms depois da mudança)
    await page.evaluate(() => armar(false)); await page.keyboard.press(tecla);
    const r = await page.evaluate(async () => ({ ...(await medida), estado: await estado() }));
    if (r.vezes !== 1) throw new Error(`${nome} ${sit}: ${r.vezes} reanálises`);
    if (r.estado === l.at(-1)?.estado) throw new Error(`${nome} ${sit}: a edição não mudou nada`);
    l.push({ acao: nome, sitio: sit, vez, ...r });
  };
  for (const [k, vez] of [[0, -1], [0, 0], ...Array.from({ length: VEZES }, (_, i) => [1, i])]) {
    const s = await sitio(page, k, SITIOS); await page.evaluate((id) => bancada.marcar([id]), s.id);
    await acao("girar", k, vez, "e"); await acao("desfazer", k, vez, "Control+z");
  }
  return l;
}
export function contas(l) {
  const v = (acao, campo) => l.filter((x) => x.acao === acao && x.sitio === 1).map((x) => x[campo]);
  return { "girar no ponto 1, mediana das vezes (ms)": med(v("girar", "total")), "girar no ponto 1, 1ª vez (ms)": v("girar", "total")[0], "girar no ponto 1, só reanalisar (ms)": med(v("girar", "reanalisar")), "desfazer no ponto 1, mediana das vezes (ms)": med(v("desfazer", "total")) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg, bracos, motor, cpuArg] = process.argv.slice(2), bloco = Number(blocoArg), cpu = Number(cpuArg);
  if (!bloco || !cpu || !/^[VPCIA]{2,5}$/.test(bracos || "")) throw new Error("uso: node giro.mjs <saida> <bloco> <VPC|PIA> <placa|software> <cpu>");
  const srv = await servir([...bracos]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1")); let estados = null;
    for (const [i, nome] of ordemDoBloco(bloco, bracos).entries()) {
      const lado = nome[0], n = await navegador(motor);
      try {
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista: PISTA }, SONDA);
        if (!i) ps1("verificar-processos.ps1");
        await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
        const inicioMedida = Date.now(), l = await tomada(page), fimMedida = Date.now();
        if (erros.length) throw new Error(erros.join("; "));
        const e = l.map((x) => x.acao + x.sitio + x.estado).join(); estados ??= e; if (e !== estados) throw new Error("ESTADO DIFERENTE entre as versões");
        const f = (x) => +x.toFixed(3);
        appendFileSync(saida, JSON.stringify({ tipo: "tomada", lote: "giro", bracos, pista: PISTA, motor, cpu, bloco, posicao: i + 1, tomada: nome, lado, sha: REFS[lado], atrasoMs: lado === "A" ? ATRASO_MS : 0, ...n.info, cargaAntes: carga, inicioMedida, fimMedida, res: contas(l), giros: l.map((x) => ({ acao: x.acao, sitio: x.sitio, vez: x.vez, total: f(x.total), fila: f(x.fila), reanalisar: f(x.reanalisar), estado: x.estado })) }) + "\n");
      } finally { await n.b.close(); }
    }
  } finally { srv.fechar(); }
}
