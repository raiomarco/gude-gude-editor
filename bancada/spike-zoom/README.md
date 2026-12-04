# Pirâmide da pista no Testar 3D

Spike local de 04/12/2026 sobre `otimizado-2.7` (`40fba21`). A v2.5 já guardava ladrilhos de longe no carregamento do modo M (`MAXIMO_GUARDADO`), mecanismo mantido na v2.7. O spike reaproveita o pintor da plataforma num Worker e guarda três imagens da pista inteira. A maior tem até 4.096 px por eixo e aproximadamente 6 MP. As outras têm metade e um quarto da resolução em cada eixo.

Durante o movimento da câmera, o Testar usa os ladrilhos nítidos se já cobrem a tela. Se faltar algum, copia da pirâmide a região visível, na escala disponível mais próxima que cubra a resolução da tela, ou na maior escala. Após 120 ms sem movimento, o gerador original volta a preencher o cache. A troca para os ladrilhos acontece assim que todos os visíveis estão prontos. Cenário, sombra externa, bolinhas e elementos animados continuam sendo compostos a cada quadro. Até a montagem acabar, ou se o Worker falhar, vale o desenho original.

## Medição

Roteiros da F25 no surge, com 1.000 bolinhas, passo fixo de física e sem queda de blocos. Duas rodadas por combinação, alternando base e spike. Chromium com ANGLE/Vulkan na RTX 4090 Laptop, CPUs 16–17, escopo de 4 GiB e Node na CPU 18. A pirâmide foi montada antes dos gestos. Pico e p95 medem o tempo síncrono do desenho no meio de cada trecho do gesto, como na bancada de câmera. O tempo de entrega dos eventos pelo Playwright entra no intervalo de RAF e fica no JSONL.

| Pista | DPR | Gesto | Base pico / p95 (ms) | Spike pico / p95 (ms) | Pico depois do gesto base → spike (ms) |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Pan | 15,7 / 14,1 | 15,1 / 13,3 | 17,2 → 15,2 |
| Maratona | 1 | Zoom | 158,2 / 54,5 | 25,5 / 17,0 | 19,4 → 14,9 |
| Maratona | 1 | Pinça | 116,3 / 98,1 | 13,0 / 10,0 | 13,4 → 15,7 |
| Maratona | 2 | Pan | 62,8 / 52,5 | 45,9 / 36,1 | 45,3 → 48,8 |
| Maratona | 2 | Zoom | 240,8 / 153,4 | 39,0 / 36,1 | 29,4 → 19,8 |
| Maratona | 2 | Pinça | 141,1 / 75,8 | 20,0 / 19,1 | 23,7 → 24,5 |
| Longa | 1 | Pan | 20,2 / 15,8 | 16,5 / 14,0 | 13,4 → 28,5 |
| Longa | 1 | Zoom | 137,4 / 83,7 | 60,9 / 41,5 | 14,1 → 11,3 |
| Longa | 1 | Pinça | 140,5 / 108,0 | 8,9 / 8,7 | 11,3 → 9,2 |
| Longa | 2 | Pan | 64,6 / 55,7 | 36,0 / 34,8 | 47,7 → 60,5 |
| Longa | 2 | Zoom | 395,8 / 212,0 | 132,6 / 107,7 | 14,3 → 18,0 |
| Longa | 2 | Pinça | 87,5 / 68,4 | 18,4 / 18,2 | 21,1 → 14,0 |

O custo de voltar à imagem nítida aparece também na pausa curta ao terminar de abrir o zoom da Longa em DPR 2. O pico nessa pausa foi de 95,9 → 118,1 ms, antes dos 32 quadros finais da tabela.

| Pista | Níveis em pixels | Bitmaps RGBA | Montagem até receber os bitmaps |
| --- | --- | --- | --- |
| Maratona | 295 × 409, 590 × 817, 1.179 × 1.633 | 10,1 MB (9,64 MiB) | 1,71–1,74 s |
| Longa | 470 × 421, 939 × 842, 1.877 × 1.684 | 16,6 MB (15,83 MiB) | 1,41–1,54 s |

Nas amostras por processo, `nvidia-smi pmon` mostrou 16 MiB de VRAM no processo GPU do Chromium antes da montagem, após a montagem e durante o zoom próximo, tanto na base quanto no spike. A leitura não detectou aumento nessas amostras. A conta dos bitmaps é o volume RGBA retido e o pico das superfícies de trabalho do Worker fica pendente.

O spike reduz os travamentos do fundo ao movimentar a câmera. Na Longa em DPR 2, a curva de custo da aproximação seguiu parecida com a base, mesmo com a pirâmide em uso. A reconstrução do atlas de bolinhas a cada mudança de tamanho é a primeira hipótese para esse custo. Vale perfilar o atlas, antecipar os ladrilhos exatos que vão entrar na tela e colocar a rasterização dos faltantes fora do quadro que os exibe. O formato esticado atual suaviza o gesto ao custo de perder o detalhe de perto.

## Diferença de imagem

A captura roda à parte, com o relógio lógico da F25. Cada par tem a mesma pose e o mesmo passo. A porcentagem usa o quadro todo em resolução nativa e conta qualquer diferença RGBA. As capturas com a câmera parada foram feitas 32 quadros após terminar o roteiro e 40 quadros após voltar à pose próxima.

| Pista | DPR | Aproximação no meio | Aproximação perto | Parada aberta | Parada perto |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | 11,827% · 130/128/125/0 | [5,267% · 143/143/137/0](comparacoes/cima4-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-perto.png) |
| Maratona | 2 | 11,975% · 162/161/155/0 | [5,236% · 143/143/137/0](comparacoes/cima4-2-durante-perto.png) | [0,204% · 1/2/1/0](comparacoes/cima4-2-parado-aberto.png) | [0,111% · 2/2/2/0](comparacoes/cima4-2-parado-perto.png) |
| Longa | 1 | 18,088% · 101/97/93/0 | [13,206% · 125/124/118/0](comparacoes/longa-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-perto.png) |
| Longa | 2 | 18,228% · 111/109/105/0 | [13,018% · 126/124/118/0](comparacoes/longa-2-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-perto.png) |

Cada célula mostra a proporção de pixels diferentes e as diferenças máximas em R/G/B/A (0–255). O Testar já havia retornado aos ladrilhos nítidos nas oito capturas com a câmera parada. Seis ficaram idênticas. Na Maratona em DPR 2 ficou um resíduo de até 2 níveis por canal. O controle da base contra ela mesma em DPR 2 deu 0% nas quatro capturas. A causa da diferença residual do spike continua em aberto.

Dados brutos em [medidas.jsonl.gz](medidas.jsonl.gz), [pixels.jsonl.gz](pixels.jsonl.gz) e [controle A/A](controle.jsonl.gz). A checagem da interface abriu o código da Longa no editor, acionou Testar → 3D, aplicou a roda, observou o retorno aos ladrilhos e conferiu a liberação da pirâmide ao alternar para 2D e sair com Esc.

## Reproduzir

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh > medidas.jsonl
python3 bancada/spike-zoom/resumir.py medidas.jsonl
mkdir -p capturas
bancada/spike-zoom/carga.sh --roteiros zoom --repeticoes 1 --imagens capturas --memoria > pixels.jsonl
python3 bancada/spike-zoom/resumir.py pixels.jsonl capturas comparacoes
```

Para o controle, use `--controle --pistas cima4 --dpr 2` no comando de captura. Os dois lados carregam o mesmo commit da base.
