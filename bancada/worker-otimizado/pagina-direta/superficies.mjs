export function instalarRelogio() {
  HTMLCanvasElement.prototype.setPointerCapture = () => {};
  Math.random = () => 0.5;
  let tempo = 100;
  let ultimo = 0;
  let fila = new Map();
  performance.now = () => tempo;
  window.requestAnimationFrame = f => { fila.set(++ultimo, f); return ultimo; };
  window.cancelAnimationFrame = id => fila.delete(id);
  window.f42Passo = () => {
    tempo += 1000 / 60;
    const atual = fila;
    fila = new Map();
    for (const callback of atual.values()) callback(tempo);
  };
}

export function copiarPixels(canvas) {
  const copia = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d', { willReadFrequently: true });
  copia.globalCompositeOperation = 'copy';
  copia.drawImage(canvas, 0, 0);
  return copia.getImageData(0, 0, canvas.width, canvas.height).data;
}
