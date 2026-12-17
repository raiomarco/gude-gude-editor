let rasterDeCobertura = new WeakMap();

export function esquecerRasterDeCobertura() { rasterDeCobertura = new WeakMap(); }

// Nesse raster, a composição intermediária já está resolvida em pixels.
// Outros backends podem alterar o RGBA ao copiar o fundo para outra superfície.
export function usaRasterDeCobertura(documento) {
  if (typeof documento?.createElement !== "function" || typeof OffscreenCanvas !== "function") return false;
  if (rasterDeCobertura.has(documento)) return rasterDeCobertura.get(documento);
  const tela = documento.createElement("canvas");
  tela.width = 340; tela.height = 32;
  const g = tela.getContext("2d");
  const copia = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  function alfa(retanguloRemoto) {
    g.reset();
    const p = new Path2D("M 2.125 4.125 L 5.25 24.5 L 25 24.5 L 25 4.125 Z");
    p.rect(290, 23, 5, 1.25);
    if (retanguloRemoto) p.rect(200, 8.25, 10, 1.25);
    g.clip(p);
    g.fillRect(0, 0, 30, 30);
    copia.globalCompositeOperation = "copy";
    copia.drawImage(tela, 2, 9, 1, 1, 0, 0, 1, 1);
    return copia.getImageData(0, 0, 1, 1).data[3];
  }
  // A variação de alfa com um contorno distante identifica o raster de software
  // verificado na bancada. Sem essa assinatura, usa o desenho direto.
  const conhecido = !!(g?.reset && copia && alfa(false) === 12 && alfa(true) === 16);
  rasterDeCobertura.set(documento, conhecido);
  return conhecido;
}
