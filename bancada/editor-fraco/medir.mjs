import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, loadavg } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executar, preparar } from './pagina.mjs';

const [modo, arquivo, ...variantes] = process.argv.slice(2);
const temp = process.env.F42_TEMP;
assert(temp && arquivo && ['perfil', 'prova', 'pares', 'sonda', 'fita'].includes(modo));
const headless = modo === 'prova';
const relatar = dados => appendFileSync(arquivo, JSON.stringify(dados) + '\n');
const playwright = process.env.PLAYWRIGHT_CORE || join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const { chromium } = await import(playwright);
const original = '0741412', otimizado = '96ccda2';
async function extrair(ref, caminho) {
  await mkdir(caminho, { recursive: true });
  execFileSync('tar', ['-x', '-C', caminho], {
    input: execFileSync('git', ['archive', ref], { maxBuffer: 48 * 1024 * 1024 })
  });
}
const destinos = {};
for (const ref of [original, otimizado]) {
  destinos[ref] = join(temp, ref);
  await extrair(ref, destinos[ref]);
}
for (const nome of variantes) {
  assert.match(nome, /^(conexoes|selecao)-(original|otimizado)$/);
  const base = nome.endsWith('-original') ? original : otimizado;
  destinos[nome] = join(temp, nome);
  await extrair(base, destinos[nome]);
  const patch = fileURLToPath(new URL('./prototipos/' + nome + '.patch', import.meta.url));
  execFileSync('patch', ['--batch', '--forward', '-p1', '-i', patch], { cwd: destinos[nome] });
}

function ganchos(nome, fonte) {
  if (nome === 'externo.js') {
    if (modo === 'perfil') {
      const trecho = 'if (!teste.erro) { conferirCanvasDoTeste(); desenharQuadroDoTeste(agora); }';
      assert(fonte.includes(trecho));
      fonte = fonte.replace(trecho,
        'const inicioF42 = performance.now();\n    ' + trecho + '\n    window.f42Quadro?.(agora, inicioF42);');
    }
    return fonte + '\nwindow.f42Teste = aoTestar;\n';
  }
  if (nome !== 'editor.js') return fonte;
  assert.match(fonte, /function quadro\(agora = performance.now\(\)\) \{/);
  fonte = fonte.replace(/function quadro\(agora = performance.now\(\)\) \{/,
    '$&\n  const inicioF42 = window.f42RelogioReal ? window.f42RelogioReal() : performance.now();');
  assert.match(fonte, /  requestAnimationFrame\(quadro\);\n}\n\n\/\/ O CANHÃO no editor/);
  fonte = fonte.replace(/  requestAnimationFrame\(quadro\);\n}\n\n\/\/ O CANHÃO no editor/,
    '  window.f42Quadro?.(agora, inicioF42);\n$&');
  if (modo === 'perfil' || modo === 'sonda') {
    const pontos = [
      ['piso', '    const camadas = camadasDaPista'],
      ['destaques', '    const destacar = (id'],
      ['turbos', '    for (const t of p.turbos) {'],
      ['paredes', '    if (camadas) ctx.drawImage(camadas.paredes'],
      ['especiais', '    desenharSoltosSimples(ctx, p, paleta, cam.zoom, true);'],
      ['conexões', '    // As conexões:'],
      ['seleção e setas', '    if (setas.length) {'],
      ['interface', '\n  desenharBotoesDoBloco();'],
    ];
    const i = fonte.indexOf('function quadro(agora');
    let quadro = fonte.slice(i);
    for (const [etapa, linha] of pontos) {
      assert(quadro.includes(linha), etapa);
      quadro = quadro.replace(linha, '\n    performance.mark(' + JSON.stringify('f42-etapa:' + etapa) + ');\n' + linha);
    }
    quadro = quadro.replace('  window.f42Quadro?.', '  performance.mark("f42-etapa:fim");\n  window.f42Quadro?.');
    fonte = fonte.slice(0, i) + quadro;
  }
  return fonte + `\nwindow.f42Ed = {
    abrirDefinicao, paraTela, paraMundo, areaLivre, blocoEm, arraste: () => arraste,
    reiniciar: () => {
      arraste = null; zoomSuave = null; pairando = null; mouseNaTela = null;
      ultimoDesenho = { chave: "", quando: 0, analise: null, checkpoints: null };
    }
  };\n`;
}

