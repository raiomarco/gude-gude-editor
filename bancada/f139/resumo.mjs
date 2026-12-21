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
  for (const perfil of ["software", "rtx", "nativo"]) {
    const sub = linhas.filter((l) => l.tipo === "imagem" && l.perfil === perfil);
    if (!sub.length) continue;
    assert.equal(sub.length, 60, `Esperava 60 tomadas para ${perfil}, veio ${sub.length}`);
    for (const pista of ["tudo-caro", "cima4", "canhoes-198"]) {
      for (const modoVisual of ["simples", "3d"]) {
        const A = sub.filter((l) => l.pista === pista && l.modo === modoVisual && l.lado === "A");
        const B = sub.filter((l) => l.pista === pista && l.modo === modoVisual && l.lado === "B");
        assert.equal(A.length, 5);
        assert.equal(B.length, 5);
        const hParA = new Set(A.map((x) => x.hashParado));
        const hLarA = new Set(A.map((x) => x.hashLargada));
        const hParB = new Set(B.map((x) => x.hashParado));
        const hLarB = new Set(B.map((x) => x.hashLargada));
        for (const h of hParB) assert(hParA.has(h), `Hash parado exclusivo em B: ${perfil} ${pista} ${modoVisual}`);
        for (const h of hLarB) assert(hLarA.has(h), `Hash largada exclusivo em B: ${perfil} ${pista} ${modoVisual}`);
        console.log(
          [
            perfil,
            pista,
            modoVisual,
            `5/5 tomadas`,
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
} else {
  const trios = linhas.filter((l) => l.tipo === "trio-ganho");
  const tomadas = linhas.filter((l) => l.tipo === "tomada-ganho");
  const loadsTodos = tomadas.map((t) => t.load1);
  console.log(
    `Total de trios: ${trios.length} | Tomadas: ${tomadas.length} | load1 min=${Math.min(...loadsTodos).toFixed(2)} med=${mediana(loadsTodos).toFixed(2)} max=${Math.max(...loadsTodos).toFixed(2)}`
  );
  console.log(["motor", "pista", "acao", "med_M_ms", "med_B_ms", "med_ganho_%", "med_ruido_%", "favoraveis", "load1_faixa"].join("\t"));
  const acoesVista = ["trocar", "recomecar", "trocar_lugares", "recomecar_lugares"];
  for (const motor of ["sem-worker", "com-worker"]) {
    for (const pista of ["tudo-caro", "cima4", "canhoes-198"]) {
      for (const acao of acoesVista) {
        const sub = trios.filter((t) => t.motor === motor && t.pista === pista && t.acao === acao).sort((a, b) => a.trio - b.trio);
        if (!sub.length) continue;
        for (let i = 0; i < sub.length; i++) {
          const esp = (i + 1) % 2 === 1 ? ["A", "B", "A'"] : ["A'", "B", "A"];
          assert.deepEqual(sub[i].ordem, esp, `Ordem incorreta no trio ${i + 1}`);
        }
        const mMed = mediana(sub.map((x) => x.M));
        const bMed = mediana(sub.map((x) => x.B));
        const gMed = mediana(sub.map((x) => x.ganhoPct));
        const rMed = mediana(sub.map((x) => x.ruidoPct));
        const fav = sub.filter((x) => x.ganhoPct > 0).length;
        const lds = sub.flatMap((x) => x.loads);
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
