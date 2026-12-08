export async function gestosEditor({ pixel, acao, custo, amostras }) {
  const $ = id => document.getElementById(id);
  const tela = $("ed-tela"), ed = window.editorDeCima, g = window.f82Editor;
  const pausa = pixel ? dt => window.f69Quadro(dt) : () => new Promise(requestAnimationFrame);
  const quadros = [];
  const copia = pixel && new OffscreenCanvas(tela.width, tela.height);
  const ctx = copia && copia.getContext("2d", { willReadFrequently: true });
  const capturar = async (fase, dt = 17) => {
    const agora = await pausa(dt);
    if (pixel) {
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(tela, 0, 0);
      const bytes = ctx.getImageData(0, 0, copia.width, copia.height).data;
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
      quadros.push({ fase, hash, w: copia.width, h: copia.height, passos: null });
    } else {
      quadros.push(agora);
    }
  };
  window.r5Custo = custo;
  if (pixel) {
    await capturar("editor-abrir");
    await capturar("editor-abrir", 160);
  }
  const r = tela.getBoundingClientRect();
  const a = g.areaLivre();
  const [sx, sy] = g.centroDaArea();
  const centro = [r.left + sx, r.top + sy];
  const ponto = (x, y) => {
    const [u, v] = g.paraTela(x, y);
    return [r.left + u, r.top + v];
  };
  const seta = (tipo, [clientX, clientY], extra = {}) => tela.dispatchEvent(new PointerEvent(tipo, {
    bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX, clientY,
    button: 0, buttons: tipo === "pointerup" ? 0 : 1, ...extra,
  }));
  const rodinha = (deltaY, [clientX, clientY]) => tela.dispatchEvent(new WheelEvent("wheel", {
    bubbles: true, cancelable: true, clientX, clientY, deltaY,
  }));
  tela.setPointerCapture = () => {};
  const verificar = (ok, explicacao) => { if (!ok) throw Error(explicacao); };
  if (pixel || acao === "arrasto" || acao === "grupo") {
    const b = ed.analise.pista.blocos[103];
    if (!pixel) {
      // Mesma pose, mais próxima, do perfil F79 para o arrasto de 200 blocos.
      Object.assign(ed.cam, { x: b.caixa.x1, y: b.caixa.y1, zoom: 0.19 });
    } else {
      Object.assign(ed.cam, { x: b.caixa.x1, y: b.caixa.y1, zoom: Math.min(0.12, (a.x2 - a.x1) / 4700) });
    }
    await pausa(17);
    const candidatas = ed.analise.pista.blocos.filter(bl => bl.tipo === "reta").map(bl => ({
      bl, x: (bl.caixa.x1 + bl.caixa.x2) / 2, y: (bl.caixa.y1 + bl.caixa.y2) / 2,
    })).filter(({ bl, x, y }) => {
      const [u, v] = g.paraTela(x, y);
      const m = pixel ? 28 : 45;
      return u > a.x1 + m && u < a.x2 - m && v > a.y1 + m && v < a.y2 - m && g.blocoEm(x, y) === bl.id;
    });
    verificar(candidatas.length, "Sem reta visível para arrastar");
    const arrastar = async grupo => {
      const selecao = candidatas.slice(0, grupo ? 2 : 1);
      if (grupo) {
        verificar(selecao.length === 2, "Sem duas retas visíveis para o grupo");
        for (const { x, y } of selecao) {
          seta("pointerdown", ponto(x, y), { ctrlKey: true });
          seta("pointerup", ponto(x, y), { ctrlKey: true });
        }
      }
      const alvo = selecao[0], fase = grupo ? "editor-grupo" : "editor-arrasto";
      const [x, y] = ponto(alvo.x, alvo.y);
      const posicao = bl => {
        const b = ed.rascunho.blocos.find(b => b.id === bl.id);
        return [b.x, b.y].join(",");
      };
      const inicios = selecao.map(({ bl }) => posicao(bl));
      seta("pointerdown", [x, y], { shiftKey: true });
      verificar(g.arraste()?.tipo === "mover" && g.arraste().ids.length === selecao.length, "Seleção arrastada incorreta");
      if (!pixel) await pausa();
      const n = pixel ? 12 : amostras;
      for (let k = 1; k <= n; k++) {
        const dx = ((k % 6) - 2.5) * 14, dy = (Math.floor(k / 6) % 5 - 2) * 12;
        seta("pointermove", [x + dx, y + dy], { shiftKey: true });
        await capturar(fase);
      }
      verificar(selecao.every(({ bl }, i) => posicao(bl) !== inicios[i]), "As peças não mudaram de posição");
      seta("pointerup", [x + 20, y + 20], { shiftKey: true });
      if (pixel) {
        await capturar(fase + "-soltou");
        await capturar(fase + "-soltou", 160);
        $("ed-desfazer-toque").click();
        verificar(selecao.every(({ bl }, i) => posicao(bl) === inicios[i]), "Desfazer não repôs as posições");
        await capturar("editor-desfazer");
        await capturar("editor-desfazer", 160);
      }
    };
    if (pixel || acao === "arrasto") await arrastar(false);
    if (pixel || acao === "grupo") {
      // Desmarca antes de construir a seleção múltipla pelas teclas do editor.
      g.limparSelecao();
      await arrastar(true);
    }
  }
  if (pixel || acao === "zoom") {
    const zoom = ed.cam.zoom;
    const n = pixel ? 24 : amostras;
    for (let k = 0; k < n; k++) {
      rodinha(k % 24 < 12 ? -120 : 120, centro);
      await capturar("editor-zoom");
      if (pixel && k === 5) verificar(ed.cam.zoom > zoom, "A rodinha não aproximou a câmera");
    }
    if (pixel) await capturar("editor-zoom", 160);
  }
  if (pixel) {
    const x = ed.cam.x, y = ed.cam.y;
    seta("pointerdown", centro, { button: 2, buttons: 2 });
    for (let k = 1; k <= 8; k++) {
      seta("pointermove", [centro[0] + k * 8, centro[1] - k * 6], { buttons: 2 });
      await capturar("editor-deslocamento");
    }
    seta("pointerup", [centro[0] + 64, centro[1] - 48], { button: 2 });
    verificar(ed.cam.x !== x && ed.cam.y !== y, "O botão direito não deslocou a câmera");
    await capturar("editor-deslocamento");
    return quadros;
  }
  const intervalos = quadros.slice(1).map((t, i) => t - quadros[i]);
  const ms = quadros.at(-1) - quadros[0];
  return { n: quadros.length, ms, fps: intervalos.length * 1000 / ms,
    p95: [...intervalos].sort((a, b) => a - b)[Math.ceil(intervalos.length * 0.95) - 1], intervalos };
}
