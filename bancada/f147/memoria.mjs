// F147, memória: heap depois do GC com uma e com duas montagens guardadas. uso: node --expose-gc bancada/f147/memoria.mjs <árvore> <pista>
// Só o heap do V8. No navegador, cada pista guardada também segura os Path2D dela (caminhosGuardados), que ficam fora do heap: ver RODAR.md.
import { definicaoDaPista } from "../pista.mjs";
import { carregar, comecarQuadro, modulo, relogio } from "./dom.mjs";
const [arvore, id] = process.argv.slice(2), { E, B } = await carregar(arvore), F = await modulo("R", "blocos.js"), CORTE = 30;
const mb = () => { for (let k = 0; k < 4; k++) globalThis.gc(); return process.memoryUsage().heapUsed / 1048576; };
const desenhar = () => { relogio.agora += 1000; comecarQuadro(); E.quadro(relogio.agora); };
const vazio = mb(), l = [];
E.abrirDefinicao(structuredClone(definicaoDaPista(F, id))); desenhar(); const uma = mb();
// (três edições seguidas: se a corrente crescesse, a conta subiria a cada uma)
for (let i = 1; i <= 3; i++) { E.marcados = new Set([E.rascunho.blocos[i].id]); E.girarSelecao(45); desenhar(); l.push(+mb().toFixed(2)); }
const duas = mb(); if (E.guardada.outra) E.guardada.outra = null; const semOutra = mb(), custo = duas - semOutra;
console.log(JSON.stringify({ arvore, pista: id, paredes: E.analise.pista.paredes.length, MB: { vazio: +vazio.toFixed(2), umaMontagem: +uma.toFixed(2), depoisDeCadaEdicao: l, semASegunda: +semOutra.toFixed(2) }, custoDaSegundaMB: +custo.toFixed(2), corteMB: CORTE, passouDoCorte: custo > CORTE }));
process.exit(custo > CORTE ? 1 : 0);
