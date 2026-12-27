#!/usr/bin/env node
// Confere todos os números e afirmações dos textos de PR em
// ~/liderancas/gude/corpos-pr/v300/{checkpoint,limite-par}.md
// contra os dados brutos de origin/aud/a203 (bancada/a203/dados) e os diffs reais dos PRs.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const DADOS_DIR = path.join(REPO, "bancada/x204/dados");
mkdirSync(DADOS_DIR, { recursive: true });

const git = (...a) => execFileSync("git", a, { cwd: REPO, encoding: "utf8", maxBuffer: 1 << 26 });
const lerA203 = (f) => git("show", `origin/aud/a203:bancada/a203/dados/${f}`);
const lerJsonl = (f) => lerA203(f).trim().split("\n").filter(Boolean).map(JSON.parse);

const med = (v) => {
  const t = [...v].sort((a, b) => a - b);
  return (t[Math.floor(t.length / 2)] + t[Math.floor((t.length - 1) / 2)]) / 2;
};
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const min = (v) => Math.min(...v);
const max = (v) => Math.max(...v);

const relatorio = {
  data_brt: new Date().toLocaleString("sv-SE", { timeZone: "America/Maceio" }),
  fontes: {
    a203_ref: git("rev-parse", "origin/aud/a203").trim(),
    pr_checkpoint: git("rev-parse", "origin/pr/checkpoint-onda").trim(),
    pr_limite: git("rev-parse", "origin/pr/limite-par").trim(),
    texto_checkpoint: "/home/raiomarco/liderancas/gude/corpos-pr/v300/checkpoint.md",
    texto_limite: "/home/raiomarco/liderancas/gude/corpos-pr/v300/limite-par.md",
  },
  node: {},
  chromium: {},
  lugares: {},
  fisica: {},
  referencias: {},
  pares: {},
  limite: {},
  diffs: {},
};

// 1. Node e Chromium (tempos, medianas, médias, blocos, extremos, pioras, lugares v2.97 -> v3.0)
for (const modo of ["node", "chromium"]) {
  const rows = lerJsonl(`${modo}.jsonl`);
  const porId = {};
  for (const r of rows) (porId[r.id] ??= []).push(r);
  const resumo = {
    total_linhas: rows.length,
    load1_min: min(rows.flatMap((r) => [r.load1, r.fim])),
    load1_max: max(rows.map((r) => r.max)),
    pistas: {},
  };
  for (const [id, lista] of Object.entries(porId)) {
    const pura = lista.filter((r) => r.lado === "pura").map((r) => r.ms);
    const cand = lista.filter((r) => r.lado === "checkpoint").map((r) => r.ms);
    const blocos = {};
    for (const r of lista) (blocos[r.bloco] ??= []).push(r);
    const ganhos = Object.values(blocos).filter(([a, b, c, d]) => a.ms + d.ms > b.ms + c.ms).length;
    const pioraAmostras = Object.values(blocos).filter(([a, b, c, d]) => a.ms + d.ms <= b.ms + c.ms).length;
    const mPura = med(pura), mCand = med(cand);
    resumo.pistas[id] = {
      n_amostras: [pura.length, cand.length],
      lugares_antes_v297: lista[0].antes ?? null,
      lugares_v300: [...new Set(lista.map((r) => r.lugares))],
      mediana_pura_ms: mPura,
      mediana_cand_ms: mCand,
      mediana_pura_round_ms: Math.round(mPura),
      mediana_cand_round_ms: Math.round(mCand),
      mediana_pura_s_2d: (mPura / 1000).toFixed(2),
      mediana_cand_s_2d: (mCand / 1000).toFixed(2),
      media_pura_ms: media(pura),
      media_cand_ms: media(cand),
      min_max_pura_ms: [min(pura), max(pura)],
      min_max_cand_ms: [min(cand), max(cand)],
      delta_pct_mediana: Number((100 * (mCand / mPura - 1)).toFixed(2)),
      blocos_ganho: `${ganhos}/${Object.keys(blocos).length}`,
      blocos_piora: pioraAmostras,
    };
  }
  relatorio[modo] = resumo;
}

// 2. Lugares
const lugares = lerJsonl("lugares.jsonl");
const pistasLug = new Set(lugares.map((r) => r.id));
const contagensUnicas = new Set(lugares.map((r) => JSON.stringify(r.contagens)));
const maxContagens = [0, 1, 2, 3].map((i) => max(lugares.map((r) => r.contagens[i])));
const minContagens = [0, 1, 2, 3].map((i) => min(lugares.map((r) => r.contagens[i])));
const totalLugares = lugares.flatMap((r) => r.contagens).reduce((a, b) => a + b, 0);
const comNegativo = lugares.filter((r) => r.pt.some((c) => c < 0)).length;
relatorio.lugares = {
  total_pontos: lugares.length,
  total_pistas_incluindo_sintetica: pistasLug.size,
  pistas: [...pistasLug].sort(),
  total_comparacoes_ponto_x_quantas: lugares.length * 4,
  total_lugares_comparados: totalLugares,
  pontos_com_coord_negativa: comNegativo,
  min_por_pedido: minContagens,
  max_por_pedido: maxContagens,
  pedido_quantas_no_script: git("show", "origin/aud/a203:bancada/a203/gude-lugares.mjs").match(/\[1,30,500,1000\]/)?.[0] ?? null,
};

