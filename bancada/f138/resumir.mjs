import { readFileSync } from "node:fs";

const [tipo, arq] = process.argv.slice(2);
const linhas = readFileSync(arq, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));

if (tipo === "imagem") {
  for (const l of linhas) {
    if (l.tipo === "imagem-resumo") {
      console.log(`${l.perfil}\tdpr=${l.dpr}\tcasos=${l.casos}\ttakes=${l.takes}\thashes=${l.hashesComparados}\tdivBase=${l.divergenciasBase}\tfalhas=${l.falhas}`);
    } else if (l.tipo === "imagem-falha") {
      console.log(`FALHA\t${l.perfil}\tdpr=${l.dpr}\t${l.chave}\texclusivosB=${l.exclusivosB.join(",")}`);
    } else if (l.tipo === "imagem-fim") {
      console.log(`TOTAL\thashes=${l.totalHashes}\tfalhas=${l.falhas}`);
    }
  }
} else if (tipo === "ganho") {
  const porCaso = new Map();
  for (const l of linhas) {
    if (l.tipo === "ganho-trio") {
      (porCaso.get(l.chave) ?? porCaso.set(l.chave, []).get(l.chave)).push(l);
    }
  }
  const med = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  console.log("| caso | M med (ms) | B med (ms) | ganho (%) | ruído (%) | fav | load1 |");
  console.log("| --- | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const [chave, lista] of porCaso) {
    const M = med(lista.map((x) => x.M));
    const B = med(lista.map((x) => x.B));
    const ganho = med(lista.map((x) => x.ganho));
    const ruido = med(lista.map((x) => x.ruido));
    const fav = lista.filter((x) => x.B < x.M).length;
    const lmin = Math.min(...lista.map((x) => x.load1)).toFixed(1);
    const lmax = Math.max(...lista.map((x) => x.load1)).toFixed(1);
    console.log(`| ${chave} | ${M.toFixed(3)} | ${B.toFixed(3)} | ${ganho.toFixed(1)}% | ${ruido.toFixed(1)}% | ${fav}/${lista.length} | ${lmin}–${lmax} |`);
  }
}
