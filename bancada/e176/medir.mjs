// Medição A B B A (Chrome novo por tomada, CPU 4x e 1x, par A/A de ruído, guarda <= 25% CPU alheia)
// das duas partes sem medida do PR 13 (desenho-cache):
//   (a) texturas: entrar no Testar 3D pela 2ª vez e trocar de pista (tema floresta / gelo)
//   (b) atlas: alternar entre dois zooms com 1.000 bolinhas no Testar 3D
import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  abrirChrome,
  carregarLado,
  cpuArvoreSegs,
  esperarMaquinaQuieta,
  exigirForaDoSilencio,
  horaBrasilia,
  jogoAberto,
  lerCpuSistema,
  mediana,
  medirCpuAlheia,
  pct,
  servirLados,
  usoCpuPct,
} from "./comum.mjs";
import { trocar } from "./variantes.mjs";

const { values: op } = parseArgs({
  options: {
    cenario: { type: "string" }, // "texturas" | "atlas"
    cpu: { type: "string", default: "4" }, // "4" | "1"
    motor: { type: "string", default: "placa" }, // "placa" | "software"
    blocos: { type: "string", default: "6" },
    "blocos-aa": { type: "string", default: "2" },
    saida: { type: "string" },
    limite: { type: "string", default: "25" },
    "max-min": { type: "string", default: "25" },
  },
});

assert(["texturas", "atlas"].includes(op.cenario), "Use --cenario texturas ou --cenario atlas");
const cpuRate = Number(op.cpu);
assert([1, 4].includes(cpuRate), "Use --cpu 1 ou --cpu 4");
const nBlocos = Number(op.blocos);
const nBlocosAA = Number(op["blocos-aa"]);
const limiteCpu = Number(op.limite);
const maxMs = Number(op["max-min"]) * 60_000;
const inicioExec = Date.now();
const motor = op.motor;
const saida = op.saida || `bancada/e176/dados/medir-${op.cenario}-${motor}-cpu${cpuRate}x.jsonl`;
mkdirSync(path.dirname(saida), { recursive: true });

// Sondas idênticas em ambos os lados (não tocam em desenho.js!)
function sondarEditor(src) {
  return src + "\nwindow.__abrirNaBancada = abrirDefinicao;\n";
}

function sondarExterno(src) {
  let s = src;
  s = trocar(
    s,
    `        if (!teste.desenho) teste.desenho = criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema });`,
    `        let __cdMs = null;
        if (!teste.desenho) {
          const __t0 = performance.now();
          teste.desenho = criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema });
          __cdMs = performance.now() - __t0;
        }`
  );
  s = trocar(
    s,
    `        desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);`,
    `        const __q0 = performance.now();
        desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);
        const __qMs = performance.now() - __q0;
        window.__e176?.onQuadro?.({ criarDesenhoMs: __cdMs, desenharQuadroMs: __qMs, totalQuadroMs: (__cdMs || 0) + __qMs, zoom: teste.cam.zoom, agora });`
  );
  return s;
}

const candNome = op.cenario; // "texturas" ou "atlas"
const ladosMapa = {
  v297: carregarLado({ tipo: "variante", opcoes: {} }, { "editor.js": sondarEditor, "externo.js": sondarExterno }),
  [candNome]: carregarLado(
    { tipo: "variante", opcoes: { [candNome]: true } },
    { "editor.js": sondarEditor, "externo.js": sondarExterno }
  ),
};

const srv = await servirLados(ladosMapa);

// Carrega progresso já gravado (retomável)
const jaFeitas = new Set();
if (existsSync(saida)) {
  for (const linha of readFileSync(saida, "utf8").split(/\r?\n/).filter(Boolean)) {
    const obj = JSON.parse(linha);
    if (obj.tipo === "tomada" && obj.valida) {
      jaFeitas.add(`${obj.serie}|${obj.bloco}|${obj.pos}`);
    }
  }
}

