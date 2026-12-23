// F151: um lado da prova. Em cada pista, escolhe cada peça e clica no X de cada junta dela, pela soltarJunta() de verdade. Uma linha por tentativa e uma por clique.
// uso (quem chama é o prova.mjs): node bancada/f151/juntas.mjs <árvore> <pista> <parte> <partes>      (partes: divide as juntas; a parte vai de 1 a <partes>)
// Cada junta é clicada na pista como ela é. Uma em cada 4, e toda junta em circuito, também com peças em volta:
//   cerco 1 e 3: roletas numa direção ou nas três, para as tentativas baterem em peça; cerco 2: retas, que abrem encontros sem bater.
import { definicaoDaPista } from "../pista.mjs";
const cont = { completas: 0, rapidas: 0 }, saida = []; let clique = null;
globalThis.montou = (o, a, d) => {
  if (o?.lados !== false) { cont.completas++; return; }
  cont.rapidas++;
  if (clique) clique.push({ lugares: d.blocos.map((b) => [b.id, b.x, b.y]), ligacoes: a.ligacoes, cruzados: [...a.cruzados] });
};
const { carregar, comecarQuadro, emCima, fimDoQuadro, ids, relogio, resumo } = await import("./carregar.mjs");
const [arvore, pista, parte, partes] = process.argv.slice(2);
if (!partes) { console.error("uso: node juntas.mjs <árvore> <pista> <parte> <partes>"); process.exit(2); }
const { E, B } = await carregar(arvore), def = structuredClone(definicaoDaPista(B, pista));
const cobertura = { juntas: 0, simples: 0, circuito: 0, comCerco: 0, encontrosAbertos: 0, tentativas: {}, nenhumaServiu: 0 };
const texto = (e) => (e.t ?? "") + (e.children || []).map(texto).join("|");
E.abrirDefinicao(structuredClone(def));
const inteira = E.analise, pecas = JSON.stringify(E.rascunho.blocos);   // (cada clique parte daqui: a montagem não altera a análise anterior, então não precisa remontar a pista)
const antes = resumo(inteira), lista = []; for (const b of E.rascunho.blocos) { E.marcados = new Set([b.id]); for (const j of E.juntasDoBloco()) lista.push([b.id, j.aresta.join()]); }
const emCircuito = (aresta) => {   // (os dois lados da junta continuam ligados por outro caminho)
  const [a, b] = aresta.split(",").map(Number), visto = new Set([a]), fila = [a];
  while (fila.length) { const x = fila.shift(); for (const l of ligacoes) if (l.join() !== aresta) for (const [u, v] of [[l[0], l[1]], [l[1], l[0]]]) if (u === x && !visto.has(v)) { visto.add(v); fila.push(v); } }
  return visto.has(b);
};
const ligacoes = E.analise.ligacoes;
// Peças nos lugares para onde a peça iria. Roleta não abre encontro, então encostar nela é «cruzado».
function cercar(b, junta, cerco) {
  const quantos = cerco === 2 ? 3 : cerco, tipo = cerco === 2 ? "reta" : "roleta";
  const c = E.infoDe(b.id).caixa, mx = (c.x1 + c.x2) / 2, my = (c.y1 + c.y2) / 2, k = B.conexoesDoBloco(b).entrada, passo = ((k && k.W) || 160) + 120, t = junta.t, longe = junta.sou === "saida" ? -1 : 1;
  const direcoes = [[longe * Math.cos(t), longe * Math.sin(t)], [-Math.sin(t), Math.cos(t)], [Math.sin(t), -Math.cos(t)]];
  let id = Math.max(...E.rascunho.blocos.map((q) => q.id)) + 1000;
  for (const [x, y] of direcoes.slice(0, quantos)) for (const vezes of [1, 2.5]) { const q = B.blocoNovo(tipo, id++, 0, 0, 30); E.centralizar(q, mx + x * passo * vezes, my + y * passo * vezes); E.rascunho.blocos.push(q); }
}
lista.forEach(([id, aresta], i) => {
  if (i % Number(partes) !== Number(parte) - 1) return;
  const desenha = Math.floor(i / Number(partes)) % 4 === 0;   // (a análise inteira é comparada em todas; os comandos do canvas, em uma de cada 4)
  for (const cerco of Math.floor(i / Number(partes)) % 4 === 0 || emCircuito(aresta) ? [0, 1, 2, 3] : [0]) {
    E.restaurar(JSON.parse(pecas), inteira); E.marcados = new Set([id]);
    const b = E.rascunho.blocos.find((q) => q.id === id); let junta = E.juntasDoBloco().find((q) => q.aresta.join() === aresta);
    if (cerco) { cercar(b, junta, cerco); E.reanalisar(); junta = E.juntasDoBloco().find((q) => q.aresta.join() === aresta); cobertura.comCerco++; }
    if (!junta) { saida.push(`${i} ${aresta}_cerco_${cerco} sem_junta=1`); continue; }
    ids["ed-recados"].children = []; clique = [];
    E.soltarJunta(junta); E.mostrarPainel();   // (o que o pointerdown faz)
    const feitas = clique; clique = null;
    feitas.forEach((f, k) => saida.push(`${i} ${aresta}_cerco_${cerco}_tentativa_${k + 1} lugares=${resumo(f.lugares)} ligacoes=${resumo(f.ligacoes)} cruzados=${resumo(f.cruzados)}`));
    const recado = texto(ids["ed-recados"]), circuito = recado.includes("Peça solta."), lugares = E.rascunho.blocos.map((q) => [q.id, q.x, q.y]);
    if (desenha) { relogio.agora += 17; comecarQuadro(); E.quadro(relogio.agora); }
    saida.push(`${i} ${aresta}_cerco_${cerco}_fim tentativas=${feitas.length} lugares=${resumo(lugares)} blocos=${resumo(E.rascunho.blocos)} analise=${resumo(E.analise)} pilhas=${resumo([E.historico, E.refeitos, E.fotoAtual])} passos=${E.historico.length} recado=${resumo(recado)} emcima=${emCima()} tela=${desenha ? fimDoQuadro() : "-"}`);
    if (E.analise.pista.paredesTiradas.length) cobertura.encontrosAbertos++;
    if (!cerco) { cobertura.juntas++; cobertura[circuito ? "circuito" : "simples"]++; }
    const chave = (circuito ? "circuito " : "simples ") + feitas.length; cobertura.tentativas[chave] = (cobertura.tentativas[chave] || 0) + 1;
    if (feitas.length === (circuito ? 6 : 4) && resumo(feitas.at(-1).lugares) !== resumo(lugares)) cobertura.nenhumaServiu++;
  }
});
saida.push(`fim pista_de_partida intacta=${resumo(inteira) === antes}`); if (!saida.at(-1).endsWith("true")) throw new Error("a análise de partida mudou no caminho");
process.stdout.write(saida.join("\n") + "\n" + JSON.stringify({ cont, cobertura }) + "\n", () => process.exit(0));
