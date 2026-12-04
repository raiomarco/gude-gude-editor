// Adaptador do spike para reaproveitar o pintor no Worker sem depender do DOM.
globalThis.document = { createElement: () => new OffscreenCanvas(300, 150) };

const pintor = import("./desenho.js");
let desenho, dpr;

self.onmessage = async ({ data }) => {
  try {
    const inicio = performance.now();
    const { criarDesenho, montarPiramide, rasterizarRampa } = await pintor;
    if (data.tipo === "montar") {
      dpr = data.dpr;
      desenho = criarDesenho(data.pista, data.visual, { somentePlataforma: true });
      const piramide = montarPiramide(desenho, dpr);
      self.postMessage({ ...piramide, workerMs: performance.now() - inicio }, piramide.niveis.map(n => n.imagem));
      if (data.sombra) {
        const sombra = desenho.prepararSombraDaPlataforma();
        sombra.canvas = sombra.canvas.transferToImageBitmap();
        self.postMessage({ sombra }, [sombra.canvas]);
      }
    } else if (data.tipo === "rampa") {
      const { chave, k, i, j } = data;
      const rampa = rasterizarRampa(desenho, k, i, j);
      self.postMessage({ chave, rampa, ms: performance.now() - inicio }, rampa ? [rampa] : []);
    }
  } catch (erro) {
    self.postMessage({ erro: String(erro) });
  }
};
