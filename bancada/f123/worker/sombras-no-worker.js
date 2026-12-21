import { sombrasDoPiso } from "./sombras.js";

self.onmessage = ({ data: { pista, visual } }) => {
  const camada = sombrasDoPiso(pista, visual);
  camada.canvas = camada.canvas.transferToImageBitmap();
  self.postMessage(camada, [camada.canvas]);
};
