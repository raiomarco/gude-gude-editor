// F146: o mesmo movimento no Chrome, com o quadro inteiro. NUNCA FOI RODADO: a liderança marca a máquina. Trios A/B/A', um Chrome novo por tomada.
// uso: node navegador.mjs <A> <B> <saida.jsonl> [--trios 7] [--raster software|gpu] [--cpu 1|4] [--casos tudo-caro:reta,...]
// O movimento = pointermove na janela + quadro() + leitura de 1 px (obriga o canvas a pintar). Precisa de PLAYWRIGHT_CORE (ver f142/comum.mjs).
// O relógio é o de verdade: compare só trios com o mesmo `comEncontros` nos três lados (a regra dos 8 ms muda o trabalho do quadro).
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { abrir, agora, cpu, navegador, pista, servir, uso } from "../f142/comum.mjs";
const { values: o, positionals: [A, B, saida] } = parseArgs({ allowPositionals: true, options: { trios: { type: "string", default: "7" }, raster: { type: "string", default: "software" }, cpu: { type: "string", default: "1" }, quadros: { type: "string", default: "120" }, casos: { type: "string", default: ["tudo-caro", "cima4", "canhoes-198"].flatMap((p) => ["reta", "turbo_solto", "portal"].map((t) => `${p}:${t}`)).join() } } });
if (!saida) throw new Error("uso: node navegador.mjs <A> <B> <saida.jsonl> [opções]");
const sonda = (fonte) => {
  const n = fonte.replace(/\bmontarPista\b(?=[^;]*from "\.\/blocos\.js")/, "montarPista as montarDeVerdade");
  if (n === fonte) throw new Error("não achei o import de montarPista");
  return n + `
let __n = 0; function montarPista(...a) { __n++; return montarDeVerdade(...a); }
window.f146 = async (def, id, tipo, quadros) => {
  const B = await import("./blocos.js"), d = JSON.parse(JSON.stringify(def || B.PISTAS_OFICIAIS[id]));
  if (B.emSequencia(d.blocos)) d.blocos = B.encadear(d.blocos);
  d.blocos = d.blocos.slice(0, 196).map((b, i) => ({ ...b, id: i + 1 })); d.blocos.splice(d.blocos.length >> 1, 1);
  abrirDefinicao(d); document.querySelector("#ed-atalhos").hidden = true;
  const raf = window.requestAnimationFrame.bind(window), proximo = () => new Promise((ok) => raf(ok));
  await proximo(); await proximo(); window.requestAnimationFrame = () => 0;
  const meio = conexoesDoBloco(rascunho.blocos[(rascunho.blocos.length >> 1) - 1]), p = (meio.saida || meio.entrada || { p: [0, 0] }).p;
  cam.zoom = 0.45; [cam.x, cam.y] = p;
  const r = tela.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, de = new PointerEvent("pointerdown", { clientX: 5, clientY: 5, bubbles: true });
  window.dispatchEvent(de); comecarArrasteDaBiblioteca(tipo, de);
  const evento = [], total = []; let n0 = 0, encaixes = 0;
  for (let i = -40; i < quadros; i++) {
    const quando = await proximo(), ang = i * 0.13, R = 60 + 50 * Math.sin(i * 0.05); if (i === 0) n0 = __n;
    const t0 = performance.now(); tela.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1, clientX: cx + R * Math.cos(ang), clientY: cy + R * Math.sin(ang) }));
    const t1 = performance.now(); quadro(quando); ctx.getImageData(0, 0, 1, 1); const t2 = performance.now();
    if (i >= 0) { evento.push(t1 - t0); total.push(t2 - t0); const id = rascunho.blocos.at(-1).id; encaixes += analise.ligacoes.some(([u, v]) => u === id || v === id); }
  }
  const s = (l) => { l.sort((x, y) => x - y); return { media: l.reduce((x, y) => x + y, 0) / l.length, mediana: l[l.length >> 1], p95: l[Math.floor(l.length * 0.95)] }; };
  return { montagensPorMovimento: (__n - n0) / quadros, encaixes, comEncontros: msDosEncontros < 8, evento: s(evento), total: s(total) };
};
`; };
const srv = await servir({ A, B, A2: A }, sonda);
try {
  for (const caso of o.casos.split(",")) for (let t = 1; t <= Number(o.trios); t++) {
    const [id, tipo] = caso.split(":"), m = {};
    for (const lado of t % 2 ? ["A", "B", "A2"] : ["A2", "B", "A"]) {
      const { b, info } = await navegador(o.raster);
      try {
        const page = await abrir(b, srv.origem, lado, 1), c0 = cpu();
        if (o.cpu !== "1") await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: Number(o.cpu) });
        const r = m[lado] = await page.evaluate((x) => window.f146(...x), [pista(id), id, tipo, Number(o.quadros)]);
        appendFileSync(saida, JSON.stringify({ caso, trio: t, lado, raster: o.raster, cpuLenta: o.cpu, hora: agora(), cpu: uso(c0, cpu()), ...info, ...r }) + "\n");
      } finally { await b.close(); }
    }
    const base = (m.A.total.mediana + m.A2.total.mediana) / 2;
    console.log(caso, "trio", t, `total ${base.toFixed(2)} → ${m.B.total.mediana.toFixed(2)} ms (${(100 * (1 - m.B.total.mediana / base)).toFixed(1)}%), ruído ${(100 * Math.abs(m.A.total.mediana - m.A2.total.mediana) / base).toFixed(1)}%`, "montagens", m.A.montagensPorMovimento, m.B.montagensPorMovimento, m.A.comEncontros === m.B.comEncontros && m.A.comEncontros === m.A2.comEncontros ? "" : "ENCONTROS EM ESTADO DIFERENTE: não compare");
  }
} finally { await srv.fechar(); }
