import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { montarPistaDaBancada } from "../pista.mjs";

const [baseDirArg = "/tmp/gude-f139-base", implDirArg = "/tmp/gude-f139-impl"] = process.argv.slice(2);
const baseDir = resolve(baseDirArg), implDir = resolve(implDirArg);
const imp = (dir, f) => import(pathToFileURL(join(dir, f)).href);

const B = await imp(baseDir, "blocos.js");
const F0 = await imp(baseDir, "fisica.js");
const F1 = await imp(implDir, "fisica.js");

let totalChamadas = 0, totalCoordenadas = 0;

function compararChamada(pista, ponto, quantas, etiqueta) {
  const a = F0.lugaresNoCheckpoint(pista, ponto, quantas);
  const b = F1.lugaresNoCheckpoint(pista, ponto, quantas);
  assert.equal(b.length, a.length, `${etiqueta}: tamanho divergente (${b.length} !== ${a.length})`);
  for (let i = 0; i < a.length; i++) {
    assert(
      Object.is(b[i][0], a[i][0]),
      `${etiqueta}[${i}].x divergente: ${String(b[i][0])} vs ${String(a[i][0])}`
    );
    assert(
      Object.is(b[i][1], a[i][1]),
      `${etiqueta}[${i}].y divergente: ${String(b[i][1])} vs ${String(a[i][1])}`
    );
    totalCoordenadas += 2;
  }
  totalChamadas++;
  return a.length;
}

// Reproduz pontoDaBandeiraNaPeca de editor.js:368-383 para cada bloco com chão.
function checkpointsDaPista(pista) {
  const pontos = [];
  for (const b of pista.blocos || []) {
    if (B.BLOCOS[b.tipo]?.solto) continue;
    const c = b.caminho || [];
    let pt = null;
    if (c.length >= 2) {
      let total = 0;
      for (let i = 1; i < c.length; i++) total += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
      let falta = total / 2;
      for (let i = 1; i < c.length; i++) {
        const d = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
        if (d >= falta) {
          const f = falta / (d || 1);
          pt = [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f];
          break;
        }
        falta -= d;
      }
    }
    if (!pt && b.caixa) {
      pt = [(b.caixa.x1 + b.caixa.x2) / 2, (b.caixa.y1 + b.caixa.y2) / 2];
    }
    if (pt) pontos.push({ etiqueta: `bloco:${b.id}:${b.tipo}`, ponto: pt });
  }
  const larg = F0.lugaresDaLargada(pista, 1, 123456789);
  if (larg.length) pontos.push({ etiqueta: "largada", ponto: larg[0] });
  return pontos;
}

// ---------- 1. Todas as pistas de bancada/ (oficiais, estresse, teste e sondas) ----------
const pastaBancada = new URL("..", import.meta.url).pathname;
const idsPistas = [
  ...Object.keys(B.PISTAS_OFICIAIS),
  ...readdirSync(join(pastaBancada, "pistas-estresse")).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)),
  ...readdirSync(join(pastaBancada, "pistas-teste")).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)),
];
const unicas = [...new Set(idsPistas)];

let checkpointsReais = 0, lugaresReais30 = 0, lugaresReais1000 = 0;
for (const id of unicas) {
  const pista = montarPistaDaBancada(B, id);
  const cps = checkpointsDaPista(pista);
  assert(cps.length > 0, `Sem checkpoints para ${id}`);
  for (const cp of cps) {
    checkpointsReais++;
    lugaresReais30 += compararChamada(pista, cp.ponto, 30, `${id}/${cp.etiqueta}/30`);
    lugaresReais1000 += compararChamada(pista, cp.ponto, 1000, `${id}/${cp.etiqueta}/1000`);
  }
}

// ---------- Utilitários IEEE-754 para casos sintéticos adversariais ----------
const buf = new ArrayBuffer(8), f64 = new Float64Array(buf), u64 = new BigUint64Array(buf);
function nextUp(x) {
  if (Number.isNaN(x) || x === Infinity) return x;
  if (x === 0) return Number.MIN_VALUE;
  if (x === -Infinity) return -Number.MAX_VALUE;
  f64[0] = x;
  u64[0] = x > 0 ? u64[0] + 1n : u64[0] - 1n;
  return f64[0];
}
function nextDown(x) {
  return -nextUp(-x);
}
function shiftUlps(x, k) {
  let v = x;
  for (let i = 0; i < k; i++) v = nextUp(v);
  for (let i = 0; i > k; i--) v = nextDown(v);
  return v;
}

