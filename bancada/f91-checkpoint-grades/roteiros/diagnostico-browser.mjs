import {homedir} from "node:os";
import {join} from "node:path";
const {chromium} = await import(join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
let browser;
const bounded = (fn, name, ms = 8000) => {
  let t;
  return Promise.race([fn, new Promise((_, bad) => { t = setTimeout(() => bad(Error(name)), ms); })]).finally(() => clearTimeout(t));
};
try {
  const headless = process.env.F91_SHELL === "1";
  browser = await chromium.launch({executablePath: "/tmp/gude-f91-provas/scripts/chromium.sh", headless,
    args:[headless ? "--ozone-platform=headless" : "--ozone-platform=x11","--disable-software-rasterizer","--disable-gpu","--use-gl=disabled","--disable-gpu-compositing","--disable-webgl","--disable-gpu-rasterization",
      "--disable-accelerated-2d-canvas","--enable-gpu-benchmarking","--disable-dev-shm-usage"]});
  const pagina = await browser.newPage();
  await pagina.goto("about:blank");
  console.log("Chromium",browser.version());
  pagina.on("console", m => console.log(m.text()));
  const cdp = await browser.newBrowserCDPSession();
  const resultados = await Promise.allSettled([
    bounded(cdp.send("SystemInfo.getInfo").then(({gpu}) => ({renderer:gpu.auxAttributes?.glRenderer, flags:gpu.featureStatus})), "SystemInfo"),
    bounded(pagina.evaluate(() => {
      for (const modo of ["2d","webgl","webgl2"]) {
        const el = document.createElement("canvas");
        document.body.append(el);
        el.getContext(modo);
      }
      return {
        canvas: Boolean(document.querySelector("canvas").getContext("2d")),
        gl: Boolean(document.querySelectorAll("canvas")[1].getContext("webgl")),
        gpuBench: Boolean(chrome.gpuBenchmarking),
        raster: chrome.gpuBenchmarking?.gpuRasterizationStatus?.(),
        device: chrome.gpuBenchmarking?.hasGpuProcess?.(),
      };
    }), "Canvas"),
    bounded((async () => {
      const p = await browser.newPage();
      await p.goto("chrome://gpu");
      await p.waitForTimeout(3500);
      return p.evaluate(() => {
        const ler = root => [...root.childNodes].map(el => el.shadowRoot ? ler(el.shadowRoot) : el.childNodes.length ? ler(el) : el.textContent).join("\n");
        return ler(document.body).split("\n").map(s => s.trim()).filter(s => /^Canvas|^Composit|^Raster|^WebGL|^GPU raster|^OpenGL|^GL_RENDERER|^GL implementation|^Software|^Hardware/i.test(s)).slice(0,45);
      });
    })(), "chrome://gpu"),
  ]);
  for (const r of resultados) console.log(r);
  try {
    const pixels = await bounded(pagina.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d", {willReadFrequently:true});
      console.log("Canvas 2D criado");
      g.fillStyle = "#60a5fa";
      g.beginPath();
      console.log("beginPath retornou");
      g.arc(32, 32, 31, 0, Math.PI * 2);
      console.log("arc retornou");
      g.fill();
      console.log("fill retornou");
      return [...g.getImageData(32, 32, 1, 1).data];
    }), "Pintura de um círculo 2D");
    console.log({pixels});
  } catch (erro) { console.log(String(erro)); }
} finally {
  await browser?.close();
}
