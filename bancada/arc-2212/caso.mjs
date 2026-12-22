// Extraído de bancada/arc-2112/pr33/medir-ganho.mjs: escolha do caso (idêntica) e a tomada
// curta original, agora guardando cada quadro. O roteiro novo é medir-1bloco.mjs.
export async function prepararCaso(page, caso, pistasExtras) {
  return await page.evaluate(({ caso, extras }) => {
    const { B, ed, __f136 } = window;
    const def = B.PISTAS_OFICIAIS[caso.pista] || extras[caso.pista];
    __f136.abrirDefinicao(def);
    document.getElementById("ed-ima").checked = true;
    document.querySelector("#ed-atalhos").hidden = true;

    // Escolhe o grupo de tamanho caso.blocos:
    // - em canhoes-198: blocos contíguos a partir do índice 2 (todos soltos)
    // - nas demais: blocos alternados (2, 4, ..., 2*tam) para preservar a pista original e abrir pontas reais
    const todos = ed.rascunho.blocos;
    const ids = [];
    if (caso.pista === "canhoes-198") {
      for (let i = 2; i < todos.length && ids.length < caso.blocos; i++) ids.push(todos[i].id);
    } else if (caso.pista === "cima1") {
      // Pista pequena (16 blocos): contíguos para manter < 16 pontas livres (caminho linear sem grade!)
      for (let i = 2; i < todos.length - 1 && ids.length < caso.blocos; i++) ids.push(todos[i].id);
    } else {
      for (let i = 2; i < todos.length - 1 && ids.length < caso.blocos; i += 2) ids.push(todos[i].id);
    }
    if (ids.length !== caso.blocos) throw new Error(`Não conseguiu selecionar ${caso.blocos} blocos em ${caso.pista}`);

    const setMov = new Set(ids);
    const ocup = new Set();
    for (const [a, b, i, j] of ed.analise.ligacoes || []) {
      if (!setMov.has(a) && !setMov.has(b)) { ocup.add(`${a}:s${i}`); ocup.add(`${b}:e${j}`); }
    }

    // Procura uma saída parada livre e NÃO tomada para usar como alvo no modo com-encaixe
    const parados = todos.filter((b) => !setMov.has(b.id));
    const conParados = new Map(parados.map((q) => [q.id, B.conexoesDoBloco(q)]));
    const ehTomada = (qid, p) => {
      for (const [oid, ko] of conParados) {
        if (oid === qid) continue;
        for (const o of [...ko.entradas, ...ko.saidas]) if (Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 42) return true;
      }
      return false;
    };

    const principal = todos.find((b) => b.id === ids[0]);
    const cPrincipal = B.conexoesDoBloco(principal);
    let minhaCon = cPrincipal.entrada, alvoCon = null;
    if (minhaCon) {
      for (const q of parados) {
        const kq = conParados.get(q.id);
        for (let i = 0; i < kq.saidas.length; i++) {
          if (!ocup.has(`${q.id}:s${i}`) && !ehTomada(q.id, kq.saidas[i].p)) { alvoCon = kq.saidas[i]; break; }
        }
        if (alvoCon) break;
      }
    }
    if (!alvoCon && cPrincipal.saida) {
      minhaCon = cPrincipal.saida;
      for (const q of parados) {
        const kq = conParados.get(q.id);
        for (let j = 0; j < kq.entradas.length; j++) {
          if (!ocup.has(`${q.id}:e${j}`) && !ehTomada(q.id, kq.entradas[j].p)) { alvoCon = kq.entradas[j]; break; }
        }
        if (alvoCon) break;
      }
    }
    if (!alvoCon) throw new Error(`Sem ponta alvo livre em ${caso.pista}`);

    // Acha um ponto garantidamente clicável dentro do bloco principal na posição original
    const infoPrin0 = ed.analise.pista.blocos.find((x) => x.id === principal.id);
    let pegaW0 = null;
    for (const f of infoPrin0.formas) {
      let sx = 0, sy = 0;
      for (const [x, y] of f) { sx += x; sy += y; }
      const cand = [sx / f.length, sy / f.length];
      if (__f136.blocoEm(cand[0], cand[1]) === principal.id) { pegaW0 = cand; break; }
      for (let k = 0; k < f.length; k++) {
        const p2 = [cand[0] * 0.3 + f[k][0] * 0.7, cand[1] * 0.3 + f[k][1] * 0.7];
        if (__f136.blocoEm(p2[0], p2[1]) === principal.id) { pegaW0 = p2; break; }
      }
      if (pegaW0) break;
    }
    if (!pegaW0) throw new Error(`Sem ponto clicável em ${caso.pista} bloco ${principal.id}`);

    const zoom = 0.45;
    const cx = ed.analise.pista.caixa;
    const saltoLivre = (cx.x2 - cx.x1) + 8000;
    const dxAlvo = caso.encaixe
      ? (alvoCon.p[0] + 18 - minhaCon.p[0])
      : saltoLivre;
    const dyAlvo = caso.encaixe
      ? (alvoCon.p[1] - 14 - minhaCon.p[1])
      : 0;
    const camAlvo = caso.encaixe
      ? [alvoCon.p[0], alvoCon.p[1]]
      : [pegaW0[0] + saltoLivre, pegaW0[1]];

    const origens = ids.map((id) => {
      const b = todos.find((x) => x.id === id);
      return { id, x: b.x, y: b.y, giro: b.params.giro || 0 };
    });

    window.__casoF136 = { ids, setMov, origens, dxAlvo, dyAlvo, encaixe: caso.encaixe, principalId: principal.id, pegaW0, camAlvo, zoom };
    return { nBlocosPista: todos.length, nMovendo: ids.length };
  }, { caso, extras: pistasExtras });
}

