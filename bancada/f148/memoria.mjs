// F148, medida da seção 4.2 do R23: o que fica na memória do JS depois de Testar e voltar ao editor.
// uso: node --expose-gc memoria.mjs <arvore> <pista>      (um processo por tomada; imprime uma linha JSON, em MiB)
// Os valores são a diferença para o editor já aquecido com uma pista pequena e com o Rapier carregado.
import path from "node:path";
import { definicao } from "./pistas.mjs";
import { carregar, esperarAte, fila, ids, umaVolta, umQuadro } from "./pagina.mjs";
const [arvore, id] = process.argv.slice(2);
// A Maratona (cima4) tem 37.399 × 51.950 px e o editor recusa o Testar acima de 32.000. Só para ela, a cópia temporária ganha um campo maior:
// é a medida que o R23 pediu, mas no editor público esse caso não acontece.
const campo = id === "cima4" ? 128000 : 0;
const { E, X, PISTAS_OFICIAIS } = await carregar(arvore, undefined, campo);
const ler = async () => { fila.length = 0; for (let k = 0; k < 8; k++) { await umaVolta(); globalThis.gc(); } const u = process.memoryUsage(); return [u.heapUsed, u.arrayBuffers]; };
const testar = async () => { ids["ed-recados"]?.replaceChildren(); E.testar(); if (!X.teste.pista) return false; await esperarAte(() => X.teste.sim, "simulação"); umQuadro(); return true; };
const voltar = () => { ids["teste-voltar"].click(); ids["ed-recados"]?.replaceChildren(); };
const pequena = definicao(PISTAS_OFICIAIS, "bumper-e-caixa"), grande = definicao(PISTAS_OFICIAIS, id);
for (let k = 0; k < 2; k++) { E.abrirDefinicao(pequena); await testar(); voltar(); }
const zero = await ler(), r = {};
const anotar = async (nome) => { const v = await ler(); r[nome] = +((v[0] + v[1] - zero[0] - zero[1]) / 2 ** 20).toFixed(2); r[nome + "Vetores"] = +((v[1] - zero[1]) / 2 ** 20).toFixed(2); };
E.abrirDefinicao(grande); await anotar("aberta");
if (!await testar()) { console.log(JSON.stringify({ arvore: path.basename(arvore), pista: id, recusou: ids["ed-recados"].children.map((q) => q.textContent).join() })); process.exit(3); }
r.reaproveitou = X.teste.pista === E.montagem?.analise.pista;
await anotar("testando"); voltar(); await anotar("voltou");
E.rascunho.blocos[0].x += 1; E.reanalisar(); await anotar("editou");
await testar(); voltar(); ids["ed-sair"].click(); if (E.rascunho) ids["ed-sair"].click(); await anotar("saiu");
E.abrirDefinicao(pequena); await anotar("abriuOutra");
console.log(JSON.stringify({ arvore: path.basename(arvore), pista: id, campoAmpliado: !!campo, ...r })); process.exit(0);
