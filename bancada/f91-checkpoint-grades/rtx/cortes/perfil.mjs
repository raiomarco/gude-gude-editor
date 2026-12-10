import assert from "node:assert/strict";

export const flagsRTX = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan",
  "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"];

export const flagsSwiftShader = ["--enable-gpu", "--use-gl=angle", "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];

export async function conferirPerfil(cdp, perfil) {
  const {gpu} = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  const {"2d_canvas":canvas, rasterization:raster, gpu_compositing:composicao} = gpu.featureStatus;
  if (perfil === "a") {
    assert.match(renderer, /ANGLE \(NVIDIA, Vulkan /);
    for (const estado of [canvas, raster, composicao]) assert.equal(estado, "enabled");
  } else {
    assert.match(renderer, /SwiftShader/i);
    for (const estado of [canvas, raster]) assert.match(estado, /software/);
  }
  return {renderer, canvas, raster, composicao};
}