async function rodarCenarioTexturas(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const { PISTAS_OFICIAIS } = await import("./blocos.js");
    const rAF = () => new Promise((ok) => requestAnimationFrame(ok));

    // Garante câmera onde o chão do tema entra no 1º quadro (zoom >= 0.5)
    // mantendo exatamente o fluxo real de clicar #ed-testar e #teste-voltar.
    const esperarQuadro1 = () =>
      new Promise((resolve) => {
        let capturado = null;
        window.__e176 = {
          onQuadro(info) {
            if (!capturado) {
              capturado = { ...info, tFimDesenho: performance.now() };
              requestAnimationFrame(() => {
                const tRaf1 = performance.now();
                requestAnimationFrame(() => {
                  const tRaf2 = performance.now();
                  window.__e176 = null;
                  resolve({ ...capturado, tRaf1, tRaf2 });
                });
              });
            }
          },
        };
      });

    async function abrirEMedir(def, medir) {
      window.__abrirNaBancada(def);
      document.querySelector('[data-modo="3d"]').click();
      document.getElementById("teste-quantas").value = "200";
      await rAF();
      await rAF();
      const prom = esperarQuadro1();
      const t0 = performance.now();
      document.getElementById("ed-testar").click();
      const q1 = await prom;
      // Mais 2 quadros para estabilizar
      await rAF();
      await rAF();
      document.getElementById("teste-voltar").click();
      await rAF();
      await rAF();
      if (!medir) return { zoom: q1.zoom };
      return {
        acaoMs: +(q1.tRaf1 - t0).toFixed(3),
        acaoRaf2Ms: +(q1.tRaf2 - t0).toFixed(3),
        desenhoFimMs: +(q1.tFimDesenho - t0).toFixed(3),
        criarDesenhoMs: +(q1.criarDesenhoMs ?? 0).toFixed(3),
        quadro1Ms: +q1.totalQuadroMs.toFixed(3),
        zoom: +q1.zoom.toFixed(4),
      };
    }

    // Pistas com os temas mais caros em texturas:
    // floresta = 16.000 curvas bezier (512x512) + manchas 1536x1536 + granulado
    // gelo = 3.100 grãos + manchas 1536x1536 com 500 elipses x 9
    const p1Floresta = { ...PISTAS_OFICIAIS.cima1, tema: "floresta" };
    const p2Floresta = { ...PISTAS_OFICIAIS.cima2, tema: "floresta" };
    const p3Gelo = { ...PISTAS_OFICIAIS.cima3, tema: "gelo" };

    // 1) Primeira abertura (aquece WASM e enche cache de floresta no candidato)
    await abrirEMedir(p1Floresta, false);

    // 2) Entrar no Testar 3D pela segunda vez (mesma pista, mesmo tema)
    const segundaVez = await abrirEMedir(p1Floresta, true);

    // 3) Trocar de pista (outra pista, mesmo tema floresta)
    const trocaMesmoTema = await abrirEMedir(p2Floresta, true);

    // 4) Trocar para pista com tema gelo (aquece 2º tema no cache) e voltar para floresta
    await abrirEMedir(p3Gelo, false);
    const trocaDoisTemas = await abrirEMedir(p1Floresta, true);

    return { segundaVez, trocaMesmoTema, trocaDoisTemas };
  });
}

