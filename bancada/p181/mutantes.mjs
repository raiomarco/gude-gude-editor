// E177: erros plantados (controles). Cada um acusa nos modos em que o trecho alterado roda.
// - m-zona, m-piso, m-vizinha: em confirmarCelula -> aparecem em nunca, sorteio e celulas; NÃO podem aparecer em cheia.
// - m-preencher: em preencherLinha -> aparece em cheia, sorteio e celulas; NÃO pode aparecer em nunca.
// - m-linha: em etapas (pula a 8ª linha do bloco) -> aparece SÓ em celulas; NÃO muda a física (célula 0 = conta exata).
const CONF = "  const valor = refazerCelula(sim, c, i, j);\n  c.valores[k] = valor;\n";
const PREENCHE = "          valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;\n";
export const MUTANTES = {
  "m-zona": [CONF, CONF + "  if (valor >= 4 && k % 97 === 0) c.valores[k] -= 2;\n"],
  "m-piso": [CONF, CONF + "  c.valores[k] |= 1;\n"],
  "m-vizinha": ["  const valor = refazerCelula(sim, c, i, j);\n", "  const valor = refazerCelula(sim, c, Math.min(c.nx - 1, i + 1), j);\n"],
  "m-preencher": [PREENCHE, PREENCHE + "          if (achada > 0 && (i * 31 + j) % 97 === 0) valores[base + deslocamento + i - i0] -= 2;\n"],
  "m-linha": ["for (let n = 0; n < LADO_DO_BLOCO; n++) { preencherLinha", "for (let n = 0; n < LADO_DO_BLOCO - 1; n++) { preencherLinha"],
};
export function plantar(fonte, nome) {
  const [de, para] = MUTANTES[nome];
  if (fonte.split(de).length !== 2) throw new Error(`${nome}: o trecho não aparece exatamente uma vez`);
  return fonte.replace(de, () => para);
}