function retangulo(x1, y1, x2, y2) {
  return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
}

function pistaSintetica({ pisos, paredes, zonas }) {
  return { pisos, paredes, zonas };
}

let sinteticos = 0;
function testarSintetico(pista, ponto, quantas, tag) {
  sinteticos++;
  return compararChamada(pista, ponto, quantas, `sintetico:${sinteticos}:${tag}`);
}

const FOLGA = F0.RAIO + F0.ESPESSURA / 2 + 2; // 17.5
const MARGEM = FOLGA + 1;                     // 18.5
const PASSO_FILA = F0.RAIO * 2.4;             // 25.2

// (A) Paredes exatamente na margem da fila e da folga (±0..4 ULPs), vários ângulos e posições k
for (const base of [0, -500, 1234.5, 1e7, -1e7, 7.8e6, -7.8e6]) {
  const chao = retangulo(base - 400, base - 400, base + 400, base + 400);
  for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4, 0.37, -1.23, 2.51]) {
    const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const zona = { poligono: chao, tipo: "fixa", dir: [ux, uy] };
    for (const k of [0, 1, -1, 2, -2, 3, -3]) {
      const px = base + nx * k * PASSO_FILA, py = base + ny * k * PASSO_FILA;
      for (const dBase of [FOLGA, MARGEM, FOLGA / Math.SQRT2, MARGEM / Math.SQRT2]) {
        for (const du of [-4, -2, -1, 0, 1, 2, 4]) {
          const d = shiftUlps(dBase, du);
          const paredes = [
            [px + d, py - 50, px + d, py + 50],
            [px - d, py - 50, px - d, py + 50],
            [px - 50, py + d, px + 50, py + d],
            [px - 50, py - d, px + 50, py - d],
          ];
          testarSintetico(
            pistaSintetica({ pisos: [chao], paredes, zonas: [zona] }),
            [base, base],
            30,
            `margem-b${base}-k${k}-du${du}`
          );
        }
      }
    }
  }
}

// (B) Paredes de comprimento zero e subnormais (underflow dx*dx === 0 -> || 1, e não-underflow 1e-300)
for (const base of [0, -1e7, 1e7]) {
  const chao = retangulo(base - 300, base - 300, base + 300, base + 300);
  const zona = { poligono: chao, tipo: "fixa", dir: [1, 0] };
  for (const delta of [0, Number.MIN_VALUE, 1e-163, 1e-150, 1e-9]) {
    for (const dist of [shiftUlps(FOLGA, -1), FOLGA, shiftUlps(FOLGA, 1), shiftUlps(MARGEM, -1), MARGEM, shiftUlps(MARGEM, 1)]) {
      const paredes = [
        [base + dist, base, base + dist + delta, base + delta],
        [base, base + dist, base + delta, base + dist + delta],
        [base - dist, base, base - dist - delta, base],
      ];
      testarSintetico(
        pistaSintetica({ pisos: [chao], paredes, zonas: [zona] }),
        [base, base],
        30,
        `zero-subnormal-${base}-${delta}-${dist}`
      );
    }
  }
}

// (C) Paredes verticais e horizontais nos dois sentidos, pontas t=0 e t=1 na borda da folga
for (const base of [0, -45678.25, 1e7, -1e7]) {
  const chao = retangulo(base - 500, base - 500, base + 500, base + 500);
  for (const dir of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const zona = { poligono: chao, tipo: "fixa", dir };
    for (const du of [-2, -1, 0, 1, 2]) {
      const d = shiftUlps(FOLGA, du), dm = shiftUlps(MARGEM, du);
      const paredes = [
        // Verticais invertidas terminando na ponta t=0 ou t=1
        [base, base + d, base, base + 200],
        [base, base + 200, base, base + d],
        [base, base - 200, base, base - dm],
        [base, base - dm, base, base - 200],
        // Horizontais nos dois sentidos
        [base + d, base, base + 200, base],
        [base + 200, base, base + d, base],
        [base - 200, base + 3 * PASSO_FILA, base - dm, base + 3 * PASSO_FILA],
        [base - dm, base - 3 * PASSO_FILA, base - 200, base - 3 * PASSO_FILA],
      ];
      testarSintetico(
        pistaSintetica({ pisos: [chao], paredes, zonas: [zona] }),
        [base, base],
        60,
        `hv-${base}-${du}`
      );
    }
  }
}

