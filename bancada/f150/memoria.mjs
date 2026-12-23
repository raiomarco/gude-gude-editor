// F150, a medida que decide: memória de canvas antes, durante e depois do Testar, e no início.
// Duas leituras por momento: a soma largura × altura × 4 dos canvas vivos (depois de uma coleta) e o despejo memory-infra do
// Chrome, que diz o que o navegador guarda de verdade. A segunda decide; a primeira explica.
// uso: node memoria.mjs <antes> <depois> <pista> <dpr> <software|gpu> [pc|celular] [2d|3d]     ordem A B B A, um Chrome por tomada
import { navegador, agora } from "../f142/comum.mjs";
import os from "node:os";
import { abrir, abrirPista, sair, servidor, testar, voltar } from "./pagina.mjs";
const [antes, depois, id, dpr, raster, tela = "pc", modo = "2d"] = process.argv.slice(2);
const MB = (n) => +(n / 1e6).toFixed(2), s = await servidor({ antes, depois });

async function despejo(cdp) {
  const eventos = [], ouvir = (e) => eventos.push(...e.value);
  cdp.on("Tracing.dataCollected", ouvir);
  await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], excludedCategories: ["*"], memoryDumpConfig: { triggers: [] } } });
  const r = await cdp.send("Tracing.requestMemoryDump", { deterministic: true, levelOfDetail: "detailed" });
  const fim = new Promise((ok) => cdp.once("Tracing.tracingComplete", ok)); await cdp.send("Tracing.end"); await fim; cdp.off("Tracing.dataCollected", ouvir);
  if (!r.success) throw new Error("o Chrome recusou o despejo de memória");
  const { processInfo } = await cdp.send("SystemInfo.getProcessInfo"), tipo = Object.fromEntries(processInfo.map((p) => [p.id, p.type]));
  const raizes = {}, processos = {}, maiores = [];
  for (const e of eventos) {
    const d = e.args?.dumps; if (e.ph !== "v" || !d) continue;
    const t = d.process_totals; if (t) { const q = processos[`${tipo[e.pid] || "outro"} ${e.pid}`] ??= {}; for (const [k, v] of Object.entries(t)) if (/_bytes$/.test(k)) q[k] = MB(parseInt(v, 16)); }
    const nomes = Object.keys(d.allocators || {}), pais = new Set(nomes.flatMap((n) => n.split("/").slice(0, -1).map((_, i, q) => q.slice(0, i + 1).join("/"))));
    for (const n of nomes) {   // (só as folhas: o pai já soma os filhos)
      const v = d.allocators[n].attrs?.size?.value; if (!v || pais.has(n)) continue;
      const bytes = parseInt(v, 16), raiz = `${tipo[e.pid] || "outro"}:${n.startsWith("gpu/") ? n.split("/").slice(0, 2).join("/") : n.split("/")[0]}`;
      raizes[raiz] = (raizes[raiz] || 0) + bytes; if (/canvas|shared_image|skia/i.test(n)) maiores.push([bytes, `${tipo[e.pid]}:${n}`]);
    }
  }
  if (!Object.keys(raizes).length) throw new Error("despejo vazio: confira os nomes do memory-infra nesta versão do Chrome");
  return { raizes: Object.fromEntries(Object.entries(raizes).filter(([k]) => /canvas|gpu|skia|cc|malloc|partition/i.test(k)).map(([k, v]) => [k, MB(v)])), processos, maiores: maiores.sort((a, b) => b[0] - a[0]).slice(0, 8).map(([n, q]) => `${q} ${MB(n)}`) };
}
for (const lado of ["antes", "depois", "depois", "antes"]) {
  const { b, info } = await navegador(raster), page = await abrir(b, s.origem, lado, Number(dpr), tela), cdp = await b.newBrowserCDPSession(), pg = await page.context().newCDPSession(page);
  const ler = async (momento) => {
    await page.waitForTimeout(1000);   // (passa dos 150 ms da espera da imagem pronta)
    const solto = await page.evaluate(() => __canvas().reduce((n, c) => n + c.mb, 0));   // (antes da coleta: o que ainda espera o coletor)
    await pg.send("HeapProfiler.collectGarbage"); await page.waitForTimeout(200);
    const lista = await page.evaluate(() => __canvas()), zoom = await page.evaluate(() => testeDoEditor.cam.zoom);
    console.log(JSON.stringify({ quando: agora(), load1: +os.loadavg()[0].toFixed(1), ...info, raster, lado, pista: id, dpr, tela, modo, momento, canvasMB: +lista.reduce((n, c) => n + c.mb, 0).toFixed(2), canvasAntesDaColetaMB: +solto.toFixed(2), zoomDoTestar: +zoom.toFixed(4), canvas: lista.filter((c) => c.mb >= 0.5).map((c) => `${c.id} ${c.w}x${c.h}`), ...await despejo(cdp) }));
  };
  await ler("0 início limpo"); await abrirPista(page, id); await ler("1 editor");
  for (const volta of [1, 2]) {
    await testar(page); if (modo === "3d") await page.click('[data-modo="3d"]');
    await ler(`2 testando (${volta})`); await voltar(page); await ler(`3 voltou (${volta})`);
  }
  await sair(page); await ler("4 início");
  // (trocar de pista: a seguinte é a cima4, que a imagem pronta não cobre em DPR 2)
  await abrirPista(page, "cima4"); await ler("5 outra pista");
  await b.close();
}
await s.fechar();
