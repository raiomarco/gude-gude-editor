import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, loadavg } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const deps = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
const { chromium } = await import(process.env.PLAYWRIGHT_CORE || join(deps, 'playwright-core/index.mjs'));
const [acao, perfil, temp, ...lados] = process.argv.slice(2);
assert(['perfil', 'pares', 'rgba', 'cache'].includes(acao) && temp && lados.length, 'Uso: medir.mjs <perfil|pares|rgba|cache> <b|c|software|rtx> <temp> <lados>');
const [taxa, gpu, cpus] = { b: [4, false, '20-27'], c: [6, false, '20-27'], software: [1, false, '20-27'], rtx: [1, true, '4-11'] }[perfil];
const perfilando = acao === 'perfil';
const provando = acao === 'rgba';
const sondandoCache = acao === 'cache';
const emitir = (x) => console.log(JSON.stringify(x));
const pistas = (process.env.F64_PISTAS || 'cima1,cima4,editor200').split(',');
const modos = (process.env.F64_MODOS || 'simples,3d').split(',');

function pistaDe200(B) {
  const posicao = i => [(i % 20) * 1400 - 14000, Math.floor(i / 20) * 1400];
  const blocos = Array.from({ length: 200 }, (_, i) => {
    const tipo = i === 0 ? 'comeco' : i === 199 ? 'final' : 'reta';
    const b = B.blocoNovo(tipo, i + 1, ...posicao(i), 0);
    if (i === 0) b.y -= 2500;
    if (i > 1 && i < 198 && i % 5 < 3) {
      const anterior = B.blocoNovo('reta', i, ...posicao(i - 1), 0);
      B.encaixar(b, 'entrada', 0, B.conexoesDoBloco(anterior).saida);
    }
    return b;
  });
  return { nome: 'Pista da bancada', autor: 'Bancada', tema: 'classico', blocos };
}

const funcoes = {
  'editor.js': ['reanalisar', 'conferirCampo', 'prepararSetas', 'avisarChoquesNoAr', 'caminhosDaPista'],
  'externo.js': ['aoTestar', 'opcoesDaSimulacaoDoTeste', 'mostrarSimulacaoDoTeste', 'desenharSimples', 'pintarQuadroDoTeste'],
  'blocos.js': ['montarPista', 'chaveDaMontagem'],
  'fisica.js': ['prepararPista', 'criarMundo', 'colocarBolinhas'],
  'desenho.js': ['preparar', 'prepararTexturas', 'desenharQuadro', 'desenharLadrilhos'],
};