// (D) Pisos degenerados, 0/1/2 pontos, 3 pontos colineares, auto-interseção, NaN/Infinity
{
  const zona = { poligono: retangulo(-500, -500, 500, 500), tipo: "fixa", dir: [1, 0] };
  const degenerados = [
    [],
    [[]],
    [[[0, 0]]],
    [[[0, -0], [10, +0]]],
    // 2 pontos diagonais (pode ter assimetria de 1 ULP em dentroDoPoligono!)
    [[[-100, -100], [100, 100]]],
    [[[-100.123456789, -75.6], [100.987654321, 75.6]]],
    // 3 pontos colineares (horizontal, vertical e diagonal)
    [[[-100, 0], [0, 0], [100, 0]]],
    [[[0, -100], [0, 0], [0, 100]]],
    [[[-100, -100], [0, 0], [100, 100]]],
    [[[-100, -50], [0, 0], [100, 50.00000000000001]]], // quase colinear (1 ULP)
    // Auto-intersectante (gravata-borboleta)
    [[[-100, -100], [100, 100], [100, -100], [-100, 100]]],
    // Vértices com NaN e Infinity misturados com piso válido
    [[[0, 0], [100, 0], [100, NaN], [0, 100]], retangulo(-50, -50, 50, 50)],
    [[[-50, -Infinity], [50, -50], [50, 50], [-50, 50]]],
    [[[-50, -50], [50, -50], [50, Infinity], [-50, 50]]],
  ];
  for (let i = 0; i < degenerados.length; i++) {
    for (const pt of [[0, 0], [0.1, 0.1], [-25.2, 25.2], [50, 25.000000000000004]]) {
      testarSintetico(
        pistaSintetica({ pisos: degenerados[i], paredes: [[20, -10, 20, 10]], zonas: [zona] }),
        pt,
        30,
        `piso-deg-${i}`
      );
    }
  }
  // Busca dirigida de um par de 2 pontos em que dentroDoPoligono retorna true por 1 ULP
  let achou2PontosTrue = false;
  for (let s = 1; s <= 200; s++) {
    const p2 = [[s * 0.1, -30.7], [s * 1.3 + 0.7, 41.9]];
    const y = 0, x = ((p2[1][0] - p2[0][0]) * (y - p2[0][1])) / (p2[1][1] - p2[0][1]) + p2[0][0];
    for (const du of [-2, -1, 0, 1, 2]) {
      const xt = shiftUlps(x, du);
      const r = testarSintetico(
        pistaSintetica({
          pisos: [p2],
          paredes: [],
          zonas: [{ poligono: retangulo(-1000, -1000, 1000, 1000), tipo: "fixa", dir: [1, 0] }],
        }),
        [xt, y],
        5,
        `piso-2pt-ulp-${s}-${du}`
      );
      if (r > 0) achou2PontosTrue = true;
    }
  }
  console.log("Polígono degenerado de 2 pontos com dentroDoPoligono===true exercitado:", achou2PontosTrue);
}

// (E) Checkpoints exatamente na borda de um piso (minY, maxY, ±1..2 ULPs, arestas e BEIRADA da zona)
for (const base of [0, -1000, 1e7, -1e7]) {
  const yMin = base - 80, yMax = base + 80, xMin = base - 120, xMax = base + 120;
  const piso = retangulo(xMin, yMin, xMax, yMax);
  // Zona maior ou igual ao piso (e também igual ao piso para testar fallback BEIRADA+RAIO de direcaoNoPonto)
  for (const zonaPol of [piso, retangulo(xMin - 50, yMin - 50, xMax + 50, yMax + 50)]) {
    for (const dir of [[1, 0], [0, 1], [0, -1], [Math.SQRT1_2, Math.SQRT1_2]]) {
      const zona = { poligono: zonaPol, tipo: "fixa", dir };
      const paredes = [[xMin, yMin, xMin, yMax], [xMax, yMin, xMax, yMax]];
      for (const yBorda of [yMin, yMax, base]) {
        for (const du of [-2, -1, 0, 1, 2]) {
          const yPt = shiftUlps(yBorda, du);
          testarSintetico(
            pistaSintetica({ pisos: [piso], paredes, zonas: [zona] }),
            [base, yPt],
            30,
            `borda-piso-y-${base}-${du}`
          );
        }
      }
      for (const xBorda of [xMin, xMax, xMin - 5, xMax + 5]) {
        for (const du of [-1, 0, 1]) {
          testarSintetico(
            pistaSintetica({ pisos: [piso], paredes, zonas: [zona] }),
            [shiftUlps(xBorda, du), base],
            30,
            `borda-piso-x-${base}-${du}`
          );
        }
      }
    }
  }
}