async function rodarCenarioAtlas(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const { PISTAS_OFICIAIS } = await import("./blocos.js");
    const rAF = () => new Promise((ok) => requestAnimationFrame(ok));

    const def = { ...PISTAS_OFICIAIS.cima1, tema: "classico" };
    window.__abrirNaBancada(def);
    document.querySelector('[data-modo="3d"]').click();
    document.getElementById("teste-quantas").value = "1000";
    await rAF();

    // Entra no Testar 3D e espera o 1º quadro
    await new Promise((resolve) => {
      window.__e176 = {
        onQuadro() {
          window.__e176 = null;
          resolve();
        },
      };
      document.getElementById("ed-testar").click();
    });

    const teste = window.testeDoEditor;
    // Garante 1000 bolinhas vivas e visíveis perto da largada, com física pausada
    // para que as bolinhas sejam idênticas em todas as alternâncias de zoom.
    teste.pausado = true;
    const vivas = teste.sim.bolinhas.filter((b) => b.viva);
    let sx = 0, sy = 0;
    for (const b of vivas) { sx += b.x; sy += b.y; }
    const cx = sx / vivas.length, cy = sy / vivas.length;
    teste.cam.x = cx;
    teste.cam.y = cy;

    // Dois zooms onde o atlas é o maior possível (s <= 48, RAIO = 10.5 -> s = ceil(21*z) + 2):
    // Com dpr = 1: z1 = 1.85 -> s = 41 (656x1640), z2 = 2.15 -> s = 48 (768x1920)
    // E ambos ficam no mesmo nível de ladrilho após o aquecimento!
    const z1 = 1.85, z2 = 2.15;

    // Aquece ladrilhos de ambos os zooms (e no candidato, os 2 slots do atlasPorZoom)
    teste.cam.zoom = z1;
    for (let i = 0; i < 35; i++) await rAF();
    teste.cam.zoom = z2;
    for (let i = 0; i < 35; i++) await rAF();

    // Conta quantas bolinhas estão dentro do viewport nos dois zooms
    const contarVisiveis = (z) => {
      const hw = innerWidth / 2 / z + 63, hh = innerHeight / 2 / z + 63;
      return vivas.filter((b) => Math.abs(b.x - cx) <= hw && Math.abs(b.y - cy) <= hh).length;
    };

    // 20 alternâncias z1 <-> z2, trocando o zoom logo após o quadro anterior
    // e medindo o tempo de desenharQuadro e o intervalo real de rAF do quadro trocado.
    const desenharMs = [];
    const rafMs = [];
    let zoomAtual = z2;
    for (let k = 0; k < 20; k++) {
      zoomAtual = zoomAtual === z2 ? z1 : z2;
      const medido = await new Promise((resolve) => {
        let fase = 0;
        let qTroca = null;
        window.__e176 = {
          onQuadro(info) {
            if (fase === 0) {
              // Fim do quadro anterior: muda o zoom para o próximo quadro
              fase = 1;
              teste.cam.zoom = zoomAtual;
            } else if (fase === 1) {
              // Este é o quadro que desenhou o novo zoom
              fase = 2;
              qTroca = info;
            } else if (fase === 2) {
              // Quadro seguinte: agora - qTroca.agora é o intervalo real entre quadros
              window.__e176 = null;
              resolve({
                desenharQuadroMs: qTroca.desenharQuadroMs,
                frameMs: info.agora - qTroca.agora,
              });
            }
          },
        };
      });
      desenharMs.push(+medido.desenharQuadroMs.toFixed(3));
      rafMs.push(+medido.frameMs.toFixed(3));
    }

    const med = (a) => {
      const s = [...a].sort((x, y) => x - y);
      const m = s.length >> 1;
      return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(3);
    };
    const p95 = (a) => {
      const s = [...a].sort((x, y) => x - y);
      return +s[Math.ceil(0.95 * s.length) - 1].toFixed(3);
    };

    return {
      bolinhas: vivas.length,
      visiveisZ1: contarVisiveis(z1),
      visiveisZ2: contarVisiveis(z2),
      desenharMedMs: med(desenharMs),
      desenharP95Ms: p95(desenharMs),
      rafMedMs: med(rafMs),
      rafP95Ms: p95(rafMs),
      desenharMs,
      rafMs,
    };
  });
}

