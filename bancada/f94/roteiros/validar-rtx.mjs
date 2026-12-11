import {chromium} from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
import {conferirRenderer} from "./renderer.mjs";
const browser = await chromium.launch({
  executablePath: "/tmp/gude-f94-provas/chromium-scope.sh", headless: false,
  args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
});
try {
  console.log(JSON.stringify(await conferirRenderer(browser, true)));
  const page = await browser.newPage();
  console.log(await page.evaluate(() => {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#aa5500";
    ctx.rect(0, 0, 10, 10);
    ctx.fill();
    return [...ctx.getImageData(4, 4, 1, 1).data];
  }));
} finally {
  await browser.close();
}
