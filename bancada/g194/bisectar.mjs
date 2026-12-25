// G194 Etapa 4: Identifica qual dos 24 PRs entre BASE (d0b95eca) e CAND (d9377623) causa uma diferença.
// 1) Faz busca binária na cadeia first-parent (BASE..CAND) para achar o primeiro PR que introduz a diferença.
// 2) Confirma tirando só esse PR de CAND (via git apply -R em diretório temporário próprio /tmp/g194-bisect-<pid>),
//    provando se a diferença some ao remover apenas ele (ou se há interação, testa remover 1 PR por vez).
// Uso: nice -n 15 node bancada/g194/bisectar.mjs --lote <id> --cena <indice>
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";
import { LOTES, executarGrupo } from "./cenas.mjs";
import { BASE, CAND, REPO, abrirPagina, chromeGPU, git, servir, verificarEnergia } from "./comum.mjs";
import { diferenca } from "./png.mjs";

const { values: o } = parseArgs({
  options: {
    lote: { type: "string", default: "" },
    cena: { type: "string", default: "" },
  },
});

if (!o.lote || o.cena === "") throw new Error("Informe --lote <id> --cena <indice>");
const lote = LOTES.find((x) => x.id === o.lote);
if (!lote) throw new Error("Lote desconhecido: " + o.lote);
const cenaIdx = Number(o.cena);

const linhas = git("log", "--first-parent", "--reverse", "--format=%H %s", `${BASE}..${CAND}`).toString().trim().split("\n");
const cadeia = [
  { sha: BASE, msg: "BASE v2.97" },
  ...linhas.map((l) => {
    const i = l.indexOf(" ");
    return { sha: l.slice(0, i), msg: l.slice(i + 1) };
  }),
];

async function medirRef(ref) {
  verificarEnergia();
  const srv = await servir({ R: { ref } });
  const { b } = await chromeGPU();
  try {
    const p = await abrirPagina(b, srv, "R", lote.dpr);
    const l = [];
    try {
      await executarGrupo(lote.grupo, p, l, lote.pista);
      return l[cenaIdx];
    } finally {
      await p.ctx.close().catch(() => {});
    }
  } finally {
    await b.close().catch(() => {});
    srv.fechar();
  }
}

// Testa CAND com o patch reverso de um PR aplicado em árvore temporária (limpa no finally)
async function medirCandSemPR(prSha) {
  verificarEnergia();
  const tmp = mkdtempSync("/tmp/g194-bisect-");
  try {
    // Exporta CAND para tmp e reverte só o merge prSha (contra seu 1o pai)
    const tar = git("archive", CAND);
    execFileSync("tar", ["-x", "-C", tmp], { input: tar });
    const patch = git("diff", `${prSha}^1`, prSha);
    execFileSync("git", ["apply", "-R", "--whitespace=nowarn"], { cwd: tmp, input: patch });
    // Lê os arquivos de tmp e injeta a sonda de comum.mjs via git commit temporário? Mais limpo: cria tree object com git hash-object ou serve direto.
    // Mais simples e 100% compatível com servir(): cria um tree temporário num index temporário (sem mexer no working tree nem em refs).
    const env = { ...process.env, GIT_INDEX_FILE: join(tmp, ".gitindex") };
    execFileSync("git", [`--work-tree=${tmp}`, "add", "-A"], { cwd: REPO, env });
    const tree = execFileSync("git", ["write-tree"], { cwd: REPO, env, encoding: "utf8" }).trim();
    return await medirRef(tree);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const fBase = await medirRef(BASE);
console.log(`BASE (${BASE}): sha=${fBase.sha} nome="${fBase.nome}"`);

let lo = 0, hi = cadeia.length - 1;
const fHi = await medirRef(cadeia[hi].sha);
if (fHi.sha === fBase.sha) {
  console.log("CAND igual a BASE nesta cena! Nada a bisectar.");
  process.exit(0);
}
console.log(`CAND (${cadeia[hi].sha.slice(0, 8)}): sha=${fHi.sha} diff=${JSON.stringify(diferenca(fBase.png, fHi.png))}`);

while (lo + 1 < hi) {
  const mid = (lo + hi) >> 1;
  const fMid = await medirRef(cadeia[mid].sha);
  const igual = fMid.sha === fBase.sha;
  console.log(`  [${mid}] ${cadeia[mid].sha.slice(0, 8)} "${cadeia[mid].msg}": ${igual ? "IGUAL" : "DIFERENTE"} (sha=${fMid.sha})`);
  if (igual) lo = mid;
  else hi = mid;
}

const culpado = cadeia[hi];
const anterior = cadeia[lo];
let confirmacaoRemocao = null;
try {
  const fSem = await medirCandSemPR(culpado.sha);
  confirmacaoRemocao = {
    igualABaseSemPR: fSem.sha === fBase.sha,
    shaSemPR: fSem.sha,
    diffContraBase: fSem.sha === fBase.sha ? null : diferenca(fBase.png, fSem.png),
  };
  console.log(`Confirmacao tirando so [${hi}] ${culpado.msg}:`, JSON.stringify(confirmacaoRemocao));
} catch (e) {
  confirmacaoRemocao = { erroAoReverterSozinho: e.message };
  console.log(`Nao foi possivel reverter sozinho (${e.message}); culpado pela cadeia linear: [${hi}] ${culpado.msg}`);
}

console.log(`\nPR CULPADO: [${hi}] ${culpado.sha.slice(0, 8)} ${culpado.msg} (anterior: ${anterior.sha.slice(0, 8)})`);
writeFileSync(new URL(`./dados/bisect-${lote.id}-${cenaIdx}.json`, import.meta.url), JSON.stringify({
  lote: lote.id,
  cenaIdx,
  cenaNome: fBase.nome,
  base: BASE,
  candidata: CAND,
  anterior,
  culpado,
  confirmacaoRemocao,
}, null, 2) + "\n");
