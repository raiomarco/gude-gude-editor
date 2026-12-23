// F148, prova 1: abrir, editar, sair e reabrir uma pista com canhões, pela página inteira.
// Compara trajetórias e choques com a v2.97 em cada passo, e o cache tem de estar vazio depois de sair (e cheio se a pessoa desistir).
// uso: node choques.mjs <antes> <depois>
import { definicao } from "./pistas.mjs";
import { carregar, doisLados, ids, soma } from "./pagina.mjs";
const [a, b, lado] = process.argv.slice(2);
if (b !== "--lado") doisLados(import.meta.url, a, b);
const { E, PISTAS_OFICIAIS } = await carregar(a);
const diz = (onde, falhas = []) => {
  const an = E.analise, voos = E.voos, canhoes = an.pista.canhoes;
  // (com cache, a trajetória comparada é a guardada: é ela que o choque usa)
  const pts = canhoes.map((c) => (canhoes.length > 1 && voos?.get(c.bloco)?.voo || E.voosDoCanhao(c)).pts);
  console.log(JSON.stringify({ onde, canhoes: canhoes.length, voos: soma(pts.map(soma)), choques: soma(an.choques), soQuantosChoques: an.choques.length, soCache: voos ? voos.size : null, falhas }));
};
const cache = (certo, oque) => (E.voos && !certo(E.voos.size) ? [`${oque}: ${E.voos.size} voos no cache`] : []);
const sair = () => ids["ed-sair"].click();
for (const id of ["canhoes-4", "canhoes-16", "canhoes-cruzados", "tudo-caro", "canhoes-198"]) {
  const def = definicao(PISTAS_OFICIAIS, id);
  E.abrirDefinicao(def); diz(`${id} abrir`, cache((n) => n === E.analise.pista.canhoes.length, "aberta"));
  const tiros = E.rascunho.blocos.filter((q) => q.tipo === "canhao");
  for (const [k, q] of [tiros[0], tiros[1], tiros.at(-1)].entries()) { q.x += 7 + k; q.params.giro += 1; E.reanalisar(); diz(`${id} editar ${k}`); }
  E.desfazer(); diz(`${id} desfazer`);
  const cheio = E.analise.pista.canhoes.length;
  sair(); const f1 = E.rascunho ? cache((n) => n === cheio, "pediu para sair e não confirmou") : ["saiu sem confirmar"]; diz(`${id} sair, 1º clique`, f1);
  sair(); const f2 = [...(E.rascunho ? ["não saiu"] : []), ...cache((n) => n === 0, "saiu")];
  console.log(JSON.stringify({ onde: `${id} sair, 2º clique`, naLista: !ids["ed-lista"].hidden, falhas: f2 }));
  E.abrirDefinicao(def); diz(`${id} reabrir`, cache((n) => n === E.analise.pista.canhoes.length, "reaberta"));
  sair(); if (E.rascunho) sair();   // (abrir pode ajeitar um portal ou botão: aí ele pede confirmação)
  console.log(JSON.stringify({ onde: `${id} sair depois de reabrir`, naLista: !ids["ed-lista"].hidden, falhas: [...(E.rascunho ? ["não saiu"] : []), ...cache((n) => n === 0, "saiu depois de reabrir")] }));
}
