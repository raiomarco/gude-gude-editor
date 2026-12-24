// F149: extrai as árvores da prova para bancada/f149/arvores. uso (na raiz do repo): node bancada/f149/arvores.mjs
//   V = v2.97      C = a candidata (v297/tecla-segurada)      E1 a E6 = C com um erro plantado
// Toda árvore ganha a mesma sonda no fim do editor.js (contador de montagens e acesso às variáveis do módulo).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export const REFS = { V: "d0b95eca", C: "8ae27de5", T: "0a43d3de" };
export const ERROS = {
  E1: ["outra ação não conclui a montagem pendente", "if (repeticao(e) !== pendente) concluirMontagem();", ""],
  E2: ["a repetição não grava o passo do desfazer", "arrumarBotoes(); anotarMudanca(); pendente = \"seta\";", "arrumarBotoes(); pendente = \"seta\";"],
  E3: ["o quadro não conclui: a tela fica velha até outra ação", "  concluirMontagem();\n  if (montagemPendente)", "  if (montagemPendente)"],
  E4: ["o quadro faz a montagem rápida no lugar da completa", "  concluirMontagem();\n  if (montagemPendente)", "  if (pendente) { pendente = \"\"; montagemPendente = true; }\n  if (montagemPendente)"],
  E5: ["o mouse andando não conclui: ímã e clareado leem a análise velha", "\"pointerdown\", \"pointermove\", \"pointerup\", \"pointercancel\", \"click\", \"input\"", "\"pointerdown\", \"pointerup\", \"pointercancel\", \"click\", \"input\""],
  E6: ["a ordem trocada: a rápida do arrasto antes da completa da seta", "  concluirMontagem();\n  if (montagemPendente) { montagemPendente = false; reanalisarRapido(); prepararSetas(); }", "  if (montagemPendente) { montagemPendente = false; reanalisarRapido(); prepararSetas(); }\n  concluirMontagem();"],
};
// P158: X1 a X3 = C com um erro de desenho (provam que o gravador de tela.mjs não é cego)
Object.assign(ERROS, {
  X1: ["a etiqueta do choque 0,5 px ao lado", "ctx.fillText(texto, cx, topo);", "ctx.fillText(texto, cx + 0.5, topo);"],
  X2: ["a linha da gosma um pouco mais grossa", "ctx.lineWidth = 2.5 / cam.zoom; ctx.stroke();\n  // a ETIQUETA", "ctx.lineWidth = 2.6 / cam.zoom; ctx.stroke();\n  // a ETIQUETA"],
  X3: ["a gosma sem a cor de fundo certa: pinta com a cor da linha", "ctx.fillStyle = listrasDoChoque; ctx.fill();", "ctx.fillStyle = \"rgba(245, 158, 11, 0.95)\"; ctx.fill();"],
});
export const NOMES = [...Object.keys(REFS), ...Object.keys(ERROS)];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raiz = fileURLToPath(new URL("arvores/", import.meta.url)), repo = fileURLToPath(new URL("../../../", import.meta.url));
  const trocar = (a, f, de, para) => { const p = `${raiz}${a}/${f}`, s = readFileSync(p, "utf8"); assert.equal(s.split(de).length, 2, `${a}/${f}: "${de}" deveria aparecer 1 vez`); writeFileSync(p, s.replace(de, () => para)); };
  rmSync(raiz, { recursive: true, force: true });
  for (const [a, ref] of Object.entries(REFS)) {
    mkdirSync(raiz + a, { recursive: true });
    execFileSync("tar", ["-x", "-C", raiz + a], { input: execFileSync("git", ["archive", ref, "--", ":(glob)*.js"], { cwd: repo, maxBuffer: 1 << 28 }), maxBuffer: 1 << 28 });
    writeFileSync(`${raiz}${a}/package.json`, '{"type":"module"}\n');
  }
  for (const [e, [, de, para]] of Object.entries(ERROS)) { cpSync(raiz + "C", raiz + e, { recursive: true }); trocar(e, "editor.js", de, para); }
  for (const a of NOMES) {
    const p = `${raiz}${a}/editor.js`, s = readFileSync(p, "utf8"), t = s.replace(/^(import \{[^;]*?)\bmontarPista\b(?=[^;]*from "\.\/blocos\.js";)/m, "$1montarPista as montarDeVerdade");
    assert.notEqual(s, t, `${a}: import de montarPista`);
    writeFileSync(p, t + `
function montarPista(d, o) { globalThis.montou(o); return montarDeVerdade(d, o); }
export const E = { get analise() { return analise; }, contornoDeGosma, get rascunho() { return rascunho; }, get marcados() { return marcados; }, set marcados(v) { marcados = v; }, get historico() { return historico; }, get refeitos() { return refeitos; }, get fotoAtual() { return fotoAtual; },
  get setas() { return setas; }, get pairando() { return pairando; }, get arraste() { return arraste; }, get mostrarSetas() { return $("ed-setas").checked; }, set mostrarSetas(v) { $("ed-setas").checked = v; },
  cam, tela, quadro, abrirDefinicao, mudarParametro, mostrarPainel, paraTela, blocoEm };\n`);
    // (a física não entra: o Testar para depois de escolher a pista)
    trocar(a, "externo.js", "  recomecar();\n  return null;\n}\n// O QUE O TESTE", "  return null;\n}\n// O QUE O TESTE");
    writeFileSync(`${raiz}${a}/externo.js`, readFileSync(`${raiz}${a}/externo.js`, "utf8") + "export const T = { teste, sairDoTeste };\n");
  }
  console.log("árvores prontas: " + NOMES.join(" "));
}
