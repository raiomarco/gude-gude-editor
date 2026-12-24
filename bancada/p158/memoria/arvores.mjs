// P158, prova 5: V = v2.97; R = aud/integracao-28; S = R que solta a penúltima montagem ao Testar. uso (na raiz do repo): node bancada/p158/memoria/arvores.mjs
import assert from "node:assert/strict"; import { execFileSync } from "node:child_process"; import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const raiz = new URL("arvores/", import.meta.url).pathname, trocar = (s, de, para) => { assert.equal(s.split(de).length, 2, de); return s.replace(de, () => para); };
for (const [a, ref] of [["V", "d0b95eca"], ["R", "36c9993c"], ["S", "36c9993c"]]) {
  mkdirSync(raiz + a, { recursive: true }); execFileSync("tar", ["-x", "-C", raiz + a], { input: execFileSync("git", ["archive", ref, "--", ":(glob)*.js"], { maxBuffer: 1 << 28 }) });
  writeFileSync(raiz + a + "/package.json", '{"type":"module"}\n');
  let e = readFileSync(raiz + a + "/editor.js", "utf8"), x = readFileSync(raiz + a + "/externo.js", "utf8");
  if (a === "S") { const l = e.split("\n").find((q) => q.startsWith("  if (!podeTestar(analise)) { recado(`Para testar")); e = trocar(e, l, l + "\n  montagemCompleta.outra = null;"); }
  writeFileSync(raiz + a + "/editor.js", e + "\nexport const E = { get rascunho() { return rascunho; }, get guardada() { return montagemCompleta; }, get analise() { return analise; }, abrirDefinicao, reanalisar: () => reanalisar(), testar, quadro };\n");
  writeFileSync(raiz + a + "/externo.js", trocar(x, "  recomecar();\n  return null;\n}\n// O QUE O TESTE", "  return null;\n}\n// O QUE O TESTE") + "\nexport const T = { teste, sairDoTeste, desenhar: (sim, agora) => desenharSimples(sim, 0, 1, agora) };\n");
}
console.log("árvores prontas: V R S");
