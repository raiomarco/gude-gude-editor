// No Worker as superfícies temporárias ficam no mesmo contexto do desenho.
export function criarCanvasAuxiliar() {
  return typeof document === "undefined" ? new OffscreenCanvas(300, 150) : document.createElement("canvas");
}
