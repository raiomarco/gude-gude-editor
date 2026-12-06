import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { homedir, loadavg } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [perfil, plano] = process.argv.slice(2);
const perfis = { surge: [1, true, '4-11', '8'], a: [4, true, '4-11', '8'], b: [4, false, '20-27', '24'] };
const [taxa, gpuReal, cpus, cpuRenderizador] = perfis[perfil];
const pasta = process.env.F34_TEMP;
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'));
const bin = process.env.F34_CHROMIUM ??
  join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const rodadas = Number(process.env.F51_RODADAS_FITA ?? 5);
const quadros = Number(process.env.F51_QUADROS ?? 24);
const n = 1000, w = 1280, h = 720;
const ids = ['original', 'aa', 'restaurada', 'v27'];
const casos = JSON.parse(await readFile(plano)).filter(item => !item.perfis || item.perfis.includes(perfil));
const emitir = dados => console.log(JSON.stringify({ perfil, ...dados }));

function instrumentarSimples(texto) {
  const cabecalho = 'function desenharSimples(sim, fracao, dpr, agora) {';
  const estado = 'const p = teste.pista, paleta = paletaDoTema(p.tema), cam = teste.cam, z = cam.zoom * dpr, w = tela.width, h = tela.height;';
  assert(texto.includes(cabecalho) && texto.includes(estado), 'Desenho simples sem pontos de instrumentação');
  return texto.replace(cabecalho, cabecalho.replace('agora)', 'agora, ambiente = null)'))
    .replace(estado, 'const p = ambiente?.pista ?? teste.pista, cam = ambiente?.cam ?? teste.cam;\n' +
      '  const ctxF51 = ambiente?.ctx ?? ctx, camadaF51 = ambiente?.camada ?? camadasDoTeste;\n' +
      '  const paleta = paletaDoTema(p.tema), z = cam.zoom * dpr, w = ctxF51.canvas.width, h = ctxF51.canvas.height;')
    // A função original segue usando o estado da janela. A fita injeta só o estado de desenho.
    .replace(/(const paleta = paletaDoTema\(p.tema\), z = cam.zoom \* dpr, w = ctxF51.canvas.width, h = ctxF51.canvas.height;)([\s\S]*?)\n\}/,
      (_, linha, corpo) => linha + corpo.replace(/\bctx\b/g, 'ctxF51').replace(/\bcamadasDoTeste\b/g, 'camadaF51') + '\n}')
    + '\nwindow.f51CriarSimples = ctx => {\n' +
      '  const camada = fazerCamadas();\n' +
      '  return (sim, pista, cam, dpr, agora) => desenharSimples(sim, .375, dpr, agora, { ctx, pista, cam, camada });\n' +
      '};\n';
}

const tipos = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
  css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
const fontes = new Map();
const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  if (url === '/') return res.setHeader('Content-Type', 'text/html').end('<!doctype html><body>');
  if (!/^\/[\w.-]+(?:\/[\w.-]+)+$/.test(url) || url.split('/').includes('..')) return res.writeHead(404).end();
  const [, id, ...partes] = url.split('/');
  if (id !== 'apoio' && !ids.includes(id)) return res.writeHead(404).end();
  const nome = partes.join('/');
  try {
    if (!fontes.has(url)) {
      const local = id === 'apoio' ? nome === 'quadros.mjs' ? nome : join('bancada', nome) :
        join(id === 'aa' ? 'original' : id, nome);
      let bytes = await readFile(join(pasta, local));
      if (nome === 'externo.js' && id !== 'apoio') bytes = instrumentarSimples(bytes.toString());
      fontes.set(url, bytes);
    }
    res.setHeader('Content-Type', tipos[nome.split('.').at(-1)] ?? 'application/octet-stream').end(fontes.get(url));
  } catch (erro) {
    if (erro.code !== 'ENOENT') console.error(erro);
    res.writeHead(erro.code === 'ENOENT' ? 404 : 500).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const origem = `http://127.0.0.1:${servidor.address().port}`;
const args = gpuReal
  ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
  : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
args.push('--ozone-platform=x11', '--window-size=1366,800');
const scope = `gude-f66-fita-${perfil}`;
let browser;
try {
  browser = await chromium.launch({
    executablePath: fileURLToPath(new URL('chromium.sh', import.meta.url)),
    headless: false, args, env: { ...process.env, F51_SCOPE: scope, F34_BIN: bin, F34_CPUS: cpus },
  });
  const sistema = await browser.newBrowserCDPSession();
  const { gpu } = await sistema.send('SystemInfo.getInfo');
  const { '2d_canvas': canvas, rasterization: raster } = gpu.featureStatus;
  const renderer = gpu.auxAttributes.glRenderer;
  assert.equal(canvas, gpuReal ? 'enabled' : 'disabled_software');
  assert.equal(raster, gpuReal ? 'enabled' : 'disabled_software');
  assert.match(renderer, gpuReal ? /NVIDIA/i : /SwiftShader/i);
  const limite = execFileSync('systemctl', ['--user', 'show', scope + '.scope', '-p', 'MemoryMax', '--value'], { encoding: 'utf8' }).trim();
  assert.equal(limite, '4294967296');
  emitir({ tipo: 'ambiente', canvas, raster, renderer, cpus, cpuRenderizador, taxa, chromium: browser.version(),
    node: process.version, limite, n, w, h, quadros, rodadas, inicio: new Date().toISOString() });
  for (const { caso } of casos) {
    const [tipo, pista, , modo, dprTexto] = caso.split('/');
    if (!['normal', 'queda'].includes(tipo)) continue;
    const dpr = Number(dprTexto);
    const pagina = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const erros = [];
    pagina.on('pageerror', erro => erros.push(erro.message));
    try {
      await pagina.route('**/*', r => r.request().url().startsWith(origem + '/') ? r.continue() : r.abort());
      await pagina.goto(origem);
      const fita = await pagina.evaluate(async op => (await import('/apoio/quadros.mjs')).preparar(op), {
        base: 'original', ids, w, h, dpr, n, quadros, flush: 'pixel', modo,
        cena: pista === 'cima4' ? 'f35' : 'a8', vista: tipo === 'queda' ? 'toda' : 'toda-normal', pista,
      });
      const esperado = tipo === 'queda' ? 2 : 0;
      if (esperado) assert(fita.cobertura.cortes >= esperado);
      else assert.equal(fita.cobertura.cortes, 0);
      const { processInfo } = await sistema.send('SystemInfo.getProcessInfo');
      const renderizadores = processInfo.filter(p => p.type === 'renderer');
      assert(renderizadores.length);
      for (const { id } of renderizadores) execFileSync('taskset', ['-pc', cpuRenderizador, String(id)]);
      const cdp = await pagina.context().newCDPSession(pagina);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
      emitir({ tipo: 'config', caso, fita });
      for (let rodada = 0; rodada <= rodadas; rodada++) {
        const tomadas = await pagina.evaluate(({ ids, rodada }) => f40Entrelaçar(ids, rodada), { ids, rodada });
        for (const medida of tomadas) assert.equal(medida.quadrosMs.length, quadros);
        assert.deepEqual(erros, []);
        if (rodada) emitir({ tipo: 'tomada', caso, rodada, ids, tomadas, carga: loadavg() });
      }
    } catch (erro) {
      emitir({ tipo: 'erro', caso, erro: erro.stack });
      throw erro;
    } finally {
      await pagina.close();
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => servidor.close(resolve));
}
