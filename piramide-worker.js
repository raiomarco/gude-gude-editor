// Adaptador do spike para reaproveitar o pintor no Worker sem depender do DOM.
globalThis.document = { createElement: () => new OffscreenCanvas(300, 150) };

self.onmessage = async ({ data: { pista, visual, dpr } }) => {
  try {
    const inicio = performance.now();
    const { montarPiramide } = await import("./desenho.js");
    const piramide = montarPiramide(pista, visual, dpr);
    self.postMessage({ ...piramide, workerMs: performance.now() - inicio }, piramide.niveis.map(n => n.imagem));
  } catch (erro) {
    self.postMessage({ erro: String(erro) });
  }
};
