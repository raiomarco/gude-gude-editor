// F144, tempo: o quadro em que se solta uma peça, gira, desfaz e solta um grupo de 20, e o Testar depois de editar.
// uso: node tempo.mjs <saida.jsonl> <bloco> <pista> <placa|software> <taxa de CPU> [sítios=4]
// Um bloco tem 6 tomadas espelhadas (ex.: V P C C P V), cada uma num Chrome novo; a ordem gira de bloco em bloco.
// Mouse e teclado são os do Chrome (Input do DevTools). O tempo vai do timeStamp do evento à leitura de 1 pixel do primeiro quadro pintado depois
// de reanalisar. Depois de cada edição, fora do cronômetro, o hash dos blocos e dos lados: tem de ser o mesmo nas três versões.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BASE_DA_SONDA, REFS, abrir, arrastar, navegador, ps1, servir, sitio } from "./comum.mjs";
export const GIROS = ["VPC", "CPV", "PCV", "VCP", "CVP", "PVC"];
export const ordemDoBloco = (n) => { const g = [...GIROS[(n - 1) % 6]]; return [...g.map((l) => l + 1), ...g.toReversed().map((l) => l + 2)]; };
export const ACOES = ["soltar", "girar", "desfazer", "soltar grupo", "testar"];
export const SONDA = BASE_DA_SONDA + `(() => {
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
export function contas(l) { const r = {}; for (const a of ACOES) { const x = l.filter((q) => q.acao === a); if (!x.length) continue; r[`${a}: evento até o quadro (ms)`] = med(x.map((q) => q.total)); r[`${a}: reanalisar (ms)`] = med(x.map((q) => q.reanalisar)); } return r; }
export async function tomada(page, { pista, sitios, medir = true }) {
  let antes = null; const l = [], quadro = () => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))), pausa = () => page.waitForTimeout(250);   // (250 ms: a camada pronta da pista é refeita 150 ms depois da mudança, fora da medida)
  const acao = async (nome, sit, gesto) => { await pausa(); await page.evaluate((t) => armar(t), nome === "testar"); await gesto(); const r = await page.evaluate(() => medida); if (nome !== "testar" && r.vezes !== 1) throw new Error(`${nome}: ${r.vezes} reanálises`); const novo = await page.evaluate(() => estado()); if (nome !== "testar" && novo === antes) throw new Error(`${nome} ${sit}: a edição não mudou nada`); antes = novo; l.push({ acao: nome, sitio: sit, ...r, estado: novo }); };
  const desfazer = (k) => acao("desfazer", k, () => page.keyboard.press("Control+z"));
  // (um sítio de aquecimento, descartado; depois os medidos)
  for (let k = -1; k < sitios; k++) {
    const s = await sitio(page, Math.max(0, k), sitios), n = l.length;
    await arrastar(page, { id: s.id, ids: [s.id] }, quadro); await acao("soltar", k, () => page.mouse.up()); await desfazer(k);
    await page.evaluate((id) => bancada.marcar([id]), s.id); await acao("girar", k, () => page.keyboard.press("e")); await desfazer(k);
    const ids = await arrastar(page, { id: s.id, ids: s.grupo }, quadro); if (ids !== 20) throw new Error("o grupo tem " + ids); await acao("soltar grupo", k, () => page.mouse.up()); await desfazer(k);
    if (k < 0) l.length = n;
  }
  if (pista !== "cima4") {   // (o editor recusa o Testar da Cima4)
    await page.evaluate(() => bancada.marcar([])); const c = await page.locator("#ed-testar").boundingBox();
    await acao("testar", 0, () => page.mouse.click(c.x + c.width / 2, c.y + c.height / 2));
  }
  return l;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg, pista, motor, cpuArg, sitiosArg] = process.argv.slice(2), bloco = Number(blocoArg), cpu = Number(cpuArg), sitios = Number(sitiosArg || 4);
  if (!cpu) throw new Error("uso: node tempo.mjs <saida> <bloco> <pista> <placa|software> <cpu> [sítios]");
  const srv = await servir(["V", "P", "C"]);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1")); let estados = null;
    for (const [i, nome] of ordemDoBloco(bloco).entries()) {
      const lado = nome[0], n = await navegador(motor);
      try {
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista }, SONDA);
        if (!i) ps1("verificar-processos.ps1");
        await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
        const inicioMedida = Date.now(), l = await tomada(page, { pista, sitios }), fimMedida = Date.now();
        if (erros.length) throw new Error(erros.join("; "));
        const e = l.map((x) => x.acao + x.sitio + x.estado).join(); estados ??= e; if (e !== estados) throw new Error("ESTADO DIFERENTE entre as versões: " + l.filter((x) => !estados.includes(x.acao + x.sitio + x.estado)).map((x) => x.acao + " " + x.sitio).join(", "));
        appendFileSync(saida, JSON.stringify({ tipo: "tomada", pista, motor, cpu, bloco, posicao: i + 1, tomada: nome, lado, sha: REFS[lado], ...n.info, cargaAntes: carga, inicioMedida, fimMedida, res: contas(l), acoes: l.map((x) => ({ ...x, total: +x.total.toFixed(3), fila: +x.fila.toFixed(3), reanalisar: +x.reanalisar.toFixed(3) })) }) + "\n");
      } finally { await n.b.close(); }
    }
  } finally { srv.fechar(); }
}
