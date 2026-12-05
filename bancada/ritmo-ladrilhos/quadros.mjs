import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const temp = process.env.F34_TEMP;
assert(temp, 'Informe F34_TEMP com os arquivos de cada versão');
const bancada = fileURLToPath(new URL('../', import.meta.url));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ||
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'));
const versoes = (process.argv[2] || 'original,original-recorte').split(',');
const pistas = (process.argv[3] || 'apocalipse,cima4').split(',');
const bin = process.env.F34_CHROMIUM || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const wrapper = process.env.F35_WRAPPER;
assert(wrapper, 'Informe F35_WRAPPER com o lançador systemd da F35');
assert.equal(versoes.length, 2);
const servidor = createServer(async (req, res) => {
  if (req.url === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><meta charset="utf-8">');
  const [, base, ...partes] = new URL(req.url, 'http://localhost').pathname.split('/');
  const arq = partes.join('/');
  if (!/^[\w./-]+$/.test(arq) || partes.includes('..') || (base !== 'apoio' && !versoes.includes(base))) return res.writeHead(404).end();
  try {
    const dados = await readFile(join(base === 'apoio' ? bancada : join(temp, 'versoes', base), arq));
    res.writeHead(200, { 'Content-Type': arq.endsWith('.json') ? 'application/json' : 'text/javascript' }).end(dados);
  } catch (erro) {
    if (erro.code !== 'ENOENT') console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const origem = `http://127.0.0.1:${servidor.address().port}`;
const args = ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface'];
const perfil = 'pixel';
let browser;
try {
  browser = await chromium.launch({ executablePath: wrapper, headless: true, args,
    env: { ...process.env, F34_BIN: bin, F34_CPUS: '4-11', F34_PERFIL: `quadros-${perfil}` } });
  const limite = execFileSync('systemctl', ['--user', 'show', `gude-f35-quadros-${perfil}.scope`,
    '--property=MemoryMax', '--value'], { encoding: 'utf8' }).trim();
  assert.equal(limite, '4294967296');
  const info = await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo');
  const canvas = info.gpu.featureStatus['2d_canvas'];
  const raster = info.gpu.featureStatus.rasterization;
  const renderer = info.gpu.auxAttributes.glRenderer;
  assert(canvas === 'enabled' && /NVIDIA/i.test(renderer));
  console.log(JSON.stringify({ perfil, chromium: browser.version(), canvas, raster, renderer, limite, versoes, pistas }));
  for (const pista of pistas) {
    const n = pista === 'cima4' ? 1000 : 200;
    const vistas = ['toda', 'zoom', 'arrasto', 'zoom-arrasto'];
    for (const vista of vistas) for (const dpr of [1, 2]) {
      const amostras = [];
      for (const versao of versoes) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
        try {
          const page = await context.newPage();
          const erros = [];
          page.on('pageerror', erro => erros.push(erro.message));
          await context.route('**/*', rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
          await page.goto(origem);
          const resultado = await page.evaluate(async ({ versao, pista, n, vista, dpr }) => {
            const { prepararQueda } = await import('/apoio/queda/queda.mjs');
            const { agendar } = await import('/apoio/queda/agendador.mjs');
            const imp = arq => import(`/${versao}/${arq}`);
            const ler = arq => fetch(`/apoio/pistas-teste/${arq}.json`).then(r => r.json());
            const { F, pista: P, sim } = await prepararQueda(imp, ler, pista, n);
            const B = await imp('blocos.js'), D = await imp('desenho.js');
            const analise = B.montarPista(B.PISTAS_OFICIAIS[pista] || await ler(pista), { quantas: 1000 });
            const agenda = agendar({ ...analise, pista: P }, B, F.PASSO, { primeiraQueda: 8, intervalo: 10 });
            sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
            F.largar(sim);
            const largura = 800 * dpr, altura = 500 * dpr;
            const canvas = document.createElement('canvas');
            canvas.width = largura;
            canvas.height = altura;
            canvas.style.cssText = `display:block;width:${largura / dpr}px;height:${altura / dpr}px`;
            document.body.style.margin = '0';
            document.body.append(canvas);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const desenho = D.criarDesenho(P, { ...D.VISUAL_PADRAO, tema: P.tema });
            const { x1, x2, y1, y2 } = P.caixa;
            const toda = { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: Math.min(largura / dpr / (x2 - x1 + 200), altura / dpr / (y2 - y1 + 200)) };
            const primeira = P.blocos.find(b => b.id === agenda.cortes[0].id);
            const foco = primeira.caminho[Math.floor(primeira.caminho.length / 2)];
            const hash = async () => new Uint8Array(await crypto.subtle.digest('SHA-256', ctx.getImageData(0, 0, largura, altura).data)).toHex();
            const quadros = [];
            for (let i = -3; i <= 41; i++) {
              if (i > 0) {
                F.passo(sim);
                agenda.avancar(sim, F, i, true);
              }
              const t = 1500 + i * 1000 / 60;
              const cam = vista === 'toda' ? toda : {
                x: foco[0] + (vista.includes('arrasto') ? i * 29.375 : 0.137),
                y: foco[1] + (vista.includes('arrasto') ? i * 8.625 : -0.315),
                zoom: vista.includes('zoom') ? 0.3 + 0.22 * (1 + Math.sin(i / 4.6)) : 0.473,
              };
              desenho.queda = i > 0 ? agenda.quadro(sim, i) : null;
              // O mesmo relógio dita o orçamento de ladrilhos, o zoom e a animação em cada lado.
              Object.defineProperty(performance, 'now', { configurable: true, value: () => t });
              try {
                D.desenharQuadro(desenho, ctx, cam, largura, altura, dpr, sim, 0.375, t);
              } finally {
                delete performance.now;
              }
              quadros.push({ i, tremendo: desenho.queda?.tremendo.length ?? 0, fotos: desenho.fotos?.size ?? 0,
                hash: await hash() });
            }
            const assinatura = F.assinatura(sim);
            F.liberar(sim);
            canvas.width = 1;
            return { assinatura, quadros };
          }, { versao, pista, n, vista, dpr });
          assert.deepEqual(erros, []);
          amostras.push(resultado);
        } finally {
          await context.close();
        }
      }
      assert.equal(amostras[0].assinatura, amostras[1].assinatura);
      const original = amostras[0].quadros;
      const diferentes = original.flatMap((q, i) => q.hash === amostras[1].quadros[i].hash ? [] : [q.i]);
      console.log(JSON.stringify({ perfil, pista, n, vista, dpr, quadros: original.length,
        tremor: original.filter(q => q.tremendo).length, fade: original.filter(q => q.fotos).length,
        assinatura: amostras[0].assinatura, diferentes }));
      if (diferentes.length) process.exitCode = 1;
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => servidor.close(resolve));
}
