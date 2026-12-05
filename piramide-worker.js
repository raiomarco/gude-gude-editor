// O mesmo pintor da plataforma, com telas fora do DOM.
globalThis.document = { createElement: () => new OffscreenCanvas(300, 150) };
const pintor = import("./desenho.js");

self.onmessage = async ({ data: { pista, visual, dpr } }) => {
  try {
    const inicio = performance.now();
    const { criarDesenho, montarPiramide } = await pintor;
    const desenho = criarDesenho(pista, visual, { somentePlataforma: true });
    const piramide = montarPiramide(desenho, dpr);
    self.postMessage({ ...piramide, workerMs: performance.now() - inicio }, piramide.niveis.map(n => n.imagem));
  } catch (erro) {
    self.postMessage({ erro: String(erro) });
  }
};
