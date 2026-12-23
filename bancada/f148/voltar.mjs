// F148, prova 2: a volta do Testar. Caminho A: o Testar abriu e a pessoa volta (botão, Esc e o voltar do navegador).
// Caminho B: o Testar recusou na hora (sem WebAssembly) e o editor continua. Compara telas, avisos, quadros marcados e análise.
// uso: node voltar.mjs <antes> <depois>
import { definicao } from "./pistas.mjs";
import { carregar, doisLados, esperarAte, fila, ids, soma, umQuadro } from "./pagina.mjs";
const [a, b] = process.argv.slice(2);
if (b !== "--lado") doisLados(import.meta.url, a, b);
const { E, X, PISTAS_OFICIAIS } = await carregar(a);
const WA = globalThis.WebAssembly;
const estado = (onde, mais = {}, falhas = []) => console.log(JSON.stringify({ onde, ...mais, editor: ids["editor"].hidden, teste: ids["teste-externo"].hidden, quadros: fila.map((q) => q[1].name).join(), analise: soma([E.analise.erros, E.analise.avisos, E.analise.pista]), rascunho: soma(E.rascunho), falhas }));
const avisos = () => { document.getElementById("ed-recados"); const r = ids["ed-recados"].children.map((q) => q.className + "|" + q.textContent).join("\n"); ids["ed-recados"].children = []; return r; };
const VOLTAS = {
  botao: () => ids["teste-voltar"].click(),
  esc: () => dispatchEvent({ type: "keydown", key: "Escape", target: document.body, preventDefault() {}, stopPropagation() {} }),
  navegador: () => dispatchEvent({ type: "popstate" }),
};
for (const id of ["cima1", "bumper-e-caixa", "canhoes-cruzados", "tudo-caro"]) {
  E.abrirDefinicao(definicao(PISTAS_OFICIAIS, id)); fila.length = 0; avisos();
  for (const [nome, voltar] of Object.entries(VOLTAS)) {
    E.testar(); await esperarAte(() => X.teste.sim, `simulação de ${id}`);
    const usou = X.teste.pista === E.montagem?.analise.pista;
    estado(`${id} ${nome}: testando`, { avisos: avisos(), soReaproveitou: usou }, usou || !E.montagem ? [] : ["a montagem do editor não foi reaproveitada"]);
    umQuadro(); umQuadro(); voltar();
    const t = X.teste, falhas = []; if (t.sim || t.pista || t.def || t.voltar) falhas.push("o Testar ficou segurando a pista");
    const recados = avisos(); if (!/ok\b.*Voltou do teste\./s.test(recados)) falhas.push(`aviso da volta: ${recados}`);
    if (fila.filter((q) => q[1].name === "quadro").length !== 1) falhas.push(`quadros marcados: ${fila.length}`);
    estado(`${id} ${nome}: voltou`, { avisos: recados }, falhas); umQuadro(); estado(`${id} ${nome}: editor de volta`, { avisos: avisos() });
  }
  fila.length = 0; globalThis.WebAssembly = undefined; try { E.testar(); } finally { globalThis.WebAssembly = WA; }
  const recados = avisos(); estado(`${id} recusou`, { avisos: recados }, /erro\b.*Para testar: .*WebAssembly/s.test(recados) ? [] : [`aviso da recusa: ${recados}`]);
  fila.length = 0;
}
process.exit(0);
