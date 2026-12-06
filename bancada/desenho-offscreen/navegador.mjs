import assert from "node:assert/strict";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ||
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));

export async function comNavegador(tarefa) {
  const rtx = process.env.F57_PERFIL === "rtx";
  const browser = await chromium.launch({
    executablePath: fileURLToPath(new URL("./chromium.sh", import.meta.url)),
    headless: false,
    args: ["--ozone-platform=x11", "--window-size=1366,800", ...(rtx
      ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
      : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"])],
  });
  try {
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo");
    const { "2d_canvas": canvas, rasterization: raster } = gpu.featureStatus;
    const renderer = gpu.auxAttributes.glRenderer;
    if (rtx) {
      assert.equal(canvas, "enabled");
      assert.match(renderer, /NVIDIA.*RTX 4090/);
    } else {
      assert.match(canvas, /^(disabled|unavailable)_software$/);
      assert.match(raster, /^(disabled|unavailable)_software$/);
    }
    console.log(JSON.stringify({ perfil: process.env.F57_PERFIL, chromium: browser.version(), canvas, raster, renderer }));
    await tarefa(browser);
  } finally {
    await browser.close();
  }
}
