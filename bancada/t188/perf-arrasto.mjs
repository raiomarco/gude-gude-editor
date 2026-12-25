// T188: medição de quadro no arrasto com o dedo na Tudo Caro com CPU 4x (antes vs depois).
// Relógio real (sem relógio falso F), alternando V (base d0b95eca) e C (candidata).
// uso: node bancada/t188/perf-arrasto.mjs <saida.json> [--rodadas 3] [--passos 40] [--telas cel390-pe,tab820-pe]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { BASE, CAND, TELAS, abrirPagina, chrome, definicao, servir, toque } from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    rodadas: { type: "string", default: "3" },
    passos: { type: "string", default: "30" },
    telas: { type: "string", default: "cel390-pe,tab820-pe" },
    cpu: { type: "string", default: "4" },
  },
});

const rodadas = Number(o.rodadas);
const passos = Number(o.passos);
const cpu = Number(o.cpu);
const telas = o.telas.split(",").filter(Boolean);

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const n = s.length;
  const pct = (p) => s[Math.min(n - 1, Math.floor((n - 1) * p))];
  const media = s.reduce((a, b) => a + b, 0) / n;
  const r = (v) => Math.round(v * 100) / 100;
  return { n, media: r(media), p50: r(pct(0.5)), p95: r(pct(0.95)), max: r(s[n - 1]), min: r(s[0]) };
}

async function medirArrastoPeca(p, passos) {
  const { page, cdp } = p;
  const def = definicao("tudo-caro");
  await page.evaluate((def) => {
    i160.abrir(def);
  }, def);
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));

  const id = await page.evaluate(() => i160.mirarLivre(0, 1, 0.35));
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
  const p0 = await page.evaluate((id) => i160.pegavel(id), id);
  const a = await page.evaluate(() => i160.areaLivre());
  if (!p0) throw new Error("perf: sem ponto pegável");

  // Liga CPU throttling só na hora do arrasto para não atrasar a abertura
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });

  const rx = Math.min(60, (a.x2 - a.x1) * 0.25);
  const ry = Math.min(45, (a.y2 - a.y1) * 0.20);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  await toque(cdp, "touchStart", [{ x: p0[0], y: p0[1], id: 1 }]);
  let tAnt = await page.evaluate(() => new Promise((ok) => requestAnimationFrame(ok)));

  const quadroMs = [];
  const passoMs = [];
  let ultimo = p0;

  for (let k = 1; k <= passos + 5; k++) {
    const ang = (k / 12) * Math.PI * 2;
    const x = clamp(p0[0] + Math.cos(ang) * rx, a.x1 + 10, a.x2 - 10);
    const y = clamp(p0[1] + Math.sin(ang) * ry, a.y1 + 10, a.y2 - 10);
    ultimo = [x, y];

    const t0 = performance.now();
    await toque(cdp, "touchMove", [{ x, y, id: 1 }]);
    const tAgora = await page.evaluate(() => new Promise((ok) => requestAnimationFrame(ok)));
    const t1 = performance.now();

    if (k > 5) {
      quadroMs.push(tAgora - tAnt);
      passoMs.push(t1 - t0);
    }
    tAnt = tAgora;
  }

  const moveu = await page.evaluate(() => !!i160.arraste()?.moveu);
  await toque(cdp, "touchEnd", [{ x: ultimo[0], y: ultimo[1], id: 1 }]);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  if (!moveu) throw new Error("perf: arrasto não entrou em movimento");
  return { quadroMs, passoMs };
}

const srv = await servir(["V", "C"]);
const { b, info } = await chrome();
const resultado = { base: BASE, candidata: CAND, cpu, rodadas, passos, info, telas: {} };

try {
  for (const chave of telas) {
    const cfg = TELAS[chave];
    if (!cfg) throw new Error("tela desconhecida: " + chave);
    const porLado = { V: { quadroMs: [], passoMs: [], porRodada: [] }, C: { quadroMs: [], passoMs: [], porRodada: [] } };
    for (let r = 0; r < rodadas; r++) {
      const ordem = r % 2 === 0 ? ["V", "C"] : ["C", "V"];
      for (const lado of ordem) {
        const p = await abrirPagina(b, srv, lado, cfg, { relogioReal: true });
        try {
          const m = await medirArrastoPeca(p, passos);
          const q = stats(m.quadroMs), ps = stats(m.passoMs);
          porLado[lado].quadroMs.push(...m.quadroMs);
          porLado[lado].passoMs.push(...m.passoMs);
          porLado[lado].porRodada.push({ rodada: r + 1, quadro: q, passo: ps });
          console.error(`[perf] ${chave} r${r + 1} ${lado}: quadro p50=${q.p50}ms p95=${q.p95}ms media=${q.media}ms | passo p50=${ps.p50}ms`);
        } finally {
          await p.ctx.close();
        }
      }
    }
    const qV = stats(porLado.V.quadroMs);
    const qC = stats(porLado.C.quadroMs);
    const pV = stats(porLado.V.passoMs);
    const pC = stats(porLado.C.passoMs);
    resultado.telas[chave] = {
      rotulo: cfg.rotulo,
      V: { quadro: qV, passo: pV, porRodada: porLado.V.porRodada },
      C: { quadro: qC, passo: pC, porRodada: porLado.C.porRodada },
      razaoCsobreV: {
        quadroP50: Math.round((qC.p50 / qV.p50) * 1000) / 1000,
        quadroMedia: Math.round((qC.media / qV.media) * 1000) / 1000,
        passoP50: Math.round((pC.p50 / pV.p50) * 1000) / 1000,
      },
    };
    if (saida) writeFileSync(saida, JSON.stringify(resultado, null, 2) + "\n");
  }
} finally {
  await b.close();
  srv.fechar();
}

if (saida) writeFileSync(saida, JSON.stringify(resultado, null, 2) + "\n");
console.log(JSON.stringify(resultado, null, 2));
