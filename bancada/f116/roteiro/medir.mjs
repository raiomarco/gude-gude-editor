// F116: ganho A/B/A' pareado das ideias 1 (montarGrade em laço único) e 2 (caixa da zona uma vez nas setas) sobre a v2.97.
// A = base d0b95ec (/tmp/f116-base), G = grade-laco (/tmp/gude-f116), S = setas-caixa (/tmp/gude-f116-setas), A2 = base de novo.
// Modos: mundo (criarMundo, A/G/A2), testar (clique do Testar até a física pronta, A/G/A2), setas (prepararSetas, A/S/A2),
//        imagem (hash do canvas do editor com setas ligadas, A/S/A2/A3; sem tempo, vale em qualquer carga < 60).
// Só vale tempo com load1 < 10 durante a tomada (amostras a cada 500 ms) e MHz das CPUs 8-15 registrado.
import { createServer } from "node:http";
import { readFileSync, existsSync, appendFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import path from "node:path";
import { setTimeout as esperar } from "node:timers/promises";

const OUT = process.env.OUT || homedir() + "/gude-f116-ganho";
const MODOS = (process.env.MODOS || "mundo,testar,setas").split(",");
const RODADAS = { mundo: +(process.env.R_MUNDO || 6), testar: +(process.env.R_TESTAR || 5), setas: +(process.env.R_SETAS || 8) };
const PERFIL = process.env.PERFIL || "rtx";
const TAXA = 4;
const SO = process.env.SO_PISTA ? process.env.SO_PISTA.split(",") : null;   // (só para teste do roteiro)
const filtrar = (l) => (SO ? l.filter((p) => SO.includes(p)) : l);
const LIMITE_LOAD = +(process.env.LIMITE_LOAD || 10);   // tempo só com load1 abaixo disto
const FIM = Date.now() + (+(process.env.HORAS || 30)) * 3600e3;
const BRUTOS = process.env.BRUTOS || OUT + "/brutos.jsonl";
const DIRS = { A: "/tmp/f116-base", G: "/tmp/gude-f116", S: "/tmp/gude-f116-setas", A2: "/tmp/f116-base", A3: "/tmp/f116-base" };
const BANC = "/tmp/f116-ref/bancada";
const { chromium } = await import(homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const ler = (p) => readFileSync(p, "utf8");
const load1 = () => Number(ler("/proc/loadavg").split(" ")[0]);
const mhz = () => { const v = [...ler("/proc/cpuinfo").matchAll(/^cpu MHz\s+: ([\d.]+)/gm)].map((m) => +m[1]).slice(8, 16); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const amostra = () => ({ load1: load1(), mhz: mhz() });
const mediana = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const anotar = (x) => appendFileSync(BRUTOS, JSON.stringify(x) + "\n");

async function janela() {
  while (load1() >= LIMITE_LOAD) { if (Date.now() > FIM) throw new Error("prazo esgotado esperando load1"); await esperar(15000); }
}
// roda fn medindo load1/MHz a cada 500 ms; valida se load1 < limite o tempo todo
async function sondado(fn) {
  const leituras = [amostra()], t = setInterval(() => leituras.push(amostra()), 500);
  let r, erro; try { r = await fn(); } catch (e) { erro = String(e).slice(0, 200); } finally { clearInterval(t); }
  leituras.push(amostra());
  const l = leituras.map((x) => x.load1), m = leituras.map((x) => x.mhz).filter(Boolean);
  return { r, erro, valida: !erro && Math.max(...l) < LIMITE_LOAD, load1: { min: Math.min(...l), max: Math.max(...l) }, mhz: { med: mediana(m), min: Math.min(...m), max: Math.max(...m) }, leituras: leituras.length };
}

// servidores, um por rótulo (A, G, S, A2, A3 = mesma pasta da base, portas diferentes)
const MIME = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".svg": "image/svg+xml", ".css": "text/css", ".txt": "text/plain" };
const portas = {};
for (const [rot, dir] of Object.entries(DIRS)) {
  const srv = createServer((req, res) => {
    let u = decodeURIComponent(req.url.split("?")[0]); if (u === "/") u = "/index.html";
    if (u === "/__vazio") return res.setHeader("Content-Type", "text/html").end("<!doctype html><title>f116</title>");
    const f = path.join(dir, u);
    if (!f.startsWith(dir) || !existsSync(f)) return res.writeHead(404).end();
    let corpo = readFileSync(f);
    if (u === "/editor.js") {   // mesma instrumentação em todas as versões: cronometra cada chamada de prepararSetas
      const t = corpo.toString("utf8"), ponto = "function prepararSetas() {";
      if (!t.includes(ponto)) throw new Error("prepararSetas não encontrada em " + dir);
      corpo = t.replace(ponto, "function prepararSetas() { const __t = performance.now(); try { return __prepararSetas0(); } finally { (window.__setasMs ||= []).push(performance.now() - __t); } }\nfunction __prepararSetas0() {");
    }
    if (u === "/fisica.js") {   // idem: soma o tempo de todas as chamadas de montarGrade (grade das zonas, dos pisos, dos turbos e das paredes)
      const t = corpo.toString("utf8"), ponto = "function montarGrade(zonas, folga = 0, CELULA = CELULA_PADRAO) {";
      if (!t.includes(ponto)) throw new Error("montarGrade não encontrada em " + dir);
      corpo = t.replace(ponto, "function montarGrade(zonas, folga = 0, CELULA = CELULA_PADRAO) { const __t = performance.now(); try { return __montarGrade0(zonas, folga, CELULA); } finally { globalThis.__gradeMs = (globalThis.__gradeMs || 0) + performance.now() - __t; } }\nfunction __montarGrade0(zonas, folga = 0, CELULA = CELULA_PADRAO) {");
    }
    res.setHeader("Content-Type", (MIME[path.extname(f)] || "application/octet-stream") + "; charset=utf-8").setHeader("Cache-Control", "no-store").end(corpo);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); portas[rot] = srv.address().port;
}
const url = (rot, p = "/") => `http://127.0.0.1:${portas[rot]}${p}`;

// pistas: Maratona = cima4 (276 blocos), Tudo Caro e Longa de bancada/pistas-estresse
const CODIGOS = {
  "tudo-caro": ler(`${BANC}/pistas-estresse/tudo-caro.txt`).trim(),
  "longa": ler(`${BANC}/pistas-estresse/longa.txt`).trim(),
  "diagonal": ler(`${BANC}/pistas-estresse/diagonal.txt`).trim(),
  "canhoes-198": ler(`${BANC}/pistas-estresse/canhoes-198.txt`).trim(),
  // (a Maratona, cima4, tem 276 blocos e o código aceita no máximo 200: ela não abre pelo Abrir código; entra em criarMundo e na função prepararSetas isolada)
};
const DEFS = { "tudo-caro": JSON.parse(ler(`${BANC}/pistas-estresse/tudo-caro.json`)), "longa": JSON.parse(ler(`${BANC}/pistas-estresse/longa.json`)), "maratona": "cima4" };

const rtx = PERFIL === "rtx";
const args = rtx ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
const browser = await chromium.launch({ headless: false, executablePath: "/usr/bin/chromium", args: [...args, "--ozone-platform=x11", "--window-size=1366,800", "--no-sandbox"] });
const infoNav = { versao: browser.version(), perfil: PERFIL, taxa: TAXA, cpus: "8-15" };
anotar({ inicio: new Date().toISOString(), ...infoNav, load1: load1(), mhz: mhz() });

async function abrirCodigo(page, rot, pista, dpr = 1) {
  await page.goto(url(rot));
  await page.waitForSelector(".ext-campo");
  await page.fill(".ext-campo", CODIGOS[pista]);
  await page.click(".ext-abrir button");
  await page.waitForSelector("#ed-testar", { timeout: 120000 });
  await page.waitForTimeout(800);
}
const novaPagina = (dpr = 1) => browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
const ordem = (rodada, ids) => (rodada % 2 ? ids : [...ids].reverse());

async function tomada({ modo, pista, rodada, rot, cand }, corpo) {
  for (let tent = 1; tent <= 40; tent++) {
    await janela();
    const s = await sondado(corpo);
    const reg = { modo, pista, rodada, rot, tent, valida: s.valida, load1: s.load1, mhz: s.mhz, ...(s.erro ? { erro: s.erro } : s.r) };
    anotar(reg);
    console.log(modo, pista, rodada, rot, tent, s.valida ? "ok" : "descartada", s.erro || JSON.stringify(s.r).slice(0, 120), "load", s.load1.max);
    if (s.valida) return reg;
  }
  throw new Error("tomada sem janela válida após 40 tentativas: " + [modo, pista, rodada, rot].join("/"));
}

async function modoMundo() {
  for (const pista of filtrar(["tudo-caro", "maratona", "longa"])) for (let rodada = 1; rodada <= RODADAS.mundo; rodada++) for (const rot of ordem(rodada, ["A", "G", "A2"])) {
    await tomada({ modo: "mundo", pista, rodada, rot }, async () => {
      const page = await novaPagina();
      try {
        await page.goto(url(rot, "/__vazio"));
        await page.evaluate(async ({ def }) => {
          const B = await import("/blocos.js"), F = await import("/fisica.js"), R = (await import("/rapier2d-compat-0.14.0.es.js")).default;
          await R.init();
          const d = typeof def === "string" ? B.PISTAS_OFICIAIS[def] : def;
          const { pista, ok } = B.montarPista(d, { quantas: 1000 });
          if (!ok) throw new Error("pista inválida");
          window.criar = () => { globalThis.__gradeMs = 0; const t = performance.now(); const sim = F.criarMundo(R, pista); const ms = performance.now() - t; const g = globalThis.__gradeMs; F.liberar?.(sim); return [ms, g]; };
        }, { def: DEFS[pista] });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: TAXA });
        const rs = await page.evaluate(() => [0, 1, 2].map(() => window.criar()));
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        const ms = rs.map((r) => r[0]), gs = rs.map((r) => r[1]);
        return { frio: +ms[0].toFixed(2), quente: +mediana(ms.slice(1)).toFixed(2), gradeFrio: +gs[0].toFixed(2), gradeQuente: +mediana(gs.slice(1)).toFixed(2), ms: ms.map((v) => +v.toFixed(2)), gradeMs: gs.map((v) => +v.toFixed(2)) };
      } finally { await page.close(); }
    });
  }
}
async function modoTestar() {
  for (const pista of filtrar(["tudo-caro", "canhoes-198"])) for (let rodada = 1; rodada <= RODADAS.testar; rodada++) for (const rot of ordem(rodada, ["A", "G", "A2"])) {
    await tomada({ modo: "testar", pista, rodada, rot }, async () => {
      const page = await novaPagina(); const erros = []; page.on("pageerror", (e) => erros.push(String(e).slice(0, 100)));
      try {
        await page.addInitScript(() => { window.__t0 = 0; });
        await abrirCodigo(page, rot, pista);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: TAXA });
        await page.evaluate(() => { window.__t0 = performance.now(); document.getElementById("ed-testar").click(); });
        await page.waitForFunction(() => window.testeDoEditor && window.testeDoEditor.sim, null, { timeout: 240000, polling: 50 });
        const [ms, g] = await page.evaluate(() => [performance.now() - window.__t0, globalThis.__gradeMs || 0]);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        return { cliqueAteFisicaPronta: Math.round(ms), gradeNoTestar: +g.toFixed(2), erros: erros.length ? erros : undefined };
      } finally { await page.close(); }
    });
  }
}
async function modoSetas() {
  for (const pista of ["maratona", "tudo-caro", "longa"]) for (let rodada = 1; rodada <= RODADAS.setas; rodada++) for (const rot of ordem(rodada, ["A", "S", "A2"])) {
    await tomada({ modo: "setas", pista, rodada, rot }, async () => {
      const page = await novaPagina();
      try {
        if (pista === "maratona") {   // não abre pelo código: a função prepararSetas do editor.js desta versão, isolada, com os mesmos blocos.js/fisica.js
          await page.goto(url(rot, "/__vazio"));
          await page.evaluate(async () => {
            const B = await import("/blocos.js"), F = await import("/fisica.js");
            const txt = await (await fetch("/editor.js")).text();
            const m = /function __prepararSetas0\(\) \{[\s\S]*?\n\}\n/.exec(txt);
            if (!m) throw new Error("função não achada");
            const analise = B.montarPista(B.PISTAS_OFICIAIS.cima4, { quantas: 1000 });
            const executar = new Function("$", "analise", "dentroDoPoligono", "direcoesDaPista", `let setas = []; ${m[0]} return () => { __prepararSetas0(); return setas.length; };`)(() => ({ checked: true }), analise, B.dentroDoPoligono, F.direcoesDaPista);
            window.__setasMs = [];
            window.chamar = () => { const t = performance.now(); const n = executar(); window.__setasMs.push(performance.now() - t); window.__nsetas = n; };
          });
          const cdp = await page.context().newCDPSession(page);
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: TAXA });
          const ms = await page.evaluate(() => { for (let i = 0; i < 6; i++) window.chamar(); return { ms: window.__setasMs, n: window.__nsetas }; });
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
          return { frio: +ms.ms[0].toFixed(2), quente: +mediana(ms.ms.slice(1)).toFixed(2), ms: ms.ms.map((v) => +v.toFixed(2)), setas: ms.n, isolada: true };
        }
        await abrirCodigo(page, rot, pista);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: TAXA });
        const ms = await page.evaluate(() => {
          const el = document.getElementById("ed-setas"), out = [];
          for (let i = 0; i < 6; i++) {
            el.checked = true; const n = window.__setasMs.length; el.dispatchEvent(new Event("change")); out.push(window.__setasMs[n]);
            el.checked = false; el.dispatchEvent(new Event("change"));
          }
          return out;
        });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        return { frio: +ms[0].toFixed(2), quente: +mediana(ms.slice(1)).toFixed(2), ms: ms.map((v) => +v.toFixed(2)) };
      } finally { await page.close(); }
    });
  }
}
async function modoImagem() {   // sem tempo: só hash do canvas do editor com setas ligadas (DPR 1 e 2), A/S/A2/A3
  for (const pista of filtrar(["tudo-caro", "longa", "diagonal", "canhoes-198"])) for (const dpr of (process.env.DPR ? [+process.env.DPR] : [1, 2])) for (let rep = 0; rep < +(process.env.REP || 1); rep++) for (const rot of ["A", "S", "A2", "A3"]) {
    const page = await novaPagina(dpr);
    try {
      // relógio do quadro fixo: os turbos animam pelo tempo do rAF e dariam hashes diferentes até entre duas tomadas da própria base
      await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(5000)); });
      await abrirCodigo(page, rot, pista);
      await page.evaluate(() => { const el = document.getElementById("ed-setas"); el.checked = true; el.dispatchEvent(new Event("change")); });
      await page.waitForTimeout(1500);
      const png = await page.locator("#ed-tela").screenshot();
      const reg = { modo: "imagem", pista, dpr, rep, rot, perfil: PERFIL, hash: createHash("sha256").update(png).digest("hex").slice(0, 16), bytes: png.length };
      anotar(reg); console.log(JSON.stringify(reg));
    } finally { await page.close(); }
  }
}
try {
  for (const m of MODOS) await { mundo: modoMundo, testar: modoTestar, setas: modoSetas, imagem: modoImagem }[m]();
  anotar({ fim: new Date().toISOString() });
} catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); process.exit(process.exitCode || 0); }
