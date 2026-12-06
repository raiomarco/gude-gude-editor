export function preparar(n, B, mistura = false) {
  const largura = n === 500 ? 25 : 20;
  const passo = n === 500 ? 1150 : 1400;
  const pos = i => [(i % largura - largura / 2) * passo, Math.floor(i / largura) * passo];
  const tipos = ['curva', 'turbo', 'roleta', 'bumper', 'caixa', 'funil3d', 'canhao', 'bifurcacao', 'portal', 'portal_saida'];
  const blocos = Array.from({ length: n }, (_, i) => {
    const tipo = i === 0 ? 'comeco' : i === n - 1 ? 'final' :
      mistura && i % 3 === 0 && i > 25 ? tipos[Math.floor(i / 3) % tipos.length] : 'reta';
    const b = B.blocoNovo(B.BLOCOS[tipo] ? tipo : 'reta', i + 1, ...pos(i), mistura ? (i % 8) * 45 : 0);
    if (i === 0) b.y -= 2500;
    if (!mistura && i > 1 && i < n - 2 && i % 5 < 3 && i % largura > 1) {
      const anterior = B.blocoNovo('reta', i, ...pos(i - 1), 0);
      B.encaixar(b, 'entrada', 0, B.conexoesDoBloco(anterior).saida);
    }
    return b;
  });
  return { nome: 'Pista da bancada', autor: 'Bancada', tema: 'classico', blocos };
}

