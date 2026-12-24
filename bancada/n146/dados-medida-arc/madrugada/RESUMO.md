# N146 na madrugada, no arc

**PRAZO: chegou a hora de parar**

A leitura e a decisão ficam para a liderança. Regra: `RODAR.md`, sem mudança. Tempos em ms, menos «quadros perdidos». Diferença positiva = a candidata é mais rápida.

## Controles

- controle igual: REPROVADO: o controle igual acusou PIORA em refazer: até o quadro (ms)
- controle igual 2: passou
- controle atraso: passou

## F147

| Pista | CPU | Ação | Base | Candidata | Diferença | Ruído | A favor | Acima do ruído | Inválidas | Veredito |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| cima1 | 4× | girar: até o quadro (ms) | 19.71 | 22.06 | -2.37 | 1.09 | 1 de 8 | 0 | 0 | PIORA |
| cima1 | 4× | girar: análise (ms) | 7.46 | 10.00 | -2.45 | 0.40 | 0 de 8 | 0 | 0 | PIORA |
| cima1 | 4× | desfazer: até o quadro (ms) | 18.87 | 14.39 | 4.50 | 1.10 | 8 de 8 | 8 | 0 | GANHO |
| cima1 | 4× | desfazer: análise (ms) | 6.41 | 0.70 | 5.69 | 0.77 | 8 de 8 | 8 | 0 | ruído ou sem ganho pela regra |
| cima1 | 4× | refazer: até o quadro (ms) | 20.16 | 14.36 | 5.58 | 1.46 | 8 de 8 | 8 | 0 | GANHO |
| cima1 | 4× | refazer: análise (ms) | 7.16 | 0.75 | 6.40 | 0.28 | 8 de 8 | 8 | 0 | ruído ou sem ganho pela regra |
| cima1 | 4× | tema: até o quadro (ms) | 16.29 | 11.06 | 5.43 | 1.09 | 8 de 8 | 8 | 0 | GANHO |
| cima1 | 4× | tema: análise (ms) | 6.13 | 0.68 | 5.46 | 0.46 | 8 de 8 | 8 | 0 | ruído ou sem ganho pela regra |
| cima1 | 1× | girar: até o quadro (ms) | 11.52 | 11.69 | -0.07 | 0.30 | 4 de 8 | 1 | 10 | ruído ou sem ganho pela regra |
| cima1 | 1× | girar: análise (ms) | 1.39 | 2.10 | -0.67 | 0.09 | 0 de 8 | 0 | 10 | PIORA |
| cima1 | 1× | desfazer: até o quadro (ms) | 11.94 | 11.91 | -0.10 | 0.33 | 3 de 8 | 1 | 10 | ruído ou sem ganho pela regra |
| cima1 | 1× | desfazer: análise (ms) | 1.32 | 0.15 | 1.17 | 0.08 | 8 de 8 | 8 | 10 | ruído ou sem ganho pela regra |
| cima1 | 1× | refazer: até o quadro (ms) | 11.91 | 11.76 | 0.11 | 0.24 | 4 de 8 | 3 | 10 | ruído ou sem ganho pela regra |
| cima1 | 1× | refazer: análise (ms) | 1.29 | 0.16 | 1.14 | 0.07 | 8 de 8 | 8 | 10 | ruído ou sem ganho pela regra |
| cima1 | 1× | tema: até o quadro (ms) | 10.99 | 10.98 | -0.11 | 0.31 | 3 de 8 | 1 | 10 | ruído ou sem ganho pela regra |
| cima1 | 1× | tema: análise (ms) | 1.16 | 0.15 | 1.01 | 0.11 | 8 de 8 | 8 | 10 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | girar: até o quadro (ms) | 449.87 | 458.65 | -6.71 | 34.34 | 3 de 8 | 0 | 1 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | girar: análise (ms) | 361.13 | 374.69 | -12.45 | 36.45 | 3 de 8 | 0 | 1 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | desfazer: até o quadro (ms) | 333.86 | 22.65 | 310.88 | 9.64 | 8 de 8 | 8 | 1 | GANHO |
| tudo-caro | 4× | desfazer: análise (ms) | 255.77 | 6.13 | 249.63 | 11.06 | 8 de 8 | 8 | 1 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | refazer: até o quadro (ms) | 443.12 | 23.64 | 417.28 | 28.55 | 8 de 8 | 8 | 1 | GANHO |
| tudo-caro | 4× | refazer: análise (ms) | 365.14 | 6.30 | 358.35 | 25.58 | 8 de 8 | 8 | 1 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | tema: até o quadro (ms) | 337.74 | 81.07 | 251.98 | 14.78 | 8 de 8 | 8 | 1 | GANHO |
| tudo-caro | 4× | tema: análise (ms) | 258.15 | 6.04 | 251.83 | 14.88 | 8 de 8 | 8 | 1 | ruído ou sem ganho pela regra |
| canhoes-198 | 4× | girar: até o quadro (ms) | 622.72 | 614.32 | 22.41 | 46.85 | 5 de 6 | 0 | 3 | incompleta |
| canhoes-198 | 4× | girar: análise (ms) | 569.08 | 559.38 | 19.34 | 39.92 | 5 de 6 | 0 | 3 | incompleta |
| canhoes-198 | 4× | desfazer: até o quadro (ms) | 594.06 | 368.96 | 223.69 | 8.69 | 6 de 6 | 6 | 3 | incompleta |
| canhoes-198 | 4× | desfazer: análise (ms) | 540.25 | 342.76 | 196.93 | 5.61 | 6 de 6 | 6 | 3 | incompleta |
| canhoes-198 | 4× | refazer: até o quadro (ms) | 602.18 | 365.62 | 232.54 | 23.45 | 6 de 6 | 6 | 3 | incompleta |
| canhoes-198 | 4× | refazer: análise (ms) | 550.61 | 341.69 | 204.97 | 22.68 | 6 de 6 | 6 | 3 | incompleta |
| canhoes-198 | 4× | tema: até o quadro (ms) | 595.26 | 398.21 | 197.40 | 17.96 | 6 de 6 | 6 | 3 | incompleta |
| canhoes-198 | 4× | tema: análise (ms) | 536.04 | 338.85 | 199.28 | 16.02 | 6 de 6 | 6 | 3 | incompleta |

