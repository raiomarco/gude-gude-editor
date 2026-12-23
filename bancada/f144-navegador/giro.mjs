// F144, só o giro: a piora da C no sítio 1 (T1: +17 a +53 ms) segue o sítio ou a posição dele na ordem?
// uso: node giro.mjs <saida.jsonl> <bloco> [--ensaio]        Tudo Caro, placa, CPU 4x, P contra C; a regra que decide está em decidir-giro.mjs
// Um bloco tem 4 tomadas espelhadas, cada uma num Chrome novo, todas com a mesma ordem de sítios (ordem-giro.json). Em cada sítio: gira e desfaz.
// O aquecimento é uma visita ao PRIMEIRO sítio da ordem, como no T1 (lá, o sítio 0): quem está na posição 0 já foi visitado; os outros, não.
// Mede como o tempo.mjs (evento do Chrome até ler 1 pixel do quadro) e, dentro da conta, o tempo em ladosDasParedes e em ladosQueFicaram.
// As coletas de lixo vêm do trace do Chrome, no fio da página. --ensaio: sem coleta nem âncora no trace, sai com erro.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { REFS, abrir, navegador, ps1, servir, sitio, trocar } from "./comum.mjs";
import { SITIOS, gravada, tomadasDoBloco } from "./ordem-giro.mjs";
import { SONDA } from "./tempo.mjs";
export const PISTA = "tudo-caro", CPU = 4, CATEGORIAS = ["-*", "v8", "disabled-by-default-v8.gc", "blink.user_timing"];
// S.parte soma o tempo de cada função enquanto há um gesto armado; fora dele não faz nada
const PARTES = `(() => {
  const antes = S.reanalisou; window.partes = null;
  S.reanalisou = (de, ate) => { antes(de, ate); if (partes) { partes.de = de; partes.ate = ate; } };
  S.parte = (nome, de, ate) => { if (partes) partes[nome] = (partes[nome] || 0) + ate - de; };
  S.ficou = (nada) => { if (partes) partes.desistiu = nada; };
})();`;
export function sondarLados(nome, s, lado) {
  if (nome !== "blocos.js") return s;
  s = trocar(s, "function ladosDasParedes(", "function ladosDasParedes(...a) { const t = S.relogio(); try { return ladosDeVerdade(...a); } finally { S.parte('lados', t, S.relogio()); } }\nfunction ladosDeVerdade(");
  if (lado === "C") s = trocar(s, "function ladosQueFicaram(", "function ladosQueFicaram(...a) { const t = S.relogio(), r = ficaramDeVerdade(...a); S.parte('ficaram', t, S.relogio()); S.ficou(r === null); return r; }\nfunction ficaramDeVerdade(");
  return s;
}
// Coletas dentro de cada janela [de, ate] (ms da página). A âncora é um performance.mark, que aparece no trace e dá a diferença entre os dois relógios.
// As fatias de uma mesma coleta vêm aninhadas: conta a união dos intervalos, não a soma. null = sem âncora.
export function lixo(eventos, ancora, janelas) {
  const marca = eventos.find((e) => e.name === ancora.nome && /user_timing/.test(e.cat)); if (!marca) return null;
  const zero = marca.ts / 1000 - ancora.ms;
  const gcs = eventos.filter((e) => e.pid === marca.pid && e.tid === marca.tid && e.ph === "X" && /^(MinorGC|MajorGC)$|^V8\.GC_/.test(e.name)).map((e) => ({ de: e.ts / 1000 - zero, ate: (e.ts + (e.dur || 0)) / 1000 - zero, maior: /^MajorGC$|^V8\.GC_MC/.test(e.name) }));
  const uniao = (l, de, ate) => { let soma = 0, n = 0, fim = -Infinity; for (const g of l.toSorted((a, b) => a.de - b.de)) { const a = Math.max(g.de, de, fim), b = Math.min(g.ate, ate); if (b <= a) continue; if (a > fim || !n) n++; soma += b - a; fim = b; } return [soma, n]; };
  return { total: gcs.length, janelas: janelas.map(([de, ate]) => { const [gc, gcs_] = uniao(gcs, de, ate), [gcMaior] = uniao(gcs.filter((g) => g.maior), de, ate); return { gc, gcMaior, gcs: gcs_ }; }) };
}
async function tomada(page, ordem) {
  const l = [], acao = async (nome, sit, posicao, tecla) => {
    await page.waitForTimeout(250);   // (como no tempo.mjs: a camada pronta é refeita 150 ms depois da mudança)
    await page.evaluate(() => { armar(false); window.partes = {}; });
    await page.keyboard.press(tecla);
    const r = await page.evaluate(async () => { const m = await medida, p = partes; partes = null; return { ...m, partes: p, estado: await estado() }; });
    if (r.vezes !== 1) throw new Error(`${nome} ${sit}: ${r.vezes} reanálises`);
    if (r.estado === l.at(-1)?.estado) throw new Error(`${nome} ${sit}: a edição não mudou nada`);
    l.push({ acao: nome, sitio: sit, posicao, ...r });
  };
  for (const [posicao, k] of [[-1, ordem[0]], ...ordem.map((x, i) => [i, x])]) {
    const s = await sitio(page, k, SITIOS); await page.evaluate((id) => bancada.marcar([id]), s.id);
    await acao("girar", k, posicao, "e"); await acao("desfazer", k, posicao, "Control+z");
  }
  return l;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [saida, blocoArg] = process.argv.slice(2), bloco = Number(blocoArg), ensaio = process.argv.includes("--ensaio"), { semente, ordens } = gravada(), ordem = ordens[bloco - 1];
  if (!saida || !ordem) throw new Error(`uso: node giro.mjs <saida> <bloco de 1 a ${ordens.length}> [--ensaio]`);
  const srv = await servir(["P", "C"], null, sondarLados);
  try {
    const carga = JSON.parse(ps1("ambiente.ps1")); let estados = null;
    for (const [i, nome] of tomadasDoBloco(bloco).entries()) {
      const lado = nome[0], n = await navegador("placa");
      try {
        const { page, ctx, erros } = await abrir(n.b, srv.origem, lado, { pista: PISTA }, SONDA + PARTES);
        if (!i) ps1("verificar-processos.ps1");
        await n.b.startTracing(page, { categories: CATEGORIAS });
        await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: CPU });
        const ancora = await page.evaluate(() => ({ nome: "ancora-do-giro", ms: performance.mark("ancora-do-giro").startTime }));
        const inicioMedida = Date.now(), l = await tomada(page, ordem), fimMedida = Date.now();
        const g = lixo(JSON.parse((await n.b.stopTracing()).toString("utf8")).traceEvents, ancora, l.map((x) => [x.partes.de, x.partes.ate]));
        if (erros.length) throw new Error(erros.join("; "));
        // (dez montagens da Tudo Caro sem nenhuma coleta é defeito do trace, não resultado)
        if (!g?.total) { const m = g ? "nenhuma coleta de lixo no trace" : "âncora fora do trace"; if (ensaio) throw new Error(m); console.error("AVISO: " + m); }
        const e = l.map((x) => x.acao + x.posicao + x.estado).join(); estados ??= e; if (e !== estados) throw new Error("ESTADO DIFERENTE entre as versões");
        const f = (x) => (x === undefined ? null : +x.toFixed(3));
        appendFileSync(saida, JSON.stringify({ tipo: "tomada", lote: "giro", ensaio, pista: PISTA, motor: "placa", cpu: CPU, bloco, posicao: i + 1, tomada: nome, lado, sha: REFS[lado], semente, ordem, ...n.info, cargaAntes: carga, inicioMedida, fimMedida, coletasNoTrace: g ? g.total : null,
          giros: l.map((x, j) => ({ acao: x.acao, sitio: x.sitio, posicao: x.posicao, total: f(x.total), fila: f(x.fila), reanalisar: f(x.reanalisar), lados: f(x.partes.lados), ficaram: f(x.partes.ficaram), desistiu: x.partes.desistiu ?? null, ...(g?.total ? { gc: f(g.janelas[j].gc), gcMaior: f(g.janelas[j].gcMaior), gcs: g.janelas[j].gcs } : { gc: null, gcMaior: null, gcs: null }), estado: x.estado })) }) + "\n");
      } finally { await n.b.close(); }
    }
  } finally { srv.fechar(); }
}
