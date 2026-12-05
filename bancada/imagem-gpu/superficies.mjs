import assert from 'node:assert/strict';
import { obter, replaceOne } from './variantes.mjs';

export const gestosDoEditor = {
  codificar: ['gerar', 'colar'],
  'ima-editor': ['peca'],
  'montagem-editor': ['peca', 'gerar'],
  'reuso-editor': ['peca', 'gerar'],
  'editor-setas': ['camera', 'zoom', 'peca'],
  'editor-conexoes-visiveis': ['camera', 'zoom'],
  'indice-selecao-editor': ['selecionar'],
  'fix-otimizado': ['camera', 'zoom', 'peca', 'selecionar', 'gerar'],
};

export function instrumentar(arquivo, codigo) {
  if (arquivo === 'editor.js') return codigo + `
window.f42Ed = { abrirDefinicao, paraTela, paraMundo, areaLivre, blocoEm, arraste: () => arraste };
`;
  if (arquivo === 'externo.js') return codigo + `
window.f44Teste = { aoTestar, desenharQuadroDoTeste };
`;
  return codigo;
}

export function instalarRelogio() {
  HTMLCanvasElement.prototype.setPointerCapture = () => {};
  Math.random = () => 0.5;
  let tempo = 100;
  let ultimo = 0;
  let fila = new Map();
  performance.now = () => tempo;
  window.requestAnimationFrame = f => { fila.set(++ultimo, f); return ultimo; };
  window.cancelAnimationFrame = id => fila.delete(id);
  window.f42Passo = () => {
    tempo += 1000 / 60;
    const atual = fila;
    fila = new Map();
    for (const callback of atual.values()) callback(tempo);
  };
}

let roteiroEditor;
export async function medirEditor(pagina, id, { gesto }) {
  roteiroEditor ??= import('data:text/javascript;base64,' + Buffer.from(obter('af9fdeb', 'bancada/editor-fraco/pagina.mjs'))
    .toString('base64'));
  const { executar, preparar } = await roteiroEditor;
  const codigo = replaceOne(executar.toString(),
    "const ctx = el.getContext('2d');\n    const pix = ctx.getImageData(0, 0, el.width, el.height).data;",
    "const pix = copiarPixels(el);");
  const opcoes = { n: 200, gesto, prova: true, voltas: 1, setas: true, mistura: !['gerar', 'colar'].includes(gesto) };
  await pagina.evaluate(`const copiarPixels = ${copiarPixels.toString()}; const preparar = ${preparar.toString()};
    (${codigo})(${JSON.stringify(opcoes)})`);
  const { estados } = await pagina.evaluate(() => f42Rodar());
  assert(estados.length > 0, `Sem quadros em ${id}/${gesto}`);
  return estados;
}

export function copiarPixels(canvas) {
  const copia = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d', { willReadFrequently: true });
  copia.globalCompositeOperation = 'copy';
  copia.drawImage(canvas, 0, 0);
  return copia.getImageData(0, 0, canvas.width, canvas.height).data;
}

export async function medirMiniaturas(pagina, id, { dpr }) {
  return pagina.evaluate(async ({ id, dpr }) => {
    const B = await import(`/${id}/blocos.js`);
    const D = await import(`/${id}/desenho.js`);
    const def = await fetch('/apoio/pistas-estresse/tudo-caro.json').then(r => r.json());
    const casos = [def, B.PISTAS_OFICIAIS.cima4];
    const capturas = [];
    for (const [i, definicao] of casos.entries()) {
      const { pista } = B.montarPista(definicao, { quantas: 1000 });
      if (!pista) throw Error('Sem pista para miniatura');
      for (const tema of ['classico', 'vulcanico', 'neon']) {
        for (let j = 0; j < 3; j++) {
          const tela = document.createElement('canvas');
          tela.width = 240 * dpr; tela.height = 130 * dpr;
          document.body.append(tela);
          const ctx = tela.getContext('2d');
          D.desenharPistaPequena(ctx, { ...pista, tema }, tela.width, tela.height, 10 * dpr, JSON.stringify(definicao.blocos));
          const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', janelaF44Pixels(tela))).toHex();
          capturas.push({ nome: `${i}:${tema}:${j}`, hash, segmentos: pista.paredes.length });
          tela.remove();
        }
      }
    }
    return capturas;
  }, { id, dpr });
}

