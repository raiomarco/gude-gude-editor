import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
export const obter = (ref, arquivo) => git('show', `${ref}:${arquivo}`);
export const v27 = '0741412';
export const integracao = '59fd0f2';
export const otimizada = '96ccda2';

export const abertos = [
  'queda-sombra', 'codificar', 'portais', 'pas-rapidas', 'leituras-rapier', 'grade-fina', 'preparar-pista',
  'ima-editor', 'montagem-editor', 'queda-rampa', 'desenho-cache', 'reuso-editor', 'queda-ladrilhos',
  'diagnostico-testar', 'worker-testar',
];
export const rascunhos = [
  'editor-setas', 'testar-ciclo', 'funis-js', 'canhoes-fora', 'caminhos-simples-queda',
  'fases-dos-turbos', 'queda-piso', 'editor-conexoes-visiveis', 'indice-selecao-editor',
];

function trechos(original, novo) {
  const partes = git('diff', '--unified=0', original, novo, '--', 'desenho.js').split(/^@@ /m).slice(1);
  return partes.map(parte => {
    const [cabecalho, ...linhas] = parte.trimEnd().split('\n');
    const [, inicio, removidas] = /^-(\d+)(?:,(\d+))? /.exec(cabecalho);
    const tamanho = Number(removidas ?? 1);
    const antes = linhas.filter(linha => linha[0] === '-').map(linha => linha.slice(1));
    const depois = linhas.filter(linha => linha[0] === '+').map(linha => linha.slice(1));
    assert.equal(antes.length, tamanho);
    return { linha: Number(inicio), inicio: Number(inicio) - Number(tamanho > 0), antes, depois };
  });
}

const familias = {
  estado: [17, 1069, 2207],
  rampa: [90, 180, 203, 220, 226, 232, 254, 271, 307, 342, 344, 358, 367, 372, 375],
  texturas: [427, 451, 565, 605],
  filtro: [619, 631, 636],
  'indice-plataforma': [674, 1381, 1391],
  'rampa-ladrilhos': [678, 752, 1426, 1490],
  'ladrilho-software': [1487],
  sombra: [1589, 1590, 1593, 1599],
  atlas: [679, 1919, 1925, 1927, 1931, 1942],
  'canhoes-rotores': [710, 829, 838, 1015, 1023, 1029, 1032, 1047, 2220, 2227, 2229],
  postes: [696, 973, 986],
  miniaturas: [2434],
  'portais-simples': [2449],
};

