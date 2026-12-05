import assert from "node:assert/strict";

function uniao(intervalos) {
  let fim = -Infinity, soma = 0;
  for (const [a, b] of intervalos.sort((x, y) => x[0] - y[0])) {
    soma += Math.max(0, b - Math.max(a, fim));
    fim = Math.max(fim, b);
  }
  return soma / 1000;
}

const familias = {
  rasterWorker: /^(RasterTask|RasterizerTaskImpl::RunOnWorkerThread)$/,
  rasterGPU: /^RasterDecoderImpl::DoRasterCHROMIUM$/,
  gpuComandos: /^(GPUTask|CommandBufferStub::OnAsyncFlush|CommandBufferService::Flush|VulkanQueueSubmitHook|SkiaOutputSurfaceImplOnGpu::(FinishPaintCurrentFrame|SwapBuffers))$/,
  compositor: /^(Display::DrawAndSwap|SkiaRenderer::DrawFrame|SkiaRenderer::SwapBuffers)$/,
  dom: /^(UpdateLayoutTree|Layout|PrePaint|Paint)$/,
};

export function resumirTrace(eventos) {
  const marcas = eventos.filter(e => e.name === "a7-quadro").sort((a, b) => a.ts - b.ts);
  const marcasDeDesenho = eventos.filter(e => e.name === "a7-desenho").sort((a, b) => a.ts - b.ts);
  const marcasDeFim = eventos.filter(e => e.name === "a7-fim").sort((a, b) => a.ts - b.ts);
  const final = eventos.find(e => e.name === "a7-posterior");
  assert(marcas.length && marcasDeDesenho.length === marcas.length && marcasDeFim.length === marcas.length && final,
    "Faltam marcas de quadro no trace");
  const software = eventos.filter(e => e.name === "SoftwareRenderer::DoDrawQuad").length;
  const leitura = eventos.filter(e => /^(GLES2::ReadPixels|.*ReadbackImagePixels.*)$/.test(e.name)).length;
  const swap = eventos.filter(e => e.name === "SkiaRenderer::SwapBuffers").length;
  const comandosRaster = eventos.filter(e => e.name === "RasterDecoderImpl::DoRasterCHROMIUM").length;
  assert(!software && swap && comandosRaster,
    `Saída acelerada sem confirmação: software=${software}, swap=${swap}, raster=${comandosRaster}`);
  const principais = eventos.filter(e => e.ph === "X" && e.dur > 0 && (
    e.pid === marcas[0].pid && e.tid === marcas[0].tid || !familias.dom.test(e.name)
  ));
  const porFamilia = Object.fromEntries(Object.entries(familias).map(([nome, re]) =>
    [nome, principais.filter(e => re.test(e.name))]));
  const entre = (lista, inicio, fim) => uniao(lista.filter(e => e.ts < fim && e.ts + e.dur > inicio)
    .map(e => [Math.max(e.ts, inicio), Math.min(e.ts + e.dur, fim)]));
  const quadros = marcas.map((marca, i) => {
    const fim = (marcas[i + 1] || final).ts;
    const porJanela = Object.fromEntries(Object.entries(porFamilia).map(([nome, lista]) =>
      [nome, entre(lista, marca.ts, fim)]));
    const desenho = marcasDeDesenho[i], terminou = marcasDeFim[i];
    return { ...porJanela, desenhoCPU: (terminou.tts - desenho.tts) / 1000,
      desenhoParede: (terminou.ts - desenho.ts) / 1000,
      rasterGPUDurante: entre(porFamilia.rasterGPU, desenho.ts, terminou.ts),
      gpuComandosDurante: entre(porFamilia.gpuComandos, desenho.ts, terminou.ts),
      rasterGPUDepois: entre(porFamilia.rasterGPU, terminou.ts, fim),
      gpuComandosDepois: entre(porFamilia.gpuComandos, terminou.ts, fim) };
  });
  return { software, leitura, swap, comandosRaster, quadros,
    eventosPorFamilia: Object.fromEntries(Object.entries(porFamilia).map(([nome, lista]) => [nome, lista.length])) };
}
