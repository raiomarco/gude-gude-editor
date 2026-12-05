import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, loadavg } from 'node:os';
import { join } from 'node:path';
import { abertos, criarVariantes, git, integracao, otimizada, rascunhos, v27 } from './variantes.mjs';
import { copiarPixels, gestosDoEditor, instalarRelogio, instrumentar, medirEditor, medirMiniaturas, medirTestar } from './superficies.mjs';

const [etapa, destino, ...filtros] = process.argv.slice(2);
assert(etapa && destino, 'Uso: executar.sh <bissecao|matriz|historico|otimizada|validar|validar-pr|tempo|extra|extra-tempo|telas> <dados.jsonl> [Perfil-DPR ...]');
const cronometrar = etapa === 'tempo' || etapa === 'extra-tempo';
const rodadas = Number(process.env.F44_RODADAS ?? 5);
const replays = Number(process.env.F44_REPLAYS ?? 1);
const taxa = Number(process.env.F44_TAXA ?? 1);
assert([rodadas, replays, taxa].every(n => Number.isInteger(n) && n > 0));
const cpus = process.env.F44_CPUS ?? '4-11';
const cpuRenderizador = process.env.F44_CPU_RENDERIZADOR ?? '8';
const fixOtimizado = process.env.F44_FIX_OPT ?? 'fix/otimizado-imagem';
const perfis = (filtros.length ? filtros : ['a-1', 'a-2', 'b-1', 'b-2']).map(nome => {
  assert.match(nome, /^(a|ar|b)-[12]$/);
  const [perfil, dpr] = nome.split('-');
  return { perfil, dpr: Number(dpr) };
});

const temp = process.env.F44_TEMP;
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs'));
const bin = process.env.F34_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const variantes = new Map();

function registrar(id, ref = id, arquivos) {
  const sha = git('rev-parse', '--verify', `${ref}^{tree}`).trim();
  variantes.set(id, { ref: sha, commit: ref, arquivos });
  return id;
}

