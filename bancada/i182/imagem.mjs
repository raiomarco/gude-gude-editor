// I182, prova de imagem: pixel a pixel contra a v2.97 (d0b95eca), relógio na mão do roteiro (1 quadro = 1/60 s).
// Chrome novo por tomada, software (SwiftShader).
// Uso: node imagem.mjs <saida.jsonl> <caso> [--lados V,V,N,S,T] [--quadros 600] [--dpr 1] [--rgba pasta] [--controle] [--modo-controle N|S]
//   Modos na candidata (c7f8fc07):
//     N = folga nenhuma (a grade não enche pela folga; só confirmação sob demanda)
//     S = folga em pedaços sorteados (começa vazia nos primeiros quadros, enche aos poucos, parcial no evento, completa antes do fim)
//     T = folga tudo de uma vez (vazia no desenho do quadro 1, completa inteira na 1ª folga)
//   Controles (--controle):
//     V,V,X,Z -> X (1 pixel plantado) e Z (célula errada na grade) têm de ser acusados.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { BASE_DA_SONDA, PONTOS, REFS, abrir, navegador, servir } from "./comum.mjs";
import { CASOS } from "./casos-imagem.mjs";

const {
  values: o,
  positionals: [saida, caso],
} = parseArgs({
  allowPositionals: true,
  options: {
    lados: { type: "string" },
    quadros: { type: "string", default: "600" },
    dpr: { type: "string", default: "1" },
    rgba: { type: "string" },
    controle: { type: "boolean", default: false },
    "modo-controle": { type: "string", default: "S" },
    semente: { type: "string", default: "18201" },
  },
});

const def = CASOS[caso];
const dpr = Number(o.dpr);
const total = Number(o.quadros);
const sementeFolga = Number(o.semente);
const pastaRgba = o.rgba || null;
if (!saida || !def || !dpr) throw new Error("uso: node imagem.mjs <saida.jsonl> <caso> [--lados V,V,N,S,T] [--quadros 600] [--dpr 1] [--rgba pasta] [--controle]");

const lados = (o.lados || (o.controle ? "V,V,X,Z" : "V,V,N,S,T")).split(",");
const CANDIDATAS = ["N", "S", "T"];
const etapasPista = PONTOS[def.pista].etapas;

// Modo efetivo de folga para cada lado (X e Z usam --modo-controle: S ou N)
const modoFolgaDe = (lado) => {
  if (lado === "V") return "base";
  if (lado === "N" || lado === "S" || lado === "T") return lado;
  return o["modo-controle"];
};

