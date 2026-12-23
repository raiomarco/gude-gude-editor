// Conta 1: o que fica na memória depois de sair do Testar. O editor é o de verdade (DOM de mentira); o Testar segue o externo.js linha a linha (aoTestar, montarSimulacaoDoTeste, sairDoTeste), sem desenho.
// uso: node --expose-gc memoria.mjs <V|A|B|D> <pista> <real|forcado|soltar> <rodada>
// forcado: tira o erro de campo (a Cima4 passa do campo e o editor recusa o Testar dela), para ter o tamanho do preparo.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { definicaoDaPista } from "../pista.mjs";
const [lado, id, modo, rodada] = process.argv.slice(2), dir = path.join(import.meta.dirname, "arvores", lado), imp = (n) => import(pathToFileURL(path.join(dir, n)).href);
const proximo = setImmediate;
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const F = await imp("fisica.js"), B = await imp("blocos.js"), { carregar } = await import("./arvores/falso.mjs");
const teste = { sim: null, pista: null, def: null, checkpoints: null, voltar: null }; let vigia = null, reusou = null;
globalThis.aoTestarM149 = (def, aoVoltar, montada) => {
  const chave = B.chaveDaMontagem ? B.chaveDaMontagem(def) : null;
  const reutilizavel = chave !== null && montada?.chave === chave && (modo === "forcado" || !montada.analise.erros.some((e) => e.campo));
  const analise = reutilizavel ? montada.analise : B.montarPista(def, { quantas: 1000 });
  reusou = reutilizavel;
  if (!B.podeTestar(modo === "forcado" ? { ...analise, erros: analise.erros.filter((e) => !e.campo) } : analise)) return "recusou";
  teste.def = def; teste.pista = analise.pista; teste.voltar = aoVoltar; vigia = new WeakRef(analise.pista); return null;
};
const e = await carregar(dir), { E } = await imp("editor.js"), botao = (i) => document.getElementById(i).dispatchEvent({ type: "click", target: null, preventDefault() {} });
const fotos = {};
const foto = async (nome) => { for (let i = 0; i < 6; i++) { globalThis.gc(); await new Promise((ok) => proximo(ok)); } const m = process.memoryUsage(); fotos[nome] = { heap: m.heapUsed, buffers: m.arrayBuffers, externa: m.external, pistaViva: vigia ? !!vigia.deref() : null }; };
const def = definicaoDaPista(B, id);
// (aquece os caches de módulo e o código com uma volta inteira, para a base não os contar)
const testar = () => { E.testar(); if (!teste.pista) throw new Error("o Testar não abriu"); };
const simular = () => { teste.sim = F.criarSimulacao(RAPIER, teste.pista, { quantas: 1000, semente: 123456789, lugares: null }); };
const sair = () => { if (teste.sim) { F.liberar(teste.sim); teste.sim = null; } teste.pista = teste.def = teste.checkpoints = null; const v = teste.voltar; teste.voltar = null; if (v) v(); e.quadro?.(); E.quadro(performance.now()); };
e.abrir(def); testar(); simular(); sair();
e.abrir(definicaoDaPista(B, "botao-e-porta")); E.quadro(performance.now()); vigia = null; await foto("base");
e.abrir(def); await foto("editor");
testar(); await foto("testar"); simular(); await foto("simulacao");
F.liberar(teste.sim); teste.sim = null; await foto("simSolta");
sair(); await foto("voltou");
simularDeNovo: { testar(); simular(); sair(); await foto("voltou2"); }   // (testar outra vez não pode somar)
E.sair(); let naLista = false; try { e.b.blocos; } catch { naLista = true; } if (!naLista) throw new Error("não voltou à lista"); await foto("lista");
if (modo === "soltar") { for (const [nome, f] of Object.entries(E.soltar)) { f(); await foto("sem " + nome); }
  // (o deref() da foto prende a pista até o fim da tarefa: espera outra antes de fotografar o heap)
  if (process.env.M149_HEAP) for (let i = 0; i < 4; i++) { await new Promise((ok) => proximo(ok)); globalThis.gc(); }
  if (process.env.M149_HEAP) (await import("node:v8")).writeHeapSnapshot(process.env.M149_HEAP); console.log(JSON.stringify({ lado, pista: id, modo, rodada: +rodada, fotos })); process.exit(0); }   // (na lista, desliga uma a uma as referências do editor)
e.abrir(def); testar(); simular(); sair(); await foto("reabriu");
const b = e.b.blocos.find((q) => !/^(comeco|final|arco|portal|botao|porta)/.test(q.tipo)); b.x += 40; E.reanalisar(); E.quadro(performance.now()); await foto("editou");
console.log(JSON.stringify({ lado, pista: id, modo, rodada: +rodada, reusou, fotos }));
process.exit(0);