function caso(cena, pista, n, vista, quadros) {
  return { cena, pista, n, vista, quadros };
}
const curta = [caso('f40', 'cima4', 200, 'roteiro', 24)];
const diagnostico = [
  caso('a8', 'tudo-caro', 1000, 'toda-normal', 8),
  caso('f35', 'apocalipse', 200, 'zoom-arrasto', 24),
  caso('f35', 'cima4', 200, 'toda', 24),
];
const f43 = [
  ...['toda', 'toda-normal', 'zoom-normal', 'zoom', 'arrasto', 'zoom-arrasto'].map(vista => caso('a8', 'tudo-caro', 1000, vista, 30)),
  caso('a8', 'cima4', 1000, 'toda', 30),
  ...['cima4', 'apocalipse'].flatMap(pista => ['toda', 'zoom', 'arrasto', 'zoom-arrasto']
    .map(vista => caso('f35', pista, pista === 'cima4' ? 1000 : 200, vista, 41))),
];
const visual = [
  ...diagnostico,
  caso('f35', 'cima4', 200, 'arrasto', 24),
  caso('f35', 'apocalipse', 200, 'zoom', 24),
];
const escolhas = new Set((process.env.F44_ALVOS || '').split(',').filter(Boolean));
const filtrar = ids => escolhas.size ? ids.filter(id => escolhas.has(id)) : ids;
const base = registrar(v27);
let lotes;
switch (etapa) {
  case 'bissecao': {
    const ids = [registrar('revisao-59fd0f2', integracao), registrar('revisao-5a789e8', '5a789e8')];
    for (const [id, { ref, arquivos }] of Object.entries(criarVariantes())) ids.push(registrar(id, ref, arquivos));
    const selecionados = filtrar(ids);
    lotes = [];
    for (let i = 0; i < selecionados.length; i += 6) lotes.push({ base, ids: selecionados.slice(i, i + 6), casos: diagnostico });
    break;
  }
  case 'matriz':
  case 'historico': {
    const colocar = (aberto, nomes) => nomes.map(nome => {
      const ref = `pr/${nome}`;
      const sha = git('rev-parse', '--verify', ref).trim();
      const ancestral = git('merge-base', v27, sha).trim();
      const mudouDesenho = git('diff', '--name-only', ancestral, sha).split('\n').includes('desenho.js');
      if (escolhas.size && !escolhas.has(nome)) return;
      let controle = base, alvo = sha, tipo = 'v2.7';
      if (ancestral.slice(0, 7) !== v27) {
        if (etapa === 'matriz') {
          try {
            alvo = git('merge-tree', '--write-tree', v27, sha).trim();
            tipo = 'aplicado em v2.7';
          } catch {
            controle = registrar(ancestral);
            tipo = 'base histórica; conflito com v2.7';
          }
        } else {
          controle = registrar(ancestral);
          tipo = 'base histórica';
        }
      } else if (etapa === 'historico') return;
      const id = registrar(nome, alvo);
      Object.assign(variantes.get(id), { sha, aberto, tipo, mudouDesenho });
      return { id, controle, mudouDesenho };
    }).filter(Boolean);
    const prs = [...colocar(true, abertos), ...colocar(false, rascunhos)];
    lotes = [];
    for (const controle of new Set(prs.map(pr => pr.controle))) {
      for (const mudouDesenho of [false, true]) {
        const ids = prs.filter(pr => pr.controle === controle && pr.mudouDesenho === mudouDesenho).map(pr => pr.id);
        if (ids.length) lotes.push({
          base: controle, ids, casos: controle.startsWith('6e572f1') || !mudouDesenho ? curta : visual,
        });
      }
    }
    break;
  }
  case 'otimizada':
    lotes = [{ base, ids: [registrar(otimizada)], casos: visual }];
    break;
  case 'validar':
    lotes = [{ base, ids: [registrar('fix-otimizado', fixOtimizado)], casos: f43 }];
    break;
  case 'validar-pr': {
    const nomes = filtrar(['queda-sombra', 'queda-rampa', 'queda-ladrilhos']);
    lotes = nomes.map(nome => ({
      base: nome === 'queda-ladrilhos' ? registrar('6e572f1') : base,
      ids: [registrar(`fix-${nome}`, `fix/pr-${nome}-imagem`)], casos: nome === 'queda-ladrilhos' ? curta : visual,
    }));
    break;
  }
  case 'tempo': {
    const controle = registrar(otimizada);
    const aa = registrar('controle-tempo', otimizada);
    const fix = registrar('fix-otimizado', 'fix/otimizado-imagem');
    const idsZoom = [fix];
    if (process.env.F44_ATLAS) idsZoom.push(registrar('so-atlas', process.env.F44_ATLAS));
    lotes = [
      { base: controle, aa, ids: [fix], casos: [caso('a8', 'tudo-caro', 1000, 'toda', 12), caso('f35', 'cima4', 1000, 'toda', 24)] },
      { base: controle, aa, ids: idsZoom, casos: [caso('f35', 'apocalipse', 200, 'zoom-arrasto', 24)] },
    ];
    break;
  }
  case 'telas': {
    const casoTela = (cena, gesto) => ({ cena, gesto, pista: '-', vista: gesto, quadros: 0 });
    const versoes = { 'revisao-59fd0f2': integracao, 'fix-otimizado': fixOtimizado, [otimizada]: otimizada,
      'otimizada-com-worker': otimizada, 'fix-otimizada-com-worker': fixOtimizado };
    const porTela = {
      editor: gestosDoEditor,
      miniaturas: { 'desenho-cache': ['cache'], [otimizada]: ['cache'], 'fix-otimizado': ['cache'],
        'fix-pr-desenho-cache': ['cache'], 'revisao-59fd0f2': ['cache'] },
      testar: { 'worker-testar': ['pose', '3d', 'simples', 'ciclo', 'pendente'], 'diagnostico-testar': ['3d', 'ciclo'],
        'caminhos-simples-queda': ['simples'], 'testar-ciclo': ['ciclo'], 'reuso-editor': ['simples'],
        [otimizada]: ['simples', '3d'], 'fix-otimizado': ['simples', '3d'], 'fix-pr-worker-testar': ['pose', '3d', 'simples', 'ciclo', 'pendente'],
        'otimizada-com-worker': ['pose', '3d'], 'fix-otimizada-com-worker': ['pose', '3d'] },
    };
    lotes = [];
    for (const [cena, roteiros] of Object.entries(porTela)) for (const id of filtrar(Object.keys(roteiros))) {
      const ref = versoes[id] ?? (id.startsWith('fix-pr-') ? `fix/pr-${id.slice(7)}-imagem` : `pr/${id}`);
      if (!escolhas.size && ref.startsWith('fix/')) continue;
      const ancestral = git('merge-base', v27, ref).trim();
      const controle = ancestral.startsWith(v27) ? base : registrar(ancestral);
      const ids = [registrar(id, ref)];
      lotes.push({ base: controle, ids, casos: roteiros[id].map(gesto => casoTela(cena, gesto)) });
    }
    break;
  }
  case 'extra':
  case 'extra-tempo': {
    const plano = JSON.parse(readFileSync(process.env.F44_PLANO, 'utf8'));
    lotes = plano.map(({ base: ref, controle = ref, ids, casos }) => ({
      base: registrar(ref), aa: cronometrar ? registrar(`${ref}-aa`, controle) : undefined,
      ids: ids.map(({ id, ref, desenho }) =>
        registrar(id, ref, desenho && { 'desenho.js': readFileSync(desenho, 'utf8') })), casos,
    }));
    break;
  }
  default: throw Error(etapa);
}

