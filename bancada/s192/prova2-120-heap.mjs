// S192 - Parte 3: memória até 120 ciclos (V e C) + análise de Heap Snapshot (CDP)
// para identificar exatamente o que segura a memória (degrau c25->c30 e patamar c30->c120).
// Uso:
//   node bancada/s192/prova2-120-heap.mjs --lado C --ciclos 120 --passo 5
//   node bancada/s192/prova2-120-heap.mjs --lado V --ciclos 120 --passo 5
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  BASE, CAND, abrirPagina, abrirPista, baixarPrioridade, clicar, coletarErrosPagina,
  exigirSemJogo, garantirPasta, lancarChrome, lerArvore, mouse, servir, tecla,
} from "./comum.mjs";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const DADOS = join(DIR, "dados");
const LONGE = [3, 400];
const ROTACAO_PISTAS = ["cima1", "tudo-caro", "canhoes-198", "longa"];
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

const SONDA_CACHES_DESENHO = `
window.__s192CachesDesenho = () => {
  const info = {};
  try {
    if (typeof MINIATURAS !== "undefined") {
      let px = 0;
      for (const c of MINIATURAS.values()) px += (c.width || 0) * (c.height || 0);
      info.miniaturas = { qtd: MINIATURAS.size, px };
    }
  } catch {}
  try {
    if (typeof TEXTURAS_DO_PISO !== "undefined") {
      let px = 0;
      for (const c of TEXTURAS_DO_PISO.values()) if (c) px += (c.width || 0) * (c.height || 0);
      info.texturasPiso = { qtd: TEXTURAS_DO_PISO.size, px };
    }
  } catch {}
  try {
    if (typeof TEXTURAS_DO_TEMA !== "undefined") {
      let px = 0;
      for (const t of TEXTURAS_DO_TEMA.values()) {
        if (t?.base) px += (t.base.width || 0) * (t.base.height || 0);
        if (t?.manchas) px += (t.manchas.width || 0) * (t.manchas.height || 0);
      }
      info.texturasTema = { qtd: TEXTURAS_DO_TEMA.size, px };
    }
  } catch {}
  try {
    if (typeof TEXTURAS_DO_CENARIO !== "undefined") {
      let px = 0;
      for (const c of TEXTURAS_DO_CENARIO.values()) if (c) px += (c.width || 0) * (c.height || 0);
      info.texturasCenario = { qtd: TEXTURAS_DO_CENARIO.size, px };
    }
  } catch {}
  try {
    if (typeof PADROES_DAS_LISTRAS !== "undefined") info.padroesListras = PADROES_DAS_LISTRAS.size;
  } catch {}
  try {
    if (typeof TELA_DO_CANHAO !== "undefined") info.telaCanhao = TELA_DO_CANHAO ? [TELA_DO_CANHAO.width, TELA_DO_CANHAO.height] : null;
  } catch {}
  return info;
};
`;