function instrumentar(nome, fonte) {
  if (nome === 'editor.js') {
    fonte += '\nwindow.f64Abrir = abrirDefinicao;\n';
    if (sondandoCache) fonte += '\nwindow.f64Foto = () => montagemCompleta?.analise.pista;\n';
  }
  if (nome === 'fisica.js' && sondandoCache) {
    fonte += '\nexport function f64PreparoPronto(pista) { return !!dadosDasPistas.get(pista)?.preparo; }\n';
  }
  if (nome === 'externo.js') {
    fonte += '\nwindow.f64Sim = teste; window.f64Testar = aoTestar;\n';
    if (!perfilando && !provando) fonte = fonte.replace('function quadro(agora) {', `$&
      if (window.f64EmAbertura && teste.rodando) window.f64Quadros.push(teste.sim ? 'pronto' : 'carregando');`);
    if (perfilando) {
      fonte = fonte.replace('.then(async ({ default: rapier }) => { await rapier.init(); RAPIER = rapier; })',
        '.then(async ({ default: rapier }) => { f64Evento("importou"); await rapier.init(); f64Evento("wasm"); RAPIER = rapier; })');
      fonte = fonte.replace('rapierPronto ??= import(', 'f64Evento("importando"); rapierPronto ??= import(');
    }
  }
  if (provando && nome === 'desenho.js') {
    const primeiraLeitura = /(function desenharLadrilhos[\s\S]*?const agora = performance\.now\(\))/;
    const segundaLeitura = 'novos > 0 && performance.now() - (d.inicioDoQuadro';
    assert(primeiraLeitura.test(fonte) && fonte.includes(segundaLeitura), 'As duas leituras do orçamento dos ladrilhos precisam estar instrumentadas');
    fonte = fonte.replace(primeiraLeitura, '$1 + window.f64Custo');
    fonte = fonte.replace(segundaLeitura, 'novos > 0 && (performance.now() + window.f64Custo) - (d.inicioDoQuadro');
    if (process.env.F65C_SYNC_LADRILHO) {
      const novo = 't = { canvas: c, S, W, i, j };';
      assert(fonte.includes(novo));
      fonte = fonte.replace(novo, `g.getImageData(0, 0, 1, 1);\n  ${novo}`);
    }
    if (process.env.F65C_TRACE) {
      fonte = fonte.replace('function copiarLadrilho(ctx, t, z) {', `$&
        const transformacao = ctx.getTransform();
        window.f65cTrilha.push(['copiar', Math.log2(t.S), t.i, t.j, z, transformacao.e, transformacao.f]);`);
      fonte = fonte.replace('const S = 2 ** k, W = LADRILHO / S;', `$&
        window.f65cTrilha.push(['criar', k, i, j]);`);
      fonte = fonte.replace('const [i1, i2, j1, j2] = faixa(k)', `window.f65cTrilha.push(['cota', k, agora - d.inicioDoQuadro, novos, mexendo]);
        const [i1, i2, j1, j2] = faixa(k)`);
    }
  }
  if (!perfilando) return fonte;
  for (const fn of funcoes[nome] || []) {
    const regex = new RegExp(`^(export )?function ${fn}\\(`, 'm');
    const m = fonte.match(regex);
    if (!m) continue;
    fonte = fonte.replace(regex, `function f64_${fn}(`);
    fonte += `\n${m[1] || ''}function ${fn}(...args) {
      const inicio = performance.now();
      try { return f64_${fn}(...args); }
      finally { window.f64Etapa(${JSON.stringify(fn)}, inicio); }
    }\n`;
  }
  return fonte;
}

