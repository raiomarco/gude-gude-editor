// Prova 4C: Limite de memória das miniaturas (64 entradas, 4.000.000 pixels,
// mínimo de 1.000 segmentos, despejo LRU com width=0/height=0 e esquecerDesenhosProntos).
// Inclui controle com erro plantado (sem despejo) que precisa ser acusado.
// Uso: node bancada/e176/provar-limite-miniaturas.mjs --alvo <ref-git> [--saida arq.json]
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { abrirChrome, carregarLado, exigirForaDoSilencio, servirLados } from "./comum.mjs";
import { BASE, git, trocar } from "./variantes.mjs";

const { values: op } = parseArgs({
  options: {
    alvo: { type: "string", default: "v297/desenho-cache-2" },
    saida: { type: "string" },
  },
});

exigirForaDoSilencio();

// Instrumentação somente de leitura (contador de pinturas e inspeção do Map/pixels)
function instrumentarDesenho(src) {
  let s = src;
  s = trocar(
    s,
    `function pintarPistaPequena(g, p, w, h, margem) {`,
    `let __pinturas = 0;
function pintarPistaPequena(g, p, w, h, margem) {
  __pinturas++;`
  );
  s += `
export function __estadoMiniaturas() {
  return {
    entradas: MINIATURAS.size,
    pixels: pixelsDasMiniaturas,
    pinturas: __pinturas,
    telas: [...MINIATURAS.values()],
    chaves: [...MINIATURAS.keys()],
    limites: { maxEntradas: LIMITE_DE_MINIATURAS, maxPixels: LIMITE_DE_PIXELS_DAS_MINIATURAS, minSegs: MINIMO_DE_SEGMENTOS_PARA_CACHE },
  };
}
`;
  return s;
}

// Mutante de controle: desliga o laço while de despejo por limite
function mutarSemLimite(src) {
  const s = trocar(
    src,
    `  while (MINIATURAS.size && (MINIATURAS.size >= LIMITE_DE_MINIATURAS || pixelsDasMiniaturas + w * h > LIMITE_DE_PIXELS_DAS_MINIATURAS)) {`,
    `  while (false && MINIATURAS.size && (MINIATURAS.size >= LIMITE_DE_MINIATURAS || pixelsDasMiniaturas + w * h > LIMITE_DE_PIXELS_DAS_MINIATURAS)) {`
  );
  return instrumentarDesenho(s);
}

const alvoSha = git("rev-parse", "--verify", `${op.alvo}^{commit}`).toString("utf8").trim();
const tudoCaro = JSON.parse(readFileSync("bancada/pistas-estresse/tudo-caro.json", "utf8"));

const ladosMapa = {
  base: carregarLado({ tipo: "ref", ref: BASE }),
  alvo: carregarLado({ tipo: "ref", ref: alvoSha }, { "desenho.js": instrumentarDesenho }),
  mutante: carregarLado({ tipo: "ref", ref: alvoSha }, { "desenho.js": mutarSemLimite }),
};

const srv = await servirLados(ladosMapa);
const { b, info } = await abrirChrome("software");