const cache = new Map();
const servidor = createServer(async (req, res) => {
  try {
    if (req.url === '/fita.html') {
      return res.setHeader('Content-Type', 'text/html').end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>F42</title><body></body></html>');
    }
    const [, id, ...partes] = new URL(req.url, 'http://localhost').pathname.split('/');
    const nome = partes.join('/');
    const base = destinos[id];
    if (!base || !nome || !/^[\w./-]+$/.test(nome) || partes.includes('..')) return res.writeHead(404).end();
    const chave = id + '/' + nome;
    if (!cache.has(chave)) {
      const dado = await readFile(join(base, nome));
      cache.set(chave, /^(editor|externo)\.js$/.test(nome) ? ganchos(nome, dado.toString()) : dado);
    }
    const tipo = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
    res.setHeader('Content-Type', tipo[nome.split('.').at(-1)] || 'application/octet-stream').end(cache.get(chave));
  } catch (erro) {
    if (erro.code !== 'ENOENT') console.error(erro);
    res.writeHead(erro.code === 'ENOENT' ? 404 : 500).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const origem = 'http://127.0.0.1:' + servidor.address().port;

function resumirCPU(p) {
  const nos = new Map(p.nodes.map(n => [n.id, n]));
  const pais = new Map(p.nodes.flatMap(n => (n.children || []).map(filho => [filho, n.id])));
  const perfis = { proprio: {}, chamadorJS: {}, modulos: {} };
  let ativo = 0, ocioso = 0;
  for (const [i, id] of p.samples.entries()) {
    let atual = id;
    const amostra = Math.max(0, p.timeDeltas[i]);
    const topo = nos.get(atual).callFrame;
    if (topo.functionName === '(idle)' || topo.functionName === '(root)') { ocioso += amostra; continue; }
    ativo += amostra;
    let modulo;
    for (; atual; atual = pais.get(atual)) {
      const { url, functionName, lineNumber } = nos.get(atual).callFrame;
      if (!/\/[^/]+\.js$/.test(url)) continue;
      modulo = url.split('/').at(-1);
      const chave = modulo + ':' + (lineNumber + 1) + ' ' + (functionName || '(anônima)');
      const familia = atual === id ? 'proprio' : 'chamadorJS';
      perfis[familia][chave] = (perfis[familia][chave] || 0) + amostra;
      break;
    }
    const nome = modulo || topo.functionName || '(externo)';
    perfis.modulos[nome] = (perfis.modulos[nome] || 0) + amostra;
  }
  return { ...perfis, ativo, ocioso, amostras: p.samples.length };
}

function uniao(eventos) {
  let fim = -Infinity, soma = 0;
  for (const [a, b] of eventos.sort((x, y) => x[0] - y[0])) {
    soma += Math.max(0, b - Math.max(a, fim));
    fim = Math.max(fim, b);
  }
  return soma / 1000;
}

function resumirTrace(eventos) {
  const inicio = eventos.find(e => e.name === 'f42-inicio');
  const fim = eventos.findLast(e => e.name === 'f42-fim')?.ts || eventos.at(-1)?.ts;
  assert(inicio && fim > inicio.ts, 'Trace sem janela do gesto');
  const janelas = eventos.filter(e => e.ph === 'X' && e.dur > 0 && e.ts < fim && e.ts + e.dur > inicio.ts);
  const etapa = {};
  const marcas = eventos.filter(e => e.name.startsWith('f42-etapa:') && e.ts > inicio.ts && e.ts < fim && e.tid === inicio.tid);
  for (let i = 1; i < marcas.length; i++) {
    const a = marcas[i - 1], b = marcas[i], nome = a.name.slice(10);
    if (nome === 'fim') continue;
    etapa[nome] ??= { cpu: 0, parede: 0, chamadas: 0 };
    etapa[nome].parede += (b.ts - a.ts) / 1000;
    if (a.tts !== undefined && b.tts !== undefined) etapa[nome].cpu += (b.tts - a.tts) / 1000;
    etapa[nome].chamadas++;
  }
  const grupos = {
    'raster': /^(RasterTask|RasterizerTaskImpl::RunOnWorkerThread)$/,
    'compositor': /^(Display::DrawAndSwap|SoftwareRenderer::DoDrawQuad|DirectRenderer::DrawFrame|SkiaRenderer::DrawFrame)$/,
    'DOM': /^(UpdateLayoutTree|Layout|PrePaint|Paint)$/,
    'Canvas': /^(Canvas2DLayerBridge::.*|CanvasResourceProvider::RasterRecord|CanvasRenderingContext2D::.*)$/,
  };
  const trace = Object.fromEntries(Object.entries(grupos).map(([nome, re]) => {
    const achou = janelas.filter(e => re.test(e.name));
    return [nome, { ms: uniao(achou.map(e => [Math.max(e.ts, inicio.ts), Math.min(e.ts + e.dur, fim)])),
      eventos: achou.length, tipos: [...new Set(achou.map(e => e.name))] }];
  }));
  return { ms: (fim - inicio.ts) / 1000, trace, etapa };
}

async function coletarTrace(cdp, sessao) {
  const eventos = [];
  cdp.on('Tracing.dataCollected', e => eventos.push(...e.value));
  const final = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.start', { categories: 'toplevel,devtools.timeline,blink.user_timing,cc,viz,disabled-by-default-skia' });
  const resultado = await sessao();
  await cdp.send('Tracing.end');
  await final;
  eventos.sort((a, b) => a.ts - b.ts);
  return { ...resultado, ...resumirTrace(eventos) };
}

function instalarEventos({ prova, fita }) {
  HTMLCanvasElement.prototype.setPointerCapture = () => {};
  if (!prova && (!fita || window === window.top)) return;
  const real = performance.now.bind(performance);
  let t = 100, ultimo = 0, fila = new Map();
  window.requestAnimationFrame = f => { fila.set(++ultimo, f); return ultimo; };
  window.cancelAnimationFrame = id => fila.delete(id);
  window.f42Passo = () => {
    t += 1000 / 60;
    const atual = fila;
    fila = new Map();
    for (const f of atual.values()) f(t);
  };
  if (fita) {
    window.f42RelogioReal = real;
    window.f42ReiniciarRelogio = () => { t = 100; ultimo = 0; fila.clear(); };
    performance.now = () => t;
  } else {
    window.addEventListener('wheel', () => {
      // Só o timestamp capturado pelo handler da roda é fixado à fase do RAF.
      performance.now = () => t;
      queueMicrotask(() => { performance.now = real; });
    }, { capture: true });
  }
}

async function medirFita(browser, sistema, base, ref, opcoes) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
    const p = await c.newPage();
    const erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await c.route('**/*', rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
    await c.addInitScript(instalarEventos, { fita: true });
    await p.goto(origem + '/fita.html');
    await p.evaluate(async refs => {
      const frames = refs.map(ref => {
        const el = document.createElement('iframe');
        el.style.cssText = 'position:absolute;left:0;top:0;width:1280px;height:720px;border:0';
        el.src = '/' + ref + '/index.html';
        const pronto = new Promise(resolve => el.addEventListener('load', resolve, { once: true }));
        document.body.append(el);
        return { pronto, el };
      });
      await Promise.all(frames.map(f => f.pronto));
    }, [base, base, ref]);
    const cdp = await c.newCDPSession(p);
    const { processInfo } = await sistema.send('SystemInfo.getProcessInfo');
    const renderizadores = processInfo.filter(processo => processo.type === 'renderer');
    assert(renderizadores.length, 'Renderizador ausente');
    for (const { id } of renderizadores) execFileSync('taskset', ['-pc', '20', String(id)]);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: opcoes.taxa });
    for (const frame of p.frames().slice(1)) {
      await frame.evaluate(() => document.fonts.ready.then(() => !!window.f42Ed));
      const roteiro = { ...opcoes, fita: true };
      await frame.evaluate(`const preparar = ${preparar.toString()}; (${executar.toString()})(${JSON.stringify(roteiro)})`);
    }
    const replay = giro => p.evaluate(async giro => {
      const instancias = [...document.querySelectorAll('iframe')].map(el => el.contentWindow.f42Fita);
      const porInstancia = [[], [], []];
      const quadros = await Promise.all(instancias.map(f => f.reiniciar()));
      if (new Set(quadros).size !== 1) throw Error('Quantidade de eventos diferente entre variantes');
      for (let i = 0; i < quadros[0]; i++) {
        let ordem = [0, 1, 2].map(k => (k + i + giro) % 3);
        if ((i + giro) % 2) ordem.reverse();
        for (const k of ordem) porInstancia[k].push(instancias[k].passo(i));
      }
      return porInstancia;
    }, giro);
    await replay(0);
    for (let rodada = 1; rodada <= Number(process.env.F42_PARES || 5); rodada++) {
      const amostras = [];
      for (let repeticao = 0; repeticao < 3; repeticao++) {
        await cdp.send('HeapProfiler.collectGarbage');
        amostras.push(await replay(rodada + repeticao));
      }
      assert.deepEqual(erros, []);
      relatar({ base, ref, ...opcoes, rodada, load: loadavg(), amostras });
    }
  } finally {
    await c.close();
  }
}

