import assert from "node:assert/strict";
import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
const {chromium} = await import(join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));

function comPrazo(promessa, etapa, ms = 8000) {
  let timeout;
  const prazo = new Promise((_, rejeitar) => {
    timeout = setTimeout(() => rejeitar(new Error(`Timeout: ${etapa}`)), ms);
  });
  return Promise.race([promessa, prazo]).finally(() => clearTimeout(timeout));
}

const browser = await chromium.launch({
  executablePath: fileURLToPath(new URL("./chromium.sh", import.meta.url)),
  headless: false,
  timeout: 15000,
  args: ["--ozone-platform=x11", "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan",
    "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
});
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}});
  page.on("console", msg => console.log(msg.text()));
  await page.setContent("<canvas width=64 height=64></canvas>");
  console.log(JSON.stringify({chromium: browser.version(), modo: "janela X11", display: process.env.DISPLAY}));
  const cdp = await browser.newBrowserCDPSession();
  const {gpu} = await comPrazo(cdp.send("SystemInfo.getInfo"), "perfil CDP");
  const renderer = gpu.auxAttributes.glRenderer;
  const { "2d_canvas": canvas, rasterization: raster, gpu_compositing: composicao } = gpu.featureStatus;
  console.log(JSON.stringify({renderer, canvas, raster, composicao}));
  assert.match(renderer, /ANGLE \(NVIDIA, Vulkan /);
  assert.equal(canvas, "enabled");
  for (const leituraFrequente of [false, true]) {
    const rgba = await comPrazo(page.evaluate(leituraFrequente => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      document.body.append(canvas);
      const ctx = canvas.getContext("2d", {willReadFrequently: leituraFrequente});
      console.log("Canvas 2D criado, willReadFrequently=" + leituraFrequente);
      ctx.fillStyle = "#60a5fa";
      ctx.beginPath();
      ctx.arc(32, 32, 31, 0, Math.PI * 2);
      console.log("arc() retornou");
      ctx.fill();
      console.log("fill() retornou");
      return [...ctx.getImageData(32, 32, 1, 1).data];
    }, leituraFrequente), `Canvas 2D, willReadFrequently=${leituraFrequente}`);
    console.log(JSON.stringify({leituraFrequente, rgba}));
    assert.deepEqual(rgba, [96, 165, 250, 255]);
  }
} finally {
  await comPrazo(browser.close(), "fechar Chromium", 10000);
}
