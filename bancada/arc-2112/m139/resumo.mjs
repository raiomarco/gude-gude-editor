import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [modo, ...arquivos] = process.argv.slice(2);
assert(["imagem", "ganho"].includes(modo) && arquivos.length > 0, "Uso: node resumo.mjs <imagem|ganho> <arquivos.jsonl...>");

const linhas = arquivos.flatMap((f) =>
  readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))
);

function mediana(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

if (modo === "imagem") {
  let totalCenarios = 0, totalTomadas = 0;
  for (const perfil of ["software", "rtx", "nativo"]) {
    const subPerfil = linhas.filter((l) => l.tipo === "imagem" && l.perfil === perfil);
    if (!subPerfil.length) continue;
    const workers = [...new Set(subPerfil.map((l) => Boolean(l.worker)))].sort();
    const dprs = [...new Set(subPerfil.map((l) => l.dpr ?? 1))].sort((a, b) => a - b);
    for (const worker of workers) {
      for (const dpr of dprs) {
        for (const pista of ["tudo-caro", "cima4", "canhoes-198"]) {
          for (const modoVisual of ["simples", "3d"]) {
            const sub = subPerfil.filter(
              (l) => Boolean(l.worker) === worker && (l.dpr ?? 1) === dpr && l.pista === pista && l.modo === modoVisual
            );
            if (!sub.length) continue;
            const A = sub.filter((l) => l.lado === "A");
            const B = sub.filter((l) => l.lado === "B");
            assert.equal(A.length, B.length, `Quantidades A!=B em ${perfil} w${worker ? 1 : 0} dpr${dpr} ${pista} ${modoVisual}`);
            assert(A.length >= 1, `Sem tomadas em ${perfil} w${worker ? 1 : 0} dpr${dpr} ${pista} ${modoVisual}`);
            const hParA = new Set(A.map((x) => x.hashParado));
            const hLarA = new Set(A.map((x) => x.hashLargada));
            const hParB = new Set(B.map((x) => x.hashParado));
            const hLarB = new Set(B.map((x) => x.hashLargada));
            for (const h of hParB) assert(hParA.has(h), `Hash parado exclusivo em B: ${perfil} w${worker ? 1 : 0} dpr${dpr} ${pista} ${modoVisual}`);
            for (const h of hLarB) assert(hLarA.has(h), `Hash largada exclusivo em B: ${perfil} w${worker ? 1 : 0} dpr${dpr} ${pista} ${modoVisual}`);
            totalCenarios++;
            totalTomadas += sub.length;
            console.log(
              [
                perfil,
                worker ? "com-worker" : "sem-worker",
                `dpr=${dpr}`,
                pista,
                modoVisual,
                `${A.length}/${B.length} tomadas`,
                `variantesParado(A=${hParA.size},B=${hParB.size})`,
                `variantesLargada(A=${hLarA.size},B=${hLarB.size})`,
                `parado=${[...hParB][0].slice(0, 12)}`,
                `largada=${[...hLarB][0].slice(0, 12)}`,
                "OK",
              ].join("\t")
            );
          }
        }
      }
    }
  }
  console.log(`RESUMO_IMAGEM\tcenarios=${totalCenarios}\ttomadas=${totalTomadas}`);
} else {
  const trios = linhas.filter((l) => l.tipo === "trio-ganho");
  const tomadas = linhas.filter((l) => l.tipo === "tomada-ganho");
  const loadsTodos = tomadas.map((t) => t.load1);
  const horasTodas = tomadas.map((t) => t.hora).filter(Boolean).sort();
  const faixaHora = horasTodas.length ? `${horasTodas[0]}..${horasTodas[horasTodas.length - 1]}` : "-";
  console.log(
    `Total de rodadas: ${trios.length} | Tomadas: ${tomadas.length} | hora=${faixaHora} | load1 min=${Math.min(...loadsTodos).toFixed(2)} med=${mediana(loadsTodos).toFixed(2)} max=${Math.max(...loadsTodos).toFixed(2)}`
  );
  const tresVersoes = trios.some((t) => t.C !== undefined);
  console.log(
    (tresVersoes
      ? ["motor", "pista", "acao", "med_v297_ms", "med_curta_ms", "med_longa_ms", "ganho_curta_%", "ganho_longa_%", "curta_vs_longa_%", "med_ruido_%", "fav_curta", "fav_longa", "load1_faixa"]
      : ["motor", "pista", "acao", "med_M_ms", "med_B_ms", "med_ganho_%", "med_ruido_%", "favoraveis", "load1_faixa"]
    ).join("\t")
  );
  const acoesVista = ["trocar", "recomecar", "trocar_lugares", "recomecar_lugares"];
  for (const motor of ["sem-worker", "com-worker"]) {
    for (const pista of ["tudo-caro", "cima4", "canhoes-198"]) {
      for (const acao of acoesVista) {
        const sub = trios.filter((t) => t.motor === motor && t.pista === pista && t.acao === acao).sort((a, b) => a.trio - b.trio);
        if (!sub.length) continue;
        for (let i = 0; i < sub.length; i++) {
          const esp = tresVersoes
            ? ((i + 1) % 2 === 1 ? ["A", "B", "C", "A'"] : ["A'", "C", "B", "A"])
            : ((i + 1) % 2 === 1 ? ["A", "B", "A'"] : ["A'", "B", "A"]);
          assert.deepEqual(sub[i].ordem, esp, `Ordem incorreta no trio ${i + 1}`);
        }
        const mMed = mediana(sub.map((x) => x.M));
        const bMed = mediana(sub.map((x) => x.B));
        const gMed = mediana(sub.map((x) => x.ganhoPct));
        const rMed = mediana(sub.map((x) => x.ruidoPct));
        const fav = sub.filter((x) => x.ganhoPct > 0).length;
        const lds = sub.flatMap((x) => x.loads);
        if (tresVersoes) {
          const cMed = mediana(sub.map((x) => x.C));
          const glMed = mediana(sub.map((x) => x.ganhoLongaPct));
          const clMed = mediana(sub.map((x) => x.curtaVsLongaPct));
          const favL = sub.filter((x) => x.ganhoLongaPct > 0).length;
          console.log(
            [
              motor,
              pista,
              acao,
              mMed.toFixed(2),
              bMed.toFixed(2),
              cMed.toFixed(2),
              gMed.toFixed(2),
              glMed.toFixed(2),
              clMed.toFixed(2),
              rMed.toFixed(2),
              `${fav}/${sub.length}`,
              `${favL}/${sub.length}`,
              `${Math.min(...lds).toFixed(2)}..${Math.max(...lds).toFixed(2)}`,
            ].join("\t")
          );
        } else {
          console.log(
            [
              motor,
              pista,
              acao,
              mMed.toFixed(2),
              bMed.toFixed(2),
              gMed.toFixed(2),
              rMed.toFixed(2),
              `${fav}/${sub.length}`,
              `${Math.min(...lds).toFixed(2)}..${Math.max(...lds).toFixed(2)}`,
            ].join("\t")
          );
        }
      }
    }
  }
}
