import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { readFile, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, loadavg } from 'node:os';
import { join } from 'node:path';

const [modo, perfil, ...candidatas] = process.argv.slice(2);
assert(['a', 'b'].includes(perfil), 'Perfil deve ser a ou b');
const temp = process.env.F40_TEMP;
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'));
const bin = process.env.F34_CHROMIUM ??
  join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');

const gpuReal = perfil === 'a';
const args = gpuReal
  ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
  : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
if (modo === 'janela') args.push('--ozone-platform=x11', '--window-size=1366,800');
const pares = Number(process.env.F40_PARES || 5);
const quadros = Number(process.env.F40_QUADROS || 24);
const flush = process.env.F40_FLUSH || 'pixel';
const refazer = process.env.F40_REFAZER === '1';
const pista = process.env.F40_PISTA || 'cima4';
const n = Number(process.env.F40_BOLINHAS || 1000);
const rodadaInicial = Number(process.env.F40_RODADA || 1);
const cpuRenderizador = process.env.F40_CPU_RENDERIZADOR;
const entrelaçar = process.env.F40_PAREAMENTO === 'quadro';
const replays = Number(process.env.F40_REPLAYS || 1);
const w = Number(process.env.F40_LARGURA || 1280), h = Number(process.env.F40_ALTURA || 720);
const dpr = Number(process.env.F40_DPR || 1);
const taxa = Number(process.env.F40_TAXA || 4);
const cena = process.env.F40_CENA || 'f40';
const vista = process.env.F40_VISTA || 'roteiro';
const prova = process.env.F40_PROVA === '1';
const casosProva = JSON.parse(process.env.F40_CASOS_PROVA || '[]');
const controles = Number(process.env.F40_CONTROLES || 3);
for (const valor of [pares, quadros, n, rodadaInicial, w, h, replays, dpr, taxa, controles]) {
  assert(Number.isSafeInteger(valor) && valor > 0, 'A configuração numérica deve usar inteiros positivos');
}
assert(['pixel', 'nenhum'].includes(flush), 'F40_FLUSH deve ser pixel ou nenhum');
assert(!cpuRenderizador || /^(?:[4-9]|1[01])$/.test(cpuRenderizador), 'CPU do renderizador fora de 4–11');
assert([2, 3].includes(controles), 'Use duas ou três cópias do controle');
assert(entrelaçar || replays === 1, 'F40_REPLAYS requer pareamento por quadro');
const ids = ['base', 'aa', ...candidatas];
const base = process.env.F40_BASE;
const emitir = x => console.log(JSON.stringify({ base, modo, perfil, ...x }));
const mediana = valores => {
  const ordem = valores.toSorted((a, b) => a - b);
  const centro = Math.floor(ordem.length / 2);
  return (ordem[centro] + ordem[Math.floor((ordem.length - 1) / 2)]) / 2;
};

const servidor = createServer((req, res) => {
  const nome = new URL(req.url, 'http://localhost').pathname;
  if (nome === '/') return res.setHeader('Content-Type', 'text/html').end('<!doctype html>');
  if (!/^\/[\w.-]+(?:\/[\w.-]+)+$/.test(nome) || nome.split('/').includes('..')) return res.writeHead(404).end();
  const apoio = nome.startsWith('/apoio/');
  const arquivo = apoio ? 'bancada/' + nome.slice(7) : 'versoes/' + nome.slice(1);
  const tipo = nome.endsWith('.json') ? 'application/json' : /\.m?js$/.test(nome) ? 'text/javascript' : 'application/octet-stream';
  readFile(join(temp, arquivo), (erro, bytes) => {
    if (erro) return res.writeHead(404).end();
    res.setHeader('Content-Type', tipo).end(bytes);
  });
});
servidor.listen(0, '127.0.0.1');
await once(servidor, 'listening');
const url = `http://127.0.0.1:${servidor.address().port}`;

const sched = () => readFileSync('/proc/stat', 'utf8').split('\n').slice(5, 13)
  .map(linha => linha.trim().split(/\s+/).map(Number).slice(1, 9));
const cdpMs = async cdp => {
  const { metrics } = await cdp.send('Performance.getMetrics');
  return (metrics.find(m => m.name === 'TaskDuration')?.value ?? NaN) * 1000;
};

