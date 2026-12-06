import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sondarCanvas } from './sonda.mjs';

const pasta = process.argv[2];
function adaptar(arquivo, trocas) {
  const caminho = join(pasta, arquivo);
  let fonte = readFileSync(caminho, 'utf8');
  for (const [antes, depois] of trocas) {
    assert.equal(fonte.split(antes).length, 2, 'Gancho da fita: ' + antes);
    fonte = fonte.replace(antes, () => depois);
  }
  writeFileSync(caminho, fonte);
}

adaptar('medir.mjs', [
  ["const baseFita = process.env.F42_BASE || otimizado;", `const baseFita = process.env.F42_BASE || otimizado;
const sondaF68 = process.env.F68_SONDA === '1';
const instalarSondaF68 = ${JSON.stringify(sondarCanvas.toString())};`],
  ["  if (nome !== 'editor.js') return fonte;", `  if (nome !== 'editor.js') return fonte;
  if (sondaF68) {
    const contexto = 'const ctx = tela.getContext("2d");';
    assert(fonte.includes(contexto));
    fonte = fonte.replace(contexto, () =>
      'const f68 = (' + instalarSondaF68 + ')(tela.getContext("2d"));\\nconst ctx = f68.proxy;');
    fonte = fonte.replace('  const segundos = agora / 1000;', '  f68.iniciar();\\n$&');
    fonte = fonte.replace('  requestAnimationFrame(quadro);\\n}\\n\\n// O CANHÃO no editor',
      '  window.f68Comandos = f68.terminar();\\n$&');
  }`],
  ["    for (const frame of p.frames().slice(1)) {", `    for (const [posicao, frame] of p.frames().slice(1).entries()) {
      if (sondaF68) await frame.evaluate(({ i, fora }) => {
        window.f68Lado = ['A1', 'A2', 'B'][i];
        window.f68Modo = i === 2 ? 'elidir' : 'observar';
        window.f68Fora = fora;
      }, { i: posicao, fora: process.env.F68_FORA === '1' });`],
  ["    const replay = giro => p.evaluate(async giro => {",
   "    const replay = (giro, provar = false) => p.evaluate(async ({ giro, provar }) => {"],
  ["      const porInstancia = [[], [], []];",
   "      const porInstancia = [[], [], []], divergenciasRGBA = [];"],
  ["        for (const k of ordem) porInstancia[k].push(instancias[k].passo(i));\n      }\n      return porInstancia;\n    }, giro);",
   `        for (const k of ordem) porInstancia[k].push(instancias[k].passo(i));
        if (provar) {
          const hashes = await Promise.all(instancias.map(f => f.rgba()));
          if (new Set(hashes).size !== 1) divergenciasRGBA.push({ i, hashes });
        }
      }
      return provar ? { quadros: quadros[0], divergenciasRGBA } : porInstancia;
    }, { giro, provar });`],
  ["    await replay(0);", `    await replay(0);
    if (sondaF68) {
      await p.evaluate(() => {
        for (const el of document.querySelectorAll('iframe')) el.contentWindow.f68Coletar = true;
      });
      if (process.env.F68_TRACE === '1') {
        const eventos = [];
        cdp.on('Tracing.dataCollected', e => {
          for (const v of e.value) {
            if (v.name.startsWith('f68:') ||
                v.ph === 'X' && /Canvas|Flush|PaintOpBuffer.*Playback/i.test(v.name))
              eventos.push({ name: v.name, ph: v.ph, pid: v.pid, tid: v.tid, ts: v.ts, dur: v.dur });
          }
        });
        const final = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
        await cdp.send('Tracing.start', {
          categories: 'blink,blink.graphics,blink.user_timing,cc,disabled-by-default-skia',
        });
        const contagens = await replay(1);
        await cdp.send('Tracing.end');
        await final;
        relatar({ base, ref, backend, ...opcoes, contagens, eventos });
      } else {
        relatar({ base, ref, backend, ...opcoes, contagens: await replay(1) });
      }
      await p.evaluate(() => {
        for (const el of document.querySelectorAll('iframe')) el.contentWindow.f68Coletar = false;
      });
    }`],
  ["({ n: 200, gesto: 'peca', perto: caso !== 'longe', mistura: caso === 'mista', caso })",
   "({ n: 200, gesto: 'peca', perto: caso !== 'longe', mistura: caso.startsWith('mista'), setas: caso.endsWith('setas'), caso })"],
  ["      relatar({ base, ref, backend, ...opcoes, rodada, load: loadavg(), amostras });\n    }",
   `      relatar({ base, ref, backend, ...opcoes, rodada, load: loadavg(), amostras });
    }
    if (sondaF68) {
      const provaRGBA = await replay(0, true);
      relatar({ base, ref, backend, ...opcoes, provaRGBA });
      assert.deepEqual(erros, []);
      assert.deepEqual(provaRGBA.divergenciasRGBA, [], 'RGBA da sonda divergiu');
    }`],
]);

adaptar('pagina.mjs', [
  ["    window.f42Fita = {\n      async reiniciar() {",
   `    let rgba;
    window.f42Fita = {
      async rgba() {
        if (!rgba) {
          const copia = document.createElement('canvas');
          copia.width = tela.width;
          copia.height = tela.height;
          rgba = copia.getContext('2d', { willReadFrequently: true });
        }
        rgba.globalCompositeOperation = 'copy';
        rgba.drawImage(tela, 0, 0);
        const pixels = rgba.getImageData(0, 0, tela.width, tela.height).data;
        const hash = await crypto.subtle.digest('SHA-256', pixels);
        return Array.from(new Uint8Array(hash)).join(',');
      },
      async reiniciar() {`],
  ["        sonda.drawImage(tela, tela.width >> 1, tela.height >> 1, 1, 1, 0, 0, 1, 1);",
   `        if (window.f68Coletar) performance.mark('f68:' + window.f68Lado + ':' + i + ':início');
        sonda.drawImage(tela, tela.width >> 1, tela.height >> 1, 1, 1, 0, 0, 1, 1);`],
  ["        return { nome, evento: aps - antes, desenho: quadroFita, flush: real() - desenhou, total: real() - antes };",
   `        const fim = real();
        if (window.f68Coletar) performance.mark('f68:' + window.f68Lado + ':' + i + ':fim');
        return { nome, evento: aps - antes, desenho: quadroFita, flush: fim - desenhou, total: fim - antes,
          ...(window.f68Coletar ? { comandos: window.f68Comandos } : {}) };`],
]);
