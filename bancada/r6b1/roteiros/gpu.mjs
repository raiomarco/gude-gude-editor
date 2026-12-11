import assert from "node:assert/strict";
import { homedir } from "node:os";
import { join } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const browser = await chromium.launch({
  executablePath: process.env.R5_LAUNCHER,
  headless: false,
  args: ["--ozone-platform=x11", "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan",
    "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"],
});
try {
  const page = await browser.newPage();
  const pixel = await page.evaluate(() => {
    const canvas = document.body.appendChild(document.createElement("canvas"));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "red";
    ctx.fillRect(0, 0, 10, 10);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  });
  assert.deepEqual(pixel, [255, 0, 0, 255]);
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  const canvas = gpu.featureStatus["2d_canvas"];
  const raster = gpu.featureStatus.rasterization;
  console.log(JSON.stringify({ chromium: browser.version(), renderer, canvas, raster, pixel }));
  assert.match(renderer, /ANGLE \(NVIDIA, Vulkan/);
  assert.equal(canvas, "enabled");
  assert.equal(raster, "enabled");
} finally {
  await browser.close();
}
