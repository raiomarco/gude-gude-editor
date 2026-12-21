// Varia somente o destino, a origem da leitura e o vínculo ao documento.
import { sombrasDoPiso } from "./sombras.js";
self.onmessage = async ({ data: { pista, visual, destino } }) => {
  self.destino = destino;
  const camada = sombrasDoPiso(pista, visual);
  const {canvas}=camada;
  const ctx=canvas.getContext("2d");
  const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)).toHex();
  const bitmap=canvas.transferToImageBitmap();
  self.postMessage({hash,bitmap},[bitmap]);
};