export async function medirTestar(pagina, id, { gesto, worker }) {
  return pagina.evaluate(async ({ id, gesto, worker }) => {
    const B = await import(`/${id}/blocos.js`);
    const F = await import(`/${id}/fisica.js`);
    const teste = window.testeDoEditor, prova = window.f44Teste;
    const $ = id => document.getElementById(id), tela = $('teste-tela');
    $('editor').hidden = true;
    $('teste-quantas').value = 30;
    const erro = prova.aoTestar(B.PISTAS_OFICIAIS.cima1, () => {});
    if (erro) throw Error(erro);
    async function esperar(condicao) {
      const limite = Date.now() + 10000;
      while (!condicao()) {
        if (teste.erro || Date.now() > limite) throw Error($('teste-situacao').textContent || 'Estado ausente no Testar');
        await new Promise(resolve => setTimeout(resolve, 4));
      }
    }
    await esperar(() => teste.sim);
    if (Boolean(teste.motor) !== worker) throw Error('Modo do Testar diferente do esperado');
    const modo = gesto === 'simples' ? 'simples' : '3d';
    document.querySelector(`[data-modo="${modo}"]`).click();
    $('teste-largar').click();
    await esperar(() => teste.sim.largou);
    const capturas = [];
    const cam = { ...teste.cam };
    const passos = gesto === 'ciclo' ? 8 : 16;
    const dx = 320, dy = -120;
    for (let i = 0; i < passos; i++) {
      const sim = teste.sim;
      if (i === 9 && gesto !== 'ciclo') {
        const ids = new Set([teste.pista.blocos.find(b => !B.ehComeco(b.tipo) && !B.BLOCOS[b.tipo].final).id]);
        if (teste.motor) {
          teste.motor.derrubarBlocos(ids);
          await esperar(() => sim.blocosCaidos?.has([...ids][0]));
        } else F.derrubarBlocos(sim, ids);
      }
      const alvo = sim.passos + 1;
      if (teste.motor) {
        teste.motor.avancar(1);
        if (gesto !== 'pendente') await esperar(() => sim.passos === alvo);
      } else F.passo(sim);
      const zoom = i > 2 && i < 8 ? 1 + (i - 2) * 0.10 : 1.5;
      Object.assign(teste.cam, cam, { x: cam.x + (i > 7 ? dx * (i - 7) / 8 : 0),
        y: cam.y + (i > 7 ? dy * (i - 7) / 8 : 0), zoom: cam.zoom * (i < 3 ? 1 : zoom) });
      teste.pausado = true;
      teste.acumulado = F.PASSO * (gesto === 'pose' ? 0 : .375);
      const agora = 1800 + i * 1000 / 60;
      performance.now = () => agora;
      prova.desenharQuadroDoTeste(agora);
      const serial = JSON.stringify(sim.bolinhas.map(b => [b.id, b.x, b.y, b.g, b.ax, b.ay, b.ag, b.viva, b.chegou]));
      const passo = sim.passos;
      const fracao = teste.motor ? teste.motor.fracao(teste.acumulado / F.PASSO) : teste.acumulado / F.PASSO;
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', janelaF44Pixels(tela))).toHex();
      const estado = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(serial))).toHex();
      capturas.push({ nome: String(i), hash, estado, passo, fracao });
      if (teste.motor && gesto === 'pendente') await esperar(() => sim.passos === alvo);
    }
    $('teste-voltar').click();
    if (teste.sim || !$('teste-externo').hidden) throw Error('O Testar não fechou');
    return capturas;
  }, { id, gesto, worker });
}
