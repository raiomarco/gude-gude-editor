import {existsSync, readFileSync, readdirSync} from "node:fs";
const pasta = new URL("../logs/", import.meta.url);
const ler = nome => {
  const arq = new URL(nome, pasta);
  return existsSync(arq) ? readFileSync(arq, "utf8") : "";
};
const linhas = nome => ler(nome).split("\n").filter(Boolean);
const jsonl = nome => linhas(nome).map(linha => JSON.parse(linha));
const pistas = jsonl("pistas.jsonl");
const total = pistas.reduce((n, pista) => n + (pista.bandeiras?.length || 0), 0);
const checkpoints = readdirSync(pasta).filter(nome => /^checkpoints-.*\.jsonl$/.test(nome)).flatMap(jsonl);
const imagens = jsonl("pixels.jsonl").filter(l => l.tipo === "pixels");
const cortes = readdirSync(pasta).filter(nome => /^f85-.*\.jsonl$/.test(nome)).flatMap(nome =>
  jsonl(nome).filter(l => l.tipo === "tomada").map(l => ({nome, ...l})));
const saida = {checkpointEsperado: {pistas: pistas.filter(p => p.bandeiras?.length).length, bandeiras: total}};
for (const [base, candidata] of [["a","b"],["c","d"]]) {
  const nome = base + candidata;
  const cp = checkpoints.filter(l => l.candidata === candidata);
  const pixels = imagens.filter(l => l.candidata === candidata);
  const f85 = cortes.filter(l => l.nome.startsWith("f85-" + nome));
  const imagensPorDpr = (dpr) => {
    const quadros = pixels.filter(l => l.dpr === dpr).flatMap(l => l.b.dados.map((b, i) =>
      [l.a.dados[i], l.aa.dados[i], b]));
    return [quadros.filter(([a,aa,b]) => JSON.stringify(a) === JSON.stringify(aa) && JSON.stringify(a) === JSON.stringify(b)).length, quadros.length];
  };
  const cortesPorDpr = dpr => {
    const tomadas = f85.filter(l => l.caso.dpr === dpr);
    return [tomadas.reduce((n,l) => n + l.quadros - new Set([...l.candidata.rgba, ...l.candidata.estados]).size, 0),
      tomadas.reduce((n,l) => n + l.quadros, 0)];
  };
  saida[nome] = {fisica: linhas("fisica-" + candidata + ".log").filter(l => l.startsWith("IGUAL")).length,
    pistas: new Set(cp.filter(l => !l.fallback).map(l => l.id)).size, bandeiras: cp.filter(l => !l.fallback).length,
    fallback: cp.some(l => l.fallback), imagens: Object.fromEntries([1,2].map(dpr => [dpr, imagensPorDpr(dpr)])),
    seisCortes: Object.fromEntries([1,2].map(dpr => [dpr, cortesPorDpr(dpr)])),
    tempos: jsonl("tempos.jsonl").filter(l => l.tipo === "resumo" && l.comparacao === nome)};
}
console.log(JSON.stringify(saida, null, 2));
