import assert from "node:assert/strict";

export async function conferirRenderer(browser, rtx) {
  const ses = await browser.newBrowserCDPSession();
  try {
    const { gpu } = await ses.send("SystemInfo.getInfo");
    const renderer = gpu.auxAttributes.glRenderer;
    const canvas = gpu.featureStatus["2d_canvas"];
    const raster = gpu.featureStatus.rasterization;
    const esperado = rtx ? "enabled" : "disabled_software";
    assert.match(renderer, rtx ? /^ANGLE \(NVIDIA, Vulkan / : /^ANGLE \(Google, Vulkan .*SwiftShader/i);
    assert.equal(canvas, esperado);
    assert.equal(raster, esperado);
    return { renderer, canvas, raster };
  } finally {
    await ses.detach();
  }
}
