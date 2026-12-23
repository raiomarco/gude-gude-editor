// F143b: erros plantados. Cada um tem de ser acusado pela prova indicada; se passar, a prova está cega.
// Os três primeiros mexem só na confirmação sob demanda (por isso valem no modo `nunca`); o quarto, no preenchimento por linha.
const CONFIRMA = "  c.valores[k] = refazerCelula(sim, c, Math.floor((x - c.x1) / LADO), Math.floor((y - c.y1) / LADO));\n";
export const MUTANTES = {
  // a zona anterior da lista, em 1 a cada 97 células
  "m-zona": [CONFIRMA, CONFIRMA + "  if (c.valores[k] >= 4 && k % 97 === 0) c.valores[k] -= 2;\n"],
  // diz «tem piso» também na borda e fora dele: quem devia cair não cai
  "m-piso": [CONFIRMA, CONFIRMA + "  c.valores[k] |= 1;\n"],
  // classifica a célula da direita e guarda nesta
  "m-vizinha": [CONFIRMA, CONFIRMA.replace("Math.floor((x - c.x1) / LADO)", "Math.min(c.nx - 1, Math.floor((x - c.x1) / LADO) + 1)")],
  // pula a última das 8 linhas de células de cada bloco. A física NÃO muda (0 = conta exata): só a prova célula a célula acusa
  "m-linha": ["for (let n = 0; n < LADO_DO_BLOCO; n++) { preencherLinha", "for (let n = 0; n < LADO_DO_BLOCO - 1; n++) { preencherLinha"],
};
export function plantar(fonte, nome) {
  const [de, para] = MUTANTES[nome];
  if (fonte.split(de).length !== 2) throw new Error(`${nome}: o trecho não aparece exatamente uma vez`);
  return fonte.replace(de, () => para);
}