async function executarTomada(serie, bloco, pos, lado, papel) {
  exigirForaDoSilencio();
  const jogos = jogoAberto();
  if (jogos.length) throw new Error(`JOGO_ABERTO: ${jogos.join(", ")}`);

  const cpuAntes = await esperarMaquinaQuieta(limiteCpu, 60000);
  if (cpuAntes > limiteCpu) {
    return {
      tipo: "tomada",
      cenario: op.cenario,
      motor,
      cpuRate,
      serie,
      bloco,
      pos,
      lado,
      papel,
      hora: horaBrasilia().texto,
      cpuAntes,
      valida: false,
      motivo: `cpuAntes=${cpuAntes}% > ${limiteCpu}%`,
    };
  }

  const arvIniSegs = cpuArvoreSegs(process.pid);
  const cpuIni = lerCpuSistema();
  const tIni = Date.now();
  const { b, info } = await abrirChrome(motor);
  const erros = [];
  let res = null;
  let arvFimSegs = arvIniSegs;
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await ctx.route("**/*", (r) => (r.request().url().startsWith(srv.origem + "/") ? r.continue() : r.abort()));
    await ctx.addInitScript(`Math.random = () => (123456789 - 100000000 + 0.25) / 4194967295;`);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => erros.push("pageerror: " + e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && !/favicon/.test(m.location().url)) erros.push("console: " + m.text());
    });
    const cdp = await ctx.newCDPSession(page);
    if (cpuRate > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpuRate });

    await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });
    res = op.cenario === "texturas" ? await rodarCenarioTexturas(page) : await rodarCenarioAtlas(page);
    // Mede a árvore completa (Node + driver Playwright + Chrome browser/renderer/gpu)
    // ANTES de fechar o contexto, quando os processos filhos ainda existem em Win32_Process.
    arvFimSegs = cpuArvoreSegs(process.pid);
    await cdp.detach();
    await ctx.close();
  } finally {
    await b.close();
  }
  const cpuDurante = usoCpuPct(cpuIni, lerCpuSistema());
  const durSegs = Math.max(0.1, (Date.now() - tIni) / 1000);
  const propriaSegs = Math.max(0, arvFimSegs - arvIniSegs);
  const cpuPropriaPct = +(100 * propriaSegs / (durSegs * os.cpus().length)).toFixed(2);
  const cpuAlheiaDurante = +Math.max(0, cpuDurante - cpuPropriaPct).toFixed(2);
  const cpuDepois = await medirCpuAlheia(1200);
  const cpuAlheiaMax = +Math.max(cpuAntes, cpuAlheiaDurante, cpuDepois).toFixed(2);
  const valida = erros.length === 0 && cpuAntes <= limiteCpu && cpuAlheiaDurante <= limiteCpu && cpuDepois <= limiteCpu;
  const motivo = !valida
    ? erros.length
      ? erros.join("; ")
      : `carga alheia alta (antes=${cpuAntes}%, alheiaDurante=${cpuAlheiaDurante}% [tot=${cpuDurante}% prop=${cpuPropriaPct}%], depois=${cpuDepois}%)`
    : null;

  return {
    tipo: "tomada",
    cenario: op.cenario,
    motor,
    cpuRate,
    serie,
    bloco,
    pos,
    lado,
    papel,
    hora: horaBrasilia().texto,
    chrome: info.chrome,
    renderer: info.renderer,
    canvas: info.canvas,
    cpuAntes,
    cpuDurante,
    cpuPropriaPct,
    cpuAlheiaDurante,
    cpuDepois,
    cpuAlheiaMax,
    valida,
    motivo,
    res,
  };
}

// Monta a agenda: primeiro os blocos A B B A da comparação principal, depois os blocos A/A de ruído.
const agenda = [];
for (let bl = 1; bl <= nBlocos; bl++) {
  const ordem = [
    ["A", "v297"],
    ["B", candNome],
    ["B", candNome],
    ["A", "v297"],
  ];
  ordem.forEach(([papel, lado], idx) => agenda.push({ serie: "AB", bloco: bl, pos: idx + 1, lado, papel }));
}
for (let bl = 1; bl <= nBlocosAA; bl++) {
  const ordem = [
    ["A", "v297"],
    ["B", "v297"],
    ["B", "v297"],
    ["A", "v297"],
  ];
  ordem.forEach(([papel, lado], idx) => agenda.push({ serie: "AA", bloco: bl, pos: idx + 1, lado, papel }));
}

console.log(
  `[${horaBrasilia().texto}] Iniciando ${op.cenario} (${motor}, CPU ${cpuRate}x): ${nBlocos} blocos ABBA + ${nBlocosAA} blocos AA -> ${saida}`
);

