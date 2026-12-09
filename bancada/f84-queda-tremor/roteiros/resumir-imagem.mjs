import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [pasta, referencias] = process.argv.slice(2);
const emitir = linha => console.log(JSON.stringify(linha));
const soma = (linhas, valor) => linhas.reduce((s, linha) => s + valor(linha), 0);
const chave = ({ nome, w, h }) => `${nome}:${w}x${h}`;

function ler(diretorio, nome) {
  const base = join(diretorio, nome);
  const arquivo = existsSync(base) ? base : base + ".gz";
  if (!existsSync(arquivo)) return [];
  const bytes = readFileSync(arquivo);
  const texto = (arquivo.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString();
  return texto.trim().split("\n").filter(Boolean).map((linha, i) => {
    try { return JSON.parse(linha); }
    catch { return { tipo: "erro", erro: "Registro incompleto", linha: i + 1 }; }
  });
}

for (const raster of ["b", "rtx"]) {
  const originais = new Map(ler(referencias, `ref-${raster}.jsonl`).filter(t => t.tipo === "tomada")
    .map(t => [chave(t.caso), t]));
  assert.equal(originais.size, 40);
  for (const worker of ["w0", "w1"]) {
    const nome = `f73-${raster}-${worker}`;
    const linhas = ler(pasta, nome + ".jsonl");
    const casos = linhas.filter(t => t.tipo === "revalidacao");
    const rgba = soma(casos, t => t.hashes.filter(([h], i) => h !== originais.get(chave(t.caso)).hashes.v27[i]?.[0]).length);
    const fisica = soma(casos, t => t.hashes.filter(([, a, h], i) => {
      const ref = originais.get(chave(t.caso)).hashes.v27[i];
      return a !== ref?.[1] || h !== ref?.[2];
    }).length);
    const aberturas = casos.filter(t => originais.get(chave(t.caso)).variantesPrimeiro.includes(t.abertura)).length;
    emitir({ nome, casos: casos.length, quadros: soma(casos, t => t.hashes.length), aberturas, rgba, fisica,
      erros: linhas.filter(t => t.tipo === "erro").length });
    for (const custo of [2, 9]) {
      const nomeExtra = `extra-${raster}-${worker}-${custo}`;
      const dados = ler(pasta, nomeExtra + ".jsonl");
      const testes = dados.filter(t => ["tomada", "revalidacao"].includes(t.tipo));
      emitir({ nome: nomeExtra, casos: testes.length, quadros: soma(testes, t => t.quadros),
        cortes: soma(testes, t => t.cortes.length),
        aberturas: testes.filter(t => t.aberturaIgual ?? t.candidata.aberturaIgual).length,
        rgba: soma(testes, t => (t.rgba ?? t.candidata.rgba).length),
        fisica: soma(testes, t => (t.fisica ?? t.candidata.estados).length),
        aa: soma(testes, t => soma(t.aa ?? [], a => a.rgba.length + a.estados.length)),
        erros: dados.filter(t => t.tipo === "erro").length });
    }
  }
  const ed = ler(pasta, `editor-f82-${raster === "rtx" ? "a" : "b"}.jsonl`);
  const fluxo = ed.filter(t => t.tipo === "imagem");
  emitir({ nome: `editor-${raster}`, casos: fluxo.length,
    quadros: soma(fluxo, t => t.candidato.length), rgbaOuEstado: soma(fluxo, t => t.diffs.length),
    erros: ed.filter(t => t.tipo === "erro").length });
  for (const dpr of [1, 2]) {
    const nome = `r5-${raster}-${dpr}`, linhas = ler(pasta, nome + ".jsonl");
    const casos = linhas.filter(t => t.tipo === "prova");
    emitir({ nome, casos: casos.length, quadros: soma(casos, t => t.quadros),
      rgba: soma(casos, t => t.rgba.length), estados: soma(casos, t => t.estados.length),
      controlesInstaveis: casos.filter(t => !t.controle).length,
      erros: linhas.filter(t => t.tipo === "erro").length });
  }
  const pagina = [...ler(pasta, `iframes-${raster}.jsonl`), ...ler(pasta, `iframes-${raster}-9.jsonl`)];
  const quadros = pagina.flatMap(t => t.tomadas ?? []);
  emitir({ nome: `pagina-${raster}`, casos: pagina.filter(t => t.tomadas?.length === 16).length,
    quadros: quadros.length, custos: [...new Set(pagina.map(t => t.custo))],
    rgba: quadros.filter(t => t.pixels > 0 || t.hashes[0] !== t.hashes[1]).length,
    poses: quadros.filter(t => !t.poseIgual).length,
    erros: soma(pagina, t => t.erros?.length ?? Number(t.tipo === "erro")) });
}