// Analisa um V8 Heap Snapshot em memória: devolve top construtores por self-size,
// objetos gigantes e caminhos de retenção (retainers) + inspeção de WeakMaps / Map / Closures.
function analisarSnapshot(snapJson) {
  const snap = JSON.parse(snapJson);
  const { meta, node_count, edge_count } = snap.snapshot;
  const nodeFields = meta.node_fields;
  const edgeFields = meta.edge_fields;
  const nodeTypes = meta.node_types[0];
  const edgeTypes = meta.edge_types[0];
  const nStride = nodeFields.length;
  const eStride = edgeFields.length;
  const nfType = nodeFields.indexOf("type");
  const nfName = nodeFields.indexOf("name");
  const nfSelf = nodeFields.indexOf("self_size");
  const nfEdgeCnt = nodeFields.indexOf("edge_count");
  const efType = edgeFields.indexOf("type");
  const efName = edgeFields.indexOf("name_or_index");
  const efTo = edgeFields.indexOf("to_node");

  const nodes = snap.nodes;
  const edges = snap.edges;
  const strings = snap.strings;

  const totalNodes = node_count;
  // Constrói mapa de offsets de arestas e lista de pais (retainers)
  const edgeStart = new Int32Array(totalNodes + 1);
  let curE = 0;
  let totalSelf = 0;
  const porConstrutor = new Map();

  for (let i = 0; i < totalNodes; i++) {
    edgeStart[i] = curE;
    const base = i * nStride;
    const t = nodeTypes[nodes[base + nfType]];
    const nm = strings[nodes[base + nfName]] || "(anon)";
    const sz = nodes[base + nfSelf];
    const ec = nodes[base + nfEdgeCnt];
    curE += ec;
    totalSelf += sz;

    const chave = t === "object" || t === "native" || t === "closure" ? `${t}:${nm}` : t;
    let ent = porConstrutor.get(chave);
    if (!ent) { ent = { chave, qtd: 0, bytes: 0 }; porConstrutor.set(chave, ent); }
    ent.qtd++;
    ent.bytes += sz;
  }
  edgeStart[totalNodes] = curE;

  // Monta grafo reverso compacto (1º retainer forte + retainers nomeados de propriedades-chave)
  const revHead = new Int32Array(totalNodes).fill(-1);
  const revFrom = new Int32Array(edge_count);
  const revEdge = new Int32Array(edge_count);
  const revNext = new Int32Array(edge_count);
  let rIdx = 0;
  for (let u = 0; u < totalNodes; u++) {
    const s = edgeStart[u], e = edgeStart[u + 1];
    for (let k = s; k < e; k++) {
      const eb = k * eStride;
      const et = edgeTypes[edges[eb + efType]];
      if (et === "weak") continue;
      const v = edges[eb + efTo] / nStride;
      revFrom[rIdx] = u;
      revEdge[rIdx] = k;
      revNext[rIdx] = revHead[v];
      revHead[v] = rIdx++;
    }
  }

  const nomeNo = (i) => {
    const b = i * nStride;
    const t = nodeTypes[nodes[b + nfType]];
    let nm = strings[nodes[b + nfName]] || "";
    if (nm.length > 120) nm = nm.slice(0, 120) + "...";
    return `${t}:${nm}`;
  };
  const rotuloAresta = (k) => {
    const eb = k * eStride;
    const et = edgeTypes[edges[eb + efType]];
    const raw = edges[eb + efName];
    const nm = (et === "element" || et === "hidden") ? `[${raw}]` : (strings[raw] ?? String(raw));
    return `${et}:${nm}`;
  };

  // Calcula tamanho aproximado de subárvore para propriedades nomeadas interessantes (ex.: dadosDasPistas, analise, montagemCompleta, feita, grade, gradeDosPisos, etc.)
  const alvosNomes = new Set([
    "dadosDasPistas", "analise", "montagemCompleta", "ultimoDesenho", "camadasDoEditor", "camadasDoTeste",
    "feita", "vista", "pecasGuardadas", "caminhosGuardados", "caixasDoChao", "ordensCurtas",
    "grade", "gradeDosPisos", "gradeDasParedes", "gradeDosTurbos", "tabela", "celulas",
    "MINIATURAS", "TEXTURAS_DO_TEMA", "TEXTURAS_DO_PISO", "TEXTURAS_DO_CENARIO", "cache", "CHOQUE_GRADE",
    "historico", "refeitos", "voosAnteriores", "telas", "previas", "escuras", "padroes",
    "pista", "zonas", "paredes", "pisos", "blocos", "bolinhas", "teste", "RAPIER",
  ]);

  const tamanhoSubarvore = (raiz, limiteNos = 80000) => {
    const vistos = new Uint8Array(totalNodes);
    const fila = [raiz];
    vistos[raiz] = 1;
    let bytes = 0, qtd = 0;
    for (let head = 0; head < fila.length && qtd < limiteNos; head++) {
      const u = fila[head];
      bytes += nodes[u * nStride + nfSelf];
      qtd++;
      const s = edgeStart[u], e = edgeStart[u + 1];
      for (let k = s; k < e; k++) {
        const eb = k * eStride;
        const et = edgeTypes[edges[eb + efType]];
        if (et === "weak" || et === "shortcut") continue;
        const v = edges[eb + efTo] / nStride;
        if (!vistos[v]) { vistos[v] = 1; fila.push(v); }
      }
    }
    return { bytes, qtd, truncado: qtd >= limiteNos };
  };

  // Acha arestas de propriedades/contexto com nomes em alvosNomes e mede o alvo
  const retentores = new Map();
  for (let u = 0; u < totalNodes; u++) {
    const s = edgeStart[u], e = edgeStart[u + 1];
    for (let k = s; k < e; k++) {
      const eb = k * eStride;
      const et = edgeTypes[edges[eb + efType]];
      if (et !== "property" && et !== "context" && et !== "internal") continue;
      const nm = strings[edges[eb + efName]];
      if (!alvosNomes.has(nm)) continue;
      const v = edges[eb + efTo] / nStride;
      const vType = nodeTypes[nodes[v * nStride + nfType]];
      if (vType === "hidden" || vType === "number" || vType === "synthetic") continue;
      let lista = retentores.get(nm);
      if (!lista) { lista = []; retentores.set(nm, lista); }
      if (lista.length < 12) lista.push({ u, v, dono: nomeNo(u), alvo: nomeNo(v) });
    }
  }

  const resumoRetentores = {};
  for (const [nm, lista] of retentores) {
    // Deduplica por nó destino `v`
    const vistosV = new Set();
    const unicos = [];
    for (const it of lista) {
      if (vistosV.has(it.v)) continue;
      vistosV.add(it.v);
      const sub = tamanhoSubarvore(it.v, 50000);
      unicos.push({
        dono: it.dono,
        alvo: it.alvo,
        subMB: +(sub.bytes / 1048576).toFixed(2),
        subNos: sub.qtd,
        truncado: sub.truncado,
      });
    }
    unicos.sort((a, b) => b.subMB - a.subMB);
    const maxMB = unicos[0]?.subMB ?? 0;
    if (maxMB >= 0.05 || ["dadosDasPistas", "analise", "montagemCompleta", "feita", "MINIATURAS", "cache", "CHOQUE_GRADE"].includes(nm)) {
      resumoRetentores[nm] = { ocorrencias: unicos.length, top: unicos.slice(0, 4) };
    }
  }

  // Também acha os 10 maiores nós individuais (self_size) e mostra caminho curto de retenção até raiz/contexto
  const indices = [];
  for (let i = 0; i < totalNodes; i++) {
    const sz = nodes[i * nStride + nfSelf];
    if (sz >= 65536) indices.push([i, sz]);
  }
  indices.sort((a, b) => b[1] - a[1]);
  const caminhoRetencao = (alvo, maxPassos = 7) => {
    const passos = [];
    let cur = alvo;
    const vistos = new Set([cur]);
    for (let step = 0; step < maxPassos; step++) {
      let melhor = null;
      for (let r = revHead[cur]; r !== -1; r = revNext[r]) {
        const pai = revFrom[r];
        if (vistos.has(pai)) continue;
        const rot = rotuloAresta(revEdge[r]);
        if (!melhor || rot.startsWith("context:") || rot.startsWith("property:")) {
          melhor = { pai, rot };
          if (rot.startsWith("context:") || rot.startsWith("property:")) break;
        }
      }
      if (!melhor) break;
      passos.push(`${melhor.rot} <- ${nomeNo(melhor.pai)}`);
      cur = melhor.pai;
      vistos.add(cur);
    }
    return passos;
  };
  const maioresNos = indices.slice(0, 12).map(([i, sz]) => ({
    no: nomeNo(i),
    selfMB: +(sz / 1048576).toFixed(2),
    caminho: caminhoRetencao(i),
  }));

  // Conta instâncias de objetos chave (ex.: Pista / WeakMap / Map / ArrayBuffer / Float64Array / Uint8Array / HTMLCanvasElement)
  const topConstrutores = [...porConstrutor.values()]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 20)
    .map((x) => ({ chave: x.chave, qtd: x.qtd, mb: +(x.bytes / 1048576).toFixed(2) }));

  return {
    totalNodes,
    totalSelfMB: +(totalSelf / 1048576).toFixed(2),
    topConstrutores,
    maioresNos,
    resumoRetentores,
  };
}

