// M162: UMA tomada, num processo próprio e num Chrome novo. Quem chama é o lote.mjs, com o pedido em JSON; a resposta sai em JSON na última linha.
// O processo só baixa a própria prioridade DEPOIS de abrir o Chrome, para o Chrome nascer na prioridade normal.
import { execFileSync } from "node:child_process";
import os from "node:os";
import { chrome, dormir } from "../f149/navegador.mjs";
import { readFileSync } from "node:fs";
import { PECAS, abrir, hash, tecla } from "../n146/comum.mjs";
import { med, p95 } from "../n146/contas.mjs";
import { medidor } from "./maquina.mjs";
const p = JSON.parse(process.argv[2]);   // { medida, origem, lado (o servido), pista, cpu, plantar, raiz }
const TAXA_MAX_SEGUIDOS = 3;

async function puxar(b) {
  const { page, cdp, erros } = await abrir(b, p.origem, "F146", p.lado, { pista: p.pista });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
  // Na ordem: quantos quadros o editor já tinha feito quando cada movimento chegou (dá os movimentos seguidos sem quadro). E o atraso plantado por montagem.
  await page.evaluate((plantar) => {
    window.Q = []; window.addEventListener("pointermove", () => Q.push(F.quadros.length), true);
    if (plantar) { let n = F.montagens; Object.defineProperty(F, "montagens", { get: () => n, set(v) { if (v > n) { const a = performance.now(); while (performance.now() - a < plantar); } n = v; } }); }
  }, p.plantar);
  const seq = (acoes) => page.evaluate((a) => new Promise((ok) => chrome.gpuBenchmarking.pointerActionSequence([{ source: "mouse", actions: a }], ok)), acoes);
  const res = {}, regime = {}, cru = {}, estados = [], motivos = [], inicial = await page.evaluate(() => n146.blocos()), medir = medidor(p.raiz);
  for (const tipo of Object.keys(PECAS)) {
    const [q, [cx, cy]] = await page.evaluate(([g, t]) => { document.querySelector(`#ed-biblioteca .ed-aba[data-grupo="${g}"]`).click(); const el = document.querySelector(`#ed-biblioteca .ed-peca-h[data-tipo="${t}"]`); el.scrollIntoView({ block: "nearest", inline: "center" }); const r = el.getBoundingClientRect(); return [[r.left + r.width / 2, r.top + r.height / 2], n146.meio()]; }, [PECAS[tipo], tipo]);
    await seq([{ name: "pointerMove", x: q[0], y: q[1] }, { name: "pointerDown", x: q[0], y: q[1] }]);
    if (!(await page.evaluate(() => n146.arrastando))) throw new Error(`o arrasto de ${tipo} não começou`);
    for (let k = 1; k <= 6; k++) await seq([{ name: "pointerMove", x: q[0] + ((cx - q[0]) * k) / 6, y: q[1] + ((cy - q[1]) * k) / 6 }]);
    await dormir(300);
    await page.evaluate(async () => { await F.quadro(); F.eventos = []; F.quadros = []; Q.length = 0; });
    const caminho = (i) => { const a = i * 0.13, R = 60 + 50 * Math.sin(i * 0.05); return { name: "pointerMove", x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }; };   // (o mesmo gesto do n146: 2 s, 60 por segundo)
    await seq(Array.from({ length: 120 }, (_, i) => caminho(i)));
    const d = await page.evaluate(() => ({ eventos: F.eventos, quadros: F.quadros, q: [...Q] }));
    await seq([{ name: "pointerUp" }]); await page.evaluate(() => F.quadro());
    estados.push(hash(await page.evaluate(() => n146.blocos()))); await tecla(cdp, "z"); await page.evaluate(() => F.quadro());
    if ((await page.evaluate(() => n146.blocos())) !== inicial) throw new Error(`${tipo}: o Ctrl+Z não devolveu a pista`);
    const ev = d.eventos, vaos = d.quadros.slice(1).map((x, i) => x[0] - d.quadros[i][0]), ligados = ev.filter((e) => e.comEncontros).length;
    if (!ev.length || !vaos.length) throw new Error(`${tipo}: nenhum movimento ou quadro medido`);
    let seguidos = 1; for (let i = 1, n = 1; i < d.q.length; i++) { n = d.q[i] === d.q[i - 1] ? n + 1 : 1; seguidos = Math.max(seguidos, n); }
    if (seguidos > TAXA_MAX_SEGUIDOS) motivos.push(`${tipo}: ${seguidos} movimentos seguidos sem quadro`);
    if (!ev.every((e) => e.real)) motivos.push(`${tipo}: movimento que não veio do Chrome`);
    regime[tipo] = ligados >= 0.9 * ev.length ? "sempre" : ligados <= Math.max(1, 0.1 * ev.length) ? "nunca" : "misto";
    Object.assign(res, { [`${tipo}: evento (ms)`]: med(ev.map((e) => e.ms)), [`${tipo}: montagens por movimento`]: ev.reduce((s, e) => s + e.montagens, 0) / ev.length, [`${tipo}: entre quadros, mediana (ms)`]: med(vaos), [`${tipo}: entre quadros, P95 (ms)`]: p95(vaos), [`${tipo}: entre quadros, pior vão (ms)`]: Math.max(...vaos) });
    cru[tipo] = { movimentos: ev.length, juntados: ev.reduce((s, e) => s + e.juntos, 0), seguidos, encontros: ligados, quadros: d.quadros.length, pintados: d.quadros.filter((x) => x[2]).length, quadroMs: med(d.quadros.map((x) => x[1])), eventos: ev.map((e) => +e.ms.toFixed(2)), montagens: ev.map((e) => e.montagens).join(""), vaos: vaos.map((v) => +v.toFixed(1)) };
  }
  if (erros.length) throw new Error("erro na página: " + erros.join("; "));
  return { res, regime, estados, cru, motivos, ...medir() };
}