const quadro = readFileSync(new URL('../desenho-deterministico/quadros.mjs', import.meta.url), 'utf8')
  .replace('D.liberarDesenho(desenho);', 'D.liberarDesenho?.(desenho);')
  .replace('import { agendar } from \'/apoio/queda/agendador.mjs\';\n', '');

const arquivos = new Map();
const tipos = { json: 'application/json', js: 'text/javascript', mjs: 'text/javascript', html: 'text/html',
  css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
const servidor = createServer((req, res) => {
  const caminho = new URL(req.url, 'http://localhost').pathname;
  if (caminho === '/') return res.setHeader('Content-Type', 'text/html').end('<!doctype html>');
  if (caminho === '/apoio/quadros.mjs') return res.setHeader('Content-Type', 'text/javascript').end(quadro);
  if (!/^\/[\w.-]+(?:\/[\w.-]+)+$/.test(caminho) || caminho.split('/').includes('..')) return res.writeHead(404).end();
  const [, id, ...partes] = caminho.split('/');
  const arquivo = partes.join('/');
  try {
    if (!arquivos.has(caminho)) {
      const variante = variantes.get(id);
      const bytes = id === 'apoio' ? readFileSync(join(temp, 'apoio', arquivo)) :
        variante?.arquivos?.[arquivo] ?? execFileSync('git', ['show', `${variante.ref}:${arquivo}`], { maxBuffer: 32 * 1024 * 1024 });
      arquivos.set(caminho, etapa === 'telas' && /^(editor|externo)\.js$/.test(arquivo) ? instrumentar(arquivo, bytes.toString()) : bytes);
    }
    return res.setHeader('Content-Type', tipos[arquivo.split('.').at(-1)] ?? 'application/octet-stream').end(arquivos.get(caminho));
  } catch {
    return res.writeHead(404).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${servidor.address().port}`;

const chave = (perfil, dpr, base, id, { cena, pista, vista, quadros }) => [perfil, dpr, base, id, cena, pista, vista, quadros].join('/');
const feitos = new Set((existsSync(destino) ? readFileSync(destino, 'utf8') : '').split('\n').filter(Boolean)
  .map(linha => JSON.parse(linha)).filter(linha => ['prova', 'tempo'].includes(linha.tipo))
  .map(linha => chave(linha.perfil, linha.dpr, linha.base, linha.id ?? '@tempo', linha)));
function anotar(linha) {
  appendFileSync(destino, JSON.stringify(linha) + '\n');
}
async function compararTelas(browser, suporte, { base, ids, casos }) {
  for (const caso of casos) {
    const meta = { ...suporte, ...caso, base };
    const { perfil, dpr } = suporte;
    if (ids.every(id => feitos.has(chave(perfil, dpr, base, id, caso)))) continue;
    const tomar = async id => {
      const pagina = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
      const erros = [];
      pagina.on('pageerror', erro => erros.push(erro.message));
      try {
        await pagina.route('**/*', r => r.request().url().startsWith(url + '/') ? r.continue() : r.abort());
        await pagina.addInitScript(instalarRelogio);
        const pedirWorker = id.endsWith('worker-testar') || id.endsWith('-com-worker');
        const worker = pedirWorker && !id.startsWith('fix-');
        await pagina.goto(caso.cena === 'miniaturas' ? url : `${url}/${id}/index.html${pedirWorker ? '?worker=1' : ''}`);
        await pagina.evaluate(`window.janelaF44Pixels = ${copiarPixels.toString()}`);
        const executar = { editor: medirEditor, miniaturas: medirMiniaturas, testar: medirTestar }[caso.cena];
        const resultado = await executar(pagina, id, { ...caso, dpr, worker });
        assert.deepEqual(erros, []);
        return resultado;
      } finally {
        await pagina.close();
      }
    };
    try {
      const original = await tomar(base);
      for (const id of ids) {
        const tomadas = await tomar(id);
        assert.deepEqual(original.map(f => f.nome), tomadas.map(f => f.nome));
        const diferentes = original.flatMap((f, i) => f.hash === tomadas[i].hash ? [] : [i]);
        const estadosDiferentes = original.flatMap((f, i) => f.estado === tomadas[i].estado ? [] : [i]);
        anotar({ tipo: 'prova', ...meta, id, ref: variantes.get(id).ref,
          nComparados: original.length, diferentes, estadosDiferentes, original, tomadas });
      }
    } catch (erro) {
      anotar({ tipo: 'erro', ...meta, ids, erro: erro.stack });
      console.error(base, ids, caso, erro.message);
    }
  }
}
async function comparar(browser, suporte, { base, aa, ids, casos }) {
  const { perfil, dpr } = suporte;
  const w = 1280, h = 720;
  for (const caso of casos) {
    const pendentes = ids.filter(id => !feitos.has(chave(perfil, dpr, base, cronometrar ? '@tempo' : id, caso)));
    if (!pendentes.length) continue;
    const pagina = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const erros = [];
    pagina.on('pageerror', erro => erros.push(erro.message));
    try {
      await pagina.route('**/*', r => r.request().url().startsWith(url + '/') ? r.continue() : r.abort());
      await pagina.goto(url);
      if (cronometrar) {
        const cdp = await browser.newBrowserCDPSession();
        const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
        const renderizadores = processInfo.filter(p => p.type === 'renderer');
        assert(renderizadores.length);
        for (const { id } of renderizadores) execFileSync('taskset', ['-pc', cpuRenderizador, String(id)]);
        await cdp.detach();
      }
      const fita = await pagina.evaluate(async op => (await import('/apoio/quadros.mjs')).preparar(op), {
        base, ids: aa ? [base, aa, ...pendentes] : [base, ...pendentes], w, h, dpr, flush: aa ? 'pixel' : 'nenhum', ...caso,
      });
      if (cronometrar && taxa !== 1) {
        const cdp = await pagina.context().newCDPSession(pagina);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
      }
      const meta = { ...suporte, ...caso, base, ...(cronometrar && { taxa }) };
      anotar({ tipo: 'config', ...meta, fita, inicio: new Date().toISOString() });
      if (cronometrar) {
        for (let rodada = 0; rodada <= rodadas; rodada++) {
          const ordem = [base, aa, ...pendentes];
          const repeticoes = [];
          for (let repeticao = 0; repeticao < (rodada ? replays : 1); repeticao++) {
            repeticoes.push(await pagina.evaluate(({ ordem, giro }) => f40Entrelaçar(ordem, giro),
              { ordem, giro: rodada + repeticao }));
          }
          if (rodada) anotar({ tipo: 'tomada', ...meta, rodada, ordem, repeticoes, carga: loadavg()[0] });
        }
        assert.deepEqual(erros, []);
        anotar({ tipo: 'tempo', ...meta });
        continue;
      }
      const original = await pagina.evaluate(id => f40Prova(id), base);
      anotar({ tipo: 'controle', ...meta, hashes: original });
      for (const id of pendentes) {
        const hashes = await pagina.evaluate(id => f40Prova(id), id);
        const diferentes = original.flatMap((hash, i) => hash === hashes[i] ? [] : [i]);
        const { sha, ref, aberto, tipo: basePR, mudouDesenho } = variantes.get(id);
        assert.deepEqual(erros, []);
        anotar({ tipo: 'prova', ...meta, id, sha, ref, aberto, basePR, mudouDesenho, nComparados: original.length, diferentes, hashes });
      }
    } catch (erro) {
      anotar({ tipo: 'erro', ...suporte, ...caso, base, ids: pendentes, erro: erro.stack });
      console.error(base, caso, erro.message);
      if (etapa !== 'matriz' && etapa !== 'historico') throw erro;
    } finally {
      await pagina.close();
    }
  }
}
try {
  for (const { perfil, dpr } of perfis) {
    const real = perfil !== 'b';
    const args = real
      ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
      : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
    if (perfil === 'ar') args.push('--disable-gpu-rasterization');
    args.push('--ozone-platform=x11', '--window-size=1366,800');
    const escopo = `${process.env.F44_SCOPE}-dpr${dpr}`;
    const browser = await chromium.launch({
      executablePath: join(temp, 'chromium.sh'), headless: false, args,
      env: { ...process.env, F44_SCOPE: escopo, F34_BIN: bin, F34_CPUS: cpus, F34_PERFIL: perfil, F34_TEMP: temp },
    });
    try {
      const cdp = await browser.newBrowserCDPSession();
      const { gpu } = await cdp.send('SystemInfo.getInfo');
      const { '2d_canvas': canvas, rasterization: raster } = gpu.featureStatus;
      const renderer = gpu.auxAttributes.glRenderer;
      assert.equal(canvas, real ? 'enabled' : 'disabled_software');
      assert.equal(raster, perfil === 'a' ? 'enabled' : 'disabled_software');
      assert.match(renderer, real ? /NVIDIA/i : /SwiftShader/i);
      const memoryMax = execFileSync('systemctl', ['--user', 'show', `${escopo}-${perfil}.scope`,
        '-p', 'MemoryMax', '--value'], { encoding: 'utf8' }).trim();
      assert.equal(memoryMax, '4294967296');
      const suporte = { perfil, dpr, canvas, raster, renderer, chromium: browser.version(), memoryMax, cpus,
        ...(cronometrar && { cpuRenderizador }) };
      for (const lote of lotes) await (etapa === 'telas' ? compararTelas : comparar)(browser, suporte, lote);
    } finally {
      await browser.close();
    }
  }
} finally {
  servidor.close();
}
