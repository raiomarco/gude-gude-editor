import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, loadavg } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const temp = process.env.F34_TEMP;
assert(temp, 'Informe F34_TEMP com o diretório de trabalho da bancada');
const chromiumPath = process.env.F34_CHROMIUM || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const playwright = process.env.PLAYWRIGHT_CORE || join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const { chromium } = await import(playwright);
const perfis = { a: [4, true, '4-11'], b: [4, false, '4-11'], c: [6, false, '4-11'], d: [1, false, '30-31'] };
const [, , selecionados = 'a,b,c,d', arquivo = 'alvos.json'] = process.argv;
const alvos = JSON.parse(await readFile(arquivo.startsWith('/') ? arquivo : join(temp, arquivo), 'utf8'));
const duracao = Number(process.env.F34_MS || 2200);
const repeticoes = Number(process.env.F34_PARES || 3);
const rodadaInicial = Number(process.env.F34_RODADA || 1);
const seed = 123456789;
const emitir = dados => console.log(JSON.stringify(dados));
const substituir = (fonte, expressao, trecho) => {
  assert(fonte.match(expressao), `Gancho ausente: ${expressao}`);
  return fonte.replace(expressao, trecho);
};

function instrumentar(nome, fonte) {
  if (nome === 'desenho.js') {
    if (!process.env.F34_ETAPAS) return fonte;
    fonte = substituir(fonte, /  const queda = d\.queda/, '  let f34Marca = performance.now();\n  const f34Blocos = d.semBlocos?.size || 0;\n$&');
    fonte = substituir(fonte, /  const sp = d\.sombraDaPlataforma;/, '  const f34Sombra = performance.now();\n  if ((d.semBlocos?.size || 0) > f34Blocos) window.f34Etapa?.("corte e foto", f34Sombra - f34Marca);\n$&');
    fonte = substituir(fonte, /  if \(!pula\.has\("sombraPlataforma"\)\) ctx\.drawImage[^\n]*/, '$&\n  window.f34Etapa?.("cópia da sombra", performance.now() - f34Sombra);');
    fonte = substituir(fonte, /  if \(d\.direto \|\| pula\.size\)/, '  const f34Ladrilhos = performance.now();\n$&');
    fonte = substituir(fonte, /  if \(queda\) desenharQuedaDosBlocos[^\n]*/, '  const f34Fade = performance.now();\n  window.f34Etapa?.("ladrilhos", f34Fade - f34Ladrilhos);\n$&\n  window.f34Etapa?.("tremor e fade", performance.now() - f34Fade);\n  window.f34Etapa?.("piso e queda", performance.now() - f34Marca);');
    fonte = substituir(fonte, /  const vivas = \[\]/, '  f34Marca = performance.now();\n$&');
    fonte = substituir(fonte, /  \/\/ QUEM CHEGOU some/, '  window.f34Etapa?.("bolinhas e sombras", performance.now() - f34Marca);\n$&');
    fonte = substituir(fonte, /  const \[qx, qy\] = alto\(v.poste\)/, '  f34Marca = performance.now();\n$&');
    return substituir(fonte, /  rotores\.forEach\(.*?"topo"/, '  window.f34Etapa?.("topos dos postes", performance.now() - f34Marca);\n$&');
  }
  if (nome === 'editor.js') {
    fonte = substituir(fonte, /(  posicionarOpcoesAoLado\(\);\n  const segundos = agora)/, '  window.f34Editor?.push(agora);\n$1');
    return fonte + '\nwindow.f34Ed = { abrirDefinicao, paraTela, areaLivre, blocoEm, arraste: () => arraste };\n';
  }
  if (nome !== 'externo.js') return fonte;
  fonte = substituir(fonte, /function desenharQuadroDoTeste\(agora\) \{/, '$&\n  const f34Inicio = performance.now();');
  fonte = substituir(fonte, /if \(sim\.largou \|\| !noCheckpoint\(\)\) passo\(sim\);/, 'if (sim.largou || !noCheckpoint()) { passo(sim); window.f34Passo?.(sim); }');
  fonte = substituir(fonte, /(    (?:const fracao = teste\.acumulado|const resto = teste\.acumulado))/, '    const f34DepoisFisica = performance.now();\n$1');
  fonte = substituir(fonte, /(        |      )(desenharQuadro\(teste\.desenho, ctx, teste\.cam)/, '$1if (window.f34Queda) teste.desenho.queda = window.f34Queda(teste.sim);\n$1$2');
  fonte = substituir(fonte, /    desenharBandeirasDoTeste\(sim, dpr\);/, '$&\n    window.f34Quadros?.push([agora, f34DepoisFisica - f34Inicio, performance.now() - f34DepoisFisica, sim.passos]);');
  if (!fonte.includes('function pistaDoSimples')) {
    fonte = substituir(fonte, 'const p = teste.pista, paleta =', 'const p = window.f34Recorte?.(teste.pista, sim.blocosCaidos) || teste.pista, paleta =');
  }
  return fonte + '\nwindow.f34Teste = { aoTestar, verPistaToda, iniciarQuadros: () => { ajustarTela(); if (!teste.rodando) { teste.rodando = true; requestAnimationFrame(quadro); } } };\n';
}

const arquivosPorVersao = new Map([['apoio', join(raiz, 'bancada')],
  ...['original', ...alvos.map(alvo => alvo.id)].map(id => [id, join(temp, 'versoes', id)])]);
const cache = new Map();
const servidor = createServer(async (req, res) => {
  try {
    const [, versao, ...partes] = new URL(req.url, 'http://localhost').pathname.split('/');
    const nome = partes.join('/');
    const base = arquivosPorVersao.get(versao);
    if (!base || !nome || !/^[\w./-]+$/.test(nome) || partes.includes('..')) return res.writeHead(404).end();
    const chave = `${versao}/${nome}`;
    if (!cache.has(chave)) {
      const dado = await readFile(join(base, nome));
      cache.set(chave, /^(editor|externo|desenho)\.js$/.test(nome) ? instrumentar(nome, dado.toString()) : dado);
    }
    const tipo = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
      css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' }[nome.split('.').at(-1)] || 'application/octet-stream';
    res.setHeader('Content-Type', tipo).end(cache.get(chave));
  } catch (erro) {
    if (erro.code !== 'ENOENT') console.error(erro);
    res.writeHead(erro.code === 'ENOENT' ? 404 : 500).end();
  }
});
await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
const origem = `http://127.0.0.1:${servidor.address().port}`;
const p95 = dados => dados.length ? dados.toSorted((a,b) => a-b)[Math.ceil(dados.length * 0.95) - 1] : null;
const intervalos = tempos => tempos.slice(1).map((fim, i) => fim - tempos[i]);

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

async function pagina(browser, taxa, id, worker) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await context.newPage();
  const erros = [];
  p.on('pageerror', erro => erros.push(erro.message));
  p.on('console', mensagem => { if (mensagem.text().startsWith('TESTE')) erros.push(mensagem.text()); });
  // Toda solicitação externa é abortada. Os módulos do ensaio só usam localhost.
  await context.route('**/*', rota => new URL(rota.request().url()).origin === origem ? rota.continue() : rota.abort());
  await context.addInitScript({ content: `window.f34PistaDe200 = ${pistaDe200.toString()};
    Math.random = () => (${seed} - 100000000 + 0.25) / 4194967295;` });
  await p.goto(`${origem}/${id}/index.html${worker ? '?worker=1' : ''}`);
  const cdp = await context.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
  await p.evaluate(async () => {
    window.B = await import('./blocos.js');
    await document.fonts.ready;
    if (devicePixelRatio !== 1 || document.visibilityState !== 'visible') throw Error('Janela ou DPR incorretos');
  });
  return { context, p, erros, cdp };
}

async function prepararEditor(p, pista) {
  if (pista !== 'cima4') await p.evaluate(pista => {
    f34Ed.abrirDefinicao(pista === 'editor200' ? f34PistaDe200(B) : B.PISTAS_OFICIAIS[pista]);
  }, pista);
}

async function abrirTeste(p, pista, n, limite) {
  let timer;
  const cancelar = new Promise((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(Error(`Largada excedeu ${limite} ms`)), limite);
  });
  try {
    return await Promise.race([cancelar, p.evaluate(async ({ pista, n }) => {
      document.querySelector('#teste-quantas').value = n;
      document.querySelector('[data-modo="simples"]').click();
      const t0 = performance.now();
      if (pista === 'cima4') {
        const erro = f34Teste.aoTestar(B.PISTAS_OFICIAIS[pista], () => {});
        if (erro) throw Error(erro);
      } else document.querySelector('#ed-testar').click();
      const botao = document.querySelector('#teste-largar');
      const t = testeDoEditor;
      if (document.querySelector('#teste-externo').hidden) throw Error('O Testar não abriu');
      while (!t.sim || botao.disabled) {
        if (t.erro) throw Error(document.querySelector('#teste-situacao').textContent);
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      t.pausado = true;
      return { pronto: performance.now() - t0, bolinhas: t.sim.bolinhas.length, worker: !!t.motor };
    }, { pista, n })]);
  } finally {
    clearTimeout(timer);
  }
}

async function liberarLargada(p, modo) {
  await p.evaluate(modo => {
    document.querySelector(`[data-modo="${modo}"]`).click();
    document.querySelector('#teste-aviso-fechar').click();
    document.querySelector('#teste-largar').click();
    if (!(testeDoEditor.sim?.largou || testeDoEditor.motor?.largou)) throw Error('Largar não acionou a simulação');
  }, modo);
}

async function recorteESimulacao(p, pista, n, modo, tipo) {
  return p.evaluate(async ({ pista, n, modo, tipo }) => {
    const comQueda = tipo === 'queda';
    const { prepararQueda } = await import('/apoio/queda/queda.mjs');
    const { agendar } = await import('/apoio/queda/agendador.mjs');
    const imp = nome => import(new URL(nome, location.href).href);
    const ler = nome => fetch(`/apoio/pistas-teste/${nome}.json`).then(r => r.json());
    const d = await prepararQueda(imp, ler, pista, n);
    const analise = B.montarPista(B.PISTAS_OFICIAIS[pista], { quantas: 1000 });
    const agenda = agendar({ ...analise, pista: d.pista }, B, d.F.PASSO, { primeiraQueda: 1, intervalo: 10 });
    const t = testeDoEditor;
    if (t.sim) d.F.liberar(t.sim);
    t.sim = d.sim;
    t.pista = d.pista;
    document.querySelector('#editor').hidden = true;
    document.querySelector('#teste-externo').hidden = false;
    f34Teste.iniciarQuadros();
    t.desenho = null;
    t.acumulado = 0;
    t.ultimo = performance.now();
    t.lentidao = 0;
    t.pausado = true;
    t.comeco = -1;
    t.checkpoints = [];
    for (const [i, b] of d.sim.bolinhas.entries()) b.skin = 1 + (i % 5);
    document.querySelector(`[data-modo="${modo}"]`).click();
    document.querySelector('#teste-aviso-fechar').click();
    f34Teste.verPistaToda();
    window.f34Queda = comQueda ? sim => agenda.quadro(sim, sim.passos) : null;
    window.f34Cortes = [];
    window.f34Passo = comQueda ? sim => {
      const antes = performance.now();
      if (agenda.avancar(sim, d.F, sim.passos, true)) f34Cortes.push([sim.passos, performance.now() - antes]);
    } : null;
    let ultimo, recorte;
    window.f34Recorte = comQueda ? (p, caidos) => {
      if (!caidos?.size) return p;
      if (ultimo === caidos.size) return recorte;
      ultimo = caidos.size;
      recorte = { ...p };
      for (const [tipo, dono] of [['pisos','blocoDoPiso'], ['paredes','blocoDaParede'], ['obstaculos','blocoDoObstaculo'], ['postes','blocoDoPoste']]) {
        recorte[tipo] = p[tipo].filter((_, i) => !caidos.has(p[dono][i]));
      }
      for (const tipo of ['turbos','portais','saidasDePortal','bumpers','caixas','funis','canhoes']) {
        recorte[tipo] = p[tipo].filter(peca => !caidos.has(peca.bloco));
      }
      return recorte;
    } : null;
    d.F.largar(d.sim);
    if (tipo === 'funis') {
      for (let passo = 0; passo < 120; passo++) d.F.passo(d.sim);
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { n: d.sim.bolinhas.length, aquecimento: d.sim.passos,
      noCano: d.sim.bolinhas.filter(b => b.tubo).length };
  }, { pista, n, modo, tipo });
}

async function medirCorrida(p) {
  const r = await p.evaluate(async ({ duracao, etapas }) => {
    window.f34Quadros = [];
    const tempos = {};
    if (etapas) window.f34Etapa = (nome, ms) => (tempos[nome] ||= []).push(ms);
    const sim = testeDoEditor.sim;
    if (testeDoEditor.pausado) {
      const inicio = performance.now();
      await new Promise(resolve => {
        const liberar = agora => {
          if (agora < inicio - 25) { requestAnimationFrame(liberar); return; }
          testeDoEditor.acumulado = 0;
          testeDoEditor.ultimo = agora;
          testeDoEditor.pausado = false;
          resolve();
        };
        requestAnimationFrame(liberar);
      });
      window.f34Quadros.length = 0;
      for (const valores of Object.values(tempos)) valores.length = 0;
    }
    const passos = sim.passos, t0 = performance.now();
    await new Promise(resolve => setTimeout(resolve, duracao));
    const limite = t0 + Math.max(10000, duracao);
    while (window.f34Quadros.length < 2 && performance.now() < limite) {
      await new Promise(requestAnimationFrame);
    }
    const ms = performance.now() - t0;
    const quadros = f34Quadros;
    window.f34Quadros = null;
    window.f34Etapa = null;
    return { ms, passos: sim.passos - passos, quadros, tempos, cortes: window.f34Cortes?.slice() || [], erro: !!testeDoEditor.erro,
      pausou: !!testeDoEditor.pausouSozinho, modoReal: testeDoEditor.modo };
  }, { duracao, etapas: !!process.env.F34_ETAPAS });
  assert(r.quadros.length >= 2, 'Sem quadros suficientes');
  assert(r.passos > 0 || r.pausou, 'A simulação não avançou');
  const { quadros, tempos: fases, ...resto } = r;
  const tempos = quadros.map(q => q[0]);
  return { ...resto, quadros: quadros.length, fps: 1000 * quadros.length / r.ms,
    ritmo: r.passos * (1000 / 60) / r.ms, p95: p95(intervalos(tempos)),
    fisicaP95: p95(quadros.map(q => q[1])), desenhoP95: p95(quadros.map(q => q[2])),
    maiorIntervalo: Math.max(...intervalos(tempos)),
    ...(Object.keys(fases).length && { etapasP95: Object.fromEntries(Object.entries(fases).map(([fase, tempos]) => [fase, p95(tempos)])) }) };
}

async function medirEditor(p, setas) {
  const fixture = await p.evaluate(async setas => {
    const def = f34PistaDe200(B);
    window.f34EditorDef = def;
    f34Ed.abrirDefinicao(def);
    const toggle = document.querySelector('#ed-setas');
    if (setas !== toggle.checked) toggle.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const tela = document.querySelector('#ed-tela');
    const r = tela.getBoundingClientRect();
    const area = f34Ed.areaLivre();
    for (const b of editorDeCima.analise.pista.blocos) {
      const { x1, y1, x2, y2 } = b.caixa, wx = (x1 + x2) / 2, wy = (y1 + y2) / 2;
      const [x, y] = f34Ed.paraTela(wx, wy);
      if (x > area.x1 + 80 && x < area.x2 - 80 && y > area.y1 + 60 && y < area.y2 - 60 && f34Ed.blocoEm(wx, wy) === b.id
        && document.elementFromPoint(r.x + x, r.y + y) === tela) {
        return { x: r.x + x, y: r.y + y, id: b.id, blocos: def.blocos.length };
      }
    }
    throw Error('Peça com área livre não encontrada');
  }, setas);
  const resultados = {};
  for (const gesto of ['arrasto', 'zoom']) {
    const arrasto = gesto === 'arrasto';
    if (arrasto) {
      await p.mouse.move(fixture.x, fixture.y);
      await p.keyboard.down('Shift');
      await p.mouse.down();
      assert.equal(await p.evaluate(() => f34Ed.arraste()?.tipo), 'mover');
    }
    const r = await p.evaluate(async ({ x, y, id, arrasto, duracao }) => {
      const tela = document.querySelector('#ed-tela');
      const b = () => editorDeCima.rascunho.blocos.find(b => b.id === id);
      const antes = [b().x, b().y];
      let eventos = 0, moveu = false;
      window.f34Editor = [];
      const inicio = performance.now();
      const timer = setInterval(() => {
        const k = eventos++;
        if (arrasto) {
          tela.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', buttons: 1, shiftKey: true, bubbles: true,
            clientX: x + 60 * Math.sin((k + 1) / 16), clientY: y + 40 * Math.cos(k / 16) }));
          moveu ||= antes[0] !== b().x || antes[1] !== b().y;
        } else tela.dispatchEvent(new WheelEvent('wheel', { deltaY: k % 10 < 5 ? 90 : -90, clientX: x, clientY: y, cancelable: true }));
      }, 20);
      await new Promise(resolve => setTimeout(resolve, duracao));
      clearInterval(timer);
      const quadros = f34Editor;
      window.f34Editor = null;
      return { ms: performance.now() - inicio, quadros, eventos, moveu };
    }, { ...fixture, arrasto, duracao: Math.min(duracao, 1800) });
    if (arrasto) {
      await p.mouse.up();
      await p.keyboard.up('Shift');
      assert(r.moveu, 'O gesto não moveu a peça');
    }
    const { quadros, ...resto } = r;
    assert(quadros.length >= 2, `Sem quadros de ${gesto}`);
    resultados[gesto] = { ...resto, quadros: quadros.length, fps: quadros.length * 1000 / r.ms, p95: p95(intervalos(quadros)) };
  }
  resultados.codigo = await p.evaluate(async () => {
    f34Ed.abrirDefinicao(f34EditorDef);
    document.querySelector('#ed-nome').value = f34EditorDef.nome;
    document.querySelector('#ed-salvar').click();
    if (document.querySelector('#nomes-externo').hidden) throw Error(JSON.stringify(editorDeCima.analise.erros.slice(0, 4)));
    for (const [id, valor] of [['nomes-pista', f34EditorDef.nome], ['nomes-autor', f34EditorDef.autor]]) {
      const campo = document.getElementById(id);
      campo.value = valor;
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const botao = document.querySelector('#nomes-ok');
    if (botao.disabled) throw Error(document.querySelector('#nomes-erro').textContent);
    const inicio = performance.now();
    botao.click();
    const ms = performance.now() - inicio;
    const texto = document.querySelector('#codigo-texto').value;
    if (!texto || document.querySelector('#codigo-externo').hidden) throw Error(document.querySelector('#nomes-erro').textContent || 'Código vazio');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))).toHex();
    return { ms, hash, letras: texto.length };
  });
  return { blocos: fixture.blocos, ...resultados };
}