const sonda = (lado) => {
  const modoFolga = modoFolgaDe(lado);
  const pixelPlantado = lado === "X";
  return (
    BASE_DA_SONDA +
    `(() => {
  const real = { depois: window.setTimeout.bind(window) };
  let relogio = 5000, n = 1, rafs = [], tempos = [], ociosos = [], cam = null, quadroAtual = 0;
  let linhasFolga = 0, confirmadasChamadas = 0, fatiasFolga = 0, pedacos = [];
  const etapasTotal = ${etapasPista};
  const modoFolga = ${JSON.stringify(modoFolga)};

  // PRNG determinístico (Mulberry32) para sortear pedaços no modo S
  let st = (${sementeFolga} ^ ${caso.split("").reduce((a, ch) => (a * 33 + ch.charCodeAt(0)) >>> 0, 5381)}) >>> 0;
  const rand = () => { st = (st + 0x6D2B79F5) >>> 0; let t = Math.imul(st ^ (st >>> 15), 1 | st); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  performance.now = () => relogio;
  Date.now = () => 1700000000000 + Math.round(relogio);
  window.requestAnimationFrame = (f) => { rafs.push([++n, f]); return n; };
  window.cancelAnimationFrame = (id) => { rafs = rafs.filter((x) => x[0] !== id); };
  window.setTimeout = (f, ms = 0, ...a) => { tempos.push({ id: ++n, em: relogio + ms, f: () => f(...a) }); return n; };
  window.clearTimeout = (id) => { tempos = tempos.filter((x) => x.id !== id); };
  window.requestIdleCallback = (f) => { ociosos.push([++n, f]); return n; };
  window.cancelIdleCallback = (id) => { ociosos = ociosos.filter((x) => x[0] !== id); };

  function sortearEtapas(q) {
    if (modoFolga === "N") return 0;
    if (modoFolga === "T") return Infinity;
    // Modo S (pedaços sorteados):
    // q 1..5: 0 etapas (grade vazia nos primeiros quadros da corrida, inclusive na largada q=4!)
    if (q <= 5) return 0;
    // Entre q=6 e q=20: enche ~30-45% em pedaços sorteados (garantindo que em q=20 há pedaços feitos e ainda está parcial)
    // Depois de q=20: pedaços sorteados até terminar antes de q=80
    const media = etapasTotal / 42;
    if (q <= 20) {
      // Sorteia entre 0 e 1.4*media, mas limita para nunca encher antes do q=20
      const limiteAntesEvento = Math.max(1, Math.floor(etapasTotal * 0.65) - linhasFolga);
      if (limiteAntesEvento <= 1) return 0;
      const r = rand();
      if (r < 0.2 && q !== 6) return 0; // alguns quadros sem folga
      const k = Math.max(1, Math.round(media * (0.25 + rand() * 1.15)));
      return Math.min(k, limiteAntesEvento - 1);
    }
    const r = rand();
    if (r < 0.15) return 0;
    return Math.max(1, Math.round(media * (0.3 + rand() * 2.2)));
  }

  function criarPrazo(k) {
    if (k === 0) return { didTimeout: false, timeRemaining: () => 0 };
    if (k === Infinity) return { didTimeout: false, timeRemaining: () => 10 };
    let chamadas = 0;
    return { didTimeout: false, timeRemaining: () => (++chamadas <= k ? 10 : 0) };
  }

  S.camera = (c) => { cam = [c.x, c.y, c.zoom]; };
  S.linha = () => { linhasFolga++; };
  S.confirmou = () => { confirmadasChamadas++; };
  S.fatia = () => { fatiasFolga++; };

  ${
    pixelPlantado
      ? `S.fim = (teste, ctx) => { if (quadroAtual === 10) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#010203"; ctx.fillRect(ctx.canvas.width >> 1, ctx.canvas.height >> 1, 1, 1); } };`
      : ""
  }

  const quadro = () => {
    relogio += 1000 / 60;
    const r = rafs; rafs = []; for (const [, f] of r) f(relogio);
    const t = tempos.filter((x) => x.em <= relogio); tempos = tempos.filter((x) => x.em > relogio);
    for (const x of t) x.f();
    const o = ociosos; ociosos = [];
    for (const [, f] of o) {
      const antes = linhasFolga;
      const k = sortearEtapas(quadroAtual);
      f(criarPrazo(k));
      const feitasAgora = linhasFolga - antes;
      if (feitasAgora > 0) pedacos.push(feitasAgora);
    }
  };

  const hex = async (d) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const copia = document.createElement("canvas");
  const ler = (tela) => {
    copia.width = tela.width; copia.height = tela.height;
    const g = copia.getContext("2d", { willReadFrequently: true });
    g.drawImage(tela, 0, 0);
    return g.getImageData(0, 0, copia.width, copia.height).data;
  };

  window.rodar = async ({ total, camera, evento, conhecidos, guardar }) => {
    const F = await import("./fisica.js");
    const teste = window.testeDoEditor;
    const tela = document.getElementById("teste-tela");
    const quadros = [];
    document.getElementById("ed-testar").click();
    if (!teste.rodando) throw new Error("o editor recusou o teste");
    for (let k = 0; !teste.sim; k++) {
      if (k > 4000) throw new Error("a física não carregou");
      await new Promise((ok) => real.depois(ok, 5));
    }
    let parcialNoEvento = null, linhasNoEvento = null, confirmadasNoEvento = null, cheiaEm = null, vaziaNoDesenhoQ1 = null;
    for (let q = 1; q <= total; q++) {
      quadroAtual = q;
      const alvo = teste.sim.bolinhas.find((b) => b.viva && !b.tubo) || teste.sim.bolinhas[0];
      if (camera === "perto") { teste.cam.x = alvo.x; teste.cam.y = alvo.y; teste.cam.zoom = 0.8; }
      if (q === 4) document.getElementById("teste-largar").click();
      if (q === 20 && evento) {
        parcialNoEvento = !!teste.sim.completarCelulas;
        linhasNoEvento = linhasFolga;
        confirmadasNoEvento = confirmadasChamadas;
        if (evento === "queda") {
          const id = F.blocoEmbaixo(teste.sim, alvo.x, alvo.y);
          if (id == null) throw new Error("sem bloco embaixo da bolinha no quadro 20");
          F.derrubarBlocos(teste.sim, new Set([id]));
        } else {
          document.getElementById("teste-recomecar").click();
          for (let k = 0; !teste.sim || teste.sim.passos; k++) {
            if (k > 1000) throw new Error("não recomeçou");
            await new Promise((ok) => real.depois(ok, 1));
          }
        }
      }
      if (q === 24 && evento === "recomecar") document.getElementById("teste-largar").click();
      const parcialAntesDoQuadro = !!teste.sim.completarCelulas;
      const linhasAntesDoQuadro = linhasFolga;
      if (q === 1) vaziaNoDesenhoQ1 = parcialAntesDoQuadro && linhasAntesDoQuadro === 0;
      quadro();
      const parcial = !!teste.sim.completarCelulas;
      if (!parcial) cheiaEm ??= q;
      if (q <= 80 || q % 30 === 0 || q === total) {
        const d = ler(tela), hash = await hex(d), s = teste.sim;
        const cores = new Set();
        for (let i = 0; i < d.length; i += 4004) cores.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        if (cores.size < 3) throw new Error("tela vazia no quadro " + q);
        const estado = (
          await hex(
            new Float64Array([
              s.passos, s.tempo, s.chegaram.length, s.sairam.length,
              ...s.bolinhas.flatMap((b) => [+b.viva, b.x, b.y, b.g, b.ax, b.ay, b.voo ? 1 : 0]),
            ]),
          )
        ).slice(0, 16);
        const i = quadros.length;
        if (guardar?.includes(q) || (conhecidos && !conhecidos[i].includes(hash))) {
          await fetch("/rgba?q=" + q + "&h=" + hash + "&t=" + tela.width + "x" + tela.height, { method: "POST", body: d });
        }
        quadros.push({
          q, hash, estado, cam,
          parcialAntes: parcialAntesDoQuadro,
          parcialDepois: parcial,
          linhasFolga,
          passos: s.passos,
          voando: s.bolinhas.filter((b) => b.voo).length,
        });
      } else if (q % 10 === 0) {
        await new Promise((ok) => real.depois(ok, 0));
      }
    }
    let feitasNoFim = 0;
    for (const f of teste.sim.celulas?.feitas || []) feitasNoFim += f;
    return {
      quadros,
      modoFolga,
      etapasTotal,
      vaziaNoDesenhoQ1,
      linhasFolga,
      fatiasFolga,
      pedacosDistintos: new Set(pedacos).size,
      pedacosAmostra: pedacos.slice(0, 10),
      confirmadasChamadas,
      feitasNoFim,
      cheiaEm,
      evento: evento || null,
      parcialNoEvento,
      linhasNoEvento,
      confirmadasNoEvento,
      bolinhas: teste.sim.bolinhas.length,
      modo: teste.modo,
      erro: !!teste.erro,
      tela: [tela.width, tela.height],
    };
  };
})();`
  );
};

const comprimir = promisify(gzip);
const gravando = new Map();
const receber = pastaRgba
  ? (url, corpo) => {
      mkdirSync(pastaRgba, { recursive: true });
      const g = (k) => url.searchParams.get(k);
      const arq = join(pastaRgba, `${caso}-dpr${dpr}-q${g("q")}-${g("h").slice(0, 24)}-${g("t")}.rgba.gz`);
      if (!existsSync(arq) && !gravando.has(arq)) {
        gravando.set(arq, comprimir(corpo, { level: 1 }).then((z) => writeFileSync(arq, z)));
      }
    }
  : null;

function validarEstadoDaGrade(lado, r) {
  if (lado === "V") return;
  const mf = r.modoFolga;
  if (!r.vaziaNoDesenhoQ1) throw new Error(`${lado} (${mf}): a grade já não estava vazia no desenho do quadro 1`);
  if (mf === "N") {
    if (r.fatiasFolga !== 0) throw new Error(`${lado} (N): a folga não podia preencher fatias, fez ${r.fatiasFolga}`);
    if (def.evento === "queda") {
      if (!r.parcialNoEvento) throw new Error(`${lado} (N, queda): a grade já estava cheia antes da queda`);
      if (r.linhasNoEvento !== 0) throw new Error(`${lado} (N, queda): linhasFolga antes da queda = ${r.linhasNoEvento}`);
      if (r.confirmadasNoEvento <= 0) throw new Error(`${lado} (N, queda): nenhuma célula confirmada sob demanda antes da queda`);
      if (r.cheiaEm !== 20) throw new Error(`${lado} (N, queda): queda no q=20 deveria completar a grade, cheiaEm=${r.cheiaEm}`);
    } else {
      if (r.cheiaEm !== null) throw new Error(`${lado} (N): grade não podia encher, cheiaEm=${r.cheiaEm}`);
      if (r.linhasFolga !== 0) throw new Error(`${lado} (N): linhasFolga=${r.linhasFolga} != 0`);
      if (r.confirmadasChamadas <= 0 || r.feitasNoFim <= 0) {
        throw new Error(`${lado} (N): confirmação sob demanda não trabalhou (chamadas=${r.confirmadasChamadas}, feitas=${r.feitasNoFim})`);
      }
      if (def.evento === "recomecar" && !r.parcialNoEvento) throw new Error(`${lado} (N, recomecar): grade não estava parcial no Recomeçar`);
    }
  } else if (mf === "S") {
    const vaziosNoComeco = r.quadros.filter((q) => q.q <= 5 && q.parcialAntes && q.linhasFolga === 0).length;
    if (vaziosNoComeco < 5) throw new Error(`${lado} (S): esperava 5 quadros iniciais com grade vazia, obteve ${vaziosNoComeco}`);
    if (r.fatiasFolga < 5) throw new Error(`${lado} (S): poucas fatias na folga sorteada (${r.fatiasFolga})`);
    if (r.pedacosDistintos < 2) throw new Error(`${lado} (S): pedaços não variaram (${JSON.stringify(r.pedacosAmostra)})`);
    if (def.evento) {
      if (!r.parcialNoEvento) throw new Error(`${lado} (S, ${def.evento}): a grade já estava cheia no evento q=20`);
      if (r.linhasNoEvento <= 0 || r.linhasNoEvento >= r.etapasTotal) {
        throw new Error(`${lado} (S, ${def.evento}): esperava grade parcial no evento, linhas=${r.linhasNoEvento}/${r.etapasTotal}`);
      }
    }
    if (r.cheiaEm === null) throw new Error(`${lado} (S): a grade não terminou de encher até o fim`);
    if (def.evento !== "queda" && r.cheiaEm <= 20) throw new Error(`${lado} (S): encheu cedo demais (q=${r.cheiaEm})`);
  } else if (mf === "T") {
    if (r.fatiasFolga !== 1) throw new Error(`${lado} (T): esperava 1 única fatia enchendo tudo, obteve ${r.fatiasFolga}`);
    if (r.cheiaEm !== 1) throw new Error(`${lado} (T): esperava grade cheia no fim de q=1, cheiaEm=${r.cheiaEm}`);
    if (r.linhasFolga !== r.etapasTotal) throw new Error(`${lado} (T): linhasFolga=${r.linhasFolga} != etapasTotal=${r.etapasTotal}`);
  }
}

const srv = await servir([...new Set(lados)], receber);
const antigas = existsSync(saida)
  ? readFileSync(saida, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l))
      .filter((x) => x.tipo === "tomada" && x.caso === caso && x.dpr === dpr && x.quadros.at(-1).q === total)
  : [];

async function tomada(lado, extra = {}) {
  const n = await navegador();
  try {
    const { page, erros } = await abrir(n.b, srv.origem, lado, { ...def, dpr }, sonda(lado));
    const t0 = Date.now();
    const r = await page.evaluate((x) => window.rodar(x), {
      total,
      camera: def.camera,
      evento: def.evento,
      ...extra,
    });
    if (erros.length || r.erro) throw new Error("erro na página: " + erros.join("; "));
    if (r.modo !== (def.modo === "3d" ? "3d" : "simples")) throw new Error("o modo mudou para " + r.modo);
    if (r.quadros.length < 90) throw new Error(`menos de 90 quadros comparados: ${r.quadros.length}`);
    validarEstadoDaGrade(lado, r);
    return { tipo: "tomada", caso, dpr, lado, sha: REFS[lado], hora: new Date().toISOString(), ms: Date.now() - t0, ...n.info, ...r };
  } finally {
    await n.b.close();
  }
}

let falhou = false;
try {
  const todas = [...antigas];
  for (const lado of lados) {
    const daV = todas.filter((t) => t.lado === "V");
    const conhecidos = daV.length ? daV[0].quadros.map((_, i) => [...new Set(daV.map((t) => t.quadros[i].hash))]) : null;
    const linha = await tomada(lado, { conhecidos });
    appendFileSync(saida, JSON.stringify(linha) + "\n");
    todas.push(linha);
  }
  const daV = todas.filter((t) => t.lado === "V");
  if (daV.length < 2) throw new Error("são necessárias ao menos 2 tomadas da v2.97 (V) para validar A/A");
  const ref = daV[0].quadros;
  const resumo = {
    tipo: "caso",
    caso,
    pista: def.pista,
    modoDesenho: def.modo,
    largada: def.largada,
    evento: def.evento,
    dpr,
    quadrosComparados: ref.length,
    tomadas: {},
    basesDiferentes: [],
    fora: {},
    fisicaOuCamera: {},
    estadoGrade: {},
  };
  for (const t of todas) {
    resumo.tomadas[t.lado] = (resumo.tomadas[t.lado] || 0) + 1;
    if (t.lado !== "V") {
      resumo.estadoGrade[t.lado] = {
        modoFolga: t.modoFolga,
        vaziaNoDesenhoQ1: t.vaziaNoDesenhoQ1,
        cheiaEm: t.cheiaEm,
        fatiasFolga: t.fatiasFolga,
        linhasFolga: t.linhasFolga,
        etapasTotal: t.etapasTotal,
        pedacosDistintos: t.pedacosDistintos,
        confirmadasChamadas: t.confirmadasChamadas,
        feitasNoFim: t.feitasNoFim,
        parcialNoEvento: t.parcialNoEvento,
        linhasNoEvento: t.linhasNoEvento,
        confirmadasNoEvento: t.confirmadasNoEvento,
      };
    }
  }
  ref.forEach((r, i) => {
    const conjunto = new Set(daV.map((t) => t.quadros[i].hash));
    if (conjunto.size > 1) resumo.basesDiferentes.push({ q: r.q, hashes: conjunto.size });
    for (const t of todas) {
      if (t.lado !== "V" && !conjunto.has(t.quadros[i].hash)) (resumo.fora[t.lado] ??= new Set()).add(r.q);
      if (t.quadros[i].estado !== r.estado || JSON.stringify(t.quadros[i].cam) !== JSON.stringify(r.cam)) {
        (resumo.fisicaOuCamera[t.lado] ??= new Set()).add(r.q);
      }
    }
  });
  for (const k of ["fora", "fisicaOuCamera"]) {
    resumo[k] = Object.fromEntries(Object.entries(resumo[k]).map(([l, s]) => [l, [...s]]));
  }
  // Guarda os pares da base V para os quadros divergentes (se pastaRgba estiver definida)
  if (pastaRgba) {
    const pares = [
      ...new Set([
        ...CANDIDATAS.flatMap((l) => resumo.fora[l] || []),
        ...(o.controle ? [resumo.fora.X?.[0], resumo.fora.Z?.[0]].filter(Boolean) : []),
      ]),
    ];
    if (pares.length) await tomada("V", { guardar: pares });
    await Promise.all(gravando.values());
  }
  const aaLimpo = resumo.basesDiferentes.length === 0 && !resumo.fisicaOuCamera.V;
  if (!aaLimpo) {
    resumo.resultado = "AA_BASE_DIVERGIU";
    falhou = true;
  } else if (o.controle) {
    const acusouX = !!(resumo.fora.X && resumo.fora.X.length);
    const acusouZ = !!(resumo.fora.Z && resumo.fora.Z.length);
    resumo.resultado = acusouX && acusouZ ? "CONTROLES_ACUSADOS" : "CONTROLE_NAO_ACUSADO";
    falhou = !(acusouX && acusouZ);
  } else {
    const limpo = CANDIDATAS.every((l) => !resumo.fora[l] && !resumo.fisicaOuCamera[l]);
    resumo.resultado = limpo ? "IGUAL" : "DIFERENTE";
    falhou = !limpo;
  }
  appendFileSync(saida, JSON.stringify(resumo) + "\n");
  console.log(
    `${caso} DPR ${dpr}: ${resumo.resultado}; ${ref.length} quadros; tomadas ${JSON.stringify(resumo.tomadas)}; fora ${JSON.stringify(
      Object.fromEntries(Object.entries(resumo.fora).map(([k, v]) => [k, v.length])),
    )}; base instável em ${resumo.basesDiferentes.length}`,
  );
} finally {
  srv.fechar();
}
process.exitCode = falhou ? 1 : 0;