export async function executar({ n, gesto, prova, mistura, perto, voltas, setas, cadencia, perfil, fita, nativo, fisica, caso }) {
  const $ = id => document.getElementById(id);
  const editor = window.editorDeCima;
  const maratona = gesto.startsWith('maratona');
  const tela = $(maratona ? 'teste-tela' : 'ed-tela');
  const ed = window.f42Ed;
  const B = await import('./blocos.js');
  const C = await import('./codigo.js');
  const quadros = [], tempos = [], estados = [], erros = [];
  let pendente, gestoAtivo = false, ponto, posicoesAntes;
  function exigir(teste, mensagem) { if (!teste) throw Error(mensagem); }

  const etapas = [];
  if (perfil) {
    let atual, inicio, total;
    window.f49Marca = (nome, lados) => {
      const t = performance.now();
      if (nome === 'validação') {
        atual = gestoAtivo && !lados ? {} : null;
        total = t;
      } else if (atual && inicio) {
        atual[inicio.nome] = (atual[inicio.nome] || 0) + t - inicio.t;
        if (nome === 'fim da análise rápida') {
          atual.total = t - total;
          etapas.push(atual);
          atual = null;
        }
      }
      inicio = { nome, t };
    };
  }
  const real = window.f42RelogioReal || performance.now.bind(performance);
  const passo = prova || fita ? async () => window.f42Passo() : () => new Promise(resolve => requestAnimationFrame(resolve));
  const aguardar = async n => { for (let i = 0; i < n; i++) await passo(); };
  let quadroFita = null;
  window.f42Quadro = (t, inicio) => {
    if (fita) {
      quadroFita = real() - inicio;
      return;
    }
    if (!gestoAtivo) return;
    if (prova) { quadros.push([t, 0]); return; }
    quadros.push([t, performance.now() - inicio]);
    if (pendente) {
      const { nome, inicio, apos } = pendente;
      tempos.push({ nome, evento: apos - inicio, desenho: performance.now() - inicio });
      pendente = null;
    }
  };
  Math.random = () => 0.5;
  const def = preparar(n, B, mistura);
  if (mistura && (prova || perfil)) {
    const azuis = def.blocos.filter(b => b.tipo === 'portal');
    const rosas = def.blocos.filter(b => b.tipo === 'portal_saida');
    for (let i = 0; i < azuis.length; i++) {
      azuis[i].params.canal = azuis[i].params.numero = i + 1;
      rosas[i].params.canal = i + 1;
    }
    for (const rosa of rosas.slice(azuis.length)) {
      def.blocos[rosa.id - 1] = B.blocoNovo('reta', rosa.id, rosa.x, rosa.y, rosa.params.giro);
    }
  }
  let alvo = null;
  if (caso === 'encontro' || caso === 'recorte') {
    // Peça 51 horizontal e 52 vertical. Perto o bastante para abrir e fechar
    // paredes durante o arrasto, longe das demais peças da malha.
    def.blocos[50] = B.blocoNovo('reta', 51, 0, 13500, 0);
    def.blocos[51] = B.blocoNovo('reta', 52, 520, 13400, 90);
    alvo = 51;
  } else if (caso === 'choque') {
    // Arrasta um dos canhões para mostrar e esconder o aviso no próprio quadro.
    def.blocos[50] = B.blocoNovo('reta', 51, 500, 13580, 0);
    def.blocos[51] = B.blocoNovo('canhao', 52, 0, 13500, 0);
    def.blocos[52] = B.blocoNovo('canhao', 53, 550, 12950, 90);
    alvo = 52;
  } else if (caso === 'campo') {
    def.blocos[50] = B.blocoNovo('reta', 51, 15000, 5000, 0);
    def.blocos[51] = B.blocoNovo('reta', 52, -16000, 5000, 0);
    alvo = 51;
  } else if (caso === 'largura') {
    def.blocos[50] = B.blocoNovo('reta', 51, 0, 13000, 0);
    def.blocos[51] = B.blocoNovo('reta', 52, 550, 13000, 0);
    def.blocos[50].params.corredor = 320;
    alvo = 51;
  }
  const abrir = () => ed.abrirDefinicao(structuredClone(def));
  const esperarPronto = async () => {
    if (prova || fita) await aguardar(15);
    else { await aguardar(3); await new Promise(r => setTimeout(r, 180)); await aguardar(2); }
  };
  const lerPonto = () => {
    const r = tela.getBoundingClientRect(), a = ed.areaLivre();
    const x = r.x, y = r.y;
    const naTela = (u, v) => u > a.x1 + 45 && u < a.x2 - 45 && v > a.y1 + 45 && v < a.y2 - 45 &&
      document.elementFromPoint(x + u, y + v) === tela;
    const pecas = editor.analise.pista.blocos;
    let peca, vazio;
    for (const b of pecas) {
      if (!b.caixa || (alvo === null ? b.tipo !== 'reta' : b.id !== alvo)) continue;
      const {x1, x2, y1, y2} = b.caixa;
      const [wx, wy] = b.tipo === 'canhao' ? [b.entrada.p[0] + 130, b.entrada.p[1]] : [(x1 + x2) / 2, (y1 + y2) / 2];
      const [u, v] = ed.paraTela(wx, wy);
      if (naTela(u, v) && ed.blocoEm(wx, wy) === b.id) { peca = { x: x + u, y: y + v, id: b.id }; break; }
    }
    for (let v = a.y1 + 10; v < a.y2 - 60 && !vazio; v += 13) {
      for (let u = a.x1 + 10; u < a.x2 - 80; u += 13) {
        if (document.elementFromPoint(x + u, y + v) === tela && ed.blocoEm(...ed.paraMundo(u, v)) === null) {
          vazio = { x: x + u, y: y + v, fimX: x + a.x2 - 20, fimY: y + a.y2 - 20 };
          break;
        }
      }
    }
    exigir(peca && vazio, 'Pontos de gesto ausentes');
    return { peca, vazio };
  };
  const pointer = (tipo, p, extra = {}) => tela.dispatchEvent(new PointerEvent('pointer' + tipo, {
    pointerId: 1, pointerType: 'mouse', button: 0, buttons: tipo === 'up' ? 0 : 1, bubbles: true,
    clientX: p.x, clientY: p.y, ...extra
  }));
  const prepararGesto = async () => {
    abrir();
    if (prova) exigir(n === C.MAXIMO_DE_BLOCOS && !ed.cabemMais(), "A pista não atingiu o limite público " + editor.rascunho.blocos.length);
    if (setas && !$('ed-setas').checked) $('ed-setas').click();
    if (caso === 'recorte' && $('ed-ima').checked) $('ed-ima').click();
    if (perto || alvo !== null) {
      const b = alvo === null ? editor.analise.pista.blocos[Math.floor(n / 2) + 3] : editor.analise.pista.blocos.find(b => b.id === alvo);
      editor.cam.x = b.caixa.x1;
      editor.cam.y = b.caixa.y1;
      editor.cam.zoom = 0.19;
      // Com a câmera perto, o deslocamento em coordenadas da pista é menor.
      // Nas pistas densas, as pontas magnéticas puxariam a peça de volta.
      if (n === 500 && $('ed-ima').checked) $('ed-ima').click();
    }
    await esperarPronto();
    ponto = lerPonto();
    if (gesto === 'desfazer') {
      const p = ponto.peca;
      posicoesAntes = new Map(editor.rascunho.blocos.map(b => [b.id, [b.x, b.y]]));
      const alvo = editor.rascunho.blocos.find(b => b.id === p.id);
      const [x, y] = [alvo.x, alvo.y];
      pointer('down', p, { shiftKey: true });
      exigir(ed.arraste()?.tipo === 'mover', 'Não iniciou edição para desfazer');
      const fim = { x: p.x + 48, y: p.y + 39 };
      pointer('move', fim, { shiftKey: true });
      await aguardar(1);
      pointer('up', fim, { shiftKey: true });
      await aguardar(2);
      exigir(alvo.x !== x || alvo.y !== y, 'Sem edição no histórico para desfazer');
    } else if (gesto === 'colar') {
      // O formato público aceita até 200 blocos. Para 500, exercita a mensagem do gerador.
      exigir(n <= C.MAXIMO_DE_BLOCOS, 'Sem código público para 500 blocos');
      const codigo = C.codificar(def, def.autor);
      $('ed-sair').click();
      if (!$('ed-construcao').hidden) $('ed-sair').click();
      const campo = document.querySelector('.ext-campo');
      campo.value = codigo;
      campo.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: codigo }));
      await aguardar(2);
    }
  };

  function gerar() {
    try { return { texto: C.codificar(editor.rascunho, def.autor) }; }
    catch (erro) { return { erro: erro.message }; }
  }

  async function conferirFisica() {
    const F = await import('./fisica.js');
    $('ed-testar').click();
    exigir(!$('teste-externo').hidden, 'Testar bloqueado: ' + JSON.stringify(editor.analise.erros));
    const teste = window.f49Teste;
    for (let i = 0; i < 200 && !teste.sim; i++) await new Promise(resolve => setTimeout(resolve, 10));
    exigir(teste.sim && !teste.erro, 'Simulação não abriu');
    $('teste-largar').click();
    const sim = teste.sim;
    exigir(sim.largou, 'A largada não ocorreu');
    teste.pausado = true;
    const estados = [];
    for (let i = 0; i <= 360; i++) {
      estados.push({
        assinatura: F.assinatura(sim),
        bolinhas: sim.bolinhas.map(b => {
          if (!b.corpo) return [b.id, b.x, b.y, null];
          const p = b.corpo.translation(), v = b.corpo.linvel();
          return [p.x, p.y, v.x, v.y, b.corpo.rotation(), b.corpo.angvel()];
        })
      });
      if (i < 360) F.passo(sim);
    }
    window.f42Passo();
    const telaTeste = $('teste-tela'), copia = document.createElement('canvas');
    copia.width = telaTeste.width; copia.height = telaTeste.height;
    const ctx = copia.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(telaTeste, 0, 0);
    const rgba = ctx.getImageData(0, 0, copia.width, copia.height).data;
    return {
      bolinhas: sim.bolinhas.length, passos: sim.passos, assinatura: estados.at(-1).assinatura,
      tela: [copia.width, copia.height], rgba: new Uint8Array(await crypto.subtle.digest('SHA-256', rgba)).toHex(),
      hash: new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(estados)))).toHex()
    };
  }

  async function capturar(nome) {
    if (!prova) return;
    const el = $('teste-externo').hidden ? tela : $('teste-tela');
    const copia = document.createElement('canvas');
    copia.width = el.width; copia.height = el.height;
    const ctx = copia.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(el, 0, 0);
    const pix = ctx.getImageData(0, 0, el.width, el.height).data;
    const analise = editor.analise;
    const { msDosEncontros, ...pista } = analise.pista;
    const estado = {
      rascunho: editor.rascunho,
      marcados: [...editor.marcados], cam: { ...editor.cam },
      analise: { ...analise, pista: nativo ? pista : { ...pista, msDosEncontros } },
      codigo: gerar(),
      interface: ['ed-painel', 'ed-situacao', 'ed-recados'].map(id => $(id)?.textContent),
    };
    const serializado = JSON.stringify(estado, (_, v) => {
      if (v === undefined) return { tipoF49: 'undefined' };
      if (v instanceof Set) return { tipoF49: 'Set', valores: [...v] };
      if (v instanceof Map) return { tipoF49: 'Map', valores: [...v] };
      if (typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0))) {
        return { tipoF49: 'number', valor: Object.is(v, -0) ? '-0' : String(v) };
      }
      return v;
    });
    const { width: largura, height: altura } = el;
    const p = alvo === null ? null : editor.rascunho.blocos.find(b => b.id === alvo);
    const sinalDoAlvo = p ? [p.id, p.x, p.y, p.params.giro] : null;
    const hashes = crypto.subtle.digest('SHA-256', pix).then(imagem => ({
      nome, hash: new Uint8Array(imagem).toHex(), largura, altura, estado: serializado,
      sinais: {
        avisos: analise.avisos.length, recortes: pista.paredesTiradas.length, choques: analise.choques.length,
        depoisDoChoque: analise.choques.map(q => q.depois), fora: analise.foraDoCampo.size,
        modoEncontros: msDosEncontros !== 0, alvo: sinalDoAlvo
      }, tempoEncontros: msDosEncontros
    }));
    estados.push(hashes);
    if (estados.length % 8 === 0) await Promise.all(estados.slice(-8));
  }

  async function input(nome, acao, nQuadros = 1, semDesenho = false) {
    if (prova) {
      acao();
      for (let i = 0; i < nQuadros; i++) { await passo(); await capturar(nome + ':' + i); }
      return;
    }
    const inicio = performance.now();
    acao();
    const apos = performance.now();
    if (semDesenho) tempos.push({ nome, evento: apos - inicio, desenho: null });
    else pendente = { nome, inicio, apos };
    for (let i = 0; i < nQuadros; i++) {
      await passo();
      await capturar(nome + ':' + i);
    }
    if (pendente) { tempos.push({ nome, evento: apos - inicio, desenho: null }); pendente = null; }
  }

  function movimentos(passos) {
    const p = gesto === 'selecionar' ? ponto.vazio : ponto.peca;
    const extra = gesto === 'camera' ? { button: 2, buttons: 2 } : { shiftKey: gesto === 'peca' };
    const tipo = { peca: 'mover', camera: 'camera', selecionar: 'retangulo' }[gesto];
    const eventos = [];
    if (tipo) eventos.push(['início', () => {
      pointer('down', p, extra);
      exigir(ed.arraste()?.tipo === tipo, 'Arrasto esperado: ' + tipo + ', recebido: ' + ed.arraste()?.tipo);
    }]);
    let fim = p;
    for (let i = 1; i <= passos; i++) {
      if (gesto === 'zoom') {
        eventos.push(['roda', () => tela.dispatchEvent(new WheelEvent('wheel', {
          deltaY: i % 8 < 4 ? 130 : -130, clientX: p.x + 0.5, clientY: p.y + 0.25, cancelable: true
        }))]);
      } else {
        const destino = caso === 'recorte' ? { x: p.x + (i >= 3 && i <= 10 ? 68 : 12), y: p.y } : caso === 'largura' ? { x: p.x - 29 + 27 * Math.cos(i / 4), y: p.y } : gesto === 'selecionar'
          ? { x: p.x + (p.fimX - p.x) * i / passos, y: p.y + (p.fimY - p.y) * i / passos }
          : { x: p.x + (gesto === 'camera' ? 197 : perfil ? 59 : 67) * Math.sin(i / (perfil ? 5 : 4)),
              y: p.y + (gesto === 'camera' ? 119 : perfil ? 37 : 52) * Math.cos(i / (perfil ? 6 : 4)) };
        fim = destino;
        eventos.push(['movimento', () => pointer('move', destino, extra)]);
      }
    }
    if (tipo) eventos.push(['soltar', () => pointer('up', fim, { ...extra, buttons: 0 })]);
    return eventos;
  }

  if (fita) {
    const leitura = document.createElement('canvas');
    leitura.width = leitura.height = 1;
    const sonda = leitura.getContext('2d', { willReadFrequently: true });
    let eventos = [];
    window.f42Fita = {
      async reiniciar() {
        window.f42ReiniciarRelogio();
        ed.reiniciar();
        await prepararGesto();
        eventos = movimentos(16);
        return eventos.length;
      },
      passo(i) {
        const [nome, evento] = eventos[i];
        quadroFita = null;
        const antes = real();
        evento();
        const aps = real();
        window.f42Passo();
        const desenhou = real();
        if (quadroFita === null) return { nome, evento: aps - antes, desenho: null, flush: null };
        sonda.drawImage(tela, tela.width >> 1, tela.height >> 1, 1, 1, 0, 0, 1, 1);
        sonda.getImageData(0, 0, 1, 1);
        return { nome, evento: aps - antes, desenho: quadroFita, flush: real() - desenhou, total: real() - antes };
      },
    };
    return;
  }

  async function abrirMaratona() {
    const t0 = performance.now();
    $('editor').hidden = true;
    const erro = window.f42Teste(B.PISTAS_OFICIAIS.cima4, () => {});
    exigir(!erro, erro);
    await new Promise((resolve, reject) => {
      const timer = setInterval(() => {
        if (!window.testeDoEditor.sim && !window.testeDoEditor.erro && performance.now() - t0 < 30000) return;
        clearInterval(timer);
        if (!window.testeDoEditor.sim) reject(Error($('teste-situacao').textContent));
        else resolve();
      }, 20);
    });
    return performance.now() - t0;
  }

  if (!maratona) await prepararGesto();
  else if (gesto !== 'maratona') {
    await abrirMaratona();
    window.testeDoEditor.pausado = true;
    await aguardar(3);
  }
  await capturar('antes');
  window.f42Inicio = prova ? () => {} : () => performance.mark('f42-inicio');
  window.f42Fim = prova ? () => {} : () => performance.mark('f42-fim');
  window.f42Rodar = async () => {
    if (maratona) {
      window.f42Inicio();
      if (gesto === 'maratona') {
        tempos.push({ nome: 'testar-pronto', evento: await abrirMaratona() });
      } else {
        gestoAtivo = true;
        const p = { x: 640, y: 380 };
        if (gesto === 'maratona-camera') {
          await input('início', () => pointer('down', p));
          for (let i = 1; i <= 12; i++) {
            await input('movimento', () => pointer('move', { x: p.x + 17 * i, y: p.y + 9 * i }));
          }
          await input('soltar', () => pointer('up', { x: p.x + 204, y: p.y + 108 }));
        } else {
          for (let i = 1; i <= 12; i++) {
            await input('roda', () => tela.dispatchEvent(new WheelEvent('wheel', {
              deltaY: i % 6 < 3 ? 120 : -120, clientX: p.x, clientY: p.y, cancelable: true
            })));
          }
        }
        gestoAtivo = false;
      }
      window.f42Fim();
      return { tempos, quadros, n: B.PISTAS_OFICIAIS.cima4.blocos.length };
    }
    if (cadencia) {
      const p = ponto.peca;
      const extra = gesto === 'camera' ? { button: 2, buttons: 2 } : { shiftKey: true };
      pointer('down', p, extra);
      exigir(ed.arraste()?.tipo === (gesto === 'camera' ? 'camera' : 'mover'), 'Cadência sem arrasto');
      let eventos = 0;
      const inicio = performance.now();
      gestoAtivo = true;
      const timer = setInterval(() => {
        const k = ++eventos;
        const antes = performance.now();
        pointer('move', { x: p.x + 60 * Math.sin(k / 16), y: p.y + 40 * Math.cos(k / 16) }, extra);
        pendente = { nome: 'movimento', inicio: antes, apos: performance.now() };
      }, 20);
      await new Promise(resolve => setTimeout(resolve, 1500));
      clearInterval(timer);
      gestoAtivo = false;
      const ms = performance.now() - inicio;
      pointer('up', p, { ...extra, buttons: 0 });
      exigir(quadros.length >= 2, 'Cadência sem quadros');
      return { tempos, quadros, estados, erros, eventos, ms, fps: quadros.length * 1000 / ms };
    }
    for (let volta = 0; volta < voltas; volta++) {
      if (volta > 0) await prepararGesto();
      gestoAtivo = true;
      window.f42Inicio();
      if (['peca', 'camera', 'selecionar', 'zoom'].includes(gesto)) {
        const passos = prova ? 16 : perfil ? 24 : 12;
        let moveu = false;
        const original = gesto === 'peca' && editor.rascunho.blocos.find(b => b.id === ponto.peca.id);
        const [ox, oy] = original ? [original.x, original.y] : [];
        for (const [nome, acao] of movimentos(passos)) {
          const nQuadros = nome === 'roda' ? (prova ? 4 : 2) : nome === 'soltar' ? 2 : 1;
          await input(nome, acao, nQuadros);
          if (original) moveu ||= original.x !== ox || original.y !== oy;
        }
        if (gesto === 'zoom') {
          for (let i = 0; i < (prova ? 24 : 4); i++) { await passo(); await capturar('cauda:' + i); }
        }
        if (gesto === 'selecionar') exigir(editor.marcados.size > 1, 'Seleção não abrangeu várias peças');
        if (gesto === 'peca') exigir(moveu, 'A peça não se moveu');
      } else if (gesto === 'gerar') {
        await input('pedir-nomes', () => $('ed-salvar').click(), 2, true);
        if ($('nomes-externo').hidden) {
          erros.push(...editor.analise.erros.map(e => e.texto));
          exigir(n === 500 && erros.some(e => /200/.test(e)), JSON.stringify(erros.slice(0, 4)));
        } else {
          exigir(!$('nomes-ok').disabled, $('nomes-erro').textContent);
          await input('confirmar-codigo', () => $('nomes-ok').click(), 2, true);
          if ($('codigo-externo').hidden) erros.push($('nomes-erro').textContent);
          if (n === 200) exigir(!$('codigo-externo').hidden && $('codigo-texto').value, $('nomes-erro').textContent);
          else exigir(erros.some(e => /200/.test(e)), JSON.stringify(erros));
        }
      } else if (gesto === 'colar') {
        await input('abrir-codigo', () => document.querySelector('.ext-abrir button').click(), 2);
        exigir(!$('ed-construcao').hidden && editor.rascunho.blocos.length === n, 'O código não abriu');
      } else if (gesto === 'desfazer') {
        await input('ctrl-z', () => window.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'z', ctrlKey: true, code: 'KeyZ', bubbles: true, cancelable: true
        })), 2);
        exigir(editor.rascunho.blocos.length === posicoesAntes.size &&
          editor.rascunho.blocos.every(b => {
            const anterior = posicoesAntes.get(b.id);
            return anterior && b.x === anterior[0] && b.y === anterior[1];
          }), 'Não desfez');
      } else throw Error(gesto);
      window.f42Fim();
      gestoAtivo = false;
    }
    if (fisica) window.f49ConferirFisica = conferirFisica;
    return { pecas: editor.rascunho.blocos.length, etapas, tempos, quadros, estados: await Promise.all(estados), erros, selecionados: editor.marcados.size };
  };
}
