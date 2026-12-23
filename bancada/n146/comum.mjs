// N146: servidor, página e gestos por entrada real do Chrome (CDP). O Chrome em si é o de bancada/f149/navegador.mjs (PLAYWRIGHT_CORE, CHROMIUM, ARGS_DO_CHROME).
import { createServer } from "node:http";
import { extname } from "node:path";
import { definicao, dormir } from "../f149/navegador.mjs";
import { MIME, ler } from "./arvores.mjs";
export { chrome, dormir, load1 } from "../f149/navegador.mjs";
// Antes de tudo na página. `parado`: relógio que só anda com o mouse (imagem.mjs), para a espera de 120 ms do choque no ar e a regra dos 8 ms não dependerem da máquina.
const antes = (parado) => `
window.F = { eventos: [], evento: null, quadros: [], montagens: 0, atraso: 0, pixel: false, m: null, fotos: 0, congelado: false, agora: 1000 };
if (${parado}) performance.now = () => F.agora;
{ // cada foto congela o relógio dos quadros num instante fixo; depois ele segue dali, sem nunca voltar
  const raf = window.requestAnimationFrame.bind(window);
  if (${parado}) window.requestAnimationFrame = (f) => raf((t) => f(F.congelado ? F.fotos * 1e7 : F.fotos * 1e7 + t));
  F.quadro = () => new Promise((ok) => raf(() => raf(ok)));
}
// pointermove: do primeiro ouvinte (captura na janela) ao último (o fim é posto de novo a cada pointerdown, depois do que o editor acabou de pôr)
window.addEventListener("pointermove", (e) => { F.agora += 1000 / 60; F.evento = { ini: performance.now(), n0: F.montagens, juntos: e.getCoalescedEvents().length, real: e.isTrusted }; }, true);
const fimDoMover = () => { const v = F.evento; if (v) F.eventos.push({ ms: performance.now() - v.ini, montagens: F.montagens - v.n0, juntos: v.juntos, real: v.real, comEncontros: v.comEncontros ?? null }); F.evento = null; };
window.addEventListener("pointerdown", () => { window.removeEventListener("pointermove", fimDoMover); window.addEventListener("pointermove", fimDoMover); });
// ação única: do evento ao primeiro quadro pintado depois da análise, com 1 pixel lido por uma cópia (getImageData direto na tela pode tirar o canvas da placa)
{ let lida = null;
  for (const tipo of ["keydown", "click"]) window.addEventListener(tipo, (e) => { const m = F.m; if (m && m.tipo === tipo && m.evento === null && e.isTrusted) { m.evento = e.timeStamp; m.n0 = F.montagens; } }, true);
  F.reanalisou = (ms) => { if (F.m && F.m.evento !== null) { F.m.vezes++; F.m.analise += ms; } };
  F.pintou = (tela) => { const m = F.m; if (!m || !m.vezes) return;
    lida ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }); lida.drawImage(tela, 0, 0, 1, 1, 0, 0, 1, 1); lida.getImageData(0, 0, 1, 1);
    F.m = null; m.ok({ total: performance.now() - m.evento, analise: m.analise, vezes: m.vezes, montagens: F.montagens - m.n0 }); };
  F.armar = (tipo) => { F.medida = new Promise((ok, erro) => { F.m = { tipo, evento: null, vezes: 0, analise: 0, ok }; setTimeout(() => erro(new Error("sem quadro em 60 s")), 60000); }); F.medida.catch(() => {}); };
}
`;
export async function servir(frentes) {
  const arquivos = ler(frentes);
  const s = createServer((req, res) => {
    const nome = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1), corpo = arquivos.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }).end(corpo);   // (página isolada: relógio de 5 µs)
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
export async function abrir(b, origem, frente, lado, { pista, dpr = 1, parado = false }) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr }), erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  await ctx.addInitScript(antes(parado));
  const page = await ctx.newPage(); page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${origem}/${frente}/${lado}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ([def, id, vao]) => { await document.fonts.ready; const B = await import("./blocos.js"), d = def || B.PISTAS_OFICIAIS[id]; if (vao) n146.abrirComVao(d, B); else n146.abrir(d); await F.quadro(); }, [definicao(pista), pista, frente === "F146"]);
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros };
}
const TECLAS = { e: ["KeyE", 69, 0], z: ["KeyZ", 90, 2], y: ["KeyY", 89, 2], ArrowRight: ["ArrowRight", 39, 0] };   // (z e y vão com Ctrl)
export async function tecla(cdp, key) {
  const [code, vk, modifiers] = TECLAS[key], base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers }, letra = key === "e" ? { text: key, unmodifiedText: key } : {};
  await cdp.send("Input.dispatchKeyEvent", { type: letra.text ? "keyDown" : "rawKeyDown", ...base, ...letra }); await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
}
export const mouse = (cdp, type, [x, y], buttons = 0) => cdp.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
export async function clicar(cdp, p) { await mouse(cdp, "mouseMoved", p); await mouse(cdp, "mousePressed", p, 1); await mouse(cdp, "mouseReleased", p); }
const centro = (page, seletor) => page.evaluate((s) => { const el = document.querySelector(s); el.scrollIntoView({ block: "nearest", inline: "center" }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, seletor);
export const PECAS = { reta: "Pista", turbo_solto: "Soltos", canhao: "Peças" };   // (peça: aba)
// Pega a peça na biblioteca e leva até o vão, um movimento por quadro (fora da medida). Devolve o caminho do gesto: voltas de raio 10 a 110 px em torno do vão.
export async function pegar(page, cdp, tipo) {
  await page.evaluate((g) => document.querySelector(`#ed-biblioteca .ed-aba[data-grupo="${g}"]`).click(), PECAS[tipo]);
  const p = await centro(page, `#ed-biblioteca .ed-peca-h[data-tipo="${tipo}"]`), [cx, cy] = await page.evaluate(() => n146.meio());
  await mouse(cdp, "mouseMoved", p); await mouse(cdp, "mousePressed", p, 1);
  if (!(await page.evaluate(() => n146.arrastando))) throw new Error(`o arrasto de ${tipo} não começou`);
  for (let k = 1; k <= 6; k++) { await mouse(cdp, "mouseMoved", [p[0] + ((cx - p[0]) * k) / 6, p[1] + ((cy - p[1]) * k) / 6], 1); await page.evaluate(() => F.quadro()); }
  return (i) => { const a = i * 0.13, R = 60 + 50 * Math.sin(i * 0.05); return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
}
// 60 movimentos por segundo SEM esperar a resposta: como o mouse de verdade, o Chrome junta os que chegam com a página ocupada.
export async function mexer(cdp, caminho, segundos) {
  const n = Math.round(segundos * 60), t0 = performance.now(), envios = [], respostas = [];
  for (let i = 0; i < n; i++) { await dormir(t0 + (i * 1000) / 60 - performance.now()); envios.push(performance.now()); respostas.push(mouse(cdp, "mouseMoved", caminho(i), 1)); }
  await Promise.all(respostas);
  const v = envios.slice(1).map((x, i) => x - envios[i]).sort((a, b) => a - b);
  return { mandados: n, vaoP95: +v[Math.floor(v.length * 0.95)].toFixed(1) };
}
export const temas = async (page, cdp) => { await clicar(cdp, await centro(page, "#ed-tema")); const l = await page.evaluate(() => [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled && !b.hidden).map((b) => [b.dataset.tema, b.classList.contains("escolhido")])); return { outro: l.find((x) => !x[1])[0], atual: l.find((x) => x[1])[0] }; };
export const botaoDoTema = (page, id) => centro(page, `#ed-temas button[data-tema="${id}"]`);
export const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); };
