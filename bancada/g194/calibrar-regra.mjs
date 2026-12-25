// G194: Calibração empírica do menor defeito que a regra do item 2 (regra.mjs) enxerga com poder >= 80%.
// Avalia regimes de ruído de referência (incluindo 5..21 pixels como reportado na RTX) e confirma falso positivo <= alpha.
// Uso: node bancada/g194/calibrar-regra.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { REGRA_CONFIG, avaliarMatrizes } from "./regra.mjs";

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Simula 10 tomadas V e 10 tomadas C sob um modelo de ruído da base + defeito determinístico (deltaPx, deltaCor)
// Regimes:
// 1) "discreto_2estados": base alterna 50/50 entre 2 estados que diferem em 13 px (maior canal 20)
// 2) "continuo_5a21": cada tomada da base varia de forma independente em 5..21 px (média 13 px, maior canal 1..20)
// 3) "continuo_1a5": ruído pequeno contínuo (1..5 px, maior canal 1..4)
function simularPoder(regime, deltaPx, deltaCor, ensaios = 200, perm = 1000) {
  const nV = 10, nC = 10, N = 20;
  const rand = mulberry32(20261225 + regime.length * 997 + deltaPx * 31 + deltaCor * 7);
  const cfg = { ...REGRA_CONFIG, permutacoes: perm };
  let dif = 0, semConc = 0;

  for (let e = 0; e < ensaios; e++) {
    const matDif = Array.from({ length: N }, () => new Float64Array(N));
    const matN = Array.from({ length: N }, () => new Float64Array(N));
    const matMaior = Array.from({ length: N }, () => new Float64Array(N));

    if (regime === "discreto_2estados") {
      const estados = Array.from({ length: N }, () => (rand() < 0.5 ? 0 : 1));
      for (let i = 0; i < N; i++) {
        const gI = i >= nV;
        for (let j = i + 1; j < N; j++) {
          const gJ = j >= nV;
          const cruzado = gI !== gJ;
          const baseN = estados[i] === estados[j] ? 0 : 13;
          const baseM = estados[i] === estados[j] ? 0 : 20;
          const n = baseN + (cruzado ? deltaPx : 0);
          const m = Math.max(baseM, cruzado ? deltaCor : 0);
          matDif[i][j] = matDif[j][i] = n > 0 ? 1 : 0;
          matN[i][j] = matN[j][i] = n;
          matMaior[i][j] = matMaior[j][i] = m;
        }
      }
    } else if (regime === "continuo_5a21") {
      // Cada tomada tem um subconjunto aleatório independente de pixels ruidosos (tamanho uniforme em [3, 11]),
      // logo dois pares diferem na diferença simétrica (~5..21 pixels).
      const conjuntos = Array.from({ length: N }, () => {
        const k = 3 + Math.floor(rand() * 9); // 3..11 pixels próprios -> par difere em ~6..21 px
        const s = new Set();
        while (s.size < k) s.add(Math.floor(rand() * 120));
        return s;
      });
      const cores = Array.from({ length: N }, () => 1 + Math.floor(rand() * 20));
      for (let i = 0; i < N; i++) {
        const gI = i >= nV;
        for (let j = i + 1; j < N; j++) {
          const gJ = j >= nV;
          const cruzado = gI !== gJ;
          let sym = 0;
          for (const x of conjuntos[i]) if (!conjuntos[j].has(x)) sym++;
          for (const x of conjuntos[j]) if (!conjuntos[i].has(x)) sym++;
          const baseM = sym > 0 ? Math.max(cores[i], cores[j]) : 0;
          const n = sym + (cruzado ? deltaPx : 0);
          const m = Math.max(baseM, cruzado ? deltaCor : 0);
          matDif[i][j] = matDif[j][i] = n > 0 ? 1 : 0;
          matN[i][j] = matN[j][i] = n;
          matMaior[i][j] = matMaior[j][i] = m;
        }
      }
    } else if (regime === "continuo_1a5") {
      const conjuntos = Array.from({ length: N }, () => {
        const k = 1 + Math.floor(rand() * 3); // 1..3 px -> par difere em ~1..5 px
        const s = new Set();
        while (s.size < k) s.add(Math.floor(rand() * 40));
        return s;
      });
      for (let i = 0; i < N; i++) {
        const gI = i >= nV;
        for (let j = i + 1; j < N; j++) {
          const gJ = j >= nV;
          const cruzado = gI !== gJ;
          let sym = 0;
          for (const x of conjuntos[i]) if (!conjuntos[j].has(x)) sym++;
          for (const x of conjuntos[j]) if (!conjuntos[i].has(x)) sym++;
          const baseM = sym > 0 ? 2 : 0;
          const n = sym + (cruzado ? deltaPx : 0);
          const m = Math.max(baseM, cruzado ? deltaCor : 0);
          matDif[i][j] = matDif[j][i] = n > 0 ? 1 : 0;
          matN[i][j] = matN[j][i] = n;
          matMaior[i][j] = matMaior[j][i] = m;
        }
      }
    } else if (regime === "clusters_5a21") {
      // Pior caso estruturado: 4 clusters de ruído GPU que diferem entre si por 5..21 px (matriz de distâncias realista).
      const distCluster = [
        [0, 5, 13, 21],
        [5, 0, 10, 18],
        [13, 10, 0, 12],
        [21, 18, 12, 0],
      ];
      const cl = Array.from({ length: N }, () => Math.floor(rand() * 4));
      for (let i = 0; i < N; i++) {
        const gI = i >= nV;
        for (let j = i + 1; j < N; j++) {
          const gJ = j >= nV;
          const cruzado = gI !== gJ;
          const baseN = distCluster[cl[i]][cl[j]];
          const baseM = baseN > 0 ? 15 : 0;
          const n = baseN + (cruzado ? deltaPx : 0);
          const m = Math.max(baseM, cruzado ? deltaCor : 0);
          matDif[i][j] = matDif[j][i] = n > 0 ? 1 : 0;
          matN[i][j] = matN[j][i] = n;
          matMaior[i][j] = matMaior[j][i] = m;
        }
      }
    } else if (regime === "clusters_5a21_sem_taxa") {
      // Pior caso absoluto: todas as tomadas já são distintas (taxa_VV = 1.0) e com alta variância de distância 5..21 px
      // (defeito só pode ser visto pelo aumento de n, não pela taxa de hashes iguais).
      const distCluster = [
        [0, 5, 13, 21],
        [5, 0, 10, 18],
        [13, 10, 0, 12],
        [21, 18, 12, 0],
      ];
      const cl = Array.from({ length: N }, () => Math.floor(rand() * 4));
      for (let i = 0; i < N; i++) {
        const gI = i >= nV;
        for (let j = i + 1; j < N; j++) {
          const gJ = j >= nV;
          const cruzado = gI !== gJ;
          const baseN = (cl[i] === cl[j] ? 5 : distCluster[cl[i]][cl[j]]);
          const baseM = 15;
          const n = baseN + (cruzado ? deltaPx : 0);
          const m = Math.max(baseM, cruzado ? deltaCor : 0);
          matDif[i][j] = matDif[j][i] = 1;
          matN[i][j] = matN[j][i] = n;
          matMaior[i][j] = matMaior[j][i] = m;
        }
      }
    }

    const r = avaliarMatrizes(matDif, matN, matMaior, nV, nC, cfg);
    if (r.veredito === "DIFERENTE") dif++;
    else if (r.veredito === "SEM_CONCLUSAO") semConc++;
  }
  return {
    deltaPx,
    deltaCor,
    taxaRejeicao: Number((dif / ensaios).toFixed(3)),
    taxaSemConclusao: Number((semConc / ensaios).toFixed(3)),
  };
}

