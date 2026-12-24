# I156: imagem da abertura (A) e das setas do sentido (B)

| Prova | Base | Candidata | Cenas iguais | Resultado |
|---|---|---|---|---|
| A, `modulepreload` | `d0b95eca` | `d8a0f602` | 15 de 16 | sem conclusão só na tela inicial crua, DPR 1 |
| B, `prepararSetas` | `d0b95eca` | `c73eca2c` | 170 de 170 | passou |

Medido em 24/12/2026, macOS, headless shell do Playwright, canvas por software.

- **Relógio:** `performance.now`, `requestAnimationFrame` e `Math.random` são do roteiro. Os dois lados dão o mesmo número de quadros e de passos.
- **Lados:** V (base), C (candidata), V2 (base de novo), X (candidata com 1 pixel plantado), M (só na B: seta da primeira zona onde duas se cruzam). Em duas cenas da A o controle planta 2 pixels: um no canvas e um na página.
- **Tela inicial, DPR 1:** 11 pixels variam em 1 nível de 255, na borda da caixa «Abra um Código», nos dois lados. As taxas estão em `inicial.jsonl`. Escondida e mostrada de novo, a tela fica igual em 80 de 80 fotos.
- **Sondas:** o `editor.js` servido leva uma sonda no fim, e cada `.js`, um contador de execução, iguais nos dois lados.

```bash
export PLAYWRIGHT_CORE=<.../playwright-core/index.mjs> CHROMIUM=<.../chrome-headless-shell>
node bancada/i156/roteiro.mjs A saida.jsonl --dpr 1 --png /tmp/png          # e --dpr 2
node bancada/i156/roteiro.mjs B saida.jsonl --pista cima4 --dpr 1           # cima1, cima4, tudo-caro, canhoes-198
node bancada/i156/roteiro.mjs rede saida.jsonl --dpr 1                      # pedidos, execuções, console e o preload que não existe
node bancada/i156/inicial.mjs saida.jsonl 1 no-store 20                     # as taxas da tela inicial
```
