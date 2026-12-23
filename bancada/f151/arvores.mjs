// F151 e F152: extrai as árvores das provas para bancada/f151/arvores. uso (na raiz do repo): node bancada/f151/arvores.mjs
//   V = v2.97    D = a F152 (Ctrl+Z e Ctrl+Y segurados; já leva a F149)    J = a F151 (X da junta)
//   D1 a D9 (sem D4) = D com um erro plantado    J1 a J3 = J com um erro plantado
// Toda árvore ganha a mesma sonda no fim do editor.js (cada montagem é avisada com as opções e o resultado, e as variáveis do módulo ficam à vista).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export const REFS = { V: "d0b95eca", D: "7c47a1dc", J: "68b951b9" };
const OUVINTE = "if (repeticao(e) !== pendente) concluirMontagem();";
export const ERROS = {
  D1: ["D", "outra ação não conclui a montagem pendente", OUVINTE, ""],
  D2: ["D", "o passo que apaga uma peça escolhida não monta na hora", " && marcados.size === eram", ""],
  D3: ["D", "o quadro não conclui: a tela fica velha", "  concluirMontagem();\n  if (montagemPendente)", "  if (montagemPendente)"],
  D5: ["D", "o painel não é refeito no fim", "{ mostrarTema(); mostrarPainel(); }", "mostrarTema();"],
  D6: ["D", "a seta logo depois do Ctrl+Z não conclui o Ctrl+Z", OUVINTE, "if (!repeticao(e)) concluirMontagem();"],
  D7: ["D", "a repetição pula a foto do meio nas pilhas", "voltarPara(historico.pop(), segurado);", "if (segurado && pendente && historico.length > 1) historico.pop(); voltarPara(historico.pop(), segurado);"],
  D8: ["D", "com a pilha vazia, a âncora dos botões não é esquecida", "if (pendente) { concluirMontagem(); ancoraDasOpcoes = null; } recado(\"Nada para desfazer.\"", "recado(\"Nada para desfazer.\""],
  D9: ["D", "Refazer pelo botão, sem nada para refazer, esquece a âncora", "if (pendente) { concluirMontagem(); ancoraDasOpcoes = null; } recado(\"Nada para refazer.\"", "concluirMontagem(); ancoraDasOpcoes = null; recado(\"Nada para refazer.\""],
  J1: ["J", "a montagem que fica também sai sem abrir os encontros", "  reanalisar();\n  recado(blocos.length === 1", "  arrumarPortais(); arrumarBotoes(); anotarMudanca(); analise = montarPista(rascunho, { quantas: 1000, campo: TAMANHO_DO_CAMPO, encontros: false }); conferirCampo(analise); avisarChoquesNoAr(analise); prepararSetas(); mostrarSituacao();\n  recado(blocos.length === 1"],
  J2: ["J", "a tentativa não olha se a peça bate em outra", "const livre = ![...lado, junta.outro].some((id) => an.cruzados && an.cruzados.has(id));", "const livre = true;"],
  J3: ["J", "no circuito, a tentativa não olha se a peça bate em outra", "livre = !(an.cruzados && an.cruzados.has(id));", "livre = true;"],
};
export const NOMES = [...Object.keys(REFS), ...Object.keys(ERROS)];
export const trocarTexto = (s, de, para, nome) => { assert.equal(s.split(de).length, 2, `${nome}: "${de}" deveria aparecer 1 vez`); return s.replace(de, () => para); };
// (o editor passa a chamar uma montarPista nossa, que avisa e devolve a de verdade)
export function comSonda(s, nome) {
  const t = s.replace(/^(import \{[^;]*?)\bmontarPista\b(?=[^;]*from "\.\/blocos\.js";)/m, "$1montarPista as montarDeVerdade");
  assert.notEqual(s, t, `${nome}: import de montarPista`);
  return t + "\nfunction montarPista(d, o) { const r = montarDeVerdade(d, o); globalThis.montou?.(o, r, d); return r; }\n";
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raiz = fileURLToPath(new URL("arvores/", import.meta.url)), repo = fileURLToPath(new URL("../../", import.meta.url));
  const trocar = (a, f, de, para) => { const p = `${raiz}${a}/${f}`; writeFileSync(p, trocarTexto(readFileSync(p, "utf8"), de, para, `${a}/${f}`)); };
  rmSync(raiz, { recursive: true, force: true });
  for (const [a, ref] of Object.entries(REFS)) {
    mkdirSync(raiz + a, { recursive: true });
    execFileSync("tar", ["-x", "-C", raiz + a], { input: execFileSync("git", ["archive", ref, "--", ":(glob)*.js"], { cwd: repo, maxBuffer: 1 << 28 }), maxBuffer: 1 << 28 });
    writeFileSync(`${raiz}${a}/package.json`, '{"type":"module"}\n');
  }
  for (const [e, [de, , antes, depois]] of Object.entries(ERROS)) { cpSync(raiz + de, raiz + e, { recursive: true }); trocar(e, "editor.js", antes, depois); }
  for (const a of NOMES) {
    const p = `${raiz}${a}/editor.js`;
    writeFileSync(p, comSonda(readFileSync(p, "utf8"), a) + `
export const E = { get analise() { return analise; }, get rascunho() { return rascunho; }, get marcados() { return marcados; }, set marcados(v) { marcados = v; }, get historico() { return historico; }, get refeitos() { return refeitos; }, get fotoAtual() { return fotoAtual; },
  get proximoId() { return proximoId; }, get opcaoAberta() { return opcaoAberta; }, set opcaoAberta(v) { opcaoAberta = v; }, get ancora() { return ancoraDasOpcoes; },
  get setas() { return setas; }, get pairando() { return pairando; }, get arraste() { return arraste; }, get mostrarSetas() { return $("ed-setas").checked; }, set mostrarSetas(v) { $("ed-setas").checked = v; },
  cam, tela, quadro, abrirDefinicao, adicionar, centralizar, infoDe, juntasDoBloco, mudarParametro, mostrarPainel, mostrarTema, paraTela, reanalisar, soltarJunta,
  restaurar(blocos, an) { rascunho.blocos = blocos; analise = an; historico = []; refeitos = []; fotoAtual = fotoDoDesenho(); } };\n`);
    // (a física não entra: o Testar para depois de escolher a pista)
    trocar(a, "externo.js", "  recomecar();\n  return null;\n}\n// O QUE O TESTE", "  return null;\n}\n// O QUE O TESTE");
    writeFileSync(`${raiz}${a}/externo.js`, readFileSync(`${raiz}${a}/externo.js`, "utf8") + "export const T = { teste, sairDoTeste };\n");
  }
  console.log("árvores prontas: " + NOMES.join(" "));
}
