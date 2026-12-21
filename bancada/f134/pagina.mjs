export function relogioFixo() {
  Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
}

export async function hashDoCanvas(canvas) {
  const copia = new OffscreenCanvas(canvas.width, canvas.height);
  const g = copia.getContext("2d", { willReadFrequently: true });
  g.drawImage(canvas, 0, 0);
  const { data } = g.getImageData(0, 0, copia.width, copia.height);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function capturarEditor({ pista, aquecimento }) {
  const { abrirDefinicao, quadro, abrirTemas, fecharTemas } = window.f134;
  abrirDefinicao(pista);
  for (let i = 0; i < 3; i++) quadro(1000 + i * 16);
  const tela = document.getElementById("ed-tela");
  const abertura = await hashDoCanvas(tela);
  const caixa = document.getElementById("ed-temas");
  if (aquecimento) {
    abrirTemas();
    fecharTemas();
  }
  delete caixa.dataset.pronta;
  for (const b of [...caixa.querySelectorAll("button")]) b.remove();
  caixa.hidden = true;
  abrirTemas();
  const miniaturas = [];
  for (const botao of caixa.querySelectorAll("button:not([hidden])")) {
    const previa = botao.querySelector("canvas");
    if (!previa?.width) continue;
    miniaturas.push({ tema: botao.dataset.tema, hash: await hashDoCanvas(previa) });
  }
  fecharTemas();
  if (miniaturas.length !== 8) throw new Error(`Esperava 8 miniaturas, veio ${miniaturas.length}`);
  return { abertura, miniaturas };
}

export function medirTemasFrio() {
  const caixa = document.getElementById("ed-temas");
  caixa.hidden = true;
  delete caixa.dataset.pronta;
  for (const b of [...caixa.querySelectorAll("button")]) b.remove();
  const inicio = performance.now();
  window.f134.abrirTemas();
  return performance.now() - inicio;
}