## F146

| Pista | CPU | Ação | Base | Candidata | Diferença | Ruído | A favor | Acima do ruído | Inválidas | Veredito |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| cima1 | 4× | reta: evento (ms) | 5.29 | 3.31 | 1.89 | 0.68 | 8 de 8 | 8 | 2 | GANHO |
| cima1 | 4× | reta: entre quadros (ms) | 9.60 | 9.59 | 0.00 | 0.05 | 5 de 8 | 1 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | reta: entre quadros P95 (ms) | 10.08 | 10.13 | -0.01 | 0.05 | 4 de 8 | 1 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | reta: quadros perdidos | 2.00 | 1.00 | 1.00 | 0.00 | 7 de 8 | 6 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | turbo_solto: evento (ms) | 4.01 | 2.62 | 1.43 | 0.24 | 8 de 8 | 8 | 2 | GANHO |
| cima1 | 4× | turbo_solto: entre quadros (ms) | 9.63 | 9.60 | 0.01 | 0.07 | 6 de 8 | 1 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | turbo_solto: entre quadros P95 (ms) | 10.10 | 10.12 | -0.00 | 0.02 | 4 de 8 | 0 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | turbo_solto: quadros perdidos | 0.00 | 0.00 | 0.00 | 0.00 | 0 de 8 | 0 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | canhao: evento (ms) | 5.00 | 3.48 | 1.61 | 0.22 | 8 de 8 | 8 | 2 | GANHO |
| cima1 | 4× | canhao: entre quadros (ms) | 9.62 | 9.61 | -0.01 | 0.06 | 4 de 8 | 2 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | canhao: entre quadros P95 (ms) | 10.14 | 10.09 | 0.06 | 0.12 | 6 de 8 | 1 | 2 | ruído ou sem ganho pela regra |
| cima1 | 4× | canhao: quadros perdidos | 0.00 | 0.00 | 0.00 | 0.00 | 1 de 8 | 0 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | reta: evento (ms) | 122.44 | 64.44 | 58.12 | 7.25 | 8 de 8 | 8 | 2 | GANHO |
| tudo-caro | 4× | reta: entre quadros (ms) | 306.36 | 185.06 | 124.32 | 5.29 | 8 de 8 | 8 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | reta: entre quadros P95 (ms) | 587.53 | 1058.20 | -466.33 | 231.67 | 0 de 8 | 0 | 2 | PIORA |
| tudo-caro | 4× | reta: quadros perdidos | 127.25 | 121.75 | 5.75 | 2.00 | 8 de 8 | 5 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | turbo_solto: evento (ms) | 126.71 | 65.46 | 60.64 | 5.24 | 8 de 8 | 8 | 2 | GANHO |
| tudo-caro | 4× | turbo_solto: entre quadros (ms) | 320.40 | 195.18 | 126.03 | 9.03 | 8 de 8 | 8 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | turbo_solto: entre quadros P95 (ms) | 651.06 | 1113.82 | -468.55 | 434.97 | 0 de 8 | 0 | 2 | PIORA |
| tudo-caro | 4× | turbo_solto: quadros perdidos | 126.00 | 122.75 | 4.50 | 3.00 | 8 de 8 | 5 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | canhao: evento (ms) | 138.55 | 73.77 | 66.45 | 7.19 | 8 de 8 | 8 | 2 | GANHO |
| tudo-caro | 4× | canhao: entre quadros (ms) | 301.36 | 243.51 | 56.13 | 33.23 | 6 de 8 | 4 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | canhao: entre quadros P95 (ms) | 1079.17 | 817.03 | -1.42 | 755.63 | 4 de 8 | 1 | 2 | ruído ou sem ganho pela regra |
| tudo-caro | 4× | canhao: quadros perdidos | 128.00 | 122.75 | 5.75 | 4.50 | 8 de 8 | 4 | 2 | ruído ou sem ganho pela regra |
| canhoes-198 | 4× | reta: evento (ms) | 434.52 | 219.71 | 218.58 | 37.04 | 8 de 8 | 3 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 5 |
| canhoes-198 | 4× | reta: entre quadros (ms) | 269.21 | 191.73 | 68.01 | 20.19 | 7 de 8 | 2 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 5 |
| canhoes-198 | 4× | reta: entre quadros P95 (ms) | 2193.29 | 2073.99 | 142.18 | 149.93 | 8 de 8 | 0 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 5 |
| canhoes-198 | 4× | reta: quadros perdidos | 161.00 | 138.00 | 24.25 | 11.50 | 8 de 8 | 3 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 5 |
| canhoes-198 | 4× | turbo_solto: evento (ms) | 420.26 | 222.78 | 198.99 | 11.77 | 8 de 8 | 0 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 8 |
| canhoes-198 | 4× | turbo_solto: entre quadros (ms) | 261.70 | 161.50 | 101.70 | 20.24 | 8 de 8 | 0 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 8 |
| canhoes-198 | 4× | turbo_solto: entre quadros P95 (ms) | 2121.53 | 2045.24 | 67.89 | 66.71 | 7 de 8 | 0 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 8 |
| canhoes-198 | 4× | turbo_solto: quadros perdidos | 155.75 | 138.50 | 17.25 | 7.50 | 8 de 8 | 0 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 8 |
| canhoes-198 | 4× | canhao: evento (ms) | 434.23 | 220.46 | 213.66 | 10.32 | 8 de 8 | 2 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 6 |
| canhoes-198 | 4× | canhao: entre quadros (ms) | 261.86 | 256.03 | -14.17 | 59.31 | 4 de 8 | 0 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 6 |
| canhoes-198 | 4× | canhao: entre quadros P95 (ms) | 2190.04 | 1804.20 | 376.01 | 41.36 | 8 de 8 | 2 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 6 |
| canhoes-198 | 4× | canhao: quadros perdidos | 160.00 | 136.50 | 21.00 | 2.00 | 8 de 8 | 2 | 3 | ruído ou sem ganho pela regra; encontros diferentes em 6 |