const regimes = ["discreto_2estados", "continuo_1a5", "continuo_5a21", "clusters_5a21", "clusters_5a21_sem_taxa"];
const deltas = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20];
const resultados = {};

for (const reg of regimes) {
  const curva = [];
  let menor80 = null;
  for (const d of deltas) {
    const r = simularPoder(reg, d, d > 0 ? 1 : 0, 200, 1000);
    curva.push(r);
    if (d > 0 && menor80 === null && r.taxaRejeicao >= 0.8) menor80 = d;
    if (d > 0 && r.taxaRejeicao >= 0.99 && d >= 3) break;
  }
  // Também testa defeito de 1 pixel com delta de cor grande (+255, tipo pixel plantado #f0f)
  const pixelForte = simularPoder(reg, 1, 255, 200, 1000);
  resultados[reg] = { menorDeltaPxPoder80: menor80, falsoPositivoDelta0: curva[0].taxaRejeicao, controle1PxForte: pixelForte, curva };
  console.log(`[calibracao] ${reg}: fp=${curva[0].taxaRejeicao}, menorPx80=${menor80}, 1px(+255)=${pixelForte.taxaRejeicao}`);
}

const dir = new URL("./dados/", import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL("./calibracao-regra.json", dir), JSON.stringify({ regra: REGRA_CONFIG, regimes: resultados }, null, 2) + "\n");