async function testarLado(lado) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(srv.origem + "/") ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });

  const r = await page.evaluate(
    async ({ tudoCaro, lado }) => {
      const D = await import(`/${lado}/desenho.js`);
      const B = await import(`/${lado}/blocos.js`);
      const DBase = await import(`/base/desenho.js`);
      const pistaGrande = B.montarPista(tudoCaro, { quantas: 300 }).pista;
      const pistaPequena = B.montarPista(B.PISTAS_OFICIAIS.cima1, { quantas: 300 }).pista;

      const falhas = [];
      const checar = (cond, msg) => { if (!cond) falhas.push(msg); };
      const c = document.createElement("canvas");
      const g = c.getContext("2d");

      // 1) Pista pequena (< 1000 segmentos) NÃO entra no cache
      D.esquecerDesenhosProntos();
      c.width = 200; c.height = 120;
      D.desenharPistaPequena(g, pistaPequena, 200, 120, 6, "pequena-1");
      const estPeq = D.__estadoMiniaturas();
      checar(pistaPequena.paredes.length < estPeq.limites.minSegs, "cima1 deveria ter < 1000 segmentos");
      checar(estPeq.entradas === 0 && estPeq.pixels === 0, `pista pequena entrou no cache: ${estPeq.entradas}`);

      // 2) Limite de entradas (64) + ordem LRU + zeragem de telas despejadas
      D.esquecerDesenhosProntos();
      c.width = 100; c.height = 100; // 10.000 px cada (64 * 10k = 640k << 4M)
      const telasCriadas = [];
      for (let i = 0; i < 64; i++) {
        D.desenharPistaPequena(g, pistaGrande, 100, 100, 6, `k-${i}`);
        telasCriadas.push(D.__estadoMiniaturas().telas.at(-1));
      }
      let est = D.__estadoMiniaturas();
      checar(est.entradas === 64, `esperava 64 entradas, veio ${est.entradas}`);
      checar(est.pixels === 64 * 10000, `esperava 640000 px, veio ${est.pixels}`);

      // Revisitando k-0 (hit sem repintar) -> promove k-0 no LRU; k-1 vira a mais antiga!
      const pinturasAntesHit = est.pinturas;
      D.desenharPistaPequena(g, pistaGrande, 100, 100, 6, "k-0");
      est = D.__estadoMiniaturas();
      checar(est.pinturas === pinturasAntesHit, `hit de k-0 não deveria repintar (${est.pinturas} vs ${pinturasAntesHit})`);

      // Inserindo 6 novas (k-64..k-69) -> deve despejar k-1..k-6, manter k-0, e zerar telas despejadas!
      for (let i = 64; i < 70; i++) {
        D.desenharPistaPequena(g, pistaGrande, 100, 100, 6, `k-${i}`);
      }
      est = D.__estadoMiniaturas();
      checar(est.entradas <= 64, `excedeu 64 entradas: ${est.entradas}`);
      checar(est.pixels === est.entradas * 10000, `pixels incoerentes: ${est.pixels}`);
      checar(telasCriadas[0].width === 100 && telasCriadas[0].height === 100, "k-0 (promovida LRU) foi despejada indevidamente");
      let zeradas = 0;
      for (let i = 1; i <= 6; i++) {
        if (telasCriadas[i].width === 0 && telasCriadas[i].height === 0) zeradas++;
      }
      checar(zeradas === 6, `esperava 6 telas despejadas zeradas (0x0), achei ${zeradas}`);

      // 3) Limite de pixels (4_000_000): 6 entradas de 1000x1000 (1M px cada) -> nunca passa de 4M px
      D.esquecerDesenhosProntos();
      c.width = 1000; c.height = 1000;
      const telasGrandes = [];
      let picoPixels = 0;
      for (let i = 0; i < 6; i++) {
        D.desenharPistaPequena(g, pistaGrande, 1000, 1000, 6, `g-${i}`);
        est = D.__estadoMiniaturas();
        picoPixels = Math.max(picoPixels, est.pixels);
        telasGrandes.push(est.telas.at(-1));
      }
      checar(picoPixels <= 4_000_000, `pico de pixels passou de 4.000.000: ${picoPixels}`);
      checar(est.entradas === 4 && est.pixels === 4_000_000, `esperava 4 entradas e 4M px, veio ${est.entradas} e ${est.pixels}`);
      checar(telasGrandes[0].width === 0 && telasGrandes[1].width === 0, "telas despejadas por limite de pixels não foram zeradas");

      // 4) Miniatura maior que o limite inteiro (2100x2000 = 4.2M px): não entra no cache e desenha igual à base
      D.esquecerDesenhosProntos();
      const cA = document.createElement("canvas"), cB = document.createElement("canvas");
      cA.width = cB.width = 2100; cA.height = cB.height = 2000;
      D.desenharPistaPequena(cA.getContext("2d"), pistaGrande, 2100, 2000, 6, "gigante");
      DBase.desenharPistaPequena(cB.getContext("2d"), pistaGrande, 2100, 2000, 6);
      est = D.__estadoMiniaturas();
      checar(est.entradas === 0 && est.pixels === 0, `miniatura > 4M px entrou no cache: ${est.entradas}`);
      const hA = [...new Uint8Array(await crypto.subtle.digest("SHA-256", cA.getContext("2d").getImageData(0, 0, 2100, 2000).data))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const hB = [...new Uint8Array(await crypto.subtle.digest("SHA-256", cB.getContext("2d").getImageData(0, 0, 2100, 2000).data))].map((x) => x.toString(16).padStart(2, "0")).join("");
      checar(hA === hB, "miniatura > 4M px diferiu da v2.97");

      // 5) esquecerDesenhosProntos limpa tudo e zera as telas guardadas
      c.width = 200; c.height = 120;
      D.desenharPistaPequena(g, pistaGrande, 200, 120, 6, "pos-reset");
      const telaAntesReset = D.__estadoMiniaturas().telas[0];
      D.esquecerDesenhosProntos();
      est = D.__estadoMiniaturas();
      checar(est.entradas === 0 && est.pixels === 0, `esquecerDesenhosProntos não zerou: ${est.entradas}, ${est.pixels}`);
      checar(telaAntesReset && telaAntesReset.width === 0 && telaAntesReset.height === 0, "esquecerDesenhosProntos não zerou o canvas da miniatura");

      return {
        ok: falhas.length === 0,
        falhas,
        detalhes: { segsGrande: pistaGrande.paredes.length, segsPequena: pistaPequena.paredes.length, zeradasLru: zeradas, picoPixels },
      };
    },
    { tudoCaro, lado }
  );

  await ctx.close();
  return r;
}

try {
  const alvo = await testarLado("alvo");
  const mutante = await testarLado("mutante");

  const resultado = {
    prova: "limite-memoria-miniaturas",
    alvo: alvoSha.slice(0, 8),
    info,
    alvoPassou: alvo.ok,
    alvoDetalhes: alvo.detalhes,
    alvoFalhas: alvo.falhas,
    controleSemLimiteAcusado: !mutante.ok,
    mutanteFalhas: mutante.falhas,
  };

  if (op.saida) {
    mkdirSync(path.dirname(op.saida), { recursive: true });
    writeFileSync(op.saida, JSON.stringify(resultado, null, 2) + "\n");
  }
  console.log(JSON.stringify(resultado, null, 2));

  assert(alvo.ok, "Prova do limite de memória falhou no alvo: " + alvo.falhas.join("; "));
  assert(!mutante.ok, "Controle sem limite NÃO foi acusado!");
} finally {
  await b.close();
  await srv.fechar();
}