async function medir(browser, perfil, taxa, par, rodada, alvo, ordem, registrar = emitir) {
  for (const caso of par.casos) {
    const [tipo, pista, nTexto, modo] = caso.split('/');
    const n = Number(nTexto);
    const id = alvo === 'original' ? 'original' : par.id;
    const { p, context, erros, cdp } = await pagina(browser, taxa, id, alvo !== 'original' && par.worker);
    const base = { perfil, par: par.id, rodada, lado: alvo, ordem, caso, carga: loadavg() };
    try {
      if (tipo === 'editor' || tipo === 'setas') registrar({ ...base, ...await medirEditor(p, tipo === 'setas'), erros });
      else if (tipo === 'rejeicao') {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const recado = await p.evaluate(() => {
          f34Ed.abrirDefinicao(B.PISTAS_OFICIAIS.cima4);
          document.querySelector('#ed-testar').click();
          return document.querySelector('#ed-recados').innerText;
        });
        registrar({ ...base, recado });
      } else {
        let abrir = null, sintese = null;
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        if (['nativo', 'abrir', 'ciclo', 'perto', 'quente'].includes(tipo)) {
          await prepararEditor(p, pista);
          if (tipo === 'abrir') await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
          const t0 = performance.now();
          try {
            abrir = await abrirTeste(p, pista, n, tipo === 'abrir' ? 40000 : 90000);
          } catch (erro) {
            if (tipo === 'abrir' && /^Largada excedeu/.test(erro.message)) {
              registrar({ ...base, censuradoMs: 40000, erros });
              continue;
            }
            throw erro;
          }
          assert.equal(abrir.bolinhas, n);
          if (tipo === 'abrir') {
            await liberarLargada(p, modo);
            registrar({ ...base, abrir, largarMs: performance.now() - t0, erros });
            continue;
          }
          if (tipo === 'quente') {
            await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
            abrir = await p.evaluate(async () => {
              const t = testeDoEditor, sim = t.sim, t0 = performance.now();
              document.querySelector('#teste-recomecar').click();
              while (!t.sim || t.sim === sim) {
                if (t.erro || performance.now() - t0 > 40000) throw Error('Recomeçar excedeu 40 s');
                await new Promise(resolve => setTimeout(resolve, 10));
              }
              return { pronto: performance.now() - t0, bolinhas: t.sim.bolinhas.length };
            });
            registrar({ ...base, abrir, erros });
            continue;
          }
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
          await liberarLargada(p, modo);
          if (tipo === 'perto') await p.evaluate(() => {
            const t = testeDoEditor;
            const peca = t.pista.canhoes[0];
            Object.assign(t.cam, { x: peca.de[0], y: peca.de[1], zoom: 0.5 });
          });
          if (tipo === 'ciclo') {
            const ciclos = [];
            for (let i = 0; i < 2; i++) {
              await p.waitForFunction(() => !!testeDoEditor.desenho, null, { timeout: 30000 });
              ciclos.push(await p.evaluate(() => {
                const desenho = testeDoEditor.desenho;
                if (!desenho) throw Error('O ciclo não chegou ao 3D');
                const pegar = c => c ? c.width * c.height : 0;
                const sombra = d => pegar(d?.sombraDaPlataforma?.canvas) + pegar(d?.sombrasDoPiso?.canvas) + pegar(d?.sombraDeContato?.canvas);
                const canvas = document.querySelector('#teste-tela');
                const antes = pegar(canvas) + sombra(desenho);
                const t0 = performance.now();
                document.querySelector('#teste-voltar').click();
                return { antes, depois: pegar(canvas) + sombra(testeDoEditor.desenho), ms: performance.now() - t0,
                  temDesenho: !!testeDoEditor.desenho, temSim: !!testeDoEditor.sim };
              }));
              if (i === 1) break;
              await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
              await abrirTeste(p, pista, n, 90000);
              await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
              await liberarLargada(p, modo);
            }
            registrar({ ...base, ciclos, erros });
            continue;
          }
        } else {
          sintese = await recorteESimulacao(p, pista, n, modo, tipo);
          assert.equal(sintese.n, n);
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
        }
        if (process.env.F34_DEBUG) console.error('medir', base, abrir);
        const medida = await medirCorrida(p);
        assert.equal(medida.modoReal, modo);
        if (tipo === 'queda') assert(medida.cortes.length > 0, 'Nenhum corte observado');
        if (par.worker && alvo !== 'original') assert(abrir?.worker, 'Candidata caiu para a thread principal');
        registrar({ ...base, abrir, sintese, ...medida, erros });
      }
    } catch (erro) {
      registrar({ ...base, falha: erro.message, erros });
    } finally {
      await context.close();
    }
  }
}

