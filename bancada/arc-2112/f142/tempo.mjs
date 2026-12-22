// F142 (i): tempo do quadro INTEIRO do arrasto, separado por parte. Trios A/B/A', um Chrome novo por tomada.
// uso: node tempo.mjs <pasta A> <pasta B> <saida.jsonl> [--trios 7] [--raster software|gpu] [--casos tudo-caro:1,cima4:1,cima4:20,canhoes-198:1,canhoes-198:20]
//        [--vista perto|tudo] [--quadros 180] [--dpr 1]
// O quadro = pointermove (ímã) + quadro() do editor + a leitura de 1 px (obriga o canvas a pintar: "pintura").
// Um por requestAnimationFrame, como na página: assim o limite de 120 ms dos choques vale igual.
import { appendFileSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { ESCOLHER, abrir, agora, cpu, navegador, pista, servir, uso } from "./comum.mjs";
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const { values: o, positionals: [A, B, saida] } = parseArgs({ allowPositionals: true, options: { trios: { type: "string", default: "7" }, raster: { type: "string", default: "software" }, vista: { type: "string", default: "perto" },
  quadros: { type: "string", default: "180" }, dpr: { type: "string", default: "1" }, casos: { type: "string", default: "tudo-caro:1,cima4:1,cima4:20,canhoes-198:1,canhoes-198:20" } } });
if (!saida) throw new Error("uso: node tempo.mjs <pasta A> <pasta B> <saida.jsonl> [opções]");
const sonda = (fonte) => {
  const n = fonte.replace(/\bmontarPista\b(?=[^;]*from "\.\/blocos\.js")/, "montarPista as montarDeVerdade");
  if (n === fonte) throw new Error("não achei o import de montarPista");
  return n + `
const __t = { montagem: 0, caminhos: 0, choques: 0, ima: 0, setas: 0 };
function __medir(k, f) { return (...a) => { const t = performance.now(); try { return f(...a); } finally { __t[k] += performance.now() - t; } }; }
function montarPista(...a) { const t = performance.now(); try { return montarDeVerdade(...a); } finally { __t.montagem += performance.now() - t; } }
caminhosDaPista = __medir("caminhos", caminhosDaPista); choquesDosCanhoes = __medir("choques", choquesDosCanhoes); imaPara = __medir("ima", imaPara); prepararSetas = __medir("setas", prepararSetas);
const __escolher = ${ESCOLHER};
window.f142 = async (def, id, n, vista, quadros) => {
  const { PISTAS_OFICIAIS } = await import("./blocos.js");
  abrirDefinicao(def || PISTAS_OFICIAIS[id]);
  document.querySelector("#ed-atalhos").hidden = true;
  const raf = window.requestAnimationFrame.bind(window), proximo = () => new Promise((ok) => raf(ok));
  await proximo(); await proximo();
  window.requestAnimationFrame = () => 0;   // (o ciclo é o daqui)
  const ids = __escolher(rascunho.blocos, n), q = infoDe(ids[0]).caixa, meio = [(q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2];
  if (ids.length !== n) throw new Error("faltam blocos para mover");
  if (vista === "tudo") verTudo(); else { cam.zoom = 0.45; cam.x = meio[0]; cam.y = meio[1]; }
  marcados = new Set(ids);
  const r = tela.getBoundingClientRect(), [x0, y0] = paraTela(meio[0], meio[1]);
  comecarAMover(ids[0], meio[0], meio[1], true);
  const partes = [];
  for (let i = 0; i < quadros + 40; i++) {
    const agora = await proximo();
    for (const k in __t) __t[k] = 0;
    const a = i * 0.13, R = 60 + 40 * Math.sin(i * 0.05), t0 = performance.now();
    tela.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, pointerType: "mouse", buttons: 1, bubbles: true, clientX: r.left + x0 + R * Math.cos(a), clientY: r.top + y0 + R * Math.sin(a) }));
    const t1 = performance.now(); quadro(agora);
    const t2 = performance.now(); ctx.getImageData(0, 0, 1, 1);
    const t3 = performance.now();
    if (!arraste || !arraste.moveu || analise.pista.ladoDasParedes !== null) throw new Error("não está arrastando");
    if (i >= 40) partes.push({ ...__t, mover: t1 - t0 - __t.ima, desenho: t2 - t1 - __t.montagem - __t.caminhos - __t.choques - __t.setas, pintura: t3 - t2, total: t3 - t0, semPintura: t2 - t0 });
  }
  const s = {}; for (const k in partes[0]) { const v = partes.map((p) => p[k]).sort((a, b) => a - b); s[k] = { media: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), mediana: +v[v.length >> 1].toFixed(3), p95: +v[Math.floor(v.length * 0.95)].toFixed(3) }; }
  return { blocos: rascunho.blocos.length, quadros: partes.length, comEncontros: analise.pista.msDosEncontros > 0, partes: s };
};
`; };
const controle = new URL('../bateria-ajustes/corte-autorizado.txt', import.meta.url);
if (process.env.ARC_ENSAIO === '0' && existsSync(controle) && readFileSync(controle, 'utf8').trim() === '2026-12-22T06:30:00-03:00' && Date.parse(process.env.ARC_FIM_JANELA) < Date.parse('2026-12-22T06:29:00-03:00')) {
  writeFileSync(new URL('../bateria-ajustes/reiniciar-limite.flag', import.meta.url), 'extensão autorizada; reinício entre trios\n');
  process.exit(76);
}
const srv = await servir({ A, B, A2: A }, sonda);
try {
  for (const caso of o.casos.split(",")) {
    const [id, n] = caso.split(":"), trios = [];
    const inicial=Number(process.env.ARC_TRIO_INICIO||1);
    for (let t = inicial; t < inicial+Number(o.trios); t++) {
      const m = {};
      for (const lado of t % 2 ? ["A", "B", "A2"] : ["A2", "B", "A"]) {
        const ambiente=JSON.parse(execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/ambiente.ps1',import.meta.url)),'-Raiz',String(process.pid)],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']}));
        const { b, info } = await navegador(o.raster);
        try {
          execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
          const page = await abrir(b, srv.origem, lado, Number(o.dpr));
          execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
          const c0 = cpu();
          const inicioMedida=new Date().toISOString();
          const r = await page.evaluate((x) => window.f142(...x), [pista(id), id, Number(n), o.vista, Number(o.quadros)]);
          const fimMedida=new Date().toISOString();
          m[lado] = r;
          appendFileSync(saida, JSON.stringify({ caso, vista: o.vista, raster: o.raster, dpr: Number(o.dpr), trio: t, lado, ...ambiente, inicioMedida,fimMedida,cpuDurante: uso(c0, cpu()), ...info, ...r }) + "\n");
        } finally { await b.close(); }
      }
      if(new Set([m.A.comEncontros,m.B.comEncontros,m.A2.comEncontros]).size!==1) { console.log(caso,'trio',t,'ESTADOS DIFERENTES: sem comparação'); continue; }
      const base = (k) => (m.A.partes[k].media + m.A2.partes[k].media) / 2, pct = (x, k) => +(100 * x / base(k)).toFixed(1);
      trios.push({ ganhoTotal: -pct(m.B.partes.total.media - base("total"), "total"), ruidoAA: Math.abs(pct(m.A.partes.total.media - m.A2.partes.total.media, "total")), pesoDaMontagem: +(100 * base("montagem") / base("total")).toFixed(1), pesoSemPintura: +(100 * base("montagem") / base("semPintura")).toFixed(1) });
      console.log(caso, o.vista, "trio", t, agora(), JSON.stringify(trios.at(-1)), "| ms A:", Object.keys(m.A.partes).map((k) => `${k} ${base(k).toFixed(2)}→${m.B.partes[k].media.toFixed(2)}`).join(" "));
    }
    const med = (k) => trios.map((x) => x[k]).sort((a, b) => a - b)[trios.length >> 1];
    if(trios.length) console.log("RESUMO", caso, o.vista, JSON.stringify(Object.fromEntries(Object.keys(trios[0]).map((k) => [k, med(k)]))));
  }
} finally { await srv.fechar(); }
