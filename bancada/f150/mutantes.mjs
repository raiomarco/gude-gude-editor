// F150: cópias da candidata com UM erro de propósito. A prova tem de acusar todas (saída 1).
// uso: node mutantes.mjs <pasta das árvores>     cria <pasta>/M-<nome>
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
const [pasta] = process.argv.slice(2);
const LIMITE = "    if (W > LADO_DA_CAMADA || H > LADO_DA_CAMADA || W < 1 || H < 1) return null;\n";
const M = {
  // zera imagem AINDA EM USO: de perto ela não cabe, mas a fábrica a entrega de novo quando o zoom volta
  "zera-em-uso": ["editor.js", LIMITE, LIMITE.replace("return null;", "{ if (feita) feita.chao.width = feita.paredes.width = 0; return null; }")],
  // zera e esquece no mesmo lugar: a imagem sai certa, mas a volta do zoom desenha a mais
  "redesenha-no-zoom": ["editor.js", LIMITE, LIMITE.replace("return null;", "{ if (feita) { feita.chao.width = feita.paredes.width = 0; feita = null; } return null; }")],
  // o Testar recusou, o editor continua na tela e a tela dele é encolhida
  "solta-na-recusa": ["editor.js", "  else soltarImagens(camadasDoEditor, tela);\n", "  soltarImagens(camadasDoEditor, tela);\n"],
  // esquece sem zerar: a memória fica para o coletor
  "so-esquece": ["editor.js", "{ feita.chao.width = feita.paredes.width = 0; feita = null; }   // (ver", "{ feita = null; }   // (ver"],
  "nao-solta-ao-testar": ["editor.js", "  else soltarImagens(camadasDoEditor, tela);\n", ""],
  "nao-solta-ao-voltar": ["externo.js", "  soltarImagens(camadasDoTeste, tela);\n", ""],
  "nao-solta-no-inicio": ["editor.js", "  buscarLista();\n  soltarImagens(camadasDoEditor, tela);\n", "  buscarLista();\n"],
};
for (const [nome, [arq, de, para]] of Object.entries(M)) {
  const fonte = readFileSync(path.join(pasta, "candidata", arq), "utf8");
  if (fonte.split(de).length !== 2) throw new Error(`mutante ${nome}: trecho não achado uma única vez`);
  const d = path.join(pasta, `M-${nome}`); rmSync(d, { recursive: true, force: true }); cpSync(path.join(pasta, "candidata"), d, { recursive: true });
  writeFileSync(path.join(d, arq), fonte.replace(de, () => para));
}
console.log(Object.keys(M).join("\n"));
