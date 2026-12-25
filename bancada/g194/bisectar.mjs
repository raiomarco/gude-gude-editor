// G194 Etapa 4: Identifica qual dos 24 PRs entre BASE (d0b95eca) e CAND (d9377623) causa uma diferença.
// Uso: nice -n 15 node bancada/g194/bisectar.mjs --lote <id> --cena <indice> [--tomadas 1]
// Testa a cadeia first-parent dos 24 merges (busca binária + confirmação tirando só o PR culpado via git merge-tree/patch).
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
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

// Lista commits em ordem cronológica (BASE + os 24 commits first-parent até CAND)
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
console.log(`\nPRIMEIRO COMMIT COM DIFERENCA: [${hi}] ${culpado.sha.slice(0, 8)} ${culpado.msg} (anterior: ${anterior.sha.slice(0, 8)})`);
writeFileSync(new URL(`./dados/bisect-${lote.id}-${cenaIdx}.json`, import.meta.url), JSON.stringify({
  lote: lote.id,
  cenaIdx,
  cenaNome: fBase.nome,
  base: BASE,
  candidata: CAND,
  anterior,
  culpado,
}, null, 2) + "\n");
