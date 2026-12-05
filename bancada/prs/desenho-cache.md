# Reaproveita texturas, atlas e miniaturas

## Rodada 4 — v2.7 em janela

Base `0741412`. A correção `0ec5ed5` reaproveita as texturas e os dois últimos atlas de bolinhas. As miniaturas com pelo menos 1.000 segmentos de parede mantêm o cache. As menores são desenhadas direto.

| Pista | Preparo com leitura (ms) | Zoom alternado com leituras (ms) | Miniatura com leitura (ms) | Zoom isolado, p95 do desenho (ms) |
| --- | ---: | ---: | ---: | ---: |
| Cima1 | 50,94 → 29,06 | 16,08 → 8,32 | 3,21 → 3,18 | 14,5 → 4,8 |
| Maratona | 46,06 → 41,62 | 15,92 → 12,05 | 69,51 → 2,09 | 33,1 → 27,3 |

Medição de 05/12/2026 no surge (RTX 4090 Laptop), com Chromium 157.0.8103.38 em ANGLE/Vulkan numa janela X11 (Xvfb), Chromium nas CPUs 4–11 com limite de 4 GiB e Node 26.13.1 na CPU 2. São três pares com ordem alternada, 1.000 bolinhas, 3D, DPR 1, câmera perto, 20 amostras e 5 quadros de aquecimento. As três primeiras colunas são medianas das médias de cada tomada. O zoom alterna entre 0,85× e 1,025×. No isolado, o p95 do intervalo de rAF foi de 33,4 → 16,7 ms na Cima1 e de 50,1 → 50,0 ms na Maratona. A GPU esteve compartilhada com outras frentes e o load de um minuto variou de 25,23 a 32,02. Um dos três pares oscilou na miniatura da Cima1 (2,390 → 3,275 ms) e no p95 do zoom isolado da Maratona (30,1 → 38,9 ms).

<details>
<summary>Os três pares, em ms</summary>

| Pista | Métrica | Par 1 | Par 2 | Par 3 |
| --- | --- | ---: | ---: | ---: |
| Cima1 | Preparo com leitura | 57,575 → 32,305 | 50,940 → 27,870 | 40,510 → 29,060 |
| Cima1 | Zoom alternado com leituras | 19,810 → 8,320 | 16,075 → 8,835 | 13,535 → 6,920 |
| Cima1 | Miniatura com leitura | 3,210 → 3,180 | 3,350 → 3,120 | 2,390 → 3,275 |
| Cima1 | Zoom isolado, p95 do desenho | 18,5 → 4,8 | 13,9 → 4,5 | 14,5 → 6,3 |
| Maratona | Preparo com leitura | 45,595 → 45,425 | 46,060 → 41,620 | 47,505 → 32,255 |
| Maratona | Zoom alternado com leituras | 16,935 → 14,270 | 15,690 → 12,050 | 15,920 → 8,920 |
| Maratona | Miniatura com leitura | 69,505 → 2,480 | 66,985 → 2,090 | 70,430 → 1,820 |
| Maratona | Zoom isolado, p95 do desenho | 30,1 → 38,9 | 33,1 → 27,3 | 39,1 → 25,5 |

</details>

**Miniatura.** Em `c772c8a`, desenhar a miniatura cacheada da Cima1 custou 0,25 ms no perfil. A leitura levou 21,57 ms, dos quais 21,11 ms em `ReadbackImagePixels`, com espera pela fila da GPU. A leitura da miniatura era a primeira espera pela GPU depois do preparo, pois as leituras das texturas compartilhadas já ocorriam na CPU. Ao manter as texturas aceleradas, a espera volta para a etapa de leitura de texturas. No cartão visível e com cache frio, copiar a miniatura da Cima1 também custava mais que desenhar direto. No controle sem leitura, a mediana das médias por cartão ficou em 0,200 → 0,215 ms na Cima1. Na Maratona, a primeira cópia acrescentou cerca de 1 ms ao trecho síncrono (15,835 → 16,840 ms), com o p95 de rAF empatado (33,4 → 33,3 ms).