async function tirarSnapshotAnalisado(cdp) {
  const chunks = [];
  const onChunk = ({ chunk }) => chunks.push(chunk);
  cdp.on("HeapProfiler.addHeapSnapshotChunk", onChunk);
  try {
    await cdp.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false, treatGlobalObjectsAsRoots: true });
  } finally {
    cdp.off("HeapProfiler.addHeapSnapshotChunk", onChunk);
  }
  const raw = chunks.join("");
  chunks.length = 0;
  return analisarSnapshot(raw);
}

async function medirAmostra(p, ciclo, comSnapshot = false) {
  const { page, cdp } = p;
  await dormir(150);
  for (let k = 0; k < 2; k++) {
    await page.evaluate(() => { if (typeof window.gc === "function") window.gc(); });
    await cdp.send("HeapProfiler.collectGarbage");
    await dormir(120);
  }
  const heap = await cdp.send("Runtime.getHeapUsage");
  const perf = await cdp.send("Performance.getMetrics");
  const mapaPerf = Object.fromEntries(perf.metrics.map((m) => [m.name, m.value]));
  const rec = await page.evaluate(() => window.__s192Recursos.medir());
  const caches = await page.evaluate(() => (typeof window.__s192CachesDesenho === "function" ? window.__s192CachesDesenho() : null));
  let snapshot = null;
  if (comSnapshot) {
    snapshot = await tirarSnapshotAnalisado(cdp);
  }
  return {
    ciclo,
    pistaUltima: ciclo === 0 ? "inicio" : ROTACAO_PISTAS[(ciclo - 1) % ROTACAO_PISTAS.length],
    heapUsedMB: +(heap.usedSize / 1048576).toFixed(2),
    heapTotalMB: +(heap.totalSize / 1048576).toFixed(2),
    canvasesVivos: rec.canvasesVivos,
    canvasesNaoVazios: rec.canvasesNaoVazios,
    canvasMB: +(rec.canvasBytesEst / 1048576).toFixed(2),
    ouvintesCDP: mapaPerf.JSEventListeners ?? null,
    domNodesCDP: mapaPerf.Nodes ?? null,
    caches,
    snapshot,
  };
}

