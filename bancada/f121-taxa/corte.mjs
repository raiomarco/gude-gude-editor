// Quantas colunas da camada dá para tirar do recorte da F121 antes de mudar a
// camada? Serve para plantar o erro do controle positivo.
// Uso: node corte.mjs <pista> <n,n,...>  (software; servir a partir do git)
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
const [id, lista] = process.argv.slice(2);
const { chromium } = await import(homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const show = (ref, f) => execFileSync("git", ["show", ref + ":" + f], { maxBuffer: 64e6 });
const servidor = createServer((q, r) => {
  const [, ref, ...p] = q.url.split("?")[0].split("/"), f = p.join("/");
  if (!f) return r.setHeader("Content-Type", "text/html").end("<!doctype html><body>");
  try {
    let c;
    if (ref === "tudo-caro") c = show("240b7872692e1763e013175a884533d21310967e", "bancada/pistas-estresse/tudo-caro.json");
    else {
      const n = /^n(\d+)$/.exec(ref);
      c = show(n ? "217e8843" : "d0b95eca", f);
      if (n && f === "desenho.js") {
        const de = "+ sx + 18 - x0) * s) + 4;", s = c.toString();
        if (s.split(de).length !== 2) throw Error("ponto do recorte");
        c = s.replace(de, `+ sx + 18 - x0) * s) + 4 - ${n[1]};`);
      }
    }
    r.setHeader("Content-Type", f.endsWith("json") ? "application/json" : "text/javascript").end(c);
  } catch { r.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const o = "http://127.0.0.1:" + servidor.address().port;
const b = await chromium.launch({ headless: false, executablePath: homedir() + "/.cache/gude-f121t/chrome-linux64/chrome",
  args: ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization", "--ozone-platform=x11"] });
try {
  const g = await b.newPage();
  await g.goto(o + "/");
  for (const n of lista.split(",")) {
    console.log(JSON.stringify({ id, n: +n, ...await g.evaluate(async ({ id, n }) => {
      const B = await import("/base/blocos.js");
      const def = B.PISTAS_OFICIAIS[id] ?? await (await fetch("/tudo-caro/x.json")).json();
      const pista = globalThis.pista ??= B.montarPista(def, { quantas: 1000 }).pista;
      const pintar = async ref => {
        const D = await import(`/${ref}/desenho.js`);
        const d = D.criarDesenho(pista, { tema: pista.tema }), c = d.sombrasDoPiso.canvas;
        const x = { w: c.width, h: c.height, s: c.width / d.sombrasDoPiso.w, a: c.getContext("2d").getImageData(0, 0, c.width, c.height).data };
        D.liberarDesenho(d);
        return x;
      };
      const base = globalThis.base ??= await pintar("base"), x = await pintar("n" + n);
      let px = 0, max = 0;
      for (let i = 3; i < x.a.length; i += 4) { const d = Math.abs(x.a[i] - base.a[i]); if (d) { px++; if (d > max) max = d; } }
      return { w: x.w, h: x.h, s: x.s, pedras: pista.obstaculos.length, px, maxAlfa: max };
    }, { id, n }) }));
  }
} finally { await b.close(); servidor.close(); }