**Zoom com leituras.** As leituras repetidas das texturas do cache disparavam a troca de rasterização para a CPU. No controle que mudou só o contexto das texturas para `willReadFrequently: false`, o quadro combinado passou de 19,64 para 6,60 ms na Cima1 e de 22,40 para 10,58 ms na Maratona. No traço com as duas alterações de contexto, o `ReadbackImagePixels` durante o zoom caiu de 12/12 quadros para 0/12 nas duas pistas. O ensaio combinado continua lendo as mesmas texturas e pixels. [Heurística do Chromium](https://chromium.googlesource.com/chromium/src/+/4cbf20c05b9ce212a82cf766f1958acc62146ac5/third_party/blink/renderer/modules/canvas/canvas2d/base_rendering_context_2d.cc#502)

**Provas.** 448 quadros 2D e 3D e 162 quadros com queda de blocos reproduziram os pixels da v2.7 em headless. As 32 miniaturas em DPR 1 e 2, com a primeira abertura e a repetição, coincidiram em headless e em janela. As referências de quadros são `bancada/referencia-0741412-desenho.json` e `bancada/referencia-0741412-queda-pixels.json`, na branch `med/janela`.

**Reproduzir.** Use `bancada/desenho.mjs` da branch `med/janela` com `--base 0741412 --alvo 0ec5ed5 --raster gpu --pistas cima1,cima4 --bolinhas 1000 --cameras perto --modos 3d --dpr 1 --quadros 20 --aquecer 5 --repeticoes 3`. As ações são `--acao preparo` e `--acao medir --zoom-alternado`. Os parâmetros do navegador e o ambiente estão em `bancada/janela/medir.sh` e `bancada/janela/chromium.sh`.

**Reversão.** `git revert 0ec5ed5` volta ao cache anterior. As rodadas anteriores abaixo registram as medições em headless.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `849d114`.

`liberarDesenho` limpa o estado 3D e `guardarPistaToda` pré-carrega ladrilhos para o modo M. O PR reutiliza o piso 2D com câmera parada e guarda caminhos, atlas e miniaturas. O Testar da v2.5 continua pintando o fundo 2D a cada quadro. Aplicação limpa em `desenho.js`, `editor.js` e `externo.js`. O fechamento inclui os atlas guardados por zoom na rotina `liberarDesenho`.

**A/B em 03/12/2026.** Tempo de desenho no simples 13,83 → 0,81 ms/quadro, redução de 94,1%. No 3D 11,94 → 11,97 ms/quadro, dentro da variação. Maratona inteira, 1.000 bolinhas, DPR 1, 45 quadros e 20 de aquecimento. Três pares com ordem alternada. Load1 6,14–6,37. Uma tomada anterior oscilou no 3D e ficou registrada no recibo.

**Prova.** 384/384 quadros sem queda, 162/162 com queda e 16/16 miniaturas, com cache frio e quente. Três PNGs do arrasto ficaram iguais. O fechamento zerou dois atlas guardados, além de seis ladrilhos fixos, após a prova com zoom móvel.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

O Testar guarda os caminhos do chão, das paredes e dos postes. No simples, reaproveita o fundo com a câmera parada. Texturas, atlas e miniaturas prontas também são reutilizados.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **simples 8,52 → 0,95 ms/quadro, 3d 11,03 → 10,81 ms/quadro.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,43–3,10 / 3,22–3,47 / 3,35–3,44.

Maratona inteira, 1.000 bolinhas e DPR 1. Três pares de 45 quadros depois de 20 de aquecimento.

**Prova.** 504 pares de quadros idênticos no simples e no 3D (DPR 1 e 2), com oficiais, portal, Apocalipse e canhões. Mais 16 pares de miniaturas idênticos, incluindo ambos os temas e o cache frio e quente.

**Reversão.** `git revert 7208fd4`. **PR 1.** Sem conflito novo. As três chamadas de miniatura em `editor.js` ficam fora dos trechos que o PR 1 altera.
