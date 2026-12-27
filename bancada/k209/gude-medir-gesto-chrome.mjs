import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { extname } from "node:path";

const raiz = path.resolve(import.meta.dirname, "../../k209-arvores/cronometro");
const saida = process.argv[2] || path.join(import.meta.dirname, "dados", "medida-gesto-chrome.jsonl");
const pistas = (process.argv[3] || "tudo-caro,cima4,cima1").split(",");
const motor = process.argv[4] || "placa";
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
  get analise() { return analise; },
};
const _re = reanalisar;
reanalisar = function () {
  const t = performance.now();
  try { return _re(); }
  finally {
    window.msReanalisar = performance.now() - t;
    window.msLadosGesto = globalThis.msLados || 0;
  }
};
`;

function corpoDe(nome) {
  let s = fs.readFileSync(path.join(raiz, nome));
  if (nome === "editor.js") s = Buffer.from(s.toString("utf8") + "\n" + SONDA);
  return s;
}

const arquivos = new Map();
for (const nome of fs.readdirSync(raiz)) {
  const p = path.join(raiz, nome);
  if (fs.statSync(p).isFile() && /\.(html|js|css|json)$/.test(nome)) arquivos.set("/" + nome, corpoDe(nome));
}
function walk(dir, prefix) {
  for (const nome of fs.readdirSync(dir)) {
    const p = path.join(dir, nome);
    const url = prefix + "/" + nome;
    if (fs.statSync(p).isDirectory()) walk(p, url);
    else arquivos.set(url, fs.readFileSync(p));
  }
}
walk(path.join(raiz, "icones"), "/icones");
walk(path.join(raiz, "bancada"), "/bancada");

const servidor = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const corpo = arquivos.get(decodeURIComponent(url.pathname));
  if (!corpo) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream", "Cache-Control": "no-store" });
  res.end(corpo);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const origem = `http://127.0.0.1:${servidor.address().port}`;

const load1 = () => Number(fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
const mediana = (xs) => {
  const l = xs.slice().sort((a, b) => a - b);
  return l[l.length >> 1];
};

function defDaPista(id) {
  if (id.startsWith("cima")) return null;
  const pasta = ["tudo-caro", "longa", "diagonal", "roletas", "funis", "canhoes-198"].includes(id) ? "pistas-estresse" : "pistas-teste";
  return JSON.parse(fs.readFileSync(path.join(raiz, "bancada", pasta, `${id}.json`), "utf8"));
}

const argsGpu = motor === "placa"
  ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];

const browser = await chromium.launch({
  headless: motor !== "placa",
  executablePath: chromiumPath,
  args: ["--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--window-size=1280,800", ...argsGpu],
});

try {
  const carga0 = load1();
  const gpu = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const renderer = gpu.gpu?.auxAttributes?.glRenderer || "";
  console.log(JSON.stringify({ renderer, motor, load1: carga0 }));

  for (const pista of pistas) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    await page.goto(`${origem}/index.html`, { waitUntil: "load" });
    await page.evaluate(async ({ def, pista }) => {
      await document.fonts.ready;
      const d = def || (await import("./blocos.js")).PISTAS_OFICIAIS[pista];
      window.bancadaK209.abrir(d);
    }, { def: defDaPista(pista), pista });
    await page.waitForTimeout(400);

    const ids = await page.evaluate(() => {
      const blocos = window.bancadaK209.rascunho.blocos;
      const ok = blocos.filter((b) => !/^(comeco|final|arco)/.test(b.tipo));
      const n = ok.length;
      const escolhidos = [];
      for (let k = 0; k < 5; k++) escolhidos.push(ok[Math.floor(((k + 0.5) * n) / 5)].id);
      return escolhidos;
    });

    const medidas = { soltar: [], girar: [], apagar: [] };

    async function gesto(caso, id) {
      return page.evaluate(async ({ caso, id }) => {
        const b = window.bancadaK209.rascunho.blocos.find((x) => x.id === id);
        if (!b) return null;
        const t0 = performance.now();
        if (caso === "soltar") {
          b.x += 37;
          b.y += 21;
        } else if (caso === "girar") {
          b.params.giro = ((b.params.giro || 0) + 45) % 360;
        } else if (caso === "apagar") {
          window.bancadaK209.rascunho.blocos = window.bancadaK209.rascunho.blocos.filter((x) => x.id !== id);
        }
        window.bancadaK209.reanalisar();
        const t1 = performance.now();
        window.bancadaK209.quadro(t1);
        const t2 = performance.now();
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        const t3 = performance.now();
        return { total: t2 - t0, ateQuadro: t3 - t0, reanalisar: window.msReanalisar, desenho: t2 - t1, lados: window.msLadosGesto, pintou: true };
      }, { caso, id });
    }

    for (const id of ids) {
      const original = await page.evaluate(() => JSON.stringify({
        nome: window.bancadaK209.rascunho.nome,
        tema: window.bancadaK209.rascunho.tema,
        autor: window.bancadaK209.rascunho.autor,
        jogo: window.bancadaK209.rascunho.jogo,
        blocos: window.bancadaK209.rascunho.blocos,
      }));
      for (const caso of ["soltar", "girar", "apagar"]) {
        await page.evaluate((s) => {
          window.bancadaK209.abrir(JSON.parse(s));
        }, original);
        await page.waitForTimeout(80);
        const r = await gesto(caso, id);
        if (r) medidas[caso].push(r);
      }
    }

    if (erros.length) throw new Error(pista + ": " + erros.join("; "));

    for (const [caso, lista] of Object.entries(medidas)) {
      const total = mediana(lista.map((x) => x.total));
      const ateQuadro = mediana(lista.map((x) => x.ateQuadro));
      const reanalisar = mediana(lista.map((x) => x.reanalisar));
      const desenho = mediana(lista.map((x) => x.desenho));
      const lados = mediana(lista.map((x) => x.lados));
      const linha = {
        pista,
        caso,
        n: lista.length,
        pintou: lista.every((x) => x.pintou),
        gesto: +total.toFixed(3),
        ateQuadro: +ateQuadro.toFixed(3),
        reanalisar: +reanalisar.toFixed(3),
        desenho: +desenho.toFixed(3),
        lados: +lados.toFixed(3),
        fracGesto: +(total > 0 ? lados / total : 0).toFixed(4),
        fracAteQuadro: +(ateQuadro > 0 ? lados / ateQuadro : 0).toFixed(4),
        fracReanalisar: +(reanalisar > 0 ? lados / reanalisar : 0).toFixed(4),
        load1: load1(),
        carga0,
        motor,
        renderer,
      };
      fs.appendFileSync(saida, JSON.stringify(linha) + "\n");
      console.log(JSON.stringify(linha));
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  servidor.close();
}
