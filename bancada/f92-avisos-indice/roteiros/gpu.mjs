import assert from "node:assert/strict";
export async function conferirPerfilHeadless(cdp) {
  const {gpu} = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert.equal(renderer, "Disabled");
  const {"2d_canvas":canvas, rasterization:raster, gpu_compositing:composicao} = gpu.featureStatus;
  assert.equal(canvas, "disabled_software");
  assert.equal(raster, "disabled_software");
  assert.equal(composicao, "disabled_software");
  return {renderer, canvas, raster, composicao};
}
