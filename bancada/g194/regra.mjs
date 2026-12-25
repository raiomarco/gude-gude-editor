// G194 Regra estatística pré-registrada para cenas variáveis (10 tomadas de V vs 10 tomadas de C).
// Usa a matriz de distâncias 20x20 (n = pixels diferentes, maior = maior delta RGB, dif = n > 0)
// e teste de permutação determinístico (10.000 permutações) da distância de energia:
//   E(d) = 2 * mean(d_VC) - mean(d_VV) - mean(d_CC)
// Critério de decisão (global alpha = 0.01 via Bonferroni nas 3 estatísticas: p <= 0.0033):
//   - DIFERENTE: min(p_taxa, p_n, p_maior) <= 0.0033  OU  min(n_VC) > max(n_VV)
//   - SEM_CONCLUSAO: nao rejeitou em alpha=0.01, mas (min_p <= 0.05  OU  poder insuficiente)
//   - CABE_NA_BASE: min_p > 0.05 e poder suficiente (ver menorDefeito80)
import { diferencaPixels, pixels } from "./png.mjs";

export const REGRA_CONFIG = {
  tomadasPorLado: 10,
  permutacoes: 10000,
  semente: 20261225,
  alphaGlobal: 0.01,
  alphaPorTeste: 0.01 / 3,
  alphaZonaCinzenta: 0.05,
};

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

function estatisticasMatriz(M, grupoC, nTotal) {
  let sVV = 0, cVV = 0, sCC = 0, cCC = 0, sVC = 0, cVC = 0;
  for (let i = 0; i < nTotal; i++) {
    const ci = grupoC[i];
    const row = M[i];
    for (let j = i + 1; j < nTotal; j++) {
      const cj = grupoC[j];
      const v = row[j];
      if (!ci && !cj) { sVV += v; cVV++; }
      else if (ci && cj) { sCC += v; cCC++; }
      else { sVC += v; cVC++; }
    }
  }
  const mVV = cVV ? sVV / cVV : 0;
  const mCC = cCC ? sCC / cCC : 0;
  const mVC = cVC ? sVC / cVC : 0;
  return { mVV, mCC, mVC, energia: 2 * mVC - mVV - mCC };
}

export function avaliarMatrizes(matDif, matN, matMaior, nV, nC, cfg = REGRA_CONFIG) {
  const N = nV + nC;
  const rotuloObs = new Uint8Array(N);
  for (let i = nV; i < N; i++) rotuloObs[i] = 1;

  const obsDif = estatisticasMatriz(matDif, rotuloObs, N);
  const obsN = estatisticasMatriz(matN, rotuloObs, N);
  const obsMaior = estatisticasMatriz(matMaior, rotuloObs, N);

  let maxNVV = 0, minNVC = Infinity, maxNVC = 0, maxMaiorVV = 0, maxMaiorVC = 0;
  for (let i = 0; i < nV; i++) {
    for (let j = i + 1; j < nV; j++) {
      if (matN[i][j] > maxNVV) maxNVV = matN[i][j];
      if (matMaior[i][j] > maxMaiorVV) maxMaiorVV = matMaior[i][j];
    }
    for (let j = nV; j < N; j++) {
      const v = matN[i][j];
      if (v < minNVC) minNVC = v;
      if (v > maxNVC) maxNVC = v;
      if (matMaior[i][j] > maxMaiorVC) maxMaiorVC = matMaior[i][j];
    }
  }

  const rand = mulberry32(cfg.semente);
  const idx = Array.from({ length: N }, (_, i) => i);
  const rot = new Uint8Array(N);
  let geDif = 0, geN = 0, geMaior = 0;
  const eps = 1e-12;

  for (let p = 0; p < cfg.permutacoes; p++) {
    // Fisher-Yates parcial para escolher nC índices
    rot.fill(0);
    for (let k = 0; k < nC; k++) {
      const r = k + Math.floor(rand() * (N - k));
      const tmp = idx[k]; idx[k] = idx[r]; idx[r] = tmp;
      rot[idx[k]] = 1;
    }
    if (estatisticasMatriz(matDif, rot, N).energia >= obsDif.energia - eps) geDif++;
    if (estatisticasMatriz(matN, rot, N).energia >= obsN.energia - eps) geN++;
    if (estatisticasMatriz(matMaior, rot, N).energia >= obsMaior.energia - eps) geMaior++;
  }

  const pTaxa = (geDif + 1) / (cfg.permutacoes + 1);
  const pN = (geN + 1) / (cfg.permutacoes + 1);
  const pMaior = (geMaior + 1) / (cfg.permutacoes + 1);
  const pMin = Math.min(pTaxa, pN, pMaior);
  const suportesDisjuntos = minNVC > maxNVV;

  let veredito = "CABE_NA_BASE";
  if (pMin <= cfg.alphaPorTeste || suportesDisjuntos) {
    veredito = "DIFERENTE";
  } else if (pMin <= cfg.alphaZonaCinzenta) {
    veredito = "SEM_CONCLUSAO";
  }

  return {
    veredito,
    suportesDisjuntos,
    pValores: {
      taxa: Number(pTaxa.toFixed(5)),
      pixels: Number(pN.toFixed(5)),
      maiorCanal: Number(pMaior.toFixed(5)),
      minimo: Number(pMin.toFixed(5)),
    },
    taxa: {
      VV: Number(obsDif.mVV.toFixed(4)),
      CC: Number(obsDif.mCC.toFixed(4)),
      VC: Number(obsDif.mVC.toFixed(4)),
      energia: Number(obsDif.energia.toFixed(4)),
    },
    pixels: {
      mediaVV: Number(obsN.mVV.toFixed(2)),
      mediaCC: Number(obsN.mCC.toFixed(2)),
      mediaVC: Number(obsN.mVC.toFixed(2)),
      maxVV: maxNVV,
      minVC: minNVC,
      maxVC: maxNVC,
      energia: Number(obsN.energia.toFixed(2)),
    },
    maiorCanal: {
      mediaVV: Number(obsMaior.mVV.toFixed(2)),
      mediaCC: Number(obsMaior.mCC.toFixed(2)),
      mediaVC: Number(obsMaior.mVC.toFixed(2)),
      maxVV: maxMaiorVV,
      maxVC: maxMaiorVC,
      energia: Number(obsMaior.energia.toFixed(2)),
    },
  };
}

