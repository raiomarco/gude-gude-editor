import {homedir} from "node:os";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const {chromium}=await import(homedir()+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
export async function janela(fn) {
  const t=process.argv[2];
  const browser=await chromium.launch({executablePath:process.env.R5_LAUNCHER,headless:false,
    args:["--ozone-platform=x11","--enable-gpu","--use-gl=angle","--use-angle=vulkan",
      "--enable-features=Vulkan,VulkanFromANGLE","--disable-vulkan-surface"]});
  try {
    const page=await browser.newPage();
    const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
    const renderer=gpu.auxAttributes.glRenderer;
    console.log(JSON.stringify({renderer,canvas:gpu.featureStatus["2d_canvas"],chromium:browser.version()}));
    assert.match(renderer,/ANGLE \(NVIDIA, Vulkan/);
    assert.equal(gpu.featureStatus["2d_canvas"],"enabled");
    await page.context().route("**/*",async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==="/") return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
      if(!/^\/(base|pr|codificar|lados)\/[a-zA-Z0-9.-]+\.js$/.test(url.pathname)) return route.abort();
      let body=await readFile(t+url.pathname,"utf8");
      if(url.pathname.endsWith("/codigo.js")) body+="\nexport {cascasDosBlocos,paresQueSeEncostam};";
      if(url.pathname.endsWith("/blocos.js")) body=body.replace("  pista.ladoDasParedes = lados ?", "  if(window.guardar) window.guardar(ladosDasParedes,pista.paredes,pista.blocoDaParede,chaoDosBlocos);\n  pista.ladoDasParedes = lados ?");
      return route.fulfill({contentType:"text/javascript",body});
    });
    await page.goto("http://127.0.0.1/");
    await fn(page,t);
  } finally {await browser.close();}
}
