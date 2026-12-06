// O contexto real continua sendo o receptor de todas as operações nativas.
// A sonda só observa ou suprime comandos no quadro principal do editor.
export function sondarCanvas(ctx) {
  const atributos = new Set([
    'fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'lineCap', 'lineJoin',
  ]);
  const metodosDeEstado = new Set([
    'clip', 'reset', 'resetTransform', 'rotate', 'scale', 'setLineDash',
    'setTransform', 'transform', 'translate',
  ]);
  const segmentosDePath = new Set([
    'arc', 'arcTo', 'bezierCurveTo', 'ellipse', 'lineTo', 'moveTo',
    'quadraticCurveTo', 'rect', 'roundRect',
  ]);
  const contagem = () => ({ comandos: {}, redundantes: {}, semAlteracao: {} });
  const incrementar = (entrada, nome) => { entrada[nome] = (entrada[nome] || 0) + 1; };
  const iguais = (a, b) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const matriz = m => [m.a, m.b, m.c, m.d, m.e, m.f];
  const gradientes = new WeakMap(), padroes = new WeakMap();
  let quadro, anterior, elidir, estado, pilha, vazio, vistos, vistosAntes = new Set();
  let caixa, transformacao;
  const wrappers = new Map();
  const adicionarParada = CanvasGradient.prototype.addColorStop;
  const aplicarMatriz = CanvasPattern.prototype.setTransform;

  function iniciar() {
    if (quadro) throw Error('A sonda recebeu dois inícios do mesmo quadro');
    elidir = globalThis.f68Modo === 'elidir';
    quadro = contagem();
    pilha = [];
    // As tintas guardam a grafia literal da última atribuição aceita no quadro.
    estado = Object.fromEntries([...atributos].map(nome => [nome, ctx[nome]]));
    vazio = false; // A forma herdada é desconhecida até o primeiro beginPath.
    caixa = transformacao = null;
    vistos = new Set();
  }
  function terminar() {
    if (!quadro || pilha.length) throw Error('Quadro incompleto ou pilha Canvas desequilibrada');
    const resultado = quadro;
    anterior = quadro;
    vistosAntes = vistos;
    quadro = null;
    return resultado;
  }
  function marcarMutacao() {
    for (const nivel of pilha) {
      if (!nivel.mudou && elidir) ctx.save();
      nivel.mudou = true;
    }
  }
  function redundante(nome) {
    incrementar(quadro.redundantes, nome);
    return elidir;
  }
  function limitar(x1, y1, x2 = x1, y2 = y1) {
    if (![x1, y1, x2, y2].every(v => Number.isFinite(v) && Math.abs(v) < 1e7)) {
      caixa = null;
      return;
    }
    caixa[0] = Math.min(caixa[0], x1, x2);
    caixa[1] = Math.min(caixa[1], y1, y2);
    caixa[2] = Math.max(caixa[2], x1, x2);
    caixa[3] = Math.max(caixa[3], y1, y2);
  }
  function acompanharPath(nome, args) {
    const [x, y, u, v, s, t] = args;
    if (nome === 'arcTo') {
      caixa = null;
    } else if (nome === 'arc' || nome === 'ellipse') {
      const r = nome === 'arc' ? u : Math.max(u, v);
      limitar(x - r, y - r, x + r, y + r);
    } else if (nome === 'rect' || nome === 'roundRect') {
      limitar(x, y, x + u, y + v);
    } else {
      limitar(x, y);
      if (caixa && nome === 'bezierCurveTo') limitar(u, v, s, t);
      if (caixa && nome === 'quadraticCurveTo') limitar(u, v);
    }
  }
  function pathForaDaTela(nome) {
    if (!caixa || !Number.isFinite(caixa[0]) || ctx.globalCompositeOperation !== 'source-over'
        || ctx.filter !== 'none' || ctx.shadowColor !== 'rgba(0, 0, 0, 0)') return false;
    const [a, b, c, d, e, f] = transformacao ??= matriz(ctx.getTransform());
    // A caixa inclui os pontos de controle das Bézier e a elipse inteira.
    // Para o traço, a margem inclui pontas quadradas, junções e miterLimit.
    const raio = nome === 'stroke' ? ctx.lineWidth * Math.max(2, ctx.lineJoin === 'miter' ? ctx.miterLimit : 1) : 0;
    const [x1, y1, x2, y2] = caixa;
    const xs = [a * x1, a * x2], ys = [d * y1, d * y2];
    const cx = [c * y1, c * y2], by = [b * x1, b * x2];
    // Oito pixels físicos de folga cobrem antialiasing e arredondamento.
    const mx = 8 + (Math.abs(a) + Math.abs(c)) * raio;
    const my = 8 + (Math.abs(b) + Math.abs(d)) * raio;
    const esquerda = Math.min(...xs) + Math.min(...cx) + e;
    const direita = Math.max(...xs) + Math.max(...cx) + e;
    const topo = Math.min(...ys) + Math.min(...by) + f;
    const base = Math.max(...ys) + Math.max(...by) + f;
    const termos = [...xs, ...ys, ...cx, ...by, e, f, mx, my, esquerda, direita, topo, base];
    return termos.every(v => Number.isFinite(v) && Math.abs(v) < 1e7)
      && (direita + mx < 0 || esquerda - mx > ctx.canvas.width
        || base + my < 0 || topo - my > ctx.canvas.height);
  }
  function observarGradiente(valor) {
    const gradiente = gradientes.get(valor);
    if (!gradiente || gradiente.quadro !== quadro || gradiente.visto) return;
    gradiente.visto = true;
    const chave = JSON.stringify(gradiente.parametros);
    if (vistos.has(chave) || vistosAntes.has(chave)) incrementar(quadro.semAlteracao, gradiente.nome);
    vistos.add(chave);
  }
  function criarGradiente(nome, metodo, args) {
    const g = metodo.apply(ctx, args);
    const registro = { quadro, nome, parametros: [nome, ...args, matriz(ctx.getTransform())] };
    gradientes.set(g, registro);
    g.addColorStop = (posicao, cor) => {
      adicionarParada.call(g, posicao, cor);
      if (quadro !== registro.quadro) return;
      incrementar(quadro.comandos, 'addColorStop');
      registro.parametros.push([posicao, cor]);
    };
    return g;
  }
  function criarPadrao(metodo, args) {
    const g = metodo.apply(ctx, args);
    if (!g) return g;
    let transformacao = [1, 0, 0, 1, 0, 0];
    g.setTransform = m => {
      if (!quadro) {
        aplicarMatriz.call(g, m);
        transformacao = null;
        return;
      }
      incrementar(quadro.comandos, 'CanvasPattern.setTransform');
      const numeros = m instanceof DOMMatrixReadOnly && m.is2D ? matriz(m) : null;
      if (numeros && transformacao && iguais(numeros, transformacao) && redundante('CanvasPattern.setTransform')) return;
      aplicarMatriz.call(g, m);
      transformacao = numeros;
    };
    const [fonte, repeticao] = args;
    let ultimo = padroes.get(fonte);
    if (ultimo === undefined) {
      ultimo = new Map();
      padroes.set(fonte, ultimo);
    }
    // A mesma fonte pode mudar de pixels. Contar a assinatura não autoriza reutilizá-la.
    const ultimoQuadro = ultimo.get(repeticao);
    if (ultimoQuadro && (ultimoQuadro === quadro || ultimoQuadro === anterior)) {
      incrementar(quadro.semAlteracao, 'createPattern');
    }
    ultimo.set(repeticao, quadro);
    return g;
  }
  function chamar(nome, metodo, args) {
    if (!quadro) return metodo.apply(ctx, args);
    incrementar(quadro.comandos, nome);
    if (nome === 'save') {
      pilha.push({ anterior: { ...estado }, mudou: false });
      if (elidir) return;
    } else if (nome === 'restore') {
      const nivel = pilha.pop();
      if (!nivel) throw Error('Restore sem save dentro do quadro');
      estado = nivel.anterior;
      if (nivel.mudou) caixa = transformacao = null;
      if (!nivel.mudou) {
        incrementar(quadro.redundantes, 'save');
        if (redundante('restore')) return;
      }
    } else if (nome === 'beginPath') {
      if (vazio && redundante(nome)) return;
      vazio = true;
      caixa = globalThis.f68Fora ? [Infinity, Infinity, -Infinity, -Infinity] : null;
    } else if (segmentosDePath.has(nome)) {
      vazio = false;
      if (caixa) acompanharPath(nome, args);
    } else if (nome === 'fill' && (args.length === 0 || typeof args[0] === 'string')
               || nome === 'stroke' && args.length === 0) {
      if (vazio && redundante(nome)) return;
      if (!vazio && pathForaDaTela(nome) && redundante(nome + ' fora da tela')) return;
    } else if (metodosDeEstado.has(nome)) {
      const igual = nome === 'setTransform' && args.length === 6 && iguais(args, matriz(ctx.getTransform()))
        || nome === 'setLineDash' && Array.isArray(args[0]) && iguais(args[0], ctx.getLineDash());
      if (igual) {
        if (redundante(nome)) return;
      } else {
        marcarMutacao();
        if (nome !== 'clip' && nome !== 'setLineDash') caixa = transformacao = null;
      }
    } else if (nome.endsWith('Gradient') && nome.startsWith('create')) {
      return criarGradiente(nome, metodo, args);
    } else if (nome === 'createPattern') {
      return criarPadrao(metodo, args);
    }
    return metodo.apply(ctx, args);
  }
  const proxy = new Proxy(ctx, {
    get(alvo, nome) {
      const valor = Reflect.get(alvo, nome, alvo);
      if (typeof valor !== 'function') return valor;
      if (!wrappers.has(nome)) wrappers.set(nome, (...args) => chamar(nome, valor, args));
      return wrappers.get(nome);
    },
    set(alvo, nome, valor) {
      if (!quadro) return Reflect.set(alvo, nome, valor, alvo);
      incrementar(quadro.comandos, nome);
      if (atributos.has(nome)) {
        // Comparar apenas as tintas literais usadas pela bancada. currentColor
        // e cores do sistema podem depender do CSS do documento.
        const literal = typeof valor === 'number' || typeof valor === 'string' &&
          (!nome.endsWith('Style') || /^(?:#|rgba?\()/i.test(valor));
        if (literal && Object.is(estado[nome], valor)) {
          return redundante(nome) || Reflect.set(alvo, nome, valor, alvo);
        }
        estado[nome] = literal ? valor : undefined;
        if (nome.endsWith('Style') && typeof valor === 'object' && valor !== null) observarGradiente(valor);
      }
      marcarMutacao();
      return Reflect.set(alvo, nome, valor, alvo);
    },
  });
  return { proxy, iniciar, terminar };
}