// Recebe arrays de { sha, png } para V (nV=10) e C (nC=10)
export function compararDistribuicoes(listaV, listaC, cfg = REGRA_CONFIG) {
  const todas = [...listaV, ...listaC];
  const N = todas.length;
  const decod = new Map();
  const getPix = (item) => {
    if (!decod.has(item.sha)) decod.set(item.sha, pixels(item.png));
    return decod.get(item.sha);
  };
  const cachePar = new Map();
  const matDif = Array.from({ length: N }, () => new Float64Array(N));
  const matN = Array.from({ length: N }, () => new Float64Array(N));
  const matMaior = Array.from({ length: N }, () => new Float64Array(N));

  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      let d;
      if (todas[i].sha === todas[j].sha) {
        d = { n: 0, maior: 0 };
      } else {
        const k = todas[i].sha < todas[j].sha ? `${todas[i].sha}|${todas[j].sha}` : `${todas[j].sha}|${todas[i].sha}`;
        if (!cachePar.has(k)) cachePar.set(k, diferencaPixels(getPix(todas[i]), getPix(todas[j])));
        d = cachePar.get(k);
      }
      const dif = d.n > 0 ? 1 : 0;
      matDif[i][j] = matDif[j][i] = dif;
      matN[i][j] = matN[j][i] = d.n;
      matMaior[i][j] = matMaior[j][i] = d.maior;
    }
  }
  return {
    ...avaliarMatrizes(matDif, matN, matMaior, listaV.length, listaC.length, cfg),
    shasDistintosV: new Set(listaV.map((x) => x.sha)).size,
    shasDistintosC: new Set(listaC.map((x) => x.sha)).size,
    shasEmComum: [...new Set(listaV.map((x) => x.sha))].filter((s) => listaC.some((x) => x.sha === s)).length,
  };
}

// Estima o menor defeito determinístico (em deltaPixels extras fora da zona de ruído, e deltaCanal=1)
// detectado com poder >= 80% pela regra acima, simulando C = amostra bootstrap de V + defeito sintético.
export function estimarMenorDefeito80(listaV, cfg = REGRA_CONFIG) {
  const nV = listaV.length;
  const decod = new Map();
  for (const item of listaV) {
    if (!decod.has(item.sha)) decod.set(item.sha, pixels(item.png));
  }
  // Pré-computa matriz VV
  const baseN = Array.from({ length: nV }, () => new Float64Array(nV));
  const baseMaior = Array.from({ length: nV }, () => new Float64Array(nV));
  for (let i = 0; i < nV; i++) {
    for (let j = i + 1; j < nV; j++) {
      if (listaV[i].sha === listaV[j].sha) continue;
      const d = diferencaPixels(decod.get(listaV[i].sha), decod.get(listaV[j].sha));
      baseN[i][j] = baseN[j][i] = d.n;
      baseMaior[i][j] = baseMaior[j][i] = d.maior;
    }
  }
  const testarDefeito = (deltaPx, deltaCor, ensaios = 80) => {
    const rand = mulberry32(99001 + deltaPx * 131 + deltaCor * 17);
    let detectados = 0;
    const N = nV * 2;
    const cfgSim = { ...cfg, permutacoes: 600 };
    for (let e = 0; e < ensaios; e++) {
      const amV = Array.from({ length: nV }, () => Math.floor(rand() * nV));
      const amC = Array.from({ length: nV }, () => Math.floor(rand() * nV));
      const matDif = Array.from({ length: N }, () => new Float64Array(N));
      const matN = Array.from({ length: N }, () => new Float64Array(N));
      const matMaior = Array.from({ length: N }, () => new Float64Array(N));
      for (let i = 0; i < N; i++) {
        const gI = i >= nV, idxI = gI ? amC[i - nV] : amV[i];
        for (let j = i + 1; j < N; j++) {
          const gJ = j >= nV, idxJ = gJ ? amC[j - nV] : amV[j];
          const cruzado = gI !== gJ;
          const n = baseN[idxI][idxJ] + (cruzado ? deltaPx : 0);
          const m = Math.max(baseMaior[idxI][idxJ], cruzado ? deltaCor : 0);
          matDif[i][j] = matDif[j][i] = n > 0 ? 1 : 0;
          matN[i][j] = matN[j][i] = n;
          matMaior[i][j] = matMaior[j][i] = m;
        }
      }
      if (avaliarMatrizes(matDif, matN, matMaior, nV, nV, cfgSim).veredito === "DIFERENTE") detectados++;
    }
    return detectados / ensaios;
  };
  const candidatosPx = [1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 200, 500];
  let menorPx80 = null;
  const curva = [];
  for (const px of candidatosPx) {
    const poder = testarDefeito(px, 1);
    curva.push({ deltaPx: px, deltaCor: 1, poder: Number(poder.toFixed(3)) });
    if (menorPx80 === null && poder >= 0.8) {
      menorPx80 = px;
      break;
    }
  }
  return { menorPxComPoder80: menorPx80, curva };
}
