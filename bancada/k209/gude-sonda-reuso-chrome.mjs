import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { extname } from "node:path";

const raiz = path.resolve(process.argv[2] || ".");
const bancada = path.resolve(process.argv[3]);
const playwright = process.env.PLAYWRIGHT_CORE;
const { chromium } = await import(pathToFileURL(playwright).href);

const SONDA = `
window.bancadaK209 = {
  abrir: abrirDefinicao,
  reanalisar,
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

const arquivos = new Map();
for (const nome of fs.readdirSync(raiz)) {
  const p = path.join(raiz, nome);
  if (fs.statSync(p).isFile() && /\.(html|js|css)$/.test(nome)) {
    let s = fs.readFileSync(p);
    if (nome === "editor.js") s = Buffer.from(s.toString("utf8") + "\n" + SONDA);
    arquivos.set("/" + nome, s);
  }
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
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
const srv = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const corpo = arquivos.get(decodeURIComponent(url.pathname));
  if (!corpo) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "Content-Type": MIME[extname(url.pathname)] || "application/octet-stream" });
  res.end(corpo);
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const origem = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({
  headless: false,
  executablePath: process.env.CHROMIUM,
  args: ["--mute-audio", "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
});
const page = await browser.newPage();
await page.goto(`${origem}/index.html`, { waitUntil: "load" });
await page.waitForFunction(() => !!window.bancadaK209);
const def = JSON.parse(fs.readFileSync(path.join(bancada, "pistas-estresse/tudo-caro.json"), "utf8"));
const r = await page.evaluate(async (def) => {
  window.bancadaK209.abrir(def);
  const ant = window.bancadaK209.montagem?.analise;
  const b = window.bancadaK209.rascunho.blocos[10];
  b.x += 37; b.y += 21;
  window.bancadaK209.reanalisar();
  return {
    tinhaChao: !!(ant && ant.chaoDosBlocos),
    t: window.msReanalisar,
    lados: window.bancadaK209.montagem?.analise?.pista?.ladoDasParedes?.length,
  };
}, def);
console.log(JSON.stringify(r));
await browser.close();
srv.close();