async function medirCandidatas(browser, perfil, taxa) {
  const casos = new Map();
  for (const par of alvos) for (const caso of par.casos) {
    if (!casos.has(caso)) casos.set(caso, []);
    casos.get(caso).push({ ...par, casos: [caso] });
  }
  for (const [caso, grupo] of casos) for (let rodada = rodadaInicial; rodada < rodadaInicial + repeticoes; rodada++) {
    const deslocamento = (rodada - 1) % grupo.length;
    const candidatas = grupo.slice(deslocamento).concat(grupo.slice(0, deslocamento));
    const ordem = rodada % 2 ? ['original', 'candidata'] : ['candidata', 'original'];
    for (const lado of ordem) {
      if (lado === 'candidata') {
        for (const par of candidatas) await medir(browser, perfil, taxa, par, rodada, lado, ordem.join('/'));
      } else {
        const controle = `${perfil}/${caso}/${rodada}`;
        await medir(browser, perfil, taxa, candidatas[0], rodada, lado, ordem.join('/'), r => {
          for (const par of candidatas) emitir({ ...r, par: par.id, controle });
        });
      }
    }
  }
}

try {
  assert.equal(await stat(chromiumPath).then(s => s.isFile()), true);
  for (const perfil of selecionados.split(',')) {
    const [taxa, gpuReal, cpus] = perfis[perfil];
    const args = gpuReal
      ? ['--enable-gpu', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan,VulkanFromANGLE', '--disable-vulkan-surface']
      : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-rasterization'];
    args.push('--ozone-platform=x11', '--window-size=1366,800');
    const wrapper = process.env.F34_WRAPPER || fileURLToPath(new URL('./chromium.sh', import.meta.url));
    const browser = await chromium.launch({ executablePath: wrapper, headless: false, args,
      env: { ...process.env, F34_BIN: chromiumPath, F34_CPUS: cpus, F34_PERFIL: perfil } });
    try {
      const cdp = await browser.newBrowserCDPSession();
      const { gpu } = await cdp.send('SystemInfo.getInfo');
      const { glRenderer: renderer } = gpu.auxAttributes;
      const canvas = gpu.featureStatus['2d_canvas'];
      const raster = gpu.featureStatus.rasterization;
      assert(gpuReal ? canvas === 'enabled' && /NVIDIA/i.test(renderer) : canvas !== 'enabled' && raster !== 'enabled', JSON.stringify({ canvas, raster, renderer }));
      const unidade = spawnSync('systemctl', ['--user', 'show', `gude-f34-${perfil}.scope`, '-p', 'MemoryMax', '-p', 'MainPID', '-p', 'ControlGroup'], { encoding: 'utf8' });
      emitir({ perfil, taxa, cpus, canvas, raster, renderer, chromium: browser.version(), node: process.version, scope: unidade.stdout.trim(), inicio: new Date().toISOString(), duracao, rodadaInicial, repeticoes });
      if (process.env.F34_CONTROLE_COMUM) await medirCandidatas(browser, perfil, taxa);
      else for (const par of alvos) {
        for (let rodada = rodadaInicial; rodada < rodadaInicial + repeticoes; rodada++) {
          const ordem = rodada % 2 ? ['original', 'candidata'] : ['candidata', 'original'];
          for (const lado of ordem) await medir(browser, perfil, taxa, par, rodada, lado, ordem.join('/'));
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await new Promise(resolve => servidor.close(resolve));
}