async function executarCiclo(p, ciclo) {
  const { page, cdp } = p;
  const pista = ROTACAO_PISTAS[ciclo % ROTACAO_PISTAS.length];

  await abrirPista(page, pista, { relogio: false });
  await dormir(120);

  const temBloco = await page.evaluate((idx) => {
    const ids = window.s192.livresIds();
    const lista = ids.length ? ids : window.s192.blocosIds();
    if (!lista.length) return false;
    window.s192.marcar([lista[idx % lista.length]], 0.45);
    return true;
  }, ciclo);
  if (temBloco) {
    await tecla(p, "ArrowRight", { relogio: false });
    await tecla(p, "e", { relogio: false });
    await tecla(p, "z", { relogio: false });
    await tecla(p, "y", { relogio: false });
  }

  await clicar(p, "#ed-tema", { relogio: false });
  await dormir(120);
  await page.evaluate((idx) => {
    const bts = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled);
    if (bts.length) bts[idx % bts.length].click();
  }, ciclo);
  await dormir(80);
  await clicar(p, "#ed-tema", { relogio: false });
  await mouse(cdp, "mouseMoved", LONGE);

  await page.evaluate(() => {
    const aba = [...document.querySelectorAll(".ed-aba")].find((x) => x.dataset.grupo === "Pista");
    if (aba) aba.click();
  });
  await dormir(40);
  const ptPeca = await page.evaluate(() => {
    const it = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta");
    if (!it) return null;
    const r = it.getBoundingClientRect();
    return r.width && r.height ? [r.left + r.width / 2, r.top + r.height / 2] : null;
  });
  if (ptPeca) {
    await mouse(cdp, "mouseMoved", ptPeca);
    await mouse(cdp, "mousePressed", ptPeca, 1);
    await mouse(cdp, "mouseMoved", [640, 360], 1);
    await dormir(50);
    await mouse(cdp, "mouseReleased", [640, 360], 0);
    await dormir(50);
    await tecla(p, "z", { relogio: false });
  }

  const pode = await page.evaluate(() => window.s192.podeTestar());
  if (pode) {
    await page.evaluate(() => {
      const c = document.getElementById("teste-quantas");
      if (c && !c.disabled) c.value = "120";
    });
    await clicar(p, "#ed-testar", { relogio: false });
    const emTeste = await page.evaluate(() => window.s192.emTeste());
    if (emTeste) {
      await page.waitForFunction(() => !!window.testeDoEditor?.sim, null, { polling: 40, timeout: 60000 });
      await clicar(p, '[data-modo="3d"]', { relogio: false });
      await dormir(80);
      await clicar(p, "#teste-largar", { relogio: false });
      await dormir(220);
      await page.evaluate(() => { if (window.testeDoEditor?.cam) window.testeDoEditor.cam.zoom = 0.7; });
      await dormir(80);
      await page.evaluate(() => { if (window.testeDoEditor?.cam) window.testeDoEditor.cam.zoom = 1.15; });
      await dormir(80);
      await clicar(p, '[data-modo="simples"]', { relogio: false });
      await dormir(80);
      await clicar(p, "#teste-voltar", { relogio: false });
      await dormir(100);
    }
  }

  await clicar(p, "#ed-sair", { relogio: false });
  await dormir(80);
  if (await page.evaluate(() => !window.s192.emLista())) {
    await clicar(p, "#ed-sair", { relogio: false });
    await dormir(80);
  }
}