// (F) Coordenadas extremas (1e7, -1e7, 2^48, 1e18, 1e20, ±Infinity, -0/+0, dir não-unitário)
{
  // 1. Contraexemplo IEEE-754: parede [1e20, 0, 100, 0] na origem (dx absorve 100 -> v2.97 rejeita (0,0)!)
  const chao0 = retangulo(-200, -200, 200, 200);
  const z0 = { poligono: chao0, tipo: "fixa", dir: [1, 0] };
  const nAbsorcao = testarSintetico(
    pistaSintetica({ pisos: [chao0], paredes: [[1e20, 0, 100, 0]], zonas: [z0] }),
    [0, 0],
    30,
    "contraexemplo-absorcao-1e20"
  );
  // Confirma que (0,0) foi realmente rejeitado pela parede [1e20, 0, 100, 0] como na v2.97:
  const lugaresAbs = F1.lugaresNoCheckpoint(
    pistaSintetica({ pisos: [chao0], paredes: [[1e20, 0, 100, 0]], zonas: [z0] }),
    [0, 0],
    30
  );
  assert(!lugaresAbs.some(([x, y]) => x === 0 && y === 0), "Parede [1e20,0,100,0] deveria rejeitar (0,0) como na v2.97");
  assert(nAbsorcao > 0);

  testarSintetico(
    pistaSintetica({ pisos: [chao0], paredes: [[-1e20, 0, -100, 0]], zonas: [z0] }),
    [0, 0],
    30,
    "contraexemplo-absorcao-neg-1e20"
  );

  // 2. Contraexemplo IEEE-754 em 1e18: ulp(1e18) = 128 > 2 * 18.5
  const b18 = 1e18;
  const chao18 = retangulo(b18 - 1e5, -200, b18 + 1e5, 200);
  // Nota: em 1e18 a grade de zonas (i*65536+j) sofre perda de precisão, então testamos qualquer retorno igual à v2.97
  testarSintetico(
    pistaSintetica({
      pisos: [chao18],
      paredes: [[-1e18, 0, 1e18, 0]],
      zonas: [{ poligono: chao18, tipo: "fixa", dir: [1, 0] }],
    }),
    [b18 + 128, 0],
    30,
    "contraexemplo-1e18"
  );

  // 3. Preservação de -0 vs +0 com Object.is
  testarSintetico(
    pistaSintetica({ pisos: [chao0], paredes: [], zonas: [{ poligono: chao0, tipo: "fixa", dir: [-1, 0] }] }),
    [-0, -0],
    10,
    "menos-zero"
  );

  // 4. Zonas com vetor dir não-unitário (|dir| = 5, 20, 0.1)
  for (const escala of [0.1, 2, 5, 20]) {
    const paredes = [
      [-500, 3 * escala * PASSO_FILA + 17.4, 500, 3 * escala * PASSO_FILA + 17.4],
      [-500, -3 * escala * PASSO_FILA - 17.4, 500, -3 * escala * PASSO_FILA - 17.4],
    ];
    const grande = retangulo(-2000, -2000, 2000, 2000);
    testarSintetico(
      pistaSintetica({ pisos: [grande], paredes, zonas: [{ poligono: grande, tipo: "fixa", dir: [escala, 0] }] }),
      [0, 0],
      30,
      `dir-nao-unitario-${escala}`
    );
  }

  // 5. Paredes com NaN e ±Infinity, quantas = 0, -1, NaN, pisos/paredes ausentes
  for (const q of [0, -1, 1, 7, 30, NaN]) {
    testarSintetico(
      pistaSintetica({
        pisos: [chao0],
        paredes: [[NaN, 0, 10, 0], [0, Infinity, 0, -Infinity], [Infinity, 0, -Infinity, 0]],
        zonas: [z0],
      }),
      [0, 0],
      q,
      `especiais-q-${String(q)}`
    );
  }
  testarSintetico({ zonas: [z0] }, [0, 0], 30, "sem-pisos-nem-paredes");
}

