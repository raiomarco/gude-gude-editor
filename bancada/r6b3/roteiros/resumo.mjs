import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const e = process.argv[2];
const arquivos = readdirSync(e);
const ler = nome => readFileSync(join(e, nome), "utf8").trim().split("\n");
const jsonl = nome => ler(nome).flatMap(linha => {
  try { return [JSON.parse(linha)]; }
  catch { return []; }
});
const mediana = valores => {
  const l = valores.toSorted((a, b) => a - b);
  const i = l.length >> 1;
  return l.length % 2 ? l[i] : (l[i - 1] + l[i]) / 2;
};

const imagem = {};
for (const arquivo of arquivos.filter(a => /^(r5|seis-cortes)-(rtx|software)-dpr[12]-[29]ms-w[01]\.log$/.test(a))) {
  for (const r of jsonl(arquivo).filter(r => r.tipo === "prova")) {
    const alvo = (imagem[r.nome] ??= {});
    const grupo = arquivo.split(/-(software|rtx)/)[0];
    const porGrupo = (alvo[grupo] ??= { quadros: 0, iguais: 0, perfis: [], divergencias: [] });
    const rgba = r.rgba ?? [], estados = r.estados ?? [];
    porGrupo.quadros += r.quadros;
    porGrupo.iguais += r.quadros - new Set([...rgba, ...estados]).size;
    if (!porGrupo.perfis.includes(arquivo)) porGrupo.perfis.push(arquivo);
    if (rgba.length || estados.length) porGrupo.divergencias.push({ arquivo, caso: r.caso, rgba, estados });
  }
}

const ganho = [];
for (const arquivo of arquivos.filter(a => /^ganho-.*\.log$/.test(a))) {
  const grupos = new Map();
  for (const q of jsonl(arquivo).filter(x => x.tipo === "tempo")) {
    const chave = [q.nome, q.gesto].join("/");
    if (!grupos.has(chave)) grupos.set(chave, []);
    const { A, A2, B } = q.resultados;
    const extrair = v => v.fps ?? mediana(v.slice(2).map(x => x.ms));
    const a = extrair(A), a2 = extrair(A2), b = extrair(B);
    const controle = Math.abs((a2 - a) / a);
    grupos.get(chave).push({ par: q.par, a, a2, b, controle, diferenca: (b - a) / a });
  }
  for (const [nome, pares] of grupos) ganho.push({
    arquivo, nome, base: mediana(pares.map(p => p.a)), candidata: mediana(pares.map(p => p.b)),
    aa: mediana(pares.map(p => p.controle)), diferenca: mediana(pares.map(p => p.diferenca)),
    acimaDoAA: pares.filter(p => Math.abs(p.diferenca) > p.controle).length, pares,
  });
}

const fisica = Object.fromEntries(arquivos.filter(a => /^fisica.*\.log$/.test(a)).map(a => {
  const linhas = ler(a);
  const pos = linhas.findIndex(x => x.includes("referencia-b340a53-v295"));
  return [a, {
    anteriores: (pos < 0 ? linhas : linhas.slice(0, pos)).filter(x => x.startsWith("IGUAL")).length,
    sondas: pos < 0 ? 0 : linhas.slice(pos).filter(x => x.startsWith("IGUAL")).length,
    diferentes: linhas.filter(x => x.startsWith("DIFERENTE")),
  }];
}));
const checkpoints = Object.fromEntries(arquivos.filter(a => /^checkpoint.*\.log$/.test(a))
  .map(a => [a, jsonl(a).filter(x => x.passos === 300).length]));
const merge = join(e, "merge-tree.txt");
const combinacoes = existsSync(merge) ? ler("merge-tree.txt").filter(x => x.startsWith("v295/")) : [];
console.log(JSON.stringify({ fisica, checkpoints, imagem, ganho, merge: { combinacoes: combinacoes.length,
  conflitos: combinacoes.filter(l => l.endsWith("saída=1")) } }, null, 2));