const pastas = new Map(lados.map(lado => [lado, lado === 'aa' ? 'base' : lado === 'v27aa' ? 'v27' : lado]));
const cache = new Map();
const tipos = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml' };
const servidor = createServer(async (req, res) => {
  try {
    const [, lado, ...partes] = new URL(req.url, 'http://localhost').pathname.split('/');
    const nome = partes.join('/');
    if (!pastas.has(lado) || !nome || partes.includes('..')) return res.writeHead(404).end();
    const chave = `${lado}/${nome}`;
    if (!cache.has(chave)) {
      const dados = await readFile(join(temp, pastas.get(lado), nome));
      cache.set(chave, nome === 'rapier2d-compat-0.14.0.es.js' ? dados : nome.endsWith('.js') ? instrumentar(nome, dados.toString()) : dados);
    }
    res.setHeader('Content-Type', tipos[nome.split('.').at(-1)] || 'application/octet-stream').end(cache.get(chave));
  } catch (erro) {
    if (erro.code !== 'ENOENT') console.error(erro);
    res.writeHead(erro.code === 'ENOENT' ? 404 : 500).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const origem = `http://127.0.0.1:${servidor.address().port}`;
const args = gpu
  ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
  : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
args.push('--ozone-platform=x11', '--window-size=1366,800');
if (provando && process.env.F64_SEM_LCD) args.push('--disable-lcd-text');
const browser = await chromium.launch({
  executablePath: fileURLToPath(new URL('./chromium.sh', import.meta.url)), headless: false, args,
  env: { ...process.env, F64_CPUS: cpus,
    F64_CHROMIUM: process.env.F64_CHROMIUM || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome') },
});

async function pagina(lado, pista, modo, dpr) {
  const contexto = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  const pagina = await contexto.newPage();
  const erros = [];
  pagina.on('pageerror', erro => { erros.push(erro.message); console.error(erro); });
  pagina.on('console', m => { if (m.text().startsWith('TESTE')) erros.push(m.text()); });
  await contexto.route('**/*', rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
  await contexto.addInitScript({ content: `
    window.f64Pista = ${pistaDe200};
    Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;
    window.f64Log = [];
    window.f65cTrilha = [];
    window.f64Etapa = (nome, inicio) => f64Log.push([nome, inicio, performance.now()]);
    window.f64Evento = nome => f64Etapa(nome, performance.now());
  ` });
  await pagina.goto(`${origem}/${lado}/index.html`);
  await pagina.waitForFunction(() => typeof window.f64Testar === 'function', null, { timeout: 10000 });
  const cdp = await contexto.newCDPSession(pagina);
  if (!provando && !sondandoCache) await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
  await pagina.evaluate(async ({ pista, modo, dpr }) => {
    const B = await import('./blocos.js');
    await document.fonts.ready;
    if (devicePixelRatio !== dpr || document.visibilityState !== 'visible') throw Error('Janela ou DPR incorretos');
    window.f64Def = pista === 'editor200' ? f64Pista(B) : B.PISTAS_OFICIAIS[pista];
    if (pista !== 'cima4') f64Abrir(f64Def);
    document.querySelector('#teste-quantas').value = '200';
    document.querySelector(`[data-modo="${modo}"]`).click();
    if (modo === '3d') document.querySelector('#teste-aviso-fechar').click();
  }, { pista, modo, dpr });
  return { contexto, pagina, cdp, erros };
}

async function esperaNoEditor(pagina, pista) {
  if (pista !== 'cima4') await pagina.evaluate(() => {
    document.querySelector('#ed-testar').dispatchEvent(new PointerEvent('pointerenter'));
  });
  await pagina.waitForTimeout(700);
}

async function abrir(pagina, pista) {
  return pagina.evaluate(async pista => {
    f64Log.length = 0;
    window.f64EmAbertura = true; window.f64Quadros = [];
    const botao = document.querySelector('#teste-largar');
    const t0 = performance.now();
    performance.mark('F64-inicio');
    if (pista === 'cima4') {
      const erro = f64Testar(f64Def, () => {});
      if (erro) throw Error(erro);
    } else document.querySelector('#ed-testar').click();
    if (document.querySelector('#teste-externo').hidden) throw Error('O Testar não abriu');
    while (!f64Sim.sim || botao.disabled) {
      if (f64Sim.erro || performance.now() - t0 > 40000) throw Error(document.querySelector('#teste-situacao').textContent);
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    const pronto = performance.now() - t0;
    botao.click();
    performance.mark('F64-fim');
    if (!f64Sim.sim.largou) throw Error('Largar não acionou a simulação');
    f64EmAbertura = false;
    return { pronto, largar: performance.now() - t0, bolinhas: f64Sim.sim.bolinhas.length, quadrosAntesDoClique: f64Quadros };
  }, pista);
}

async function iniciarRastro(cdp) {
  const eventos = [];
  cdp.on('Tracing.dataCollected', ({ value }) => eventos.push(...value));
  const completo = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.start', { categories: 'blink.user_timing,v8,disabled-by-default-v8.gc,devtools.timeline' });
  return async () => {
    await cdp.send('Tracing.end');
    await completo;
    const inicio = eventos.find(e => e.name === 'F64-inicio');
    const fim = eventos.find(e => e.name === 'F64-fim');
    if (!inicio || !fim) throw Error('Marcas ausentes no rastreamento');
    return eventos.filter(e => e.pid === inicio.pid && e.tid === inicio.tid &&
      /^(MinorGC|MajorGC|V8.GCScavenger|V8.GCCompactor)$/.test(e.name) && e.ph === 'X' &&
      e.ts < fim.ts && e.ts + e.dur > inicio.ts).map(e => [e.name, (Math.max(e.ts, inicio.ts) - inicio.ts) / 1000,
        (Math.min(e.ts + e.dur, fim.ts) - inicio.ts) / 1000]);
  };
}

async function tomada(lado, pista, modo, rodada) {
  const carga = loadavg();
  const { contexto, pagina: p, cdp, erros } = await pagina(lado, pista, modo, 1);
  try {
    // O perfil segue a F51. Nos pares, o editor tem tempo para o preparo antes do clique.
    if (!perfilando && !process.env.F64_IMEDIATO) await esperaNoEditor(p, pista);
    const pararRastro = perfilando ? await iniciarRastro(cdp) : null;
    const medida = await abrir(p, pista);
    assert.equal(medida.bolinhas, 200);
    if (perfilando) {
      await p.evaluate(async () => {
        const fim = performance.now() + 20000;
        while (!f64Log.some(([nome]) => nome === 'pintarQuadroDoTeste') && performance.now() < fim) {
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      });
      medida.gc = await pararRastro();
      Object.assign(medida, await p.evaluate(() => {
        const inicio = performance.getEntriesByName('F64-inicio').at(-1).startTime;
        return {
          etapas: f64Log.filter(([, a]) => a >= inicio).map(([nome, a, b]) => [nome, a - inicio, b - inicio]),
          recursos: performance.getEntriesByType('resource').map(r => [r.name.split('/').at(-1), r.initiatorType,
            r.startTime - inicio, r.responseEnd - inicio, r.transferSize]),
        };
      }));
    }
    assert.deepEqual(erros, []);
    emitir({ perfil, pista, modo, lado, rodada, carga, ...medida });
  } finally {
    await contexto.close();
  }
}

async function instalarFitaDoPrimeiroQuadro(pagina) {
  await pagina.evaluate(() => {
    const ctx = document.querySelector('#teste-tela').getContext('2d');
    const trilhas = new WeakMap(), fita = [];
    const comandosDeCaminho = ['moveTo', 'lineTo', 'closePath', 'arc', 'ellipse', 'rect', 'quadraticCurveTo', 'bezierCurveTo'];
    for (const comando of comandosDeCaminho) {
      const original = Path2D.prototype[comando];
      Path2D.prototype[comando] = function (...args) {
        if (!trilhas.has(this)) trilhas.set(this, []);
        trilhas.get(this).push([comando, ...args]);
        return original.apply(this, args);
      };
    }
    const comandos = [...comandosDeCaminho, 'beginPath', 'setTransform', 'save', 'restore', 'translate', 'rotate',
      'scale', 'clearRect', 'fillRect', 'strokeRect', 'fill', 'stroke', 'clip', 'drawImage'];
    for (const comando of comandos) {
      const original = ctx[comando];
      ctx[comando] = function (...args) {
        const forma = args.map(a => a instanceof Path2D ? trilhas.get(a) ?? [] : a);
        const estilo = [ctx.fillStyle, ctx.strokeStyle, ctx.lineWidth, ctx.lineJoin, ctx.lineCap,
          ctx.globalCompositeOperation, ctx.globalAlpha, ctx.filter];
        fita.push([comando, forma, estilo]);
        return original.apply(this, args);
      };
    }
    window.f64Fita = fita;
  });
}

let decodificar;
let tomadaDeProva = 0;
async function prova(lado, pista, modo, dpr, custo) {
  const tomada = ++tomadaDeProva;
  const { contexto, pagina: p, erros } = await pagina(lado, pista, modo, dpr);
  try {
    if (lado === 'preparo' || lado === 'wasm') await esperaNoEditor(p, pista);
    if (process.env.F64_FITA) await instalarFitaDoPrimeiroQuadro(p);
    if (process.env.F65_EACH) await p.evaluate(aux => { window.f65SyncEach = true; window.f65Aux = aux; }, !!process.env.F65_AUX);
    await p.evaluate(({ pista, custo }) => {
      if (window.f65SyncEach) {
        const g = document.querySelector('#teste-tela').getContext('2d');
        const c = document.createElement('canvas'); c.width = c.height = 1; const sync = c.getContext('2d', {willReadFrequently: true});
        for (const n of ['fill','stroke','clip','drawImage']) {
          const original = g[n].bind(g);
          g[n] = (...args) => { const r = original(...args); if (!f64Sim.sim) { if (window.f65Aux) { sync.drawImage(g.canvas, 0, 0, 1, 1); sync.getImageData(0, 0, 1, 1); } else g.getImageData(0, 0, 1, 1); } return r; };
        }
      }
      const rafNativo = window.requestAnimationFrame.bind(window);
      window.f64Compor = () => new Promise(resolve => rafNativo(() => rafNativo(resolve)));
      const pendentes = new Map();
      let id = 0, agora = 1000;
      window.f64Custo = custo;
      window.requestAnimationFrame = callback => { pendentes.set(++id, callback); return id; };
      window.cancelAnimationFrame = id => pendentes.delete(id);
      Object.defineProperty(performance, 'now', { value: () => agora });
      const instanciar = WebAssembly.instantiate;
      const portao = new Promise(resolve => { window.f64Liberar = resolve; });
      WebAssembly.instantiate = async (...args) => {
        await portao;
        return instanciar.apply(WebAssembly, args);
      };
      window.f64Avancar = () => {
        agora += 1000 / 60 + 0.00001;
        const quadros = [...pendentes.keys()];
        for (const id of quadros) {
          const callback = pendentes.get(id);
          if (callback) { pendentes.delete(id); callback(agora); }
        }
      };
      // Impede um RAF real do editor pendente de entrar no relógio da prova.
      if (pista === 'cima4') {
        document.querySelector('#editor').hidden = true;
        const erro = f64Testar(f64Def, () => {});
        if (erro) throw Error(erro);
      } else document.querySelector('#ed-testar').click();
      if (document.querySelector('#teste-externo').hidden) throw Error('O Testar não abriu');
    }, { pista, custo });
    const quadros = [];
    async function capturar(fase, statusEsperado, avancar = true) {
      if (process.env.F65_PRE && fase === 'carregando-1') await p.evaluate(() => document.querySelector('#teste-tela').getContext('2d').getImageData(0, 0, 1, 1));
      const estado = await p.evaluate(avancar => {
        if (avancar) f64Avancar();
        const situacao = document.querySelector('#teste-situacao');
        return { sim: !!f64Sim.sim, largou: f64Sim.sim?.largou ?? false, passos: f64Sim.sim?.passos ?? 0,
          largarDesabilitado: document.querySelector('#teste-largar').disabled,
          situacao: situacao.hidden ? '' : situacao.textContent };
      }, avancar);
      assert.equal(estado.situacao, statusEsperado);
      await p.evaluate(() => f64Compor());
      if (process.env.F65_SYNC) await p.evaluate(() => document.querySelector('#teste-tela').getContext('2d').getImageData(0, 0, 1, 1));
      const png = await p.screenshot({ scale: 'device', caret: 'hide', timeout: 60000 });
      let hashDoCanvas;
      if (!process.env.F64_SO_TELA) {
        const canvas = await p.evaluate(() => document.querySelector('#teste-tela').toDataURL());
        const pngDoCanvas = Buffer.from(canvas.split(',')[1], 'base64');
        const pixelsDoCanvas = decodificar(pngDoCanvas).data;
        hashDoCanvas = createHash('sha256').update(pixelsDoCanvas).digest('hex');
        if (process.env.F64_PNG) await writeFile(join(temp, `${tomada}-${lado}-${fase}-canvas.png`), pngDoCanvas);
      }
      if (process.env.F64_PNG) await writeFile(join(temp, `${tomada}-${lado}-${fase}.png`), png);
      const { data, width, height } = decodificar(png);
      assert.equal(width, 1280 * dpr);
      assert.equal(height, 720 * dpr);
      let fita, fitaComandos;
      if (process.env.F64_FITA && fase === 'carregando-1') {
        const registro = await p.evaluate(() => [f64Fita.length, JSON.stringify(f64Fita.splice(0))]);
        fitaComandos = registro[0];
        assert(fitaComandos > 100, 'A fita do canvas da Maratona não foi registrada');
        fita = createHash('sha256').update(registro[1]).digest('hex');
      }
      const trilha = process.env.F65C_TRACE ? await p.evaluate(() => f65cTrilha.splice(0)) : undefined;
      quadros.push({ fase, ...estado, largura: width, altura: height, fita, fitaComandos, trilha,
        rgba: createHash('sha256').update(data).digest('hex'),
        abaixoDaBarra: createHash('sha256').update(data.subarray(width * 4 * 70 * dpr)).digest('hex'),
        canvas: hashDoCanvas });
    }
    const carregando = 'Carregando a física… Voltar ao editor';
    // O texto do botão fica fora desta mensagem nas revisões de base.
    const aviso = await p.locator('#teste-situacao').textContent();
    assert(aviso.startsWith('Carregando a física…'));
    assert([carregando, 'Carregando a física…'].includes(aviso));
    await capturar('abriu', aviso, false);
    for (let i = 1; i <= 3; i++) await capturar(`carregando-${i}`, aviso);
    await p.evaluate(() => { f64Liberar(); });
    await p.waitForFunction(() => !!f64Sim.sim, null, { polling: 10, timeout: 30000 });
    for (let i = 1; i <= 3; i++) await capturar(`pronto-${i}`, '');
    await p.evaluate(() => document.querySelector('#teste-largar').click());
    for (let i = 1; i <= 3; i++) await capturar(`largou-${i}`, '');
    if (process.env.F65C_PNG_LADRILHOS) {
      const ladrilhos = await p.evaluate(() => [...f64Sim.desenho.ladrilhos].map(([chave, t]) =>
        [chave.replaceAll('|', '_'), t.canvas.toDataURL().split(',')[1]]));
      for (const [chave, png] of ladrilhos) {
        await writeFile(join(temp, `${tomada}-${lado}-ladrilho-${chave}.png`), Buffer.from(png, 'base64'));
      }
    }
    const fisica = await p.evaluate(async () => {
      const F = await import('./fisica.js'), sim = f64Sim.sim;
      const estados = [];
      while (sim.passos < 360) {
        F.passo(sim);
        if (sim.passos % 30 === 0) estados.push(sim.bolinhas.map(b =>
          b.corpo ? [b.x, b.y, b.g, b.corpo.linvel(), b.corpo.angvel(), b.viva, b.chegou] : [b.x, b.y, b.g, b.viva, b.chegou]));
      }
      return { assinatura: F.assinatura(sim), semente: sim.semente, estados: JSON.stringify(estados) };
    });
    fisica.estados = createHash('sha256').update(fisica.estados).digest('hex');
    assert.deepEqual(erros, []);
    emitir({ perfil, pista, modo, dpr, custo, lado, tomada, quadros, fisica });
    return { quadros, fisica };
  } finally {
    await contexto.close();
  }
}

try {
  const cdp = await browser.newBrowserCDPSession();
  const { gpu: dadosGpu } = await cdp.send('SystemInfo.getInfo');
  const { glRenderer: renderer } = dadosGpu.auxAttributes;
  const canvas = dadosGpu.featureStatus['2d_canvas'];
  const raster = dadosGpu.featureStatus.rasterization;
  assert(gpu ? canvas === 'enabled' && /NVIDIA/i.test(renderer) : canvas !== 'enabled' && raster !== 'enabled', JSON.stringify({ renderer, canvas, raster }));
  emitir({ acao, perfil, taxa: provando || sondandoCache ? null : taxa, cpus, renderer, canvas, raster, chromium: browser.version(), node: process.version });
  const repeticoes = Number(process.env.F64_REPETICOES || (perfilando ? 3 : 5));
  if (sondandoCache) {
    for (const pista of pistas) for (const lado of lados) {
      const { contexto, pagina: p } = await pagina(lado, pista, 'simples', 1);
      try {
        await esperaNoEditor(p, pista);
        const antes = await p.evaluate(async () => (await import('./fisica.js')).f64PreparoPronto(f64Foto()));
        const medida = await abrir(p, pista);
        const depois = await p.evaluate(async () => (await import('./fisica.js')).f64PreparoPronto(f64Sim.pista));
        emitir({ perfil, pista, lado, antes, depois, bolinhas: medida.bolinhas });
      } finally {
        await contexto.close();
      }
    }
  } else if (provando) {
    const { default: pngjs } = await import(join(deps, 'pngjs/lib/png.js'));
    decodificar = pngjs.PNG.sync.read;
    const dprs = (process.env.F64_DPRS || '1,2').split(',').map(Number);
    const custos = (process.env.F64_CUSTOS || '2,9').split(',').map(Number);
    for (const pista of pistas) for (const modo of modos) for (const dpr of dprs) for (const custo of custos) {
      for (const lado of lados) await prova(lado, pista, modo, dpr, custo);
    }
  } else {
    for (let rodada = 0; rodada < repeticoes; rodada++) {
      const ordem = lados.map((_, i) => lados[(rodada + i * (rodada % 2 ? lados.length - 1 : 1)) % lados.length]);
      for (const pista of pistas) for (const modo of (perfilando ? modos : ['simples'])) {
        for (const lado of ordem) await tomada(lado, pista, modo, rodada + 1);
      }
    }
  }
} finally {
  await browser.close();
  servidor.close();
}
