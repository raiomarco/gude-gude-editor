// Consolida os resultados JSONL da prova I182 num único resumo.json compacto (sem os vetores de hashes quadro a quadro).
// Uso: node resumo.mjs <saida-resumo.json> <arquivo1.jsonl> [arquivo2.jsonl ...]
import { readFileSync, writeFileSync } from "node:fs";
import { SHA_BASE, SHA_CANDIDATA } from "./comum.mjs";

const [destino, ...fontes] = process.argv.slice(2);
if (!destino || !fontes.length) throw new Error("uso: node resumo.mjs <resumo.json> <arq1.jsonl> ...");

const linhas = fontes.flatMap((arq) =>
  readFileSync(arq, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => ({ _arq: arq, ...JSON.parse(l) })),
);

const chrome = linhas.find((l) => l.chrome);
const imagem = [];
const controlesImagem = [];
const comportamento = [];

for (const l of linhas) {
  if (l.tipo === "caso") {
    const isControle = l.resultado === "CONTROLES_ACUSADOS" || l.resultado === "CONTROLE_NAO_ACUSADO" || l.tomadas?.X || l.tomadas?.Z;
    const item = {
      caso: l.caso,
      pista: l.pista,
      modoDesenho: l.modoDesenho,
      largada: l.largada,
      evento: l.evento,
      dpr: l.dpr,
      quadrosComparados: l.quadrosComparados,
      tomadas: l.tomadas,
      basesDiferentes: l.basesDiferentes.length,
      fora: Object.fromEntries(Object.entries(l.fora).map(([k, v]) => [k, v.length])),
      fisicaOuCamera: Object.fromEntries(Object.entries(l.fisicaOuCamera).map(([k, v]) => [k, v.length])),
      estadoGrade: l.estadoGrade,
      resultado: l.resultado,
    };
    if (isControle) controlesImagem.push(item);
    else imagem.push(item);
  } else if (l.tipo === "comportamento") {
    comportamento.push({
      cenario: l.cenario,
      grupo: l.grupo,
      lado: l.lado,
      pista: l.pista,
      modo: l.modo,
      cpu: l.cpu,
      controleEsperado: l.controleEsperado,
      resultado: l.resultado,
      ok: l.ok,
      ms: l.ms,
      passos: l.passos ?? l.passosFim ?? null,
      fatias: l.fatias ?? null,
      trocas: l.trocas ?? null,
      grade: l.grade ?? null,
      refs: l.refs ?? null,
      sairSnapshots: l.sairSnapshots ?? null,
      adiantarEmMorta: l.adiantarEmMorta ?? null,
      pedirEmMorta: l.pedirEmMorta ?? null,
      fatiasEmMorta: l.fatiasEmMorta ?? null,
      detectou: l.detectou ?? null,
      problemas: l.problemas,
    });
  }
}

const resumo = {
  frente: "aud/i182",
  geradoEm: new Date().toISOString(),
  base: { nome: "v2.97", sha: SHA_BASE },
  candidata: { nome: "v297/grade-magra", sha: SHA_CANDIDATA },
  ambiente: chrome
    ? { chrome: chrome.chrome, renderer: chrome.renderer, canvas: chrome.canvas }
    : null,
  imagem,
  controlesImagem,
  comportamento,
};

writeFileSync(destino, JSON.stringify(resumo, null, 2) + "\n");
console.log(
  `Resumo gravado em ${destino}: ${imagem.length} casos de imagem, ${controlesImagem.length} controles de imagem, ${comportamento.length} cenários de comportamento/Safari/cancelamento`,
);