let browser;
try {
  browser = await chromium.launch({
    executablePath: join(temp, 'bancada/pc-fraco/chromium.sh'),
    headless: modo === 'headless', args,
    env: { ...process.env, F34_BIN: bin, F34_CPUS: '4-11', F34_PERFIL: perfil },
  });
  const sistema = await browser.newBrowserCDPSession();
  const { gpu } = await sistema.send('SystemInfo.getInfo');
  const { '2d_canvas': canvas, rasterization: raster } = gpu.featureStatus;
  const renderer = gpu.auxAttributes.glRenderer;
  if (gpuReal) {
    assert.equal(canvas, 'enabled');
    assert.equal(raster, 'enabled');
    assert.match(renderer, /NVIDIA/i);
  } else {
    assert.equal(canvas, 'disabled_software');
    assert.equal(raster, 'disabled_software');
    assert.match(renderer, /SwiftShader/i);
  }
  const scope = `${process.env.F40_SCOPE}-${perfil}.scope`;
  const memoryMax = execFileSync('systemctl', ['--user', 'show', scope, '-p', 'MemoryMax', '--value'], { encoding: 'utf8' }).trim();
  assert.equal(memoryMax, '4294967296');
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route('**/*', r => r.request().url().startsWith(url + '/') ? r.continue() : r.abort());
  const cdp = await p.context().newCDPSession(p);
  await p.goto(url);
  if (cpuRenderizador) {
    const { processInfo } = await sistema.send('SystemInfo.getProcessInfo');
    const renderizadores = processInfo.filter(processo => processo.type === 'renderer');
    assert(renderizadores.length, 'Renderizador não localizado pelo CDP');
    for (const { id } of renderizadores) {
      execFileSync('taskset', ['-pc', cpuRenderizador, String(id)]);
    }
  }
  const threadTicks = await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }).then(() => true, () => false);
  const casos = prova && casosProva.length ? casosProva : [{ pista, n, vista }];
  for (const [i, caso] of casos.entries()) {
    if (i) await p.reload();
    const fita = await p.evaluate(async op => (await import('/apoio/quadros.mjs')).preparar(op),
      { base: 'base', ids, quadros, w, h, dpr, flush, refazer, cena, ...caso });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
    emitir({ tipo: 'config', chromium: browser.version(), node: process.version, canvas, raster, renderer, memoryMax,
      cpu: '4-11', cpuRenderizador, entrelaçar, replays, taxa, threadTicks, w, h, dpr, cena, quadros, flush, refazer, fita,
      ...caso, inicio: new Date().toISOString() });
    if (prova) {
      const original = await p.evaluate(() => f40Prova('base'));
      for (const id of ['aa', ...candidatas]) {
        const hashes = await p.evaluate(id => f40Prova(id), id);
        const diferentes = original.flatMap((hash, i) => hash === hashes[i] ? [] : [i]);
        assert.deepEqual(erros, []);
        if (id === 'aa') assert.deepEqual(diferentes, [], 'O controle A/A divergiu em RGBA');
        emitir({ tipo: 'prova', id, cena, dpr, ...caso, quadros: hashes.length, diferentes, original, hashes });
      }
    } else {
      await medirTomadas(p, cdp, erros, threadTicks);
    }
  }
} finally {
  await browser?.close();
  servidor.close();
}

async function medirTomadas(p, cdp, erros, threadTicks) {
  for (const id of ids) {
    await p.evaluate(id => { f40Criar(id); f40Fila(); f40Liberar(); }, id);
  }
  for (let rodada = rodadaInicial; rodada < rodadaInicial + pares; rodada++) {
    if (entrelaçar) {
      const ordem = ['base', 'aa', ...candidatas];
      if (controles === 3) ordem.push('base');
      const inicio = process.hrtime.bigint();
      const resultados = [];
      for (let repeticao = 0; repeticao < replays; repeticao++) {
        await cdp.send('HeapProfiler.collectGarbage');
        const tomadas = await p.evaluate(({ ordem, giro }) => f40Entrelaçar(ordem, giro),
          { ordem, giro: rodada + repeticao });
        resultados.push(tomadas);
        emitir({ tipo: 'repeticao', rodada, repeticao: repeticao + 1, ordem, tomadas, carga: loadavg()[0] });
      }
      assert.deepEqual(erros, []);
      const loteMs = Number(process.hrtime.bigint() - inicio) / 1e6;
      for (const [posicao, id] of ordem.entries()) {
        const amostras = resultados.map(resultado => resultado[posicao]);
        const quadrosMs = amostras[0].quadrosMs.map((_, i) => mediana(amostras.map(tempos => tempos.quadrosMs[i])));
        const paredeMs = quadrosMs.reduce((soma, ms) => soma + ms, 0);
        const emitirMs = mediana(amostras.map(tempos => tempos.emitirMs));
        const flushMs = mediana(amostras.map(tempos => tempos.flushMs));
        emitir({ tipo: 'tomada', rodada, id, posicao, ordem, entrelaçar, emitirMs, flushMs, paredeMs, quadrosMs, amostras,
          loteMs, cpuMs: null, carga: loadavg()[0] });
      }
      continue;
    }
    const girar = (rodada - 1) % (candidatas.length || 1);
    const alternadas = [...candidatas.slice(girar), ...candidatas.slice(0, girar)];
    if (rodada % 2 === 0) alternadas.reverse();
    alternadas.splice((rodada - 1) % (alternadas.length + 1), 0, 'aa');
    const ordem = ['base', ...alternadas, 'base'];
    for (const [posicao, id] of ordem.entries()) {
      await cdp.send('HeapProfiler.collectGarbage');
      await p.evaluate(id => f40Criar(id), id);
      const inicio = process.hrtime.bigint();
      const antes = sched();
      const cpu0 = threadTicks ? await cdpMs(cdp) : NaN;
      const tempos = await p.evaluate(() => f40Fila());
      const cpu1 = threadTicks ? await cdpMs(cdp) : NaN;
      const depois = sched();
      const cpuOcupada = depois.map((cpu, i) => {
        const delta = cpu.map((v, j) => v - antes[i][j]);
        return 1 - (delta[3] + delta[4]) / delta.reduce((a, b) => a + b, 0);
      });
      const loteMs = Number(process.hrtime.bigint() - inicio) / 1e6;
      await p.evaluate(() => f40Liberar());
      assert.deepEqual(erros, []);
      emitir({ tipo: 'tomada', rodada, id, posicao, ordem, ...tempos, loteMs, cpuMs: cpu1 - cpu0, cpuOcupada, carga: loadavg()[0] });
    }
  }
}