// (G) Fuzz determinístico com 2.000 cenas em escalas [-1e8, +1e8]
const rand = F0.sorteador(20261221);
const escalas = [0, 100, -100, 1e5, -1e5, 7.8e6, -7.8e6, 1e7, -1e7, 5e7, -5e7];
for (let c = 0; c < 2000; c++) {
  const ox = escalas[c % escalas.length] + (rand() - 0.5) * 2000;
  const oy = escalas[(c * 3) % escalas.length] + (rand() - 0.5) * 2000;
  const nPisos = 1 + Math.floor(rand() * 8);
  const pisos = [];
  for (let i = 0; i < nPisos; i++) {
    const cx = ox + (rand() - 0.5) * 600, cy = oy + (rand() - 0.5) * 600;
    const w = 20 + rand() * 300, h = 20 + rand() * 300;
    if (i === 0 && c % 10 === 0) {
      // Triângulo ou polígono irregular passando perto do checkpoint
      pisos.push([[ox - w, oy - 1e-9], [ox + w, oy - h], [ox + w, oy + h]]);
    } else {
      pisos.push(retangulo(cx - w, cy - h, cx + w, cy + h));
    }
  }
  const ang = rand() * Math.PI * 2;
  const zonas = [
    {
      poligono: retangulo(ox - 1200, oy - 1200, ox + 1200, oy + 1200),
      tipo: c % 5 === 0 ? "arco" : c % 7 === 0 ? "saida" : "fixa",
      dir: [Math.cos(ang), Math.sin(ang)],
      centro: [ox + 200, oy - 200],
      sentido: c % 2 ? 1 : -1,
      alvo: [ox + 500, oy + 500],
    },
  ];
  const nParedes = 20 + Math.floor(rand() * 80);
  const paredes = [];
  for (let i = 0; i < nParedes; i++) {
    const modo = i % 5;
    if (modo === 0) {
      // Raspando na folga/margem do checkpoint
      const a2 = rand() * Math.PI * 2;
      const r = (i % 2 ? FOLGA : MARGEM) + (rand() - 0.5) * 0.5;
      const px = ox + Math.cos(a2) * r, py = oy + Math.sin(a2) * r;
      const tx = -Math.sin(a2) * 80, ty = Math.cos(a2) * 80;
      paredes.push([px - tx, py - ty, px + tx, py + ty]);
    } else if (modo === 1) {
      // Parede de comprimento zero
      const px = ox + (rand() - 0.5) * 400, py = oy + (rand() - 0.5) * 400;
      paredes.push([px, py, px, py]);
    } else if (modo === 2) {
      // Horizontal
      const y = oy + (rand() - 0.5) * 300, x1 = ox + (rand() - 0.5) * 600, x2 = ox + (rand() - 0.5) * 600;
      paredes.push([x1, y, x2, y]);
    } else if (modo === 3) {
      // Vertical
      const x = ox + (rand() - 0.5) * 300, y1 = oy + (rand() - 0.5) * 600, y2 = oy + (rand() - 0.5) * 600;
      paredes.push([x, y1, x, y2]);
    } else {
      paredes.push([
        ox + (rand() - 0.5) * 1000,
        oy + (rand() - 0.5) * 1000,
        ox + (rand() - 0.5) * 1000,
        oy + (rand() - 0.5) * 1000,
      ]);
    }
  }
  const quantas = c % 4 === 0 ? 1000 : 30;
  testarSintetico(pistaSintetica({ pisos, paredes, zonas }), [ox, oy], quantas, `fuzz-${c}`);
}

assert(sinteticos >= 2000, `Esperava >= 2000 casos sintéticos, rodou ${sinteticos}`);
console.log(
  JSON.stringify({
    ok: true,
    pistasBancada: unicas.length,
    checkpointsReais,
    lugaresReais30,
    lugaresReais1000,
    casosSinteticos: sinteticos,
    totalChamadas,
    totalCoordenadasObjectIs: totalCoordenadas,
  })
);
