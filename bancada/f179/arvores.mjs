// F179: extrai as árvores da prova para bancada/f179/arvores. uso (na raiz do repo): node bancada/f179/arvores.mjs
//   V = v2.97 (d0b95eca)   B = base pr/tecla-segurada (379823d9)   C = candidata (v297/tecla-barra)
//   E1 a E5 = C com um erro plantado cada
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const sha = (ref) => execFileSync("git", ["rev-parse", "--short=8", ref], { cwd: repo, encoding: "utf8" }).trim();
export const REFS = { V: "d0b95eca", B: "379823d9", C: sha("v297/tecla-barra") };

export const ERROS = {
  E1: [
    "montagem pendente não conclui antes de outra ação",
    "if (pendente && r !== pendente) concluirMontagem();",
    "",
  ],
  E2: [
    "giro sem zerar giroDaBarra no change",
    "const rep = barraRepetindo === faixa; barraRepetindo = null; giroDaBarra = null;",
    "const rep = barraRepetindo === faixa; barraRepetindo = null;",
  ],
  E3: [
    "giro agrupado sem guardar c.id !== \"giro\" (centroDe lê análise velha)",
    "if (rep && c.id !== \"giro\" &&",
    "if (rep &&",
  ],
  E4: [
    "histórico com um passo a menos na repetição da barra",
    "arrumarPortais(); arrumarBotoes(); anotarMudanca(); pendente = faixa;",
    "arrumarPortais(); arrumarBotoes(); pendente = faixa;",
  ],
  E5: [
    "agrupa peça encaixável mesmo com entrada livre na pista (encaixe no meio da repetição)",
    "if (rep && c.id !== \"giro\" && (BLOCOS[b.tipo].solto || (analise && !analise.avisos.some((a) => a.livre && (a.saida === undefined || rascunho.blocos.some((x) => x.tipo === \"juncao\"))))))",
    "if (rep && c.id !== \"giro\")",
  ],
};

export const NOMES = [...Object.keys(REFS), ...Object.keys(ERROS)];

export function comSonda(codigo, nome) {
  const t = codigo.replace(/^(import \{[^;]*?)\bmontarPista\b(?=[^;]*from "\.\/blocos\.js";)/m, "$1montarPista as montarDeVerdade");
  assert.notEqual(codigo, t, `${nome}: import de montarPista`);
  return t + `
function montarPista(d, o) { globalThis.montou(o); return montarDeVerdade(d, o); }
export const E = {
  get analise() { return analise; }, contornoDeGosma,
  get rascunho() { return rascunho; },
  get marcados() { return marcados; }, set marcados(v) { marcados = v; },
  get historico() { return historico; }, get refeitos() { return refeitos; }, get fotoAtual() { return fotoAtual; },
  get proximoId() { return proximoId; },
  get opcaoAberta() { return opcaoAberta; }, set opcaoAberta(v) { opcaoAberta = v; },
  get ancora() { return ancoraDasOpcoes; },
  get giroDaBarra() { return giroDaBarra; },
  get montagemPendente() { return montagemPendente; },
  get pendente() { return typeof pendente === "undefined" ? "" : pendente; },
  get setas() { return setas; }, get pairando() { return pairando; }, get arraste() { return arraste; },
  get mostrarSetas() { return $("ed-setas").checked; }, set mostrarSetas(v) { $("ed-setas").checked = v; },
  cam, tela, quadro, abrirDefinicao, mudarParametro, mostrarPainel, definirPodeEditar,
  desfazer, refazer, paraTela, blocoEm,
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raiz = fileURLToPath(new URL("arvores/", import.meta.url));
  const trocar = (a, f, de, para) => {
    const p = `${raiz}${a}/${f}`, s = readFileSync(p, "utf8");
    assert.equal(s.split(de).length, 2, `${a}/${f}: "${de}" deveria aparecer 1 vez`);
    writeFileSync(p, s.replace(de, () => para));
  };
  rmSync(raiz, { recursive: true, force: true });
  for (const [a, ref] of Object.entries(REFS)) {
    mkdirSync(raiz + a, { recursive: true });
    execFileSync("tar", ["-x", "-C", raiz + a], {
      input: execFileSync("git", ["archive", ref, "--", ":(glob)*.js"], { cwd: repo, maxBuffer: 1 << 28 }),
      maxBuffer: 1 << 28,
    });
    writeFileSync(`${raiz}${a}/package.json`, '{"type":"module"}\n');
  }
  for (const [e, [, de, para]] of Object.entries(ERROS)) {
    cpSync(raiz + "C", raiz + e, { recursive: true });
    trocar(e, "editor.js", de, para);
  }
  for (const a of NOMES) {
    const p = `${raiz}${a}/editor.js`;
    writeFileSync(p, comSonda(readFileSync(p, "utf8"), a));
    trocar(a, "externo.js", "  recomecar();\n  return null;\n}\n// O QUE O TESTE", "  return null;\n}\n// O QUE O TESTE");
    writeFileSync(`${raiz}${a}/externo.js`, readFileSync(`${raiz}${a}/externo.js`, "utf8") + "export const T = { teste, sairDoTeste };\n");
  }
  console.log("árvores prontas: " + NOMES.join(" ") + " (REFS=" + JSON.stringify(REFS) + ")");
}
