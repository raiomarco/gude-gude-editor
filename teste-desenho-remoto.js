import { VISUAL_PADRAO, atlasDasBolinhas, criarDesenho, desenharQuadro, liberarDesenho } from "./desenho.js";
import { adesivosDeCor, brilhoDeSub, luzDaBolinha } from "./bolinhas.js";
import { pintarBaseSimples } from "./teste-desenho.js";

function turboNaTela(turbos, { cam, width, height, dpr }) {
  const escala = cam.zoom * dpr;
  const metadeW = width / (2 * escala), metadeH = height / (2 * escala);
  return turbos.some(({ origem: [x, y], comprimento, largura }) => {
    // A margem também cobre as setas, que podem avançar para fora da placa.
    const raio = comprimento + Math.max(largura / 2, 12) + 2 / escala;
    return Math.abs(x - cam.x) <= metadeW + raio && Math.abs(y - cam.y) <= metadeH + raio;
  });
}

function recorteNoFimDo3D(pista, { cam, width, height, dpr }) {
  if (pista.portais?.length) return true;
  const escala = cam.zoom * dpr;
  const metadeW = width / (2 * escala), metadeH = height / (2 * escala);
  return pista.canhoes?.some(c => Math.abs(c.de[0] - cam.x) <= metadeW + 500 &&
    Math.abs(c.de[1] - cam.y) <= metadeH + 500);
}

export function abrirDesenhoRemoto(telaDeEntrada, pista, aoFalhar) {
  const tela = document.createElement("canvas");
  tela.className = "teste-tela-remota";
  tela.hidden = true;
  const offscreen = tela.transferControlToOffscreen();
  const worker = new Worker(new URL("./teste-desenho-worker.js", import.meta.url), { type: "module" });
  let rodando = true, pronto = false, rodada, pendente = null;
  let telaDaBase, filaDaBase, desenhoDaBase, atlasEnviado, spritesEnviados;

  function fechar() {
    rodando = false;
    worker.terminate();
    tela.remove();
    telaDeEntrada.style.opacity = "";
    if (telaDaBase) telaDaBase.width = telaDaBase.height = 0;
    if (desenhoDaBase) liberarDesenho(desenhoDaBase);
    filaDaBase = null;
    pendente?.(false);
    pendente = null;
  }
  function falhou(mensagem) {
    if (!rodando) return;
    fechar();
    aoFalhar(mensagem);
  }
  function enviar(m, transferiveis) {
    try { worker.postMessage(m, transferiveis); }
    catch (erro) { falhou(erro.message); }
  }
  function enviarDepoisDaBase(m, transferiveis) {
    if (filaDaBase) filaDaBase.push([m, transferiveis]);
    else enviar(m, transferiveis);
  }
  async function enviarComBase(m, sim) {
    // O recorte antialias do piso é o do Canvas 2D HTML. O prefixo é opaco,
    // então copiá-lo a 1:1 preserva os pixels que recebem as bolinhas.
    const fila = filaDaBase = [];
    const bitmaps = [];
    async function copiar(tela) {
      const bitmap = await createImageBitmap(tela);
      bitmaps.push(bitmap);
      return bitmap;
    }
    try {
      telaDaBase ??= document.createElement("canvas");
      if (telaDaBase.width !== m.width) telaDaBase.width = m.width;
      if (telaDaBase.height !== m.height) telaDaBase.height = m.height;
      const ctx = telaDaBase.getContext("2d");
      let pincel, sprites, atlas, completa = false;
      if (m.modo === "3d") {
        desenhoDaBase ??= criarDesenho(pista, { ...VISUAL_PADRAO, tema: pista.tema });
        desenhoDaBase.queda = m.queda;
        // A porta do canhão e o portal cortam desenho depois das bolinhas.
        completa = recorteNoFimDo3D(pista, m);
        desenharQuadro(desenhoDaBase, ctx, m.cam, m.width, m.height, m.dpr, sim, m.fracao, m.agora, null, { soBase: !completa });
        const { lineWidth, lineCap, lineJoin, miterLimit } = ctx;
        pincel = { lineWidth, lineCap, lineJoin, miterLimit };
        const atual = atlasDasBolinhas(desenhoDaBase, m.dpr * m.cam.zoom);
        if (atual && atual !== atlasEnviado) atlas = { ...atual, canvas: await copiar(atual.canvas) };
        if (!atual) atlas = null;
        atlasEnviado = atual;
        if (!spritesEnviados) {
          const cores = {};
          for (const [id, tela] of Object.entries(adesivosDeCor)) cores[id] = await copiar(tela);
          sprites = { cores, luz: await copiar(luzDaBolinha), brilho: await copiar(brilhoDeSub),
            sombra: await copiar(desenhoDaBase.sombraDeContato.canvas) };
          spritesEnviados = true;
        }
      } else pintarBaseSimples(ctx, pista, m.dpr, m.agora, m.cam);
      const base = await copiar(telaDaBase);
      if (!rodando) return;
      worker.postMessage({ ...m, base, pincel, atlas, sprites, completa }, bitmaps);
      bitmaps.length = 0;
      filaDaBase = null;
      for (const [mensagem, buffers] of fila) enviar(mensagem, buffers);
    } catch (erro) { falhou(erro.message); }
    finally { for (const bitmap of bitmaps) bitmap.close(); }
  }
  worker.addEventListener("error", e => { e.preventDefault(); falhou(e.message); });
  worker.addEventListener("messageerror", () => falhou("O quadro do Testar não abriu."));
  worker.addEventListener("message", ({ data: m }) => {
    if (m.tipo === "erro") { falhou(m.mensagem); return; }
    if (m.tipo === "pronto") { pronto = true; return; }
    if (m.tipo === "quadro") {
      const concluir = pendente;
      pendente = null;
      const atual = m.rodada === rodada;
      if (atual && tela.hidden) {
        tela.hidden = false;
        telaDeEntrada.style.opacity = "0";
      }
      concluir?.(atual && m);
    }
  });
  telaDeEntrada.after(tela);
  enviar({ tipo: "abrir", tela: offscreen, pista }, [offscreen]);
  if (!rodando) return null;

  return {
    tela,
    fechar,
    recomecar(novaRodada) {
      if (!rodando) return;
      rodada = novaRodada;
      enviarDepoisDaBase({ tipo: "recomecar", rodada });
    },
    retrato(retrato) {
      if (rodando) enviarDepoisDaBase({ tipo: "retrato", rodada, retrato }, [retrato.numeros.buffer]);
    },
    desenhar(quadro, sim) {
      if (!rodando || !pronto) return false;
      if (pendente) return true;
      const pintou = new Promise(ok => { pendente = ok; });
      const mensagem = { tipo: "pintar", rodada, ...quadro };
      if (quadro.modo === "3d" || turboNaTela(pista.turbos, quadro)) enviarComBase(mensagem, sim);
      else enviar(mensagem);
      return pintou;
    },
  };
}
