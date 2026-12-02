// Requer Playwright e Chromium com ANGLE/Vulkan. O servidor só escuta em localhost.
// taskset -c 28,29 node bancada/auditoria/medir-desenho-gpu.mjs
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const raiz = fileURLToPath(new URL('../../', import.meta.url));
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const log = (linha) => console.log(JSON.stringify(linha));
const arquivos = new Map();

function trocar(texto, de, para) {
  assert.ok(texto.includes(de), `Âncora de instrumentação ausente: ${de}`);
  return texto.replace(de, para);
}

const servidor = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    const nome = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
    const arquivo = path.resolve(raiz, '.' + nome);
    if (!arquivo.startsWith(raiz) || arquivo.startsWith(raiz + '.')) throw new Error('fora da bancada');
    if (!arquivos.has(nome)) {
      let dados = await fs.readFile(arquivo);
      if (nome === '/externo.js') dados += '\nexport { desenharSimples };\n';
      if (nome === '/desenho.js') {
        dados = trocar(dados.toString(), 't = { canvas: c, S, W, i, j };', 'd.a2Novos = (d.a2Novos || 0) + 1;\n  t = { canvas: c, S, W, i, j };');
        dados = trocar(dados, 'const faltou = faltam.length > 0;', 'const faltou = faltam.length > 0;\n  if (faltou) d.a2Frios = (d.a2Frios || 0) + 1;');
        dados = trocar(dados, 'd.atlas = { chave,', 'd.a2Atlas = (d.a2Atlas || 0) + 1;\n  d.atlas = { chave,');
      }
      arquivos.set(nome, dados);
    }
    res.setHeader('Content-Type', tipos[path.extname(nome)] || 'application/octet-stream');
    res.end(arquivos.get(nome));
  } catch (erro) {
    if (erro.code !== 'ENOENT') console.error(erro.message);
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${servidor.address().port}/`;
let navegador;

async function pagina(dpr) {
  const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  const erros = [];
  page.on('pageerror', (erro) => erros.push(erro.message));
  await page.route('**/*', (rota) => rota.request().url().startsWith(url) ? rota.continue() : rota.abort());
  await page.goto(url);
  await page.evaluate(async () => {
    const [B, F, D, E] = await Promise.all(['/blocos.js', '/fisica.js', '/desenho.js', '/externo.js'].map((nome) => import(nome)));
    const R = (await import('/rapier2d-compat-0.14.0.es.js')).default;
    await R.init();
    const tela = document.getElementById('teste-tela');
    const dpr = Math.min(2, devicePixelRatio), w = innerWidth * dpr, h = innerHeight * dpr;
    document.getElementById('editor').hidden = true;
    document.getElementById('teste-externo').hidden = false;
    tela.width = w;
    tela.height = h;
    tela.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999';
    const ctx = tela.getContext('2d');
    function enquadrar(p) {
      const c = p.caixa;
      return { x: (c.x1 + c.x2) / 2, y: (c.y1 + c.y2) / 2, zoom: Math.min(innerWidth / (c.x2 - c.x1 + 200), innerHeight / (c.y2 - c.y1 + 200)) };
    }
    function preparar(nome, n) {
      const p = B.montarPista(B.PISTAS_OFICIAIS[nome], { quantas: 1000 }).pista;
      const sim = F.criarSimulacao(R, p, { quantas: n, semente: 123456789 });
      sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
      return { p, sim, toda: enquadrar(p), perto: { x: sim.bolinhas[0].x, y: sim.bolinhas[0].y, zoom: 0.8 } };
    }
    function pintar(modo, p, sim, cam, d, agora, fracao = 0.5) {
      if (modo === '3d') D.desenharQuadro(d, ctx, cam, w, h, dpr, sim, fracao, agora);
      else {
        Object.assign(window.testeDoEditor, { pista: p, cam });
        E.desenharSimples(sim, fracao, dpr, agora);
      }
    }
    async function quadros(quantos, pintar, coletar = true) {
      const draw = [], raf = [];
      let anterior;
      for (let i = 0; i <= quantos; i++) {
        await new Promise((resolve, rejeitar) => requestAnimationFrame((agora) => {
          try {
            if (coletar && anterior !== undefined) raf.push(agora - anterior);
            if (i < quantos) {
              const inicio = performance.now();
              pintar(i, agora);
              if (coletar) draw.push(performance.now() - inicio);
            }
            anterior = agora;
            resolve();
          } catch (erro) { rejeitar(erro); }
        }));
      }
      return { draw, raf };
    }
    window.a2 = { F, D, preparar, pintar, quadros };
  });
  return { page, erros };
}

async function matriz() {
  const pistas = (process.env.A2_PISTAS || 'cima1,cima2,cima3,cima4').split(',');
  const dprs = (process.env.A2_DPRS || '1,2').split(',').map(Number);
  const repeticoes = Number(process.env.A2_REPS || 5);
  const movimentos = (process.env.A2_MOVIMENTOS || 'parada,pan,zoom').split(',');
  const reusarQuente = process.env.A2_REUSAR_QUENTE === '1';
  const ids = new Set((process.env.A2_IDS || 'B1,B2,B3,B4,B5,B6,B7,B8').split(','));
  for (const dpr of dprs) for (const pista of pistas) {
    const { page, erros } = await pagina(dpr);
    try {
      for (const n of [200, 1000]) {
        await page.evaluate(({ pista, n }) => {
          const { preparar, D } = window.a2;
          const cena = preparar(pista, n);
          cena.base = D.criarDesenho(cena.p, { tema: cena.p.tema });
          window.a2.cena = cena;
        }, { pista, n });
        for (const camera of ['toda', 'perto']) for (const movimento of movimentos) {
          const casos = n === 200 ? ['simples', '3d'] : ['3d', 'simples'];
          for (const modo of casos) {
            const id = `B${(n === 1000 ? 4 : 0) + (modo === '3d' ? 2 : 0) + (camera === 'perto' ? 2 : 1)}`;
            if (!ids.has(id)) continue;
            for (let rep = 1; rep <= repeticoes; rep++) {
              const dados = await page.evaluate(async ({ modo, camera, movimento, rep, reusarQuente }) => {
                const { cena: { p, sim, base, [camera]: camBase }, quadros, pintar } = window.a2;
                const reuso = reusarQuente && modo === '3d' && rep > 1;
                const d = reuso ? window.a2.cena.desenhoQuente : { ...base, ladrilhos: new Map(), topos: new Map() };
                if (reusarQuente && modo === '3d' && rep === 1) window.a2.cena.desenhoQuente = d;
                const trajeto = (i, tamanho) => {
                  const fase = Math.sin((i + rep - 1) / tamanho * Math.PI * 2);
                  if (movimento === 'pan') return { ...camBase, x: camBase.x + 270 * fase / camBase.zoom, y: camBase.y + 135 * fase / camBase.zoom };
                  if (movimento === 'zoom') return { ...camBase, zoom: camBase.zoom * 2 ** (0.58 * fase) };
                  return camBase;
                };
                const pintarEm = (cam, agora) => pintar(modo, p, sim, cam, d, agora);
                const medir = async (n) => {
                  d.a2Novos = d.a2Frios = d.a2Atlas = 0;
                  // O intervalo de rAF fica alinhado ao quadro que o causou.
                  const fallback = [], criados = [], atlasCriados = [];
                  const amostras = await quadros(n, (i, agora) => {
                    const faltas = d.a2Frios, ladrilhos = d.a2Novos, atlas = d.a2Atlas;
                    pintarEm(trajeto(i, n), agora);
                    fallback.push(d.a2Frios > faltas);
                    criados.push(d.a2Novos - ladrilhos);
                    atlasCriados.push(d.a2Atlas - atlas);
                  });
                  return { ...amostras, fallback, criados, atlasCriados, novos: d.a2Novos, faltou: d.a2Frios, atlas: d.a2Atlas, cache: d.ladrilhos.size };
                };
                const frio = modo === '3d' && !reuso ? await medir(10) : null;
                if (modo === '3d' && !reuso) {
                  // Espera que o nível nativo pare de ter faltas; aquece também os extremos do trajeto.
                  const paradas = movimento === 'parada' ? [0] : [0, 6, 18];
                  for (const i of paradas) {
                    const cam = trajeto(i - rep + 1, 24);
                    let estaveis = 0;
                    for (let k = 0; k < 9 && estaveis < 1; k++) {
                      d.a2Frios = d.a2Novos = 0;
                      await quadros(6, (_i, agora) => pintarEm(cam, agora), false);
                      if (!d.a2Frios && !d.a2Novos) estaveis++;
                    }
                  }
                } else if (modo === 'simples') {
                  await quadros(4, (i, agora) => pintarEm(trajeto(i, 4), agora), false);
                }
                return { zoom: camBase.zoom, frio, quente: await medir(20) };
              }, { modo, camera, movimento, rep, reusarQuente });
              log({ tipo: 'matriz', pista, dpr, id, modo, n, camera, movimento, rep, ...dados });
            }
          }
        }
        await page.evaluate(() => { window.a2.F.liberar(window.a2.cena.sim); window.a2.cena = null; });
      }
      assert.deepEqual(erros, []);
    } finally { await page.close(); }
  }
}

try {
  navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', headless: true, args: [
    '--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--disable-background-networking',
  ] });
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu } = await cdp.send('SystemInfo.getInfo');
  log({ tipo: 'GPU', data: new Date().toISOString(), navegador: navegador.version(), status: gpu.featureStatus, renderer: gpu.auxAttributes.glRenderer });
  assert.equal(gpu.featureStatus['2d_canvas'], 'enabled');
  assert.equal(gpu.featureStatus.rasterization, 'enabled');
  assert.equal(gpu.featureStatus.gpu_compositing, 'enabled');
  assert.match(gpu.auxAttributes.glRenderer, /NVIDIA/);
  await matriz();
} finally {
  try {
    await navegador?.close();
  } finally {
    await new Promise((resolve) => servidor.close(resolve));
  }
}