async function rodar120({ nomeLado, ref, ciclos = 120, passo = 5, ciclosSnap = [10, 25, 30, 60, 120] }) {
  exigirSemJogo();
  const t0 = Date.now();
  const snapSet = new Set(ciclosSnap);
  const muts = [(nome, txt) => (nome === "desenho.js" ? txt + SONDA_CACHES_DESENHO : txt)];
  const arv = lerArvore(ref, { mutantes: muts });
  const srv = await servir({ [nomeLado]: arv });
  const { b, info } = await lancarChrome({ exposeGc: true, rendererLimit: 1 });
  const amostras = [];
  let p = null;

  try {
    p = await abrirPagina(b, srv, nomeLado, { relogio: false, rastrearRecursos: true });
    await p.cdp.send("Performance.enable");
    await p.cdp.send("HeapProfiler.enable");

    const am0 = await medirAmostra(p, 0, false);
    amostras.push(am0);
    console.log(`[P2-120 ${nomeLado}] c0: heap=${am0.heapUsedMB}MB cv=${am0.canvasesVivos}(${am0.canvasMB}MB) ouv=${am0.ouvintesCDP} dom=${am0.domNodesCDP}`);

    for (let c = 1; c <= ciclos; c++) {
      if (c % 5 === 1) exigirSemJogo();
      await executarCiclo(p, c - 1);
      if (c % passo === 0 || c === ciclos) {
        const fazerSnap = snapSet.has(c);
        const am = await medirAmostra(p, c, fazerSnap);
        amostras.push(am);
        const snapTxt = am.snapshot ? ` | snap=${am.snapshot.totalSelfMB}MB (${am.snapshot.totalNodes} nos)` : "";
        console.log(`[P2-120 ${nomeLado}] c${c}/${ciclos} (${am.pistaUltima}): heap=${am.heapUsedMB}MB cv=${am.canvasesVivos}(${am.canvasMB}MB) ouv=${am.ouvintesCDP} dom=${am.domNodesCDP}${snapTxt}`);
      }
    }

    const erros = await coletarErrosPagina(p, srv);
    // Compara mesma fase de pista: c30/c50/c70/c90/c110 (tudo-caro) e c40/c60/c80/c100/c120 (longa)
    const porPista = {};
    for (const am of amostras) {
      if (am.ciclo === 0) continue;
      if (!porPista[am.pistaUltima]) porPista[am.pistaUltima] = [];
      porPista[am.pistaUltima].push({ ciclo: am.ciclo, heap: am.heapUsedMB, cv: am.canvasesVivos, cvMB: am.canvasMB, ouv: am.ouvintesCDP, dom: am.domNodesCDP });
    }
    return {
      nomeLado,
      ref,
      info,
      ciclos,
      passo,
      segundos: Math.round((Date.now() - t0) / 1000),
      amostras,
      porPista,
      erros,
      semErros: erros.pageErrors.length === 0 && erros.consoleErrors.length === 0 && erros.unhandledRejections.length === 0 && erros.httpFalhas.length === 0,
    };
  } finally {
    if (p) await p.ctx.close().catch(() => {});
    await b.close().catch(() => {});
    srv.fechar();
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  baixarPrioridade();
  const { values: o } = parseArgs({
    options: {
      lado: { type: "string", default: "C" }, // V, C, ambos
      ciclos: { type: "string", default: "120" },
      passo: { type: "string", default: "5" },
      forcado: { type: "boolean", default: false },
    },
  });
  garantirPasta(DADOS);
  const lados = o.lado === "ambos" ? [["V", BASE], ["C", CAND]] : o.lado === "V" ? [["V", BASE]] : [["C", CAND]];
  for (const [nome, ref] of lados) {
    const arq = join(DADOS, `p2-120-${nome}.json`);
    if (!o.forcado && existsSync(arq)) {
      const prev = JSON.parse(readFileSync(arq, "utf8"));
      console.log(`[P2-120] PULOU ${nome} (ciclos=${prev.ciclos}, semErros=${prev.semErros})`);
      continue;
    }
    const res = await rodar120({ nomeLado: nome, ref, ciclos: +o.ciclos, passo: +o.passo });
    writeFileSync(arq, JSON.stringify(res, null, 2));
  }
}