function combinar(grupos, opcoes = {}) {
  const partes = trechos(v27, integracao);
  const mapa = new Map(Object.entries(familias).flatMap(([grupo, linhas]) => linhas.map(linha => [linha, grupo])));
  assert.equal(partes.length, mapa.size);
  const linhas = obter(v27, 'desenho.js').split('\n');
  for (const parte of partes.reverse()) {
    const grupo = mapa.get(parte.linha);
    assert(grupo, String(parte.linha));
    if (!grupos.includes(grupo)) continue;
    assert.deepEqual(linhas.slice(parte.inicio, parte.inicio + parte.antes.length), parte.antes);
    linhas.splice(parte.inicio, parte.antes.length, ...parte.depois);
  }
  let codigo = linhas.join('\n');
  if (grupos.includes('rampa-ladrilhos') && !grupos.includes('atlas')) {
    codigo = codigo.replace('d.atlasPorZoom, d.rampasDosLadrilhos', 'd.rampasDosLadrilhos');
  } else if (!grupos.includes('rampa-ladrilhos') && grupos.includes('atlas')) {
    codigo = codigo.replace('d.ladrilhosFixos])', 'd.ladrilhosFixos, d.atlasPorZoom])');
  }
  if (grupos.includes('rampa-ladrilhos') && !grupos.includes('indice-plataforma')) {
    codigo = replaceOne(codigo, 'function desenharPlataforma(d, ctx, zoom, pula, janela) {',
      'function desenharPlataforma(d, ctx, zoom, pula, janela, cacheDaRampa) {');
  }
  const rotorOriginal = 'rotores.forEach((r, i) => { if (!r.caiu) comTremor(ctxDoRotor[i], r.bloco, () => desenharRotor(ctxDoRotor[i], r, d, fracao, alto, "topo")); });';
  const rotorNovo = 'rotores.forEach((r, i) => { if (!r.caiu) comTremor(ctx, r.bloco, () => desenharRotor(ctx, r, d, fracao, alto, "topo", rotorNaTela[i])); });';
  const usaRotorNovo = grupos.includes('canhoes-rotores');
  if (grupos.includes('postes') !== usaRotorNovo) {
    codigo = usaRotorNovo ? replaceOne(codigo, rotorOriginal, rotorNovo) : replaceOne(codigo, rotorNovo, rotorOriginal);
  }
  if (opcoes.rampaGpu) codigo = codigo.replace('const leitura = { willReadFrequently: ladrilho };',
    'const leitura = { willReadFrequently: false };');
  if (opcoes.semCache) codigo = codigo.replace('cache && normal.length + pontas.length >= 24', 'false');
  if (opcoes.semRecorte) codigo = codigo.replace('if (ladrilho) {\n        const w = direita - x', 'if (false) {\n        const w = direita - x');
  if (opcoes.semGradientes) {
    codigo = replaceOne(codigo, 'let grad = cache?.gradientes.get(ponta);', 'let grad;');
    codigo = replaceOne(codigo, '          cache?.gradientes.set(ponta, grad);\n', '');
  }
  return codigo;
}

export function replaceOne(texto, trecho, troca) {
  assert.equal(texto.split(trecho).length, 2, trecho);
  return texto.replace(trecho, troca);
}

export function restaurarAmostragemDosPostes(codigo) {
  const apagar = (texto, inicio, fim) => {
    const de = texto.indexOf(inicio), ate = texto.indexOf(fim, de);
    assert(de >= 0 && ate > de);
    return texto.slice(0, de) + texto.slice(ate);
  };
  codigo = apagar(codigo, '// (02/12) No Chromium, "low" usa amostra bilinear', '// ---------- Um quadro ----------');
  codigo = apagar(codigo, '  const linear = z < 1 / 16', '  if ((caidos || tremorDoQuadro)');
  codigo = replaceOne(codigo, 'lado = (r + 1) * 2, ladoNaTela = lado * escalaDosTopos;', 'lado = (r + 1) * 2;');
  return apagar(codigo, '    if (escalaDosTopos && ladoNaTela < 1', '    if (alfa < 1)');
}

export function restaurarSombraDaPlataforma(codigo) {
  const de = codigo.indexOf('    // (03/12, QUEDA DE BLOCOS: na Maratona, a cópia da sombra');
  const ate = codigo.indexOf('    g.setTransform(s, 0, 0, s, -sp.x0 * s, -sp.y0 * s);', de);
  assert(de >= 0 && ate > de);
  return codigo.slice(0, de) + codigo.slice(ate);
}

export function usarCaminhoImediatoNaRampa(codigo) {
  codigo = replaceOne(codigo, 'function grupoDaRampa(rampa, paredes, de, ate) {', `function gravarCaminhoDaRampa() {
  const comandos = [];
  return {
    moveTo(x, y) { comandos.push(['moveTo', x, y]); },
    lineTo(x, y) { comandos.push(['lineTo', x, y]); },
    closePath() { comandos.push(['closePath']); },
    rect(x, y, w, h) { comandos.push(['rect', x, y, w, h]); },
    aplicar(g) {
      g.beginPath();
      for (const [nome, ...args] of comandos) g[nome](...args);
    },
  };
}
function grupoDaRampa(rampa, paredes, de, ate) {`);
  codigo = replaceOne(codigo, 'const recorte = lado ? new Path2D() : null;', 'const recorte = lado ? gravarCaminhoDaRampa() : null;');
  codigo = replaceOne(codigo, '      const caminho = new Path2D();\n      for (const l of lista)',
    '      const caminho = gravarCaminhoDaRampa();\n      for (const l of lista)');
  codigo = replaceOne(codigo, 'if (recorte) { g.save(); g.clip(recorte, regra); }',
    'if (recorte) { g.save(); recorte.aplicar(g); g.clip(regra); }');
  return replaceOne(codigo, 'g.lineWidth = largura; g.strokeStyle = cor; g.stroke(tracos[i]);',
    'tracos[i].aplicar(g); g.lineWidth = largura; g.strokeStyle = cor; g.stroke();');
}

