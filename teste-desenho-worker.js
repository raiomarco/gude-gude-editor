import { VISUAL_PADRAO, criarDesenho, desenharQuadro } from "./desenho.js";
import { SIM_VAZIO, desenharSimples, pintarBandeirasDoTeste } from "./teste-desenho.js";
import { aplicarRetrato, criarRetratoDoTeste } from "./teste-no-worker.js";
import { usarSpritesDoTeste } from "./bolinhas.js";

let pista, ctx, sim, desenho, rodada, atlas;

function pintar(m) {
  const { canvas } = ctx;
  if (canvas.width !== m.width) canvas.width = m.width;
  if (canvas.height !== m.height) canvas.height = m.height;
  const retrato = sim || SIM_VAZIO;
  if (m.modo === "3d") {
    desenho ??= criarDesenho(pista, { ...VISUAL_PADRAO, tema: pista.tema });
    if (m.sprites) {
      usarSpritesDoTeste(m.sprites);
      desenho.sombraDeContato.canvas = m.sprites.sombra;
    }
    if (m.atlas !== undefined) {
      atlas?.canvas.close();
      atlas = m.atlas;
    }
    if (m.completa) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(m.base, 0, 0);
    } else {
      desenharQuadro(desenho, ctx, m.cam, m.width, m.height, m.dpr, retrato, m.fracao, m.agora, null, { base: m.base, pincel: m.pincel, atlas });
    }
  } else {
    desenharSimples(ctx, pista, retrato, m.fracao, m.dpr, m.agora, m.cam, m.base);
  }
  pintarBandeirasDoTeste(ctx, m.bandeiras, m.cam, m.dpr, m.largura, m.altura);
}

self.onmessage = async ({ data: m }) => {
  try {
    if (m.tipo === "abrir") {
      ctx = m.tela.getContext("2d");
      if (!ctx) throw Error("Canvas 2D indisponível no Worker");
      pista = m.pista;
      const url = new URL("./icones/fonts/tabler-icons.woff2", import.meta.url);
      self.fonts.add(await new FontFace("tabler-icons", `url("${url}")`).load());
      self.postMessage({ tipo: "pronto" });
    } else if (m.tipo === "recomecar") {
      rodada = m.rodada;
      sim = null;
    } else if (m.rodada === rodada && m.tipo === "retrato") {
      if (m.retrato.acao === "pronto") sim = criarRetratoDoTeste(pista);
      aplicarRetrato(sim, m.retrato);
    } else if (m.rodada === rodada && m.tipo === "pintar") {
      try { pintar(m); } finally { m.base?.close(); }
      self.postMessage({ tipo: "quadro", rodada, passo: sim?.passos ?? 0 });
    }
  } catch (erro) {
    self.postMessage({ tipo: "erro", mensagem: erro.message });
  }
};