async function amostra(browser, ref, opcoes) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: opcoes.dpr || 1 });
  try {
    const p = await c.newPage();
    const erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await c.route('**/*', rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
    await c.addInitScript(instalarEventos, { prova: headless });
    await p.goto(origem + '/' + ref + '/index.html');
    const cdp = await c.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: opcoes.taxa });
    await p.evaluate(() => document.fonts.ready.then(() => !!window.f42Ed));
    // Os imports do roteiro seguem a base do documento servido.
    const roteiro = { voltas: 1, ...opcoes, prova: headless, perfil: modo === 'perfil' || modo === 'sonda' };
    await p.evaluate(`const preparar = ${preparar.toString()}; (${executar.toString()})(${JSON.stringify(roteiro)})`);
    const rodar = () => p.evaluate(() => window.f42Rodar());
    let dados;
    if (modo === 'perfil' || modo === 'sonda') {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
      const medir = async () => {
        await cdp.send('Profiler.start');
        const r = await rodar();
        const { profile } = await cdp.send('Profiler.stop');
        return { ...r, cpu: resumirCPU(profile) };
      };
      dados = await coletarTrace(cdp, medir);
    } else dados = await rodar();
    assert.deepEqual(erros, [], ref + ' ' + opcoes.gesto);
    return dados;
  } finally {
    await c.close();
  }
}