export function restaurarRampaDaV27(codigo) {
  const referencia = obter(v27, 'desenho.js');
  const fimDoReuso = '// As linhas contínuas de parede';
  const depoisDaRampa = '// ---------- Cores ----------';
  const bloco = (texto, de, ate) => {
    const i = texto.indexOf(de), j = texto.indexOf(ate, i);
    assert(i >= 0 && j > i);
    return texto.slice(i, j);
  };
  const inicio = 'let telasDosLadrilhos = null';
  if (codigo.includes(inicio)) codigo = replaceOne(codigo, bloco(codigo, inicio, fimDoReuso),
    bloco(referencia, 'let camadaDaRampa = null', fimDoReuso));
  const alcance = 'const ALCANCE_DA_SOMBRA = 48;';
  return replaceOne(codigo, bloco(codigo, alcance, depoisDaRampa), bloco(referencia, alcance, depoisDaRampa));
}

export function criarVariantes() {
  const todos = Object.keys(familias);
  assert.equal(combinar(todos), obter(integracao, 'desenho.js'));
  const rampa = ['rampa', 'rampa-ladrilhos'];
  const outros = todos.filter(grupo => ![...rampa, 'indice-plataforma', 'ladrilho-software'].includes(grupo));
  const hipoteses = {
    'integracao-desenho': obter(integracao, 'desenho.js'),
    'tile-CPU': combinar(['ladrilho-software']),
    'indice-plataforma': combinar(['indice-plataforma']),
    'rampa-integrada': combinar(rampa),
    'rampa-GPU': combinar(rampa, { rampaGpu: true }),
    'rampa-GPU-sem-cache': combinar(rampa, { rampaGpu: true, semCache: true }),
    'rampa-GPU-sem-recorte': combinar(rampa, { rampaGpu: true, semRecorte: true }),
    'rampa-GPU-sem-cache-ou-recorte': replaceOne(combinar(rampa, { rampaGpu: true }),
      'pisos, !!janela && so === undefined, cacheDaRampa);', 'pisos, false, null);'),
    'rampa-GPU-sem-retangulo-das-pontas': replaceOne(combinar(rampa, { rampaGpu: true }),
      'pisos, !!janela && so === undefined, cacheDaRampa);', 'pisos, false, cacheDaRampa);'),
    'rampa-GPU-sem-cache-de-gradientes': combinar(rampa, { rampaGpu: true, semGradientes: true }),
    'rampa-GPU-imediata': usarCaminhoImediatoNaRampa(combinar(rampa, { rampaGpu: true })),
    ...Object.fromEntries(outros.map(grupo => [grupo, combinar([grupo])])),
    'postes-sem-descarte-subpixel': restaurarAmostragemDosPostes(combinar(['postes'])),
    '5a789e8-sem-descarte-subpixel': restaurarAmostragemDosPostes(obter('5a789e8', 'desenho.js')),
    'integracao-sem-rampa-ou-CPU': combinar(outros.concat('indice-plataforma')),
  };
  return Object.fromEntries(Object.entries(hipoteses).map(([id, codigo]) => [id, { ref: integracao, arquivos: { 'desenho.js': codigo } }]));
}
