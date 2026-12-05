import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const temp = process.env.F34_TEMP;
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'));
const bin = process.env.F34_CHROMIUM ??
  join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const servidor = createServer(async (req, res) => {
  const nome = new URL(req.url, 'http://localhost').pathname;
  if (nome === '/') return res.setHeader('Content-Type', 'text/html').end('<!doctype html>');
  try {
    const apoio = nome.startsWith('/apoio/');
    const arquivo = apoio ? 'bancada/' + nome.slice(7) : 'versoes/' + nome.slice(1);
    const tipo = nome.endsWith('.json') ? 'application/json' : nome.endsWith('.js') || nome.endsWith('.mjs') ? 'text/javascript' : 'application/octet-stream';
    const bytes = await readFile(join(temp, arquivo));
    res.setHeader('Content-Type', tipo).end(bytes);
  } catch { res.writeHead(404).end(); }
});
servidor.listen(0, '127.0.0.1');
await once(servidor, 'listening');
const url = `http://127.0.0.1:${servidor.address().port}`;
const gpuReal = process.env.F38_PIXEL_GPU === '1';
const perfil = gpuReal ? 'pixel-gpu' : 'pixel';
const args = gpuReal
  ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
  : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
let browser, divergencias = 0;
try {
  browser = await chromium.launch({ executablePath: join(temp, 'bancada/pc-fraco/chromium.sh'), headless: true, args,
    env: { ...process.env, F34_BIN: bin, F34_CPUS: '4-11', F34_PERFIL: perfil } });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send('SystemInfo.getInfo');
  const canvas = gpu.featureStatus['2d_canvas'];
  const raster = gpu.featureStatus.rasterization;
  const renderer = gpu.auxAttributes.glRenderer;
  if (gpuReal) {
    assert.equal(canvas, 'enabled');
    assert.equal(raster, 'enabled');
    assert.match(renderer, /NVIDIA/);
  } else {
    assert.equal(canvas, 'disabled_software');
    assert.equal(raster, 'disabled_software');
  }
  const prefixo = process.env.F38_ESCOPO;
  const memoryMax = prefixo && execFileSync('systemctl', ['--user', 'show', `${prefixo}-${perfil}.scope`,
    '-p', 'MemoryMax', '--value'], { encoding: 'utf8' }).trim();
  if (prefixo) assert.equal(memoryMax, '4294967296');
  console.log(JSON.stringify({ chromium: browser.version(), canvas, raster, renderer, memoryMax }));
  const [base, candidata, pistas = 'cima1,cima4', contagens = '200,1000', dprs = '1,2'] = process.argv.slice(2);
  for (const pista of pistas.split(',')) for (const n of contagens.split(',').map(Number)) for (const dpr of dprs.split(',').map(Number)) {
    const p = await browser.newPage();
    const erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await p.route('**/*', r => r.request().url().startsWith(url + '/') ? r.continue() : r.abort());
    try {
      await p.goto(url);
      for (const queda of [false, true]) {
        const resultado = await p.evaluate(async ({ base, candidata, pista, n, dpr, queda, opaco, refazer }) => {
          const { prepararQueda } = await import('/apoio/queda/queda.mjs');
          const { agendar } = await import('/apoio/queda/agendador.mjs');
          const B = await import(`/${base}/blocos.js`);
          const D = await Promise.all([base, candidata].map(v => import(`/${v}/desenho.js`)));
          const importar = f => import(`/${base}/${f}`);
          const ler = f => fetch(`/apoio/pistas-teste/${f}.json`).then(r => r.json());
          const { pista: p, sim, F } = await prepararQueda(importar, ler, pista, n);
          const analise = B.montarPista(B.PISTAS_OFICIAIS[pista], { quantas: 1000 });
          const agenda = agendar({ ...analise, pista: p }, B, F.PASSO, { primeiraQueda: 12, intervalo: 23 });
          if (sim.bolinhas.length !== n) throw Error('Contagem de bolinhas');
          sim.bolinhas.forEach((bolinha, i) => { bolinha.skin = 1 + i % 5; });
          const largura = 800 * dpr, altura = 500 * dpr;
          const caixas = D.map(d => {
            const canvas = document.createElement('canvas');
            canvas.width = largura; canvas.height = altura;
            const ctx = canvas.getContext('2d', { alpha: !opaco });
            const copia = new OffscreenCanvas(largura, altura).getContext('2d', { willReadFrequently: true });
            return { d, ctx, copia, desenho: d.criarDesenho(p, { ...d.VISUAL_PADRAO, tema: p.tema }) };
          });
          const [x, y] = agenda.cortes[0].foco;
          const { x1, y1, x2, y2 } = p.caixa;
          const zoomToda = Math.min(800 / (x2 - x1 + 200), 500 / (y2 - y1 + 200));
          const camToda = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: zoomToda };
          const falhas = [], fases = {};
          let id = 0, tremor = 0, cortes = 0, fade = 0;
          F.largar(sim);
          try {
            for (const perto of [true, false]) {
              for (let i = 0; i < 43; i++) {
                F.passo(sim);
                if (queda && agenda.avancar(sim, F, sim.passos, true)) cortes++;
                const ag = queda ? agenda.quadro(sim, sim.passos) : null;
                if (ag?.tremendo.length) tremor++;
                if (ag?.caidos.size && [...ag.hora.values()].some(h => ag.agora - h < .25)) fade++;
                const agora = 1800 + id * (1000 / 60);
                const fase = i < 5 || i >= 38 ? 'parado' : i < 19 ? 'zoom' : 'arrasto';
                const zoom = (perto ? .49 : zoomToda) * (i < 5 ? 1 : i < 19 ? 1.12 ** Math.min(i - 4, 19 - i) : 1.12);
                const cam = perto ? { x, y, zoom } : { ...camToda, zoom };
                if (fase === 'arrasto') { cam.x += (i - 18) * 11.137 / (perto ? 1 : zoomToda * 4); cam.y -= (i - 18) * 4.873 / (perto ? 1 : zoomToda * 4); }
                const rgbs = [];
                for (const {d, ctx, copia, desenho} of caixas) {
                  desenho.queda = ag;
                  if (refazer && [3, 4, 41, 42].includes(i)) {
                    for (const ladrilho of desenho.ladrilhos.values()) ladrilho.velho = true;
                  }
                  Object.defineProperty(performance, 'now', { configurable: true, value: () => agora });
                  try { d.desenharQuadro(desenho, ctx, cam, largura, altura, dpr, sim, .375, agora); }
                  finally { delete performance.now; }
                  copia.drawImage(ctx.canvas, 0, 0);
                  rgbs.push(new Uint32Array(copia.getImageData(0, 0, largura, altura).data.buffer));
                }
                let diferentes = 0, primeiro = null;
                for (let j = 0; j < rgbs[0].length; j++) {
                  if (rgbs[0][j] === rgbs[1][j]) continue;
                  diferentes++;
                  primeiro ??= [j % largura, Math.floor(j / largura), rgbs[0][j].toString(16), rgbs[1][j].toString(16)];
                }
                id++;
                fases[fase] = (fases[fase] ?? 0) + 1;
                if (diferentes) falhas.push({ quadro: id, passo: sim.passos, perto, fase, diferentes, primeiro });
              }
            }
            return { pista, n, dpr, queda, quadros: id, fases, tremor, cortes, fade, diferentes: falhas.length, falhas };
          } finally {
            F.liberar(sim);
            for (const {d, ctx, desenho} of caixas) { d.liberarDesenho(desenho); ctx.canvas.width = 0; }
          }
        }, { base, candidata, pista, n, dpr, queda,
          opaco: process.env.F37_ALPHA_OPACO === '1', refazer: process.env.F38_REFAZER === '1' });
        if (queda) assert(resultado.tremor && resultado.cortes && resultado.fade);
        divergencias += resultado.diferentes;
        console.log(JSON.stringify(resultado));
      }
      assert.deepEqual(erros, []);
    } finally { await p.close(); }
  }
  process.exitCode = divergencias ? 1 : 0;
} finally {
  await browser?.close();
  servidor.close();
}