## F145

| Pista | CPU | Ação | Base | Candidata | Diferença | Ruído | A favor | Acima do ruído | Inválidas | Veredito |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| maratona | 4× | sem rodada válida | | | | | 0 | | 0 | não medida |
| tudo-caro | 4× | sem rodada válida | | | | | 0 | | 0 | não medida |
| longa | 4× | sem rodada válida | | | | | 0 | | 0 | não medida |

## Pioras acima do ruído

- F147 cima1 CPU 4x, girar: até o quadro (ms): 19.71 → 22.06 (ruído 1.09, 8 rodadas)
- F147 cima1 CPU 4x, girar: análise (ms): 7.46 → 10.00 (ruído 0.40, 8 rodadas)
- F147 cima1 CPU 1x, girar: análise (ms): 1.39 → 2.10 (ruído 0.09, 8 rodadas)
- F146 tudo-caro CPU 4x, reta: entre quadros P95 (ms): 587.53 → 1058.20 (ruído 231.67, 8 rodadas)
- F146 tudo-caro CPU 4x, turbo_solto: entre quadros P95 (ms): 651.06 → 1113.82 (ruído 434.97, 8 rodadas)

## Incompleto ou não medido

- F147 canhoes-198 CPU 4x: 6 de 8 rodadas válidas
- F145 maratona CPU 4x: 0 de 8 rodadas válidas
- F145 tudo-caro CPU 4x: 0 de 8 rodadas válidas
- F145 longa CPU 4x: 0 de 8 rodadas válidas
- F145: o roteiro mede só o cálculo das setas; o arrasto de grupo não é medido por ele