// 3. Física e referências
const fisTxt = lerA203("fisica.txt");
const refTxt = lerA203("referencias.txt");
relatorio.fisica = {
  linhas_igual: (fisTxt.match(/^IGUAL/gm) || []).length,
  linhas_diferente: (fisTxt.match(/^DIFERENTE/gm) || []).length,
  controles_acusou: (fisTxt.match(/ACUSOU \(OK\)/g) || []).length,
  texto: fisTxt.trim().split("\n"),
};
relatorio.referencias = {
  linhas_igual: (refTxt.match(/^IGUAL/gm) || []).length,
  linhas_diferente: (refTxt.match(/^DIFERENTE/gm) || []).length,
};

// 4. Pares e limite
const pares = lerJsonl("pares.jsonl");
const paresPura = pares.filter((r) => r.lado === "pura");
const paresLimite = pares.filter((r) => r.lado === "limite");
const ordensUnicas = [...new Set(paresLimite.map((r) => r.ordem))];
const vagasUnicas = [...new Set(paresLimite.map((r) => r.vagas))];
const passaramPura = paresPura.filter((r) => r.n > 200);
const passaramLimite = paresLimite.filter((r) => r.n > 200);
const diferencasQuandoCabe = [];
for (let i = 0; i < paresLimite.length; i++) {
  const a = paresPura[i], b = paresLimite[i];
  if (a.n <= 200 && JSON.stringify(a.novos) !== JSON.stringify(b.novos)) {
    diferencasQuandoCabe.push({ ordem: a.ordem, vagas: a.vagas, a, b });
  }
}
const limiteRows = lerJsonl("limite.jsonl");
relatorio.pares = {
  total_linhas: pares.length,
  total_por_lado: paresLimite.length,
  ordens: ordensUnicas,
  vagas: vagasUnicas,
  passaram_200_na_pura: passaramPura.length,
  max_n_na_pura: max(paresPura.map((r) => r.n)),
  passaram_200_no_limite: passaramLimite.length,
  max_n_no_limite: max(paresLimite.map((r) => r.n)),
  ordens_com_so_B_P: ordensUnicas.filter((o) => /^[BPX]+$/.test(o) && /[BP]/.test(o)),
  ordens_com_so_A_R: ordensUnicas.filter((o) => /^[ARX]+$/.test(o) && /[AR]/.test(o)),
  ordens_mistas_ou_neutras: ordensUnicas.filter((o) => !(/^[BPX]+$/.test(o) && /[BP]/.test(o)) && !(/^[ARX]+$/.test(o) && /[AR]/.test(o))),
  diferencas_quando_cabia: diferencasQuandoCabe.length,
  casos_que_passaram_na_pura: passaramPura.map((r) => ({ ordem: r.ordem, vagas: r.vagas, n: r.n })),
};
relatorio.limite = {
  total_gestos: limiteRows.length,
  resumo: limiteRows.map((r) => ({
    lado: r.lado, valida: r.valida, n_inicial: r.n,
    antes_n: r.antes.n, depois_n: r.depois.n,
    erro_nomes: r.fluxo?.erro ?? null,
    letras: r.fluxo?.letras ?? null,
    desfez: r.fluxo?.desfez ?? r.desfez ?? null,
    reabriu: r.fluxo?.reabriu ?? r.fluxo?.recuperada?.reabriu ?? null,
  })),
};

// 5. Diffs reais dos PRs (linhas adicionadas/removidas/tocadas)
const diffCk = git("diff", "4c7ba5b6d39065fd809c0df58795f2675fa250b7..origin/pr/checkpoint-onda");
const diffLim = git("diff", "4c7ba5b6d39065fd809c0df58795f2675fa250b7..origin/pr/limite-par");
const contarDiff = (d) => {
  const linhas = d.split("\n");
  const add = linhas.filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  const del = linhas.filter((l) => l.startsWith("-") && !l.startsWith("---"));
  return {
    adicionadas: add.length,
    removidas: del.length,
    adicionadas_codigo_sem_comentario: add.filter((l) => !/^\+\s*\/\//.test(l)).length,
    removidas_codigo_sem_comentario: del.filter((l) => !/^-\s*\/\//.test(l)).length,
    linhas_add: add,
    linhas_del: del,
  };
};
relatorio.diffs = {
  checkpoint_onda: contarDiff(diffCk),
  limite_par: contarDiff(diffLim),
};

// 6. Verificar também imagem.jsonl, imagem-rtx.jsonl, controles.jsonl, erros.jsonl
relatorio.imagem = {
  sw_linhas: lerJsonl("imagem.jsonl").length,
  sw_quadros: lerJsonl("imagem.jsonl").reduce((s, r) => s + r.a.length, 0),
  rtx_linhas: lerJsonl("imagem-rtx.jsonl").length,
  rtx_quadros: lerJsonl("imagem-rtx.jsonl").reduce((s, r) => s + r.a.length, 0),
  controles_lugares: lerJsonl("controles.jsonl"),
  erros_limite: lerJsonl("erros.jsonl").length,
};

// 7. Conferir texto linha a linha (nomes das pistas oficiais na v3.0)
const blocosJs = git("show", "4c7ba5b6d39065fd809c0df58795f2675fa250b7:blocos.js");
const nomesPistas = {};
for (const id of ["cima1", "cima2", "cima3", "cima4"]) {
  const m = blocosJs.match(new RegExp(`${id}:\\s*\\{[^}]*nome:\\s*"([^"]+)"`));
  nomesPistas[id] = m ? m[1] : null;
}
relatorio.nomes_pistas_oficiais = nomesPistas;

writeFileSync(path.join(DADOS_DIR, "auditoria-textos.json"), JSON.stringify(relatorio, null, 2));
console.log(JSON.stringify(relatorio, null, 2));
