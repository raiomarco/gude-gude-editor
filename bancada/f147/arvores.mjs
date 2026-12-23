// F147: extrai as árvores da prova para bancada/f147/arvores. uso (na raiz do repo): node bancada/f147/arvores.mjs
//   R  = pr/reuso-editor (a base)          C1 = penúltima montagem       C2 = C1 + nome e tema fora da chave
//   L  = v297/lados-perto (F144)           J  = C2 + L, com o conflito resolvido aqui
//   E1 a E7 = C2 com um erro plantado      E8 = J com o erro da F144 (não refaz as paredes vizinhas)
// Toda árvore ganha a mesma sonda no fim do editor.js e do externo.js (contador de montagens e acesso às variáveis do módulo).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export const REFS = { R: "c74bdf8b", C1: "45f331a9", C2: "746fbffd", L: "ba4cb599" };
const raiz = fileURLToPath(new URL("arvores/", import.meta.url)), repo = fileURLToPath(new URL("../../", import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });
const ler = (a, f) => readFileSync(`${raiz}${a}/${f}`, "utf8"), gravar = (a, f, s) => writeFileSync(`${raiz}${a}/${f}`, s);
function trocar(a, f, de, para) { const s = ler(a, f); assert.equal(s.split(de).length, 2, `${a}/${f}: "${de}" deveria aparecer 1 vez`); gravar(a, f, s.replace(de, () => para)); }
rmSync(raiz, { recursive: true, force: true });
for (const [a, ref] of Object.entries(REFS)) {
  mkdirSync(raiz + a, { recursive: true });
  execFileSync("tar", ["-xf", "-"], { cwd: raiz + a, input: git("archive", ref, "--", ":(glob)*.js"), maxBuffer: 1 << 28 });
  gravar(a, "package.json", '{"type":"module"}\n');
}
// ---------- a junção ----------
export const LINHA_DA_JUNCAO = ["montarPista(rascunho, { quantas: 1000, campo: TAMANHO_DO_CAMPO }) };\n    if (ultima)", "montarPista(rascunho, { quantas: 1000, campo: TAMANHO_DO_CAMPO, anterior: ultima?.analise }) };\n    if (ultima)"];
{
  // blocos.js e externo.js se juntam sozinhos; no editor.js o conflito é a linha que as duas mudam: fica a da C2, com o `anterior` da F144
  cpSync(raiz + "C2", raiz + "J", { recursive: true });
  trocar("J", "editor.js", ...LINHA_DA_JUNCAO);
  const r = (() => { try { return git("merge-tree", "--write-tree", REFS.C2, REFS.L).toString(); } catch (e) { return e.stdout.toString(); } })(), arvore = r.split("\n")[0];
  const emConflito = [...new Set(r.split("\n").filter((l) => /^\d{6} [0-9a-f]+ [123]\t/.test(l)).map((l) => l.split("\t")[1]))];
  assert.deepEqual(emConflito, ["editor.js"], "o conflito esperado é só no editor.js");
  assert.equal(git("show", `${arvore}:editor.js`).toString().match(/^<<<<<<< /gm).length, 1, "um conflito só");
  for (const f of ["blocos.js", "externo.js"]) gravar("J", f, git("show", `${arvore}:${f}`));
}
// ---------- os erros plantados ----------
const plantar = (nome, de, ...trocas) => { cpSync(raiz + de, raiz + nome, { recursive: true }); for (const t of trocas) trocar(nome, ...t); };
plantar("E1", "C2", ["blocos.js", "return pista.nome === nome && pista.tema === tema ? analise :", "return true ? analise :"]);                       // o nome e o tema velhos ficam
plantar("E2", "C2", ["blocos.js", "[jogo ?? null, blocos], (_, v) => {", "[jogo ?? null, blocos], (k, v) => {\n    if (k === \"x\" || k === \"y\") return 0;"]);   // a chave não vê o lugar dos blocos
plantar("E3", "C2", ["editor.js", "outra?.chave === chave ? outra", "outra ? outra"]);                                                              // usa a penúltima sem conferir
plantar("E4", "C2", ["editor.js", "avisos: [...montada.avisos] };", "avisos: montada.avisos };"]);                                                  // os avisos de choque vão parar na guardada
plantar("E5", "C2", ["editor.js", "  montagemCompleta = null;   // (não segura a última pista montada na lista)\n", ""]);                            // voltar à lista não solta nada
plantar("E6", "C2", ["blocos.js", "{ ...analise, pista: { ...pista, nome, tema } }", "(pista.nome = nome, pista.tema = tema, analise)"]);           // escreve na pista guardada
plantar("E7", "C2", ["externo.js", "comNomeETema(montada.analise, def)", "comNomeETema(montada.analise, {})"]);                                     // o Testar perde o tema
plantar("E8", "J", ["blocos.js", "if (lados[i] === undefined || x < c.x1 - m || x > c.x2 + m || y < c.y1 - m || y > c.y2 + m) continue;", "if (true) continue;"]);
// ---------- a sonda (a mesma em todas) ----------
// (listrasDoChoque é criada uma vez por processo: sem zerar, só o primeiro dos dois quadros comparados teria os comandos dela)
const NOMES = [...Object.keys(REFS), "J", "E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8"];
for (const a of NOMES) {
  for (const f of ["editor.js", "externo.js"]) {
    const s = ler(a, f), t = s.replace(/^(import \{[^;]*?)\bmontarPista\b(?=[^;]*from "\.\/blocos\.js";)/m, "$1montarPista as montarDeVerdade");
    assert.notEqual(s, t, `${a}/${f}: import de montarPista`);
    gravar(a, f, t + `\nfunction montarPista(d, o) { globalThis.sonda?.montou("${f}", o); return montarDeVerdade(d, o); }\n`);
  }
  gravar(a, "editor.js", ler(a, "editor.js") + `export const E = { get analise() { return analise; }, set analise(v) { analise = v; }, get rascunho() { return rascunho; }, get marcados() { return marcados; }, set marcados(v) { marcados = v; }, get guardada() { return montagemCompleta; }, set guardada(v) { montagemCompleta = v; },
  get msDosEncontros() { return msDosEncontros; }, set encontros(v) { msDosEncontros = v; }, get historico() { return historico.length; }, get refeitos() { return refeitos.length; }, zerarQuadro() { ultimoDesenho = { chave: "", quando: 0, analise: null }; listrasDoChoque = null; },
  cam, quadro, abrirDefinicao, novaPista, desfazer, refazer, girarSelecao, copiar, colar, apagar, reanalisar, reanalisarRapido, mudarParametro, testar, gerarCodigo, sairDaConstrucao, fecharEditor, conferirCampo, choquesDosCanhoes, prepararSetas, conferirMarcados: mostrarPainel };\n`);
  // (a física não entra aqui: o Testar para depois de escolher a pista; fisica.mjs roda a física com ela congelada)
  trocar(a, "externo.js", "  recomecar();\n  return null;\n}\n// O QUE O TESTE", "  return null;\n}\n// O QUE O TESTE");
  gravar(a, "externo.js", ler(a, "externo.js") + "export const T = { teste, sairDoTeste, desenhar: (agora) => desenharSimples(SIM_VAZIO, 0, 1, agora) };\n");
}
console.log("árvores prontas: " + NOMES.join(" "));
