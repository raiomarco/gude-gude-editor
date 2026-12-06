import { criarTextura, fonte, nomeDaFonte, pintar } from "./primitivas.js";

const criar = (w, h) => new OffscreenCanvas(w, h);
let recursos;
self.onmessage = async ({ data }) => {
  try {
    if (data.imagem) {
      self.fonts.add(await new FontFace(nomeDaFonte, fonte).load());
      recursos = { criar, textura: criarTextura(criar), imagem: data.imagem, bitmap: data.imagem, dpr: data.dpr };
      self.postMessage({ pronta: true });
      return;
    }
    const ctx = pintar(data.tela, data.nome, recursos);
    // A página captura a apresentação antes de pedir a leitura do canvas.
    self.onmessage = () => {
      const { data: rgba } = ctx.getImageData(0, 0, data.tela.width, data.tela.height);
      self.postMessage({ rgba }, [rgba.buffer]);
      self.onmessage = receber;
    };
    self.postMessage({ pintada: true });
  } catch (erro) {
    self.postMessage({ erro: erro.stack });
  }
};
const receber = self.onmessage;
