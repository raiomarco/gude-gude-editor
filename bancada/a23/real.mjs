// uso: node real.mjs <repo> <perfil sw|rtx> <pista> <modo simples|3d> <tomadas> [taxa=4]
// Página real: Abrir código -> Testar; mede do clique até a física pronta, o primeiro quadro e o regime.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { loadavg, homedir } from "node:os";
import path from "node:path";
const [repo0, perfil, id, modo, nTom, taxa = "4"] = process.argv.slice(2);
const repo = path.resolve(repo0);
const codigo = readFileSync(new URL(`./codigo-${id}.txt`, import.meta.url), "utf8").trim();
const { chromium } = await import(homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const MIME = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".svg": "image/svg+xml", ".css": "text/css" };
const server = createServer((req, res) => {
  let u = req.url.split("?")[0]; if (u === "/") u = "/index.html";
  const f = path.join(repo, u);
  if (!f.startsWith(repo) || !existsSync(f)) return res.writeHead(404).end();
  res.setHeader("Content-Type", MIME[path.extname(f)] || "application/octet-stream").end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const rtx = perfil === "rtx";
const args = rtx ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
const browser = await chromium.launch({ headless: false, executablePath: "/usr/bin/chromium", args: [...args, "--ozone-platform=x11", "--window-size=1366,800", "--no-sandbox"] });
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
for (let t = 0; t < Number(nTom); t++) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => {
    window.__q = []; window.__n = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((ts) => { const a = performance.now(); cb(ts); window.__q.push([a, performance.now() - a]); });
  });
  const erros = []; page.on("pageerror", (e) => erros.push(String(e).slice(0, 120)));
  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  await page.waitForSelector(".ext-campo");
  await page.fill(".ext-campo", codigo);
  await page.click(".ext-abrir button");
  await page.waitForSelector("#ed-testar");
  await page.waitForTimeout(800);
  const cdp = await page.context().newCDPSession(page);
  if (modo === "3d") await page.evaluate(() => document.querySelector('[data-modo="3d"]')?.click());   // (o 3D é opcional: escolhido antes de entrar vale também)
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(taxa) });
  const carga0 = loadavg()[0];
  await page.evaluate(() => { window.__t0 = performance.now(); window.__q.length = 0; document.getElementById("ed-testar").click(); });
  await page.waitForFunction(() => window.testeDoEditor && window.testeDoEditor.sim, null, { timeout: 120000, polling: 50 });
  if (process.env.PROF) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 1000 }); await cdp.send("Profiler.start"); }
  const r = await page.evaluate(async () => {
    const t0 = window.__t0, T = window.testeDoEditor;
    const tSim = performance.now() - t0;
    await new Promise((ok) => setTimeout(ok, 6000));   // regime
    const q = window.__q.filter((x) => x[0] > t0);
    return { tSim, q, modo: T.modo };
  });
  if (process.env.PROF) {
    const { profile } = await cdp.send("Profiler.stop"); const dt = profile.timeDeltas, cnt = new Map();
    profile.samples.forEach((sid, i) => cnt.set(sid, (cnt.get(sid) || 0) + (dt[i] || 0)));
    const pai = new Map(); for (const n of profile.nodes) for (const c of n.children || []) pai.set(c, n);
    let tot = 0; const agg = new Map(), porPai = new Map();
    for (const n of profile.nodes) {
      const t = cnt.get(n.id) || 0, cf = n.callFrame; const k = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`; agg.set(k, (agg.get(k) || 0) + t); tot += t;
      if (/^(drawImage|restore|closePath|save|setTransform|fill|stroke|clip|beginPath|arc|lineTo|moveTo)$/.test(cf.functionName) && t) { const p = pai.get(n.id)?.callFrame; const k2 = `${cf.functionName} <- ${p?.functionName || "(anon)"} ${p?.url.split("/").pop()}:${(p?.lineNumber ?? 0) + 1}`; porPai.set(k2, (porPai.get(k2) || 0) + t); }
    }
    console.log("PERFIL total ms(emulado)", (tot / 1000).toFixed(0)); [...agg].sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, t]) => console.log((100 * t / tot).toFixed(1).padStart(5), (t / 1000).toFixed(0).padStart(6) + "ms", k));
    console.log("NATIVAS POR CHAMADOR"); [...porPai].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, t]) => console.log((t / 1000).toFixed(0).padStart(7) + "ms", k));
  }
  const dur = r.q.map((x) => x[1]);
  // primeiro quadro com sim: o primeiro callback depois de tSim
  const apos = r.q.filter((x) => x[0] - (await_t0(r)) >= r.tSim - 1);
  function await_t0() { return 0; }
  const reg = r.q.slice(Math.floor(r.q.length * 0.3)).map((x) => x[1]);
  const intervalos = r.q.slice(1).map((x, i) => x[0] - r.q[i][0]);
  console.log(id, perfil, modo, JSON.stringify({ cliqueAteFisicaPronta: +r.tSim.toFixed(0), quadros: r.q.length, maiores5: [...dur].sort((a, b) => b - a).slice(0, 5).map((v) => +v.toFixed(0)), regimeMed: +pct(reg, 0.5).toFixed(1), regimeP95: +pct(reg, 0.95).toFixed(1), intervaloMed: +pct(intervalos, 0.5).toFixed(0), load: carga0, erros: erros.length ? erros : undefined }));
  await page.close();
}
await browser.close(); server.close();
