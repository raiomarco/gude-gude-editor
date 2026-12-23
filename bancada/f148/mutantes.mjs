// F148: cópias da árvore nova com UM erro de propósito. Cada prova tem de acusar as suas (saída 1).
// uso: node mutantes.mjs <pasta das árvores>     cria <pasta>/M-<nome>
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
const [pasta] = process.argv.slice(2);
const M = {
  // prova 1 (choques.mjs)
  "choques-nao-zera": ["choques-cache", "editor.js", "  voosAnteriores.clear();\n  rascunho = null;\n  mostrarLista();", "  rascunho = null;\n  mostrarLista();"],
  "choques-zera-antes": ["choques-cache", "editor.js", "function sairDaConstrucao() {\n", "function sairDaConstrucao() {\n  voosAnteriores.clear();\n"],
  "choques-chave-frouxa": ["choques-cache", "editor.js", "const voo = antes && chave.every((v, i) => Object.is(v, antes.chave[i])) ?", "const voo = antes ?"],
  // prova 2 (voltar.mjs)
  "voltar-sem-aviso": ["reuso-editor", "editor.js", '    recado("Voltou do teste.", "ok");\n', ""],
  "voltar-sem-quadro": ["reuso-editor", "editor.js", "    requestAnimationFrame(quadro);\n    recado(", "    recado("],
  "voltar-sem-montagem": ["reuso-editor", "editor.js", "  }, montagemCompleta);", "  });"],
  // prova 3 (texturas.mjs)
  "temas-tres": ["desenho-cache", "desenho.js", "const LIMITE_DE_TEMAS = 2;", "const LIMITE_DE_TEMAS = 3;"],
  "temas-fila": ["desenho-cache", "desenho.js", "  TEXTURAS_DO_TEMA.delete(v.tema); TEXTURAS_DO_TEMA.set(v.tema, doTema);", "  TEXTURAS_DO_TEMA.set(v.tema, doTema);"],
  "temas-zera": ["desenho-cache", "desenho.js", "  if (TEXTURAS_DO_TEMA.size > LIMITE_DE_TEMAS) TEXTURAS_DO_TEMA.delete(TEXTURAS_DO_TEMA.keys().next().value);", "  if (TEXTURAS_DO_TEMA.size > LIMITE_DE_TEMAS) { const [t, q] = TEXTURAS_DO_TEMA.entries().next().value; TEXTURAS_DO_TEMA.delete(t); for (const c of [q.base, q.manchas]) if (c) c.width = c.height = 0; }"],
  "temas-nao-esquece": ["desenho-cache", "desenho.js", "TEXTURAS_DO_PISO.clear(); TEXTURAS_DO_TEMA.clear();", "TEXTURAS_DO_PISO.clear();"],
};
for (const [nome, [arvore, arq, de, para]] of Object.entries(M)) {
  const fonte = readFileSync(path.join(pasta, arvore, arq), "utf8");
  if (fonte.split(de).length !== 2) throw new Error(`mutante ${nome}: trecho não achado uma única vez`);
  const d = path.join(pasta, `M-${nome}`); rmSync(d, { recursive: true, force: true }); cpSync(path.join(pasta, arvore), d, { recursive: true });
  writeFileSync(path.join(d, arq), fonte.replace(de, () => para));
}
console.log(Object.keys(M).join("\n"));