try {
  for (const item of agenda) {
    const k = `${item.serie}|${item.bloco}|${item.pos}`;
    if (jaFeitas.has(k)) continue;
    let tentativas = 0;
    while (tentativas < 5) {
      if (Date.now() - inicioExec > maxMs) {
        console.log(`[${horaBrasilia().texto}] Teto de tempo (${op["max-min"]} min) atingido; encerrando retomável.`);
        break;
      }
      tentativas++;
      const t = await executarTomada(item.serie, item.bloco, item.pos, item.lado, item.papel);
      appendFileSync(saida, JSON.stringify(t) + "\n");
      const resumoCurto =
        op.cenario === "texturas" && t.res
          ? `2a=${t.res.segundaVez.acaoMs}ms (cd=${t.res.segundaVez.criarDesenhoMs}) tr1=${t.res.trocaMesmoTema.acaoMs}ms tr2=${t.res.trocaDoisTemas.acaoMs}ms`
          : t.res
          ? `des=${t.res.desenharMedMs}ms raf=${t.res.rafMedMs}ms vis=${t.res.visiveisZ1}/${t.res.visiveisZ2}`
          : t.motivo;
      console.log(
        `  [${t.hora}] ${t.serie} b${t.bloco}.${t.pos} ${t.papel}(${t.lado}) ${t.valida ? "OK" : "INV"} alheia=${t.cpuAntes}/${t.cpuAlheiaDurante}/${t.cpuDepois}% (prop=${t.cpuPropriaPct}%) | ${resumoCurto}`
      );
      if (t.valida) {
        jaFeitas.add(k);
        break;
      }
      await new Promise((ok) => setTimeout(ok, 4000));
    }
    if (Date.now() - inicioExec > maxMs) break;
  }
} finally {
  await srv.fechar();
}

// Resumo estatístico automático dos blocos válidos
const todas = readFileSync(saida, "utf8")
  .split(/\r?\n/)
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((x) => x.tipo === "tomada" && x.valida);

function resumirMetrica(serie, extrair) {
  const porBloco = new Map();
  for (const t of todas.filter((x) => x.serie === serie)) {
    const arr = porBloco.get(t.bloco) || [];
    arr.push(t);
    porBloco.set(t.bloco, arr);
  }
  const diffs = [], ruidos = [], aMeds = [], bMeds = [];
  for (const [, arr] of [...porBloco.entries()].sort((x, y) => x[0] - y[0])) {
    const as = arr.filter((x) => x.papel === "A").map(extrair);
    const bs = arr.filter((x) => x.papel === "B").map(extrair);
    if (as.length !== 2 || bs.length !== 2) continue;
    const ma = (as[0] + as[1]) / 2, mb = (bs[0] + bs[1]) / 2;
    aMeds.push(ma);
    bMeds.push(mb);
    diffs.push(mb - ma); // negativo = ganho (B mais rápido que A)
    ruidos.push(Math.abs(as[0] - as[1]), Math.abs(bs[0] - bs[1]));
  }
  if (!diffs.length) return null;
  return {
    blocos: diffs.length,
    aMed: +mediana(aMeds).toFixed(3),
    bMed: +mediana(bMeds).toFixed(3),
    difMed: +mediana(diffs).toFixed(3),
    ganhoMed: +(-mediana(diffs)).toFixed(3),
    ruidoIntra: +mediana(ruidos).toFixed(3),
    todosGanham: diffs.every((d) => d < 0),
    diffs: diffs.map((d) => +d.toFixed(3)),
  };
}

const metricas =
  op.cenario === "texturas"
    ? [
        ["segundaVez.acaoMs", (t) => t.res.segundaVez.acaoMs],
        ["segundaVez.acaoRaf2Ms", (t) => t.res.segundaVez.acaoRaf2Ms],
        ["segundaVez.criarDesenhoMs", (t) => t.res.segundaVez.criarDesenhoMs],
        ["trocaMesmoTema.acaoMs", (t) => t.res.trocaMesmoTema.acaoMs],
        ["trocaMesmoTema.criarDesenhoMs", (t) => t.res.trocaMesmoTema.criarDesenhoMs],
        ["trocaDoisTemas.acaoMs", (t) => t.res.trocaDoisTemas.acaoMs],
        ["trocaDoisTemas.criarDesenhoMs", (t) => t.res.trocaDoisTemas.criarDesenhoMs],
      ]
    : [
        ["desenharMedMs", (t) => t.res.desenharMedMs],
        ["desenharP95Ms", (t) => t.res.desenharP95Ms],
        ["rafMedMs", (t) => t.res.rafMedMs],
        ["rafP95Ms", (t) => t.res.rafP95Ms],
      ];

console.log("\n=== RESUMO ===");
for (const [nome, fn] of metricas) {
  const ab = resumirMetrica("AB", fn);
  const aa = resumirMetrica("AA", fn);
  console.log(JSON.stringify({ metrica: nome, AB: ab, AA: aa }));
}
