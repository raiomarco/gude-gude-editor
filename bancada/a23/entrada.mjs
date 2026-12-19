// uso: node entrada.mjs <repo> <perfil: sw|rtx> <pista> <tomadas> [cpu=4]
// Cada tomada = página nova (frio). Mede em ms de parede, com CPU emulada 4x no CDP.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { loadavg, homedir } from "node:os";
import path from "node:path";
const [repo0, perfil, id, nTom, cpuTaxa = "4"] = process.argv.slice(2);
const repo = path.resolve(repo0);
const { chromium } = await import(homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const MIME = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const server = createServer((req, res) => {
  const u = req.url.split("?")[0];
  if (u === "/") return res.setHeader("Content-Type", "text/html").end('<!doctype html><body style="margin:0"><canvas id=c width="1280" height="720"></canvas>');
  if (u === "/pista.json") return res.setHeader("Content-Type", "application/json").end(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url)));
  const f = path.join(repo, u);
  if (!f.startsWith(repo) || !existsSync(f)) return res.writeHead(404).end();
  res.setHeader("Content-Type", MIME[path.extname(f)] || "application/octet-stream").end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const rtx = perfil === "rtx";
const args = rtx ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
const browser = await chromium.launch({ headless: false, executablePath: "/usr/bin/chromium", args: [...args, "--ozone-platform=x11", "--window-size=1366,800", "--no-sandbox"] });
const saida = [];
for (let t = 0; t < Number(nTom); t++) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  const cdp = await page.context().newCDPSession(page);
  // módulos estáticos do editor já estão carregados no uso real: importa antes de ligar a CPU lenta
  const info = await page.evaluate(async (oficial) => {
    window.M = { B: await import("/blocos.js"), F: await import("/fisica.js"), D: await import("/desenho.js") };
    const def = oficial ? M.B.PISTAS_OFICIAIS[oficial] : await (await fetch("/pista.json")).json();
    window.def = def;
    // o editor já montou a pista muitas vezes antes do Testar: aquece montarPista
    for (let i = 0; i < 2; i++) M.B.montarPista(def, { quantas: 1000 });
    return true;
  }, id === "cima4" ? "cima4" : null);
  const carga0 = loadavg()[0];
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(cpuTaxa) });
  if (process.env.PROF) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 }); await cdp.send("Profiler.start"); }
  const r = await page.evaluate(async () => {
    const { B, F, D } = M, t = {}; let a = performance.now();
    const lap = (k) => { const n = performance.now(); t[k] = +(n - a).toFixed(1); a = n; };
    const { default: RAPIER } = await import("/rapier2d-compat-0.14.0.es.js"); lap("importRapier");
    await RAPIER.init(); lap("rapierInit");
    const an = B.montarPista(def, { quantas: 1000 }); lap("montarPista(quente)");
    const mundo = F.criarMundo(RAPIER, an.pista, {}); lap("criarMundo");
    const sim = F.colocarBolinhas(mundo, { quantas: 200, semente: 123456789 }); lap("colocarBolinhas");
    sim.bolinhas.forEach((b, i) => { b.skin = 1 + (i % 5); });
    const ctx = document.getElementById("c").getContext("2d");
    const pista = an.pista;
    const xs = pista.pisos.flat().map((q) => q[0]), ys = pista.pisos.flat().map((q) => q[1]);
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    for (const v of xs) { if (v < x1) x1 = v; if (v > x2) x2 = v; } for (const v of ys) { if (v < y1) y1 = v; if (v > y2) y2 = v; }
    const camToda = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: Math.min(1280 / (x2 - x1 + 200), 650 / (y2 - y1 + 200)) };
    const lg = pista.largada; const camPerto = { x: (lg.x1 + lg.x2) / 2, y: (lg.y1 + lg.y2) / 2, zoom: 0.5 };
    // 30 passos de física (quadros do Testar 2D, sem desenho) = frio do passo
    F.largar(sim); const p0 = performance.now(); for (let i = 0; i < 30; i++) F.passo(sim); t["30passos(frio)"] = +(performance.now() - p0).toFixed(1); a = performance.now();
    const d = D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema }); d.numerosDosBotoes = true; lap("criarDesenho");
    let p = performance.now(); D.desenharQuadro(d, ctx, camToda, 1280, 720, 1, sim, 0.5, 1000); t["quadro3D#1 toda"] = +(performance.now() - p).toFixed(1);
    p = performance.now(); D.desenharQuadro(d, ctx, camToda, 1280, 720, 1, sim, 0.5, 1016); t["quadro3D#2 toda"] = +(performance.now() - p).toFixed(1);
    p = performance.now(); D.desenharQuadro(d, ctx, camPerto, 1280, 720, 1, sim, 0.5, 1032); t["quadro3D#3 perto(largada)"] = +(performance.now() - p).toFixed(1);
    const reg = []; for (let i = 0; i < 20; i++) { F.passo(sim); p = performance.now(); D.desenharQuadro(d, ctx, camPerto, 1280, 720, 1, sim, 0.5, 1048 + 16 * i); reg.push(performance.now() - p); }
    reg.sort((u, v) => u - v); t["3D regime perto p50"] = +reg[10].toFixed(1);
    return t;
  });
  if (process.env.PROF) {
    const { profile } = await cdp.send("Profiler.stop"); const by = new Map(), dt = profile.timeDeltas, cnt = new Map();
    profile.samples.forEach((sid, i) => cnt.set(sid, (cnt.get(sid) || 0) + (dt[i] || 0)));
    let tot = 0; const agg = new Map();
    for (const n of profile.nodes) { const t = cnt.get(n.id) || 0; const cf = n.callFrame; const k = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`; agg.set(k, (agg.get(k) || 0) + t); tot += t; }
    const pai = new Map(); for (const n of profile.nodes) for (const c of n.children || []) pai.set(c, n);
    const porPai = new Map(); for (const n of profile.nodes) { if (!/^(drawImage|restore|closePath|save|setTransform|fill|stroke)$/.test(n.callFrame.functionName)) continue; const p = pai.get(n.id); const cf = p.callFrame; const k = `${n.callFrame.functionName} <- ${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`; porPai.set(k, (porPai.get(k) || 0) + (cnt.get(n.id) || 0)); }
    console.log("NATIVAS POR CHAMADOR"); [...porPai].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([k, t]) => console.log((t / 1000).toFixed(0).padStart(7) + "ms", k));
    console.log("PERFIL total ms(emulado)", (tot / 1000).toFixed(0)); [...agg].sort((a, b) => b[1] - a[1]).slice(0, 22).forEach(([k, t]) => console.log((100 * t / tot).toFixed(1).padStart(5), (t / 1000).toFixed(0).padStart(6) + "ms", k));
  }
  saida.push({ ...r, load0: carga0, load1: loadavg()[0] });
  console.log(id, perfil, JSON.stringify(saida[saida.length - 1]));
  await page.close();
}
await browser.close(); server.close();
