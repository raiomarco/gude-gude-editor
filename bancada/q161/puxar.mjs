// Q161, piora 1: linha do tempo de cada movimento e de cada quadro ao puxar uma peça da biblioteca.
// uso: PLAYWRIGHT_CORE=… CHROMIUM=… node bancada/q161/puxar.mjs <saida.jsonl> [--lados V,C] [--cpu 4] [--vezes 3] [--pecas reta] [--envio cego|resposta] [--segundos 2] [--trace arq.json]
// envio: cego = o do n146 (60/s sem esperar); resposta = só manda o próximo depois que o anterior foi tratado (nunca há fila)
//        navegador = o gesto inteiro sai de dentro do Chrome (gpuBenchmarking, precisa de --enable-gpu-benchmarking em ARGS_DO_CHROME), um movimento a cada ~16 ms sem esperar
import { appendFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { REFS } from "../n146/arvores.mjs";
import { PECAS, abrir, chrome, dormir, load1, mexer, mouse, pegar, servir, tecla } from "../n146/comum.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { lados: { type: "string", default: "V,C" }, cpu: { type: "string", default: "4" }, vezes: { type: "string", default: "3" }, pecas: { type: "string", default: "reta" }, envio: { type: "string", default: "cego" }, segundos: { type: "string", default: "2" }, pista: { type: "string", default: "tudo-caro" }, trace: { type: "string", default: "" } } });
REFS.F146.V2 = REFS.F146.V;
for (const x of (process.env.Q161_REFS || "").split(",").filter(Boolean)) { const [k, v] = x.split("="); REFS.F146[k] = v; }
const srv = await servir(["F146"]), lados = o.lados.split(",");
const LINHA = () => { // tudo na mesma régua (performance.now): início e fim de cada movimento e de cada quadro
  window.L = []; let ini = 0;
  window.addEventListener("pointermove", (e) => { ini = performance.now(); L.push(["m", ini, 0, e.timeStamp, e.getCoalescedEvents().length]); }, true);
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); L.push(["q", a, performance.now(), t]); });
  window.addEventListener("pointerdown", () => { setTimeout(() => window.addEventListener("pointermove", () => { const u = L.findLast((x) => x[0] === "m"); if (u) u[2] = performance.now(); })); });
};
async function mexerEsperando(cdp, caminho, s) { const t0 = performance.now(); let i = 0; for (; performance.now() - t0 < s * 1000; i++) { const t = performance.now(); await mouse(cdp, "mouseMoved", caminho(Math.round((t - t0) * 0.06)), 1); await dormir(1000 / 60 - (performance.now() - t)); } return { mandados: i }; }
try {
  for (let v = 0; v < Number(o.vezes); v++) for (const lado of v % 2 ? [...lados].reverse() : lados) {
    const { b, info } = await chrome("placa");
    try {
      const ctx0 = b.newContext.bind(b); b.newContext = async (x) => { const c = await ctx0(x); await c.addInitScript(LINHA); return c; };
      const p = await abrir(b, srv.origem, "F146", lado, { pista: o.pista });
      await p.cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(o.cpu) });
      for (const tipo of o.pecas.split(",")) {
        const seq = (acoes) => p.page.evaluate((a) => new Promise((ok) => chrome.gpuBenchmarking.pointerActionSequence([{ source: "mouse", actions: a }], ok)), acoes), nav = o.envio === "navegador";
        let caminho;
        if (nav) {
          const [q, [cx, cy]] = await p.page.evaluate(([g, t]) => { document.querySelector(`#ed-biblioteca .ed-aba[data-grupo="${g}"]`).click(); const el = document.querySelector(`#ed-biblioteca .ed-peca-h[data-tipo="${t}"]`); el.scrollIntoView({ block: "nearest", inline: "center" }); const r = el.getBoundingClientRect(); return [[r.left + r.width / 2, r.top + r.height / 2], n146.meio()]; }, [PECAS[tipo], tipo]);
          caminho = (i) => { const a = i * 0.13, R = 60 + 50 * Math.sin(i * 0.05); return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
          await seq([{ name: "pointerMove", x: q[0], y: q[1] }, { name: "pointerDown", x: q[0], y: q[1] }]);
          if (!(await p.page.evaluate(() => n146.arrastando))) throw new Error("o arrasto não começou");
          for (let k = 1; k <= 6; k++) await seq([{ name: "pointerMove", x: q[0] + ((cx - q[0]) * k) / 6, y: q[1] + ((cy - q[1]) * k) / 6 }]);
        } else caminho = await pegar(p.page, p.cdp, tipo);
        await dormir(300);
        await p.page.evaluate(async () => { await F.quadro(); L.length = 0; F.eventos = []; });
        if (o.trace) await b.startTracing(p.page, { categories: ["toplevel", "input", "latencyInfo", "blink", "cc", "devtools.timeline", "v8", "disabled-by-default-v8.gc", "disabled-by-default-renderer.scheduler", "renderer.scheduler", "sequence_manager", "disabled-by-default-devtools.timeline"] });
        if (nav) await seq(Array.from({ length: Math.round(Number(o.segundos) * 60) }, (_, i) => { const [x, y] = caminho(i); return { name: "pointerMove", x, y }; })); else await (o.envio === "cego" ? mexer : mexerEsperando)(p.cdp, caminho, Number(o.segundos));
        const l = await p.page.evaluate(async () => { const l = [...L]; await F.quadro(); return { l: L.slice(), n: l.length, ev: F.eventos }; });
        if (o.trace) writeFileSync(o.trace, await b.stopTracing());
        if (nav) await seq([{ name: "pointerUp" }]); else await mouse(p.cdp, "mouseReleased", caminho(10)); await p.page.evaluate(() => F.quadro()); await tecla(p.cdp, "z"); await p.page.evaluate(() => F.quadro());
        const t0 = l.l[0][1], q = l.l.filter((x) => x[0] === "q").map((x) => x[1]), vaos = q.slice(1).map((x, i) => x - q[i]);
        const ordem = l.l.map((x) => x[0]).join(""), pior = Math.max(...vaos), parado = vaos.reduce((s, x) => s + Math.max(0, x - 100), 0);
        const linha = { lado, envio: o.envio, cpu: Number(o.cpu), pista: o.pista, tipo, ordem, mov: l.ev.length, evento: [...l.ev.map((e) => e.ms)].sort((a, b) => a - b)[l.ev.length >> 1], vaos: vaos.map(Math.round), pior: Math.round(pior), linha: l.l.map((x) => [x[0], +(x[1] - t0).toFixed(1), +((x[2] || x[1]) - t0).toFixed(1), +(x[1] - x[3]).toFixed(1), x[4] ?? 0]), load: load1(), hora: new Date().toISOString(), chrome: info.chrome };
        if (saida) appendFileSync(saida, JSON.stringify(linha) + "\n");
        console.log(lado, tipo, "mov", linha.mov, "evento", linha.evento?.toFixed(1), "pior vão", linha.pior, "|", ordem, "|", linha.vaos.join(" "));
      }
    } finally { await b.close(); }
  }
} finally { srv.fechar(); }