export async function tomadaCurta(page, repsIma, repsQuadro) {
  return await page.evaluate(({ repsIma, repsQuadro }) => {
    const { ed, __f136, __casoF136 } = window;
    const { ids, setMov, origens, dxAlvo, dyAlvo, encaixe, pegaW0, camAlvo, zoom } = __casoF136;
    const porId = new Map(ed.rascunho.blocos.map((b) => [b.id, b]));

    const restaurar = (dx = 0, dy = 0) => {
      for (let i = 0; i < origens.length; i++) {
        const o = origens[i], b = porId.get(o.id);
        b.x = o.x + dx; b.y = o.y + dy; b.params.giro = o.giro;
      }
    };

    // 1) Medição isolada de imaPara na posição pré-snap (exatamente como pointermove a invoca)
    ed.cam.zoom = zoom;
    ed.cam.x = camAlvo[0];
    ed.cam.y = camAlvo[1];
    restaurar(dxAlvo, dyAlvo);
    const check = ed.imaPara(setMov);
    if (Boolean(check) !== encaixe) {
      throw new Error(`Estado de encaixe inesperado em imaPara: esperava ${encaixe}, obteve ${Boolean(check)}`);
    }
    ed.imaPara(setMov);
    const t0Ima = performance.now();
    for (let k = 0; k < repsIma; k++) ed.imaPara(setMov);
    const msIma = (performance.now() - t0Ima) / repsIma;

    // 2) Medição de um quadro de arrasto completo no Chromium (pointermove + quadro)
    restaurar(0, 0);
    __f136.reanalisarRapido();
    __f136.marcar(ids);
    // Posiciona câmera sobre pegaW0 para iniciar pointerdown limpo na peça principal
    ed.cam.x = pegaW0[0];
    ed.cam.y = pegaW0[1] + 100;
    ed.cam.zoom = zoom;
    __f136.quadro(performance.now());

    const tela = document.getElementById("ed-tela");
    const rect = tela.getBoundingClientRect();
    const ev = (tipo, x, y, buttons = 1) =>
      new PointerEvent(tipo, { pointerId: 1, pointerType: "mouse", button: 0, buttons, shiftKey: true, clientX: x, clientY: y, bubbles: true });

    const [px0, py0] = __f136.paraTela(pegaW0[0], pegaW0[1]);
    tela.dispatchEvent(ev("pointerdown", rect.left + px0, rect.top + py0, 1));

    // Move câmera para a região alvo da medição e faz 1 quadro de aquecimento
    ed.cam.x = camAlvo[0];
    ed.cam.y = camAlvo[1];
    const [px1, py1] = __f136.paraTela(pegaW0[0] + dxAlvo, pegaW0[1] + dyAlvo);
    tela.dispatchEvent(ev("pointermove", rect.left + px1 - 1, rect.top + py1 - 1, 1));
    __f136.quadro(performance.now());

    const arr = __f136.estadoArraste();
    if (!arr || arr.tipo !== "mover" || !arr.moveu || Boolean(arr.encaixou) !== encaixe) {
      throw new Error(`Arrasto inválido no quadro: ${JSON.stringify({ tipo: arr?.tipo, moveu: arr?.moveu, encaixou: arr?.encaixou, esperado: encaixe })}`);
    }

    const quadros = [];
    for (let k = 0; k < repsQuadro; k++) quadros.push(__f136.umQuadro(tela, ev, rect.left + px1, rect.top + py1, k));
    const msQuadro = quadros.reduce((s, q) => s + q.total, 0) / repsQuadro;

    // Encerra o gesto fora da biblioteca para não apagar nada e restaura as origens
    tela.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, pointerType: "mouse", bubbles: true }));
    restaurar(0, 0);
    __f136.reanalisarRapido();
    return { msIma, msQuadro, quadros };
  }, { repsIma, repsQuadro });
}
