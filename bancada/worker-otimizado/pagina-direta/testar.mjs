import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import { copiarPixels, instalarRelogio } from './superficies.mjs';

const [ref, saida, ...perfis] = process.argv.slice(2);
const urlBase = '/gude-gude-editor/';
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const temporario = process.env.F45_TEMP;
const nome = process.env.F45_SCOPE;
const cpus = process.env.F45_CHROMIUM_CPUS ?? '4-11';
const bin = process.env.F34_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const playwright = process.env.PLAYWRIGHT_CORE ?? join(homedir(),
  '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const { chromium } = await import(playwright);

const arquivos = new Map();
const servidor = createServer((req, res) => {
  const caminho = new URL(req.url, 'http://127.0.0.1').pathname;
  if (!caminho.startsWith(urlBase)) return res.writeHead(404).end();
  const arquivo = caminho.slice(urlBase.length) + (caminho.endsWith('/') ? 'index.html' : '');
  if (!/^[\w./-]+$/.test(arquivo) || arquivo.split('/').includes('..')) return res.writeHead(404).end();
  try {
    if (!arquivos.has(arquivo)) {
      const bytes = execFileSync('git', ['show', `${ref}:${arquivo}`], { maxBuffer: 32 * 1024 * 1024 });
      arquivos.set(arquivo, bytes);
    }
    return res.setHeader('Content-Type', tipos[extname(arquivo)] ?? 'application/octet-stream').end(arquivos.get(arquivo));
  } catch {
    return res.writeHead(404).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${servidor.address().port}${urlBase}`;

async function comparar({ passo, agora, cortar }) {
  const lados = [...document.querySelectorAll('iframe')].map(el => el.contentWindow);
  const capturas = [];
  for (const w of lados) {
    const { fisica, blocos, desenhar, desenharWorker } = w.f45;
    const teste = w.testeDoEditor, sim = teste.sim;
    const el = w.document.getElementById('teste-tela');
    if (cortar) {
      const alvo = teste.pista.blocos.find(b => !blocos.ehComeco(b.tipo) && !blocos.BLOCOS[b.tipo].final);
      const ids = new Set([alvo.id]);
      if (teste.motor) await teste.motor.derrubarBlocos(ids); else fisica.derrubarBlocos(sim, ids);
    }
    if (passo === 0) {
      const { x1, y1, x2, y2 } = teste.pista.caixa;
      teste.cam.x = (x1 + x2) / 2; teste.cam.y = (y1 + y2) / 2;
      teste.cam.zoom = Math.min(el.clientWidth / (x2 - x1 + 200), el.clientHeight / (y2 - y1 + 200));
    } else {
      if (teste.motor) { const espera = teste.motor.avancar(); if (espera && !await espera) throw Error('Worker não avançou'); }
      else fisica.passo(sim);
      if (passo >= 4 && passo <= 8) teste.cam.zoom *= 1.15;
      if (passo >= 7) { teste.cam.x += 21.375; teste.cam.y -= 10.625; }
    }
    teste.pausado = true; teste.acumulado = fisica.PASSO * 0.375; teste.ultimo = agora;
    w.performance.now = () => agora;
    if (teste.motor) await desenharWorker(agora); else desenhar(agora);
    const rgba = window.f45Copiar(el);
    const pose = sim.bolinhas.map(b => [b.x,b.y,b.g,b.ax,b.ay,b.ag,b.viva,b.chegou]);
    capturas.push({ rgba, passo: sim.passos, pose: JSON.stringify(pose), tela: [el.width, el.height] });
  }
  const [a, b] = capturas;
  if (String(a.tela) !== String(b.tela) || a.passo !== b.passo) throw Error(JSON.stringify(capturas.map(({ tela, passo }) => ({ tela, passo }))));
  let pixels = 0, maxCanal = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    const delta = Math.max(...[0,1,2,3].map(k => Math.abs(a.rgba[i+k] - b.rgba[i+k])));
    pixels += Number(delta !== 0); maxCanal = Math.max(delta, maxCanal);
  }
  const hashes = await Promise.all(capturas.map(async ({ rgba }) => new Uint8Array(await crypto.subtle.digest('SHA-256', rgba)).toHex()));
  return { passo: a.passo, tela: a.tela, pixels, maxCanal, hashes, poseIgual: a.pose === b.pose };
}

try {
  for (const id of perfis) {
    const [perfil, escala] = id.split('-');
    const dpr = Number(escala), gpu = perfil === 'a';
    const flags = gpu
      ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
      : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
    const navegador = await chromium.launch({ executablePath: join(temporario, 'chromium.sh'), headless: false,
      args: [...flags, '--ozone-platform=x11', '--window-size=1366,850'],
      env: { ...process.env, F34_BIN: bin, F34_CPUS: cpus, F34_TEMP: temporario, F34_PERFIL: id } });
    try {
      const cdp = await navegador.newBrowserCDPSession();
      const { gpu: { featureStatus, auxAttributes } } = await cdp.send('SystemInfo.getInfo');
      const canvas = featureStatus['2d_canvas'], raster = featureStatus.rasterization, renderer = auxAttributes.glRenderer;
      const backend = gpu ? 'enabled' : 'disabled_software';
      assert.equal(canvas, backend);
      assert.equal(raster, backend);
      assert.match(renderer, gpu ? /NVIDIA/i : /SwiftShader/i);
      const memoryMax = execFileSync('systemctl', ['--user', 'show', `${nome}-${id}.scope`, '-p', 'MemoryMax', '--value'], { encoding: 'utf8' }).trim();
      assert.equal(memoryMax, '4294967296');
      for (const pista of ['cima4']) for (const modo of ['simples', '3d']) for (const worker of [false, true]) for (const queda of [false, true]) {
        const pagina = await navegador.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
        const erros = [];
        const tomadas = [];
        try {
          pagina.on('pageerror', erro => erros.push(erro.message));
          await pagina.route('**/*', async rota => {
            const endereco = rota.request().url();
            if (!endereco.startsWith(url)) return rota.abort();
            if (!endereco.endsWith('/externo.js')) return rota.continue();
            const resposta = await rota.fetch();
            const js = await resposta.text();
            return rota.fulfill({ response: resposta, body: js + `\nwindow.f45 = { desenhar: desenharQuadroDoTeste, desenharWorker: typeof desenharQuadroDoWorker === "function" ? desenharQuadroDoWorker : null,\n` +
              `  fisica: await import('./fisica.js'), blocos: await import('./blocos.js') };\n` });
          });
          await pagina.addInitScript(instalarRelogio);
          await pagina.goto(url);
          await pagina.evaluate(codigo => { window.f45Copiar = (0, eval)(`(${codigo})`); }, copiarPixels.toString());
          await pagina.locator('#pista').selectOption(pista);
          await pagina.locator('#modo').selectOption(modo);
          await pagina.locator('#bolinhas').selectOption('1000');
          await pagina.locator('#worker').setChecked(worker);
          await pagina.locator('#ensaio').selectOption('vivo');
          await pagina.evaluate(async () => {
            const quadros = [...document.querySelectorAll('iframe')];
            for (let i = 0; i < 240; i++) {
              const lados = quadros.map(q => q.contentWindow);
              if (lados.every(w => w.f45 && w.testeDoEditor?.sim)) {
                lados.forEach(w => w.f42Passo());
                return;
              }
              await new Promise(resolve => setTimeout(resolve, 25));
            }
            throw Error('Quadros da demo não abriram');
          });
          await pagina.waitForFunction(() => !document.querySelector('#largar').disabled);
          await pagina.locator('#largar').click();
          await pagina.waitForFunction(() => [...document.querySelectorAll('iframe')].every(q => q.contentWindow.testeDoEditor.sim?.largou), null, {timeout: 30000, polling: 50});
          const workerAtivo = await pagina.evaluate(() => [...document.querySelectorAll('iframe')].map(q => !!q.contentWindow.testeDoEditor.motor));
          assert.deepEqual(workerAtivo, [false, worker]);
          for (let i = 0; i < 16; i++) {
            tomadas.push(await pagina.evaluate(comparar, { passo: i, agora: 2000 + i * 1000 / 60, cortar: queda && i === 10 }));
          }
          assert.deepEqual(erros, []);
        } finally {
          appendFileSync(saida, JSON.stringify({ ref, perfil, dpr, canvas, raster, renderer, chromium: navegador.version(),
            memoryMax, cpus, pista, modo, worker, queda, erros, tomadas }) + '\n');
          await pagina.close();
        }
        assert.equal(tomadas.length, 16);
        assert(tomadas.every(t => t.pixels === 0 && t.poseIgual), `${perfil}-${dpr} ${pista}/${modo}`);
      }
    } finally { await navegador.close(); }
  }
  if (process.env.F45_SMOKE === '1') {
    const arquivo = join(temporario, 'pages.mjs');
    writeFileSync(arquivo, execFileSync('git', ['show', `${ref}:bancada/pages.mjs`]));
    const { stdout } = await promisify(execFile)(process.execPath, [arquivo, url], { env: {
      ...process.env, PLAYWRIGHT_MODULE: join(playwright, '..'), CHROMIUM: join(temporario, 'chromium.sh'),
      CHROMIUM_GPU: 'vulkan', GUDE_JANELA: '1', F34_BIN: bin, F34_CPUS: cpus, F34_PERFIL: 'smoke', F34_TEMP: temporario,
    } });
    writeFileSync(join(temporario, 'pages-smoke.jsonl'), stdout);
  }
} finally { servidor.close(); }
