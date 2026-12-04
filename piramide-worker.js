// Adaptador do spike para reaproveitar o pintor no Worker sem depender do DOM.
globalThis.document = { createElement: () => new OffscreenCanvas(300, 150) };

const pintor = import("./desenho.js");
let desenho, dpr;

self.onmessage = async ({ data }) => {
  try {
    const inicio = performance.now();
    const { criarDesenho, montarPiramide, rasterizarLadrilho } = await pintor;
    if (data.tipo === "montar") {
      dpr = data.dpr;
      desenho = criarDesenho(data.pista, data.visual, { somentePlataforma: true });
      const piramide = montarPiramide(desenho, dpr);
      self.postMessage({ ...piramide, workerMs: performance.now() - inicio }, piramide.niveis.map(n => n.imagem));
    } else if (data.tipo === "ladrilho") {
      const { chave, k, i, j } = data;
      const ladrilho = rasterizarLadrilho(desenho, dpr, k, i, j);
      self.postMessage({ chave, ladrilho, ms: performance.now() - inicio }, [ladrilho.canvas]);
    }
  } catch (erro) {
    self.postMessage({ erro: String(erro) });
  }
};
