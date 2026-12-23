// F151 e F152: servidor, sonda e entrada real (CDP) no Chrome. O Chrome novo por tomada vem da F149 (chrome, dormir, load1).
// Precisa de PLAYWRIGHT_CORE (caminho do index.mjs do playwright-core) e CHROMIUM (executável do Chrome); ARGS_DO_CHROME é opcional.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { REFS, comSonda } from "./arvores.mjs";
import { definicao, dormir } from "../f149/navegador.mjs";
export { chrome, dormir, load1 } from "../f149/navegador.mjs";
const repo = fileURLToPath(new URL("../../", import.meta.url)), git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28, windowsHide: true });
// Antes de tudo na página: o primeiro ouvinte de tecla e de ponteiro. (o último é posto no fim do editor.js)
const ANTES = `
window.F = { teclas: [], quadros: [], montagens: [], conta: {}, solta: null, clique: null, atrasoPlantado: 0, relogioFixo: null };
F.limpar = () => { F.teclas = []; F.quadros = []; F.montagens = []; F.conta = { keydown: 0, input: 0, change: 0 }; F.solta = null; F.clique = null; };
F.limpar();
window.addEventListener("keydown", (e) => { if (e.key === "Control") return; F.conta.keydown++; F.teclas.push({ ts: e.timeStamp, ini: performance.now(), fim: null, repete: e.repeat, real: e.isTrusted }); }, true);
window.addEventListener("keyup", (e) => { if (e.key !== "Control") F.solta ??= { ts: e.timeStamp, ini: performance.now() }; }, true);
for (const t of ["input", "change"]) window.addEventListener(t, () => { F.conta[t]++; }, true);
window.addEventListener("pointerdown", (e) => { F.clique = { ts: e.timeStamp, ini: performance.now(), real: e.isTrusted, fim: null }; }, true);
{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => f(F.relogioFixo ?? t)); }
`;
const SONDA = `
{
  window.addEventListener("keydown", () => { const t = F.teclas.at(-1); if (t && t.fim === null) { if (F.atrasoPlantado) { const a = performance.now(); while (performance.now() - a < F.atrasoPlantado); } t.fim = performance.now(); } });
  window.addEventListener("pointerdown", () => { if (F.clique) F.clique.fim = performance.now(); });
  const _montar = montarPista, _quadro = quadro;
  montarPista = function (d, o) { const t = performance.now(), r = _montar(d, o); F.montagens.push({ ms: performance.now() - t, completa: o.lados !== false, encontrosMs: r.pista.msDosEncontros }); return r; };
  quadro = function (agora) { const ini = performance.now(), antes = ultimoDesenho; _quadro(agora); if (ultimoDesenho !== antes) { F.quadros.push({ ini, fim: performance.now(), foto: ultimoDesenho.analise === analise ? historico.length : -1 }); if (F.pixel) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#ff00ff"; ctx.fillRect(tela.width >> 1, tela.height >> 1, 1, 1); ctx.restore(); } } };
  const resumo = (s) => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) + c.charCodeAt(0)) | 0; return h >>> 0; };
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const olhar = (x, y, zoom) => { cam.zoom = zoom; cam.x = x; cam.y = y; };
  window.f151 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    escolher() { const l = livres(), b = l[l.length >> 1]; marcados = new Set([b.id]); mostrarPainel(); const c = infoDe(b.id).caixa; olhar((c.x1 + c.x2) / 2 + 300, (c.y1 + c.y2) / 2, 0.45); return b.id; },
    soltarEscolha() { marcados.clear(); mostrarPainel(); },
    // n fotos DISTINTAS na pilha, pelo anotarMudanca() de sempre: a peça do meio anda 10 px por passo; a cada 8, outra peça também anda. Uma montagem só, no fim.
    preparar(n) {
      const l = livres(), b = blocoPorId([...marcados][0]), antes = historico.length;
      for (let k = 1; k <= n; k++) { b.x += 10; if (k % 8 === 0) l[(k * 7) % l.length].y += 10; anotarMudanca(); }
      reanalisar(); mostrarPainel(); const novas = historico.slice(antes); return { fotos: novas.length, distintas: new Set([...novas, fotoAtual]).size };
    },
    // foco numa barra longa da peça escolhida: a de mais degraus que não seja o giro (ou o giro, se nenhuma tiver 80), a 20% do começo
    barra() {
      let melhor = null;
      for (const b of [blocoPorId([...marcados][0]), ...livres()]) { for (const c of BLOCOS[b.tipo].params) { if (c.fixo || c.botao || c.opcoes) continue; const n = c.degraus ? quantosDegraus(c) : (c.max - c.min) / c.passo; if (n >= 80 && (!melhor || n > melhor.n)) melhor = { b, c, n }; } if (melhor) break; }
      melhor ??= { b: blocoPorId([...marcados][0]), c: { id: "giro" }, n: 360 };
      marcados = new Set([melhor.b.id]); opcaoAberta = { bloco: melhor.b.id, param: melhor.c.id }; mostrarPainel();
      const i = document.querySelector('#ed-opcoes-lado [data-param="' + melhor.c.id + '"] input[type=range]');
      i.value = String(Number(i.min) + Math.round((Number(i.max) - Number(i.min)) * 0.2 / Number(i.step)) * Number(i.step)); i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); i.focus();
      return { tipo: melhor.b.tipo, param: melhor.c.id, degraus: melhor.n, foco: document.activeElement === i };
    },
    valorDaBarra() { const i = document.activeElement; return i && i.type === "range" ? Number(i.value) : null; },
    // Deixa na tela, no meio, o X de uma junta: caso "simples", "circuito" ou "bloqueada" (a simples com roletas nas três direções).
    junta(caso) {
      const L = analise.ligacoes, circuito = (l) => { const v = new Set([l[0]]), f = [l[0]]; while (f.length) { const x = f.shift(); for (const m of L) if (m !== l) for (const [p, q] of [[m[0], m[1]], [m[1], m[0]]]) if (p === x && !v.has(q)) { v.add(q); f.push(q); } } return v.has(l[1]); };
      const l = L.filter((q) => circuito(q) === (caso === "circuito")); if (!l.length) return null;
      const a = l[l.length >> 1], achar = () => juntasDoBloco().find((q) => q.aresta.join() === a.join()); marcados = new Set([a[1]]);
      let j = achar(); const b = blocoPorId(a[1]);
      if (caso === "bloqueada") {
        const c = infoDe(b.id).caixa, passo = ((conexoesDoBloco(b).entrada || {}).W || 160) + 120, s = j.sou === "saida" ? -1 : 1, t = j.t; let id = proximoId + 1000;
        for (const [x, y] of [[s * Math.cos(t), s * Math.sin(t)], [-Math.sin(t), Math.cos(t)], [Math.sin(t), -Math.cos(t)]]) for (const v of [1, 2.5]) { const q = blocoNovo("roleta", id++, 0, 0, 30); centralizar(q, (c.x1 + c.x2) / 2 + x * passo * v, (c.y1 + c.y2) / 2 + y * passo * v); rascunho.blocos.push(q); }
      }
      reanalisar(); mostrarPainel();
      for (const zoom of [0.45, 0.8, 0.3, 1.2]) {
        const p = conexoesDoBloco(blocoPorId(a[0])).saidas[a[2]].p; olhar(p[0], p[1], zoom); posicionarOpcoesAoLado(); j = achar();
        const r = tela.getBoundingClientRect(), x = r.left + j.sx, y = r.top + j.sy;
        if (document.elementFromPoint(x, y) === tela && bandeiraEm(j.sx, j.sy) < 0 && lixeiraEm(j.sx, j.sy) < 0 && juntaEm(j.sx, j.sy)?.aresta.join() === a.join()) return { x, y, zoom, junta: a.join() };
      }
      return null;
    },
    estado() { return { passos: historico.length, refeitos: refeitos.length, fim: resumo(JSON.stringify([rascunho.tema, rascunho.blocos, historico, refeitos, [...marcados], proximoId])), analise: resumo(JSON.stringify([analise.ok, analise.erros, analise.avisos, analise.ligacoes, analise.pista.paredes, analise.pista.ladoDasParedes])), situacao: document.getElementById("ed-situacao").textContent }; },
  };
}
`;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
export async function servir(lados) {
  const arquivos = new Map();
  for (const l of new Set(lados)) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[l]).toString().split("\n").filter((x) => MIME[extname(x)] && !x.startsWith("bancada/"))) {
    const corpo = git("show", `${REFS[l]}:${nome}`); arquivos.set(`${l}/${nome}`, nome === "editor.js" ? Buffer.from(comSonda(corpo.toString("utf8"), l) + SONDA) : corpo);
  }
  const s = createServer((req, res) => {
    const nome = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1), corpo = arquivos.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
export async function abrir(b, origem, lado, { pista, dpr = 1 }) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr }), erros = [];
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
  await ctx.addInitScript(ANTES);
  const page = await ctx.newPage(); page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
  const reabrir = () => page.evaluate(async ([def, id]) => { await document.fonts.ready; f151.abrir(def || structuredClone((await import("./blocos.js")).PISTAS_OFICIAIS[id])); }, [definicao(pista), pista]);
  await reabrir();
  return { page, cdp: await ctx.newCDPSession(page), erros, reabrir };
}
const TECLAS = { ArrowRight: ["ArrowRight", 39], e: ["KeyE", 69], q: ["KeyQ", 81], z: ["KeyZ", 90], y: ["KeyY", 89] };
export const GESTOS = { desfazer: { key: "z", ctrl: true }, refazer: { key: "y", ctrl: true }, e: { key: "e" }, q: { key: "q" }, barra: { key: "ArrowRight" } };
// Segura a tecla como o sistema faz: 1 toque, 500 ms de espera, repetições a cada 1000/30 ms, e solta. `vezes` é o número de repetições (60 = 2 s).
// NÃO espera a resposta de cada evento: o Chrome só responde depois que a página o trata, e esperar esconderia a fila. Só volta quando a página tratou tudo.
export async function segurar(cdp, { key, ctrl = false }, { atraso = 500, vezes = 60, passo = 1000 / 30, aoMandar } = {}) {
  const [code, vk] = TECLAS[key], modifiers = ctrl ? 2 : 0, base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  const letra = key.length === 1 && !ctrl ? { text: key, unmodifiedText: key } : {}, tipo = letra.text ? "keyDown" : "rawKeyDown";
  const respostas = [], envios = [], t0 = performance.now(), cru = (x) => respostas.push(cdp.send("Input.dispatchKeyEvent", x)), mandar = (x) => { envios.push(performance.now() - t0); cru({ ...base, ...x }); };
  const controle = (type) => cru({ type, key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17, nativeVirtualKeyCode: 17, modifiers: type === "keyUp" ? 0 : 2 });
  if (ctrl) controle("rawKeyDown");
  mandar({ type: tipo, ...letra });
  for (let k = 0; k < vezes; k++) { await dormir(t0 + atraso + k * passo - performance.now()); mandar({ type: tipo, ...letra, autoRepeat: true }); if (aoMandar) respostas.push(aoMandar(k)); }
  await dormir(t0 + atraso + vezes * passo - performance.now()); mandar({ type: "keyUp" });
  if (ctrl) controle("keyUp");
  await Promise.all(respostas);
  const vaos = envios.slice(2, -1).map((x, i) => x - envios[i + 1]).sort((a, b) => a - b);
  return { mandados: vezes + 1, vaoP95: +(vaos[Math.floor(vaos.length * 0.95)] ?? 0).toFixed(1), vaoMaximo: +(vaos.at(-1) ?? 0).toFixed(1) };
}
export const toque = (cdp, gesto) => segurar(cdp, gesto, { atraso: 0, vezes: 0 });
export async function clicar(cdp, x, y) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await dormir(60);
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}