const todos = ['peca', 'camera', 'zoom', 'selecionar', 'gerar', 'colar', 'desfazer'];
const gestoFiltro = (process.env.F42_GESTOS || todos.join(',')).split(',');
const filtrado = lista => lista.filter(g => gestoFiltro.includes(g));
const numeros = (process.env.F42_N || '200,500').split(',').map(Number);
try {
  const browser = await chromium.launch({
    executablePath: fileURLToPath(new URL('./chromium.sh', import.meta.url)),
    headless,
    args: ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization',
      '--disable-dev-shm-usage', '--ozone-platform=' + (headless ? 'headless' : 'x11'), '--window-size=1366,800'],
    env: {
      ...process.env,
      F42_CHROMIUM: process.env.F42_CHROMIUM || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome')
    }
  });
  try {
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send('SystemInfo.getInfo');
    const { '2d_canvas': canvas, rasterization: raster } = gpu.featureStatus;
    assert.equal(canvas, 'disabled_software');
    assert.equal(raster, 'disabled_software');
    const scope = execFileSync('systemctl', ['--user', 'show', process.env.F42_SCOPE + '.scope', '-p', 'MemoryMax', '-p', 'ControlGroup'], { encoding: 'utf8' });
    assert.match(scope, /MemoryMax=4294967296/);
    relatar({ modo, canvas, raster, chromium: browser.version(), node: process.version, scope, load: loadavg() });
    if (modo === 'fita') {
      const taxas = (process.env.F42_TAXAS || '4,6').split(',').map(Number);
      for (const taxa of taxas) for (const ref of variantes) {
        const base = ref.endsWith('-original') ? original : otimizado;
        const opcoes = ref.startsWith('conexoes-')
          ? [{ n: 500, gesto: 'camera', perto: true }, { n: 500, gesto: 'zoom', perto: true }, { n: 200, gesto: 'peca', perto: false }]
          : [{ n: 200, gesto: 'selecionar', perto: false }, { n: 500, gesto: 'selecionar', perto: false }];
        for (const caso of opcoes.filter(c => numeros.includes(c.n) && gestoFiltro.includes(c.gesto))) {
          await medirFita(browser, cdp, base, ref, { ...caso, taxa });
        }
      }
    } else if (modo === 'perfil' || modo === 'sonda') {
      const ref = modo === 'sonda' ? (variantes[0] || otimizado) : otimizado;
      for (const n of numeros) for (const gesto of filtrado(todos)) {
        if (n === 500 && gesto === 'colar') continue;
        const dados = await amostra(browser, ref, { n, gesto, taxa: 4, voltas: 1 });
        relatar({ ref, n, gesto, load: loadavg(), ...dados });
      }
      if (modo === 'perfil' && (!process.env.F42_GESTOS || gestoFiltro.includes('maratona'))) {
        for (const gesto of ['maratona', 'maratona-camera', 'maratona-zoom']) {
          const dados = await amostra(browser, ref, { n: 200, gesto, taxa: 4 });
          relatar({ ref, gesto, load: loadavg(), ...dados });
        }
      }
    } else if (modo === 'prova') {
      let falhas = 0;
      const base = process.env.F42_BASE || original;
      const casos = (process.env.F42_CASOS || 'longe,perto,mista').split(',');
      const chave = (ref, caso, n, gesto) => [ref, caso, n, gesto].join('/');
      const retomar = process.env.F42_RETOMAR;
      const feitas = new Set();
      if (retomar) {
        for (const linha of (await readFile(retomar, 'utf8')).trim().split('\n')) {
          const d = JSON.parse(linha);
          if (d.base === base && !d.divergencias.length) feitas.add(chave(d.ref, d.caso, d.n, d.gesto));
        }
      }
      for (const caso of casos) for (const n of numeros) for (const gesto of filtrado(todos)) {
        if (n === 500 && gesto === 'colar' || caso !== 'longe' && ['gerar', 'colar'].includes(gesto)) continue;
        const faltando = variantes.filter(ref => !feitas.has(chave(ref, caso, n, gesto)));
        if (!faltando.length) continue;
        const opcoes = { n, gesto, taxa: 4, perto: caso !== 'longe', mistura: caso === 'mista',
          dpr: caso === 'mista' ? 2 : 1, setas: caso === 'mista' };
        const a = await amostra(browser, base, opcoes);
        for (const ref of faltando) {
          const b = await amostra(browser, ref, opcoes);
          assert.equal(a.estados.length, b.estados.length);
          const divergencias = [];
          for (let i = 0; i < a.estados.length; i++) {
            const x = a.estados[i], y = b.estados[i];
            if (JSON.stringify(x) !== JSON.stringify(y)) divergencias.push({ i, quadro: x.nome, pixels: x.hash !== y.hash, estado: x.estado !== y.estado });
          }
          falhas += divergencias.length;
          relatar({ base, ref, caso, n, gesto, quadros: a.estados.length, divergencias, a: a.estados, b: b.estados });
        }
      }
      if (falhas) process.exitCode = 2;
    } else {
      const base = process.env.F42_BASE || otimizado;
      const casos = (process.env.F42_CASOS || 'longe,perto').split(',');
      const taxas = (process.env.F42_TAXAS || '4,6').split(',').map(Number);
      const pares = Number(process.env.F42_PARES || 5);
      for (let rodada = 1; rodada <= pares; rodada++) for (const taxa of (rodada % 2 ? taxas : [...taxas].reverse())) {
        for (const caso of casos) for (const n of numeros) for (const gesto of filtrado(todos)) {
          if (n === 500 && gesto === 'colar') continue;
          const opcoes = { n, gesto, taxa, perto: caso === 'perto', cadencia: process.env.F42_CADENCIA === '1' };
          const plano = process.env.F42_PLANO;
          const selecionadas = variantes.filter(ref => {
            const conexoes = ref.startsWith('conexoes-');
            if (plano === 'rascunho') {
              return conexoes ? caso === 'perto' && gesto === 'camera' && n === 500
                : caso === 'longe' && gesto === 'selecionar' && n === 500;
            }
            if (plano !== 'editor') return true;
            if (conexoes) return gesto === 'camera' ||
              gesto === 'zoom' && caso === 'perto' && n === 500 ||
              gesto === 'peca' && caso === 'longe' && n === 200;
            return caso === 'longe' && (gesto === 'selecionar' || gesto === 'peca' && n === 500);
          });
          if (!selecionadas.length) continue;
          const ordem = [
            { lado: 'A1', ref: base },
            ...selecionadas.map(ref => ({ lado: 'B', ref })),
            { lado: 'A2', ref: base },
          ];
          if (rodada % 2 === 0) ordem.reverse();
          for (const [el, { lado, ref }] of ordem.entries()) {
            const dados = await amostra(browser, ref, opcoes);
            relatar({ rodada, taxa, n, gesto, caso, base, ref, lado, el, load: loadavg(), ...dados });
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  await new Promise(resolve => servidor.close(resolve));
}
