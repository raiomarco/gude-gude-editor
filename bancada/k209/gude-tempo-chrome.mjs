import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { extname } from "node:path";

const aDir = path.resolve(process.argv[2]);
const bDir = path.resolve(process.argv[3]);
const saida = process.argv[4];
const pistas = (process.argv[5] || "tudo-caro,cima4,cima1").split(",");
const bancada = path.resolve(process.argv[6]);
fs.mkdirSync(path.dirname(saida), { recursive: true });

const playwright = process.env.PLAYWRIGHT_CORE || "/home/raiomarco/.bun/install/cache/playwright-core/1.65.1@@@1/index.mjs";
const chromiumPath = process.env.CHROMIUM || "/usr/bin/google-chrome-stable";
const { chromium } = await import(pathToFileURL(playwright).href);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

const SONDA = `
window.bancadaK209 = {
  abrir: abrirDefinicao,
  reanalisar,
  quadro,
  get rascunho() { return rascunho; },
  get montagem() { return montagemCompleta; },
};
const _re = reanalisar;
reanalisar = function () {
  const t = performance.now();
  try { return _re(); }
  finally { window.msReanalisar = performance.now() - t; }
};
`;

function servir(raiz) {
  const arquivos = new Map();
  const corpoDe = (nome) => {
    let s = fs.readFileSync(path.join(raiz, nome));
    if (nome === "editor.js") s = Buffer.from(s.toString("utf8") + "\n" + SONDA);
    return s;
  };
  for (const nome of fs.readdirSync(raiz)) {
    const p = path.join(raiz, nome);
    if (fs.statSync(p).isFile() && /\.(html|js|css|json)$/.test(nome)) arquivos.set("/" + nome, corpoDe(nome));
  }
  const walk = (dir, prefix) => {
    for (const nome of fs.readdirSync(dir)) {
      const p = path.join(dir, nome);
      const url = prefix + "/" + nome;
      if (fs.statSync(p).isDirectory()) walk(p, url);
      else arquivos.set(url, fs.readFileSync(p));
    }
  };
  walk(path.join(raiz, "icones"), "/icones");
  const servidor = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const corpo = arquivos.get(decodeURIComponent(url.pathname));
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(corpo);
  });
  return new Promise((ok) => servidor.listen(0, "127.0.0.1", () => ok({ servidor, origem: `http://127.0.0.1:${servidor.address().port}` })));
}

function defDaPista(id) {
  if (id.startsWith("cima")) return null;
  const pasta = ["tudo-caro", "longa"].includes(id) ? "pistas-estresse" : "pistas-teste";
  return JSON.parse(fs.readFileSync(path.join(bancada, pasta, `${id}.json`), "utf8"));
}

const load1 = () => Number(fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
const mediana = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];

async function abrirPagina(browser, origem, pista) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`${origem}/index.html`, { waitUntil: "load" });
  await page.evaluate(async ({ def, pista }) => {
    await document.fonts.ready;
    const d = def || (await import("./blocos.js")).PISTAS_OFICIAIS[pista];
    window.bancadaK209.abrir(d);
  }, { def: defDaPista(pista), pista });
  await page.waitForTimeout(250);
  return { ctx, page };
}

async function amostra(page, caso, id) {
  return page.evaluate(({ caso, id }) => {
    const b = window.bancadaK209.rascunho.blocos.find((x) => x.id === id);
    if (caso === "soltar") { b.x += 37; b.y += 21; }
    else if (caso === "girar") b.params.giro = ((b.params.giro || 0) + 45) % 360;
    else window.bancadaK209.rascunho.blocos = window.bancadaK209.rascunho.blocos.filter((x) => x.id !== id);
    window.bancadaK209.reanalisar();
    window.bancadaK209.quadro(performance.now());
    return window.msReanalisar;
  }, { caso, id });
}

const srvA = await servir(aDir);
const srvB = await servir(bDir);
const browser = await chromium.launch({
  headless: false,
  executablePath: chromiumPath,
  args: ["--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--window-size=1280,800", "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
});

try {
  const gpu = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const renderer = gpu.gpu?.auxAttributes?.glRenderer || "";
  const carga0 = load1();
  console.log(JSON.stringify({ renderer, carga0 }));
  for (const pista of pistas) {
    const pagA = await abrirPagina(browser, srvA.origem, pista);
    const pagB = await abrirPagina(browser, srvB.origem, pista);
    const ids = await pagA.page.evaluate(() => {
      const ok = window.bancadaK209.rascunho.blocos.filter((b) => !/^(comeco|final|arco)/.test(b.tipo));
      const n = ok.length, escolhidos = [];
      for (let k = 0; k < 5; k++) escolhidos.push(ok[Math.floor(((k + 0.5) * n) / 5)].id);
      return escolhidos;
    });
    const originalA = await pagA.page.evaluate(() => JSON.stringify({
      nome: window.bancadaK209.rascunho.nome, tema: window.bancadaK209.rascunho.tema,
      autor: window.bancadaK209.rascunho.autor, jogo: window.bancadaK209.rascunho.jogo,
      blocos: window.bancadaK209.rascunho.blocos,
    }));
    const originalB = await pagB.page.evaluate(() => JSON.stringify({
      nome: window.bancadaK209.rascunho.nome, tema: window.bancadaK209.rascunho.tema,
      autor: window.bancadaK209.rascunho.autor, jogo: window.bancadaK209.rascunho.jogo,
      blocos: window.bancadaK209.rascunho.blocos,
    }));
    for (const caso of ["soltar", "girar", "apagar"]) {
      const acc = { A: [], B: [] };
      for (const id of ids) {
        for (const lado of ["A", "B", "B", "A"]) {
          const pag = lado === "A" ? pagA : pagB;
          const original = lado === "A" ? originalA : originalB;
          await pag.page.evaluate((s) => window.bancadaK209.abrir(JSON.parse(s)), original);
          await pag.page.waitForTimeout(40);
          acc[lado].push(await amostra(pag.page, caso, id));
        }
      }
      const mA = mediana(acc.A), mB = mediana(acc.B);
      const linha = {
        pista, caso, A: +mA.toFixed(3), B: +mB.toFixed(3),
        ganho: +(mA > 0 ? (mA - mB) / mA : 0).toFixed(4),
        ruidoA: +(Math.max(...acc.A) - Math.min(...acc.A)).toFixed(3),
        ruidoB: +(Math.max(...acc.B) - Math.min(...acc.B)).toFixed(3),
        nA: acc.A.length, nB: acc.B.length,
        amostrasA: acc.A.map((x) => +x.toFixed(2)),
        amostrasB: acc.B.map((x) => +x.toFixed(2)),
        load1: load1(), carga0, renderer,
      };
      fs.appendFileSync(saida, JSON.stringify(linha) + "\n");
      console.log(JSON.stringify({ pista, caso, A: linha.A, B: linha.B, ganho: linha.ganho, ruidoA: linha.ruidoA, ruidoB: linha.ruidoB, load1: linha.load1 }));
    }
    await pagA.ctx.close();
    await pagB.ctx.close();
  }
} finally {
  await browser.close();
  srvA.servidor.close();
  srvB.servidor.close();
}
