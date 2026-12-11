import { chromium } from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
import { conferirRenderer } from "./renderer.mjs";
const browser = await chromium.launch({ executablePath: "/tmp/gude-f93-provas/chromium.sh", headless: false,
  args: ["--ozone-platform=x11", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--enable-accelerated-2d-canvas"] });
try {
  const page = await browser.newPage();
  const pixel = await page.evaluate(() => {
    const c = document.createElement("canvas").getContext("2d");
    c.fillStyle = "#a50";
    c.fillRect(0, 0, 10, 10);
    return [...c.getImageData(0, 0, 1, 1).data];
  });
  console.log(JSON.stringify({ ...await conferirRenderer(browser, true), pixel }));
} finally {
  await browser.close();
}