const codigo = (pista) => readFileSync(new URL(`../pistas-estresse/${pista}.txt`, import.meta.url), "utf8").trim();
// O gesto e o preparo são os do f145-arc.mjs. Mudou só: o atraso plantado, o conteúdo das setas conferido no fim (não só o número) e a trava de CPU do macOS.
async function setas(b) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } }), erros = []; page.on("pageerror", (e) => erros.push(e.message));
  await page.addInitScript((n) => { window.__plantar = n; window.__queimar = () => { if (window.__plantar) { const a = performance.now(); while (performance.now() - a < window.__plantar); } }; }, p.plantar);
  const cdp = await page.context().newCDPSession(page), raiz = `${p.origem}/${p.lado}`; let ms, medir;
  if (p.pista === "maratona") {   // (276 blocos: não abre pelo código)
    await page.goto(raiz + "/__vazio.html");
    await page.evaluate(async (raiz) => {
      const B = await import(raiz + "/blocos.js"), F = await import(raiz + "/fisica.js"), txt = await (await fetch(raiz + "/editor.js")).text(), m = /function __prepararSetas0\(\) \{[\s\S]*?\n\}\n/.exec(txt);
      if (!m) throw new Error("função não achada");
      const analise = B.montarPista(B.PISTAS_OFICIAIS.cima4, { quantas: 1000 });
      const f = new Function("$", "analise", "dentroDoPoligono", "direcoesDaPista", "direcaoDaZona", `let setas = []; ${m[0]} return [() => { __prepararSetas0(); return setas.length; }, () => setas];`)(() => ({ checked: true }), analise, B.dentroDoPoligono, F.direcoesDaPista, F.direcaoDaZona);
      window.__verSetas = f[1]; window.__setasMs = []; window.chamar = () => { const t = performance.now(); f[0](); window.__queimar(); window.__setasMs.push(performance.now() - t); };
    }, raiz);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu }); medir = medidor(p.raiz);
    ms = await page.evaluate(() => { for (let i = 0; i < 6; i++) window.chamar(); window.__fim = JSON.stringify(window.__verSetas()); window.__n = window.__verSetas().length; return window.__setasMs; });
  } else {
    await page.goto(raiz + "/index.html"); await page.waitForSelector(".ext-campo"); await page.fill(".ext-campo", codigo(p.pista)); await page.click(".ext-abrir button"); await page.waitForSelector("#ed-testar", { timeout: 60000 }); await page.waitForTimeout(800);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu }); medir = medidor(p.raiz);
    ms = await page.evaluate(() => { const el = document.getElementById("ed-setas"), out = []; for (let i = 0; i < 6; i++) { el.checked = true; const n = window.__setasMs?.length ?? 0; el.dispatchEvent(new Event("change")); out.push(window.__setasMs[n]); if (i === 5) { window.__fim = JSON.stringify(window.__verSetas()); window.__n = window.__verSetas().length; } el.checked = false; el.dispatchEvent(new Event("change")); } return out; });
  }
  const carga = medir(), fim = await page.evaluate(() => [window.__n, window.__fim]);
  if (erros.length || ms.length !== 6 || !ms.every(Number.isFinite) || !fim[0]) throw new Error("tomada com defeito: " + erros.join("; ") + JSON.stringify([ms, fim[0]]));
  return { res: { "setas, primeira vez (ms)": ms[0], "setas, repetição (ms)": med(ms.slice(1)) }, regime: {}, estados: [`${fim[0]} setas`, hash(fim[1])], cru: ms.map((x) => +x.toFixed(3)), motivos: [], ...carga };
}
const { b, info } = await chrome("placa");
os.setPriority(os.constants.priority.PRIORITY_LOW);
try {
  const niceDoChrome = execFileSync("ps", ["-Ao", "ppid,nice"]).toString().trim().split("\n").slice(1).map((l) => l.trim().split(/\s+/)).filter((x) => Number(x[0]) === process.pid).map((x) => +x[1]);
  const r = p.medida === "setas" ? await setas(b) : await puxar(b); console.log(JSON.stringify({ ...r, ...info, niceDoChrome: Math.min(...niceDoChrome.filter((n) => Number.isFinite(n))) }));
} finally { await b.close(); }
