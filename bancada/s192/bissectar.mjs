// S192: minimizador de sequência (delta debugging) e isolamento de PR (tirando um de cada vez).
// Uso:
//   node bancada/s192/bissectar.mjs --arquivo bancada/s192/dados/p1-xxx.json [--saida bancada/s192/dados/min-xxx.json]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { BASE, CAND, baixarPrioridade, git, lancarChrome } from "./comum.mjs";
import { rodarSessao } from "./prova1-sessoes.mjs";

export function listarPRs() {
  const linhas = git("log", "--first-parent", "--format=%H|%P|%s", `${BASE}..${CAND}`)
    .toString("utf8")
    .trim()
    .split("\n")
    .filter(Boolean);
  return linhas.map((l) => {
    const [merge, pais, assunto] = l.split("|");
    const [p1, p2] = pais.split(" ");
    return { merge, p1, p2, nome: assunto.replace(/^P181:\s*/, "") };
  });
}

// Monta os arquivos de CAND sem um PR específico (revertendo merge^1..merge via git merge-tree --write-tree ou patch).
// Se não der revert limpo, devolve null (neste caso o chamador usa bisseção na cadeia de merges).
export function arvoreSemPR(pr) {
  try {
    // 3-way merge: base = pr.merge, branch1 = CAND, branch2 = pr.p1 -> aplica inverso do PR sobre CAND!
    const tree = git("merge-tree", "--write-tree", `--merge-base=${pr.merge}`, CAND, pr.p1).toString("utf8").trim().split("\n")[0].trim();
    if (/^[0-9a-f]{40}$/.test(tree)) return tree;
  } catch { /* conflito de 3-way merge */ }
  return null;
}

export async function minimizarPlano(planoOriginal, passoFalha, { browser, refV = BASE, refC = CAND } = {}) {
  let acoes = planoOriginal.acoes.slice(0, passoFalha);
  const testaFalha = async (candAcoes) => {
    const res = await rodarSessao({
      idSessao: "min",
      plano: { ...planoOriginal, acoes: candAcoes, totalAcoes: candAcoes.length },
      refV,
      refC,
      intervaloEstado: Math.max(1, candAcoes.length),
      intervaloImagem: Math.max(1, candAcoes.length),
      pararNaPrimeira: true,
      browser,
    });
    return !res.passou ? res : null;
  };

  let ultimoRes = await testaFalha(acoes);
  if (!ultimoRes) return { acoes, erro: "não reproduziu no recorte inicial" };

  // Delta debugging (ddmin simplificado): tenta blocos grandes decrescendo até tamanho 1
  let n = 2;
  while (acoes.length > 1) {
    let reduziu = false;
    const tam = Math.ceil(acoes.length / n);
    for (let i = 0; i < acoes.length; i += tam) {
      const semBloco = [...acoes.slice(0, i), ...acoes.slice(i + tam)];
      if (!semBloco.length) continue;
      const r = await testaFalha(semBloco);
      if (r) {
        acoes = semBloco;
        ultimoRes = r;
        reduziu = true;
        console.log(`  [ddmin] reduziu para ${acoes.length} ações`);
        break;
      }
    }
    if (reduziu) {
      n = Math.max(2, n - 1);
    } else if (n < acoes.length) {
      n = Math.min(acoes.length, n * 2);
    } else {
      break;
    }
  }
  return { acoes, ultimoRes };
}

export async function acharPR(planoMin, { browser } = {}) {
  const prs = listarPRs();
  const resultados = [];

  // 1) Tenta tirar um PR de cada vez de CAND (como pedido no brief!)
  for (const pr of prs) {
    const treeSem = arvoreSemPR(pr);
    if (!treeSem) {
      resultados.push({ pr: pr.nome, merge: pr.merge.slice(0, 8), status: "conflito-ao-tirar" });
      continue;
    }
    const res = await rodarSessao({
      idSessao: `sem-${pr.nome}`,
      plano: planoMin,
      refV: BASE,
      refC: treeSem,
      intervaloEstado: Math.max(1, planoMin.acoes.length),
      intervaloImagem: Math.max(1, planoMin.acoes.length),
      pararNaPrimeira: true,
      browser,
    });
    resultados.push({ pr: pr.nome, merge: pr.merge.slice(0, 8), treeSem: treeSem.slice(0, 8), passouSemEle: res.passou });
    console.log(`  [tirar 1 PR] sem ${pr.nome}: ${res.passou ? "SUMIU A FALHA (CULPADO!)" : "ainda falha"}`);
  }

  // 2) Também faz bisseção na linha first-parent (sempre dá resposta mesmo se houver conflito ou interação entre PRs)
  const cadeia = [...prs].reverse(); // do mais antigo (pr/batalha-vetor) até CAND (pr/pas-casas)
  let lo = 0, hi = cadeia.length - 1, primeiroQueFalha = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const ref = cadeia[mid].merge;
    const res = await rodarSessao({
      idSessao: `bisect-${mid}`,
      plano: planoMin,
      refV: BASE,
      refC: ref,
      intervaloEstado: Math.max(1, planoMin.acoes.length),
      intervaloImagem: Math.max(1, planoMin.acoes.length),
      pararNaPrimeira: true,
      browser,
    });
    console.log(`  [bisseção] #${mid + 1}/${cadeia.length} ${cadeia[mid].nome} (${ref.slice(0, 8)}): ${res.passou ? "ok" : "FALHA"}`);
    if (!res.passou) {
      primeiroQueFalha = cadeia[mid];
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  return { tirandoUmDeCadaVez: resultados, bissecaoPrimeiroQueFalha: primeiroQueFalha };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();
if (isMain) {
  baixarPrioridade();
  const { values: o } = parseArgs({
    options: {
      arquivo: { type: "string" },
      saida: { type: "string", default: "" },
    },
  });
  if (!o.arquivo) throw new Error("Passe --arquivo <p1-xxx.json>");
  const dados = JSON.parse(readFileSync(o.arquivo, "utf8"));
  const passoFalha = dados.divergencias?.[0]?.passo || dados.acoesRodadas;
  const { b } = await lancarChrome({ rendererLimit: 2 });
  try {
    console.log(`[Bissectar] minimizando ${dados.idSessao} (falhou no passo ${passoFalha})...`);
    const min = await minimizarPlano(dados.plano, passoFalha, { browser: b });
    console.log(`[Bissectar] menor sequência: ${min.acoes.length} ações`);
    const planoMin = { ...dados.plano, acoes: min.acoes, totalAcoes: min.acoes.length };
    const prInfo = await acharPR(planoMin, { browser: b });
    const out = { idSessao: dados.idSessao, passoOriginal: passoFalha, menorSequencia: min.acoes, divergenciaMin: min.ultimoRes?.divergencias?.[0] || null, prInfo };
    if (o.saida) writeFileSync(o.saida, JSON.stringify(out, null, 2));
    console.log(JSON.stringify(out, null, 2));
  } finally {
    await b.close();
  }
}
