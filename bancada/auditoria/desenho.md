# A2b — por que o modo simples perde para o 3D na Maratona

**Estado em 02/12/2026.** Matriz GPU completa, com 960 execuções nas quatro pistas e cinco repetições por caso. Na Maratona, com 1.000 bolinhas, câmera toda e DPR 1, o simples fez **13,0 FPS**, e o 3D quente, **23,4 FPS**. O simples monta e rasteriza piso, paredes e recorte dos turbos em todo quadro. O 3D reaproveita os ladrilhos.

## Como foi medido

Rodada de **02/12/2026**, no surge. Base auditada `5ee5f2e` (`aud/desenho`), com o mesmo código de jogo de `c482f3f`. Chromium `157.0.8103.38` headless, CPUs 28–29 via `taskset`, 1280 × 720 CSS e semente `123456789`. A aceleração foi confirmada via CDP `SystemInfo.getInfo` com `2d_canvas`, `rasterization` e `gpu_compositing` em `enabled` e ANGLE/Vulkan na NVIDIA RTX 4090 Laptop (`620.70.6.0`). A CPU e a GPU da máquina foram compartilhadas com outras frentes. Os quantis e as faixas por repetição ajudam a ler a variação nessa máquina.

A bancada serviu os arquivos por `127.0.0.1` em porta efêmera e bloqueou requisições externas. As exportações de bancada, os contadores e as variantes existiram apenas nas respostas HTTP. O canvas visível da matriz apresenta uma simulação congelada no passo zero e interpola em 0,5. Física, placar e profiler ficam fora da matriz. O teste da corrida usa a página e física reais, com o CDP aberto em outra janela de medição. A abertura da Maratona usa a definição oficial com 276 blocos, que passa do limite de 200 do código público.

`draw` mede a chamada síncrona. `rAF` mede o intervalo até o callback seguinte e inclui a pressão de rasterização, composição e agendamento. O rAF tem piso de ~16,7 ms neste headless. Nem os tempos de chamada nem os intervalos via rAF medem o instante de exibição no monitor. As durações do trace pertencem às respectivas threads e podem se sobrepor.

## Matriz B1–B8 com Canvas acelerado

[Matriz completa em TSV](desenho-gpu-matriz.tsv), com p50/p95/p99 de `draw` e `rAF`, cadência média, faixa do p50 por repetição e contagem de faltas, ladrilhos e atlas. Para reproduzir, forneça o caminho do Playwright em `PLAYWRIGHT_MODULE` e rode `taskset -c 28,29 node bancada/auditoria/medir-desenho-gpu.mjs`. A bancada aceita `A2_PISTAS`, `A2_DPRS`, `A2_MOVIMENTOS`, `A2_IDS` e `A2_REPS`. Para repetir apenas a fase quente dos zooms perto em DPR 2, use `A2_DPRS=2 A2_IDS=B4,B8 A2_MOVIMENTOS=zoom A2_REUSAR_QUENTE=1`.

As 960 execuções geraram 296 linhas na matriz e 24.000 quadros analisados. Cada repetição tem 20 quadros após aquecimento. As variantes 3D começam com mais 10 quadros a partir de um cache de ladrilhos vazio e sombras da plataforma já preparadas. A fase `frio` mede essa primeira sequência, incluindo os quadros que já completaram os ladrilhos. A fase `fallback` reúne os 280 quadros em que o nível desejado ainda faltou após o aquecimento. O simples não usa ladrilhos.

Câmera toda usa a caixa da pista. Perto começa em zoom 0,8 na primeira bolinha. O pan usa uma trajetória senoidal de ±270 × ±135 px CSS. O zoom multiplica o zoom-base por `2^(0,58 × seno)`. O aquecimento do 3D mantém a câmera no centro e nos extremos da trajetória até estabilizar a contagem ou atingir o limite da bancada. Cada repetição começa com um cache novo. No zoom perto, DPR 2, a bancada repetiu os casos B4/B8 com um marcador de fallback por quadro. O recorte de diagnóstico reaproveitou o cache já aquecido entre repetições. Os dados frios são da matriz original. O marcador distingue os intervalos com fallback dos que usam todos os ladrilhos do nível desejado.

### Câmera parada em todas as pistas

Cada célula traz `draw` e `rAF`, em ms (`p50 / p95 / p99`). Esta seleção mostra a fase quente nas quatro pistas. A matriz TSV inclui pan e zoom em cada pista.

**DPR 1**

| Caso | cima1 | cima2 | cima3 | cima4 |
| --- | ---: | ---: | ---: | ---: |
| B1 · simples · 200 · toda | 0,4 / 0,7 / 2,2<br>16,7 / 16,7 / 16,8 | 0,4 / 0,6 / 1,8<br>16,7 / 16,8 / 16,8 | 0,7 / 0,8 / 1,0<br>16,7 / 16,7 / 16,8 | 16,1 / 18,4 / 19,2<br>66,6 / 66,7 / 66,8 |
| B2 · simples · 200 · perto | 0,4 / 0,5 / 0,5<br>16,7 / 16,8 / 16,8 | 0,4 / 0,6 / 0,7<br>16,7 / 16,7 / 16,8 | 0,7 / 0,8 / 0,8<br>16,7 / 16,8 / 16,8 | 20,1 / 22,8 / 24,4<br>33,4 / 50,0 / 50,0 |
| B3 · 3D · 200 · toda | 7,8 / 8,9 / 9,2<br>16,7 / 16,8 / 16,8 | 8,0 / 10,7 / 11,1<br>16,7 / 16,7 / 16,8 | 5,7 / 6,2 / 7,3<br>16,7 / 16,8 / 16,8 | 11,1 / 14,4 / 15,9<br>33,2 / 33,4 / 33,4 |
| B4 · 3D · 200 · perto | 13,8 / 16,0 / 16,8<br>16,7 / 16,8 / 33,3 | 13,9 / 15,3 / 15,5<br>16,7 / 33,3 / 33,4 | 21,2 / 25,5 / 27,6<br>33,3 / 33,4 / 33,4 | 33,3 / 35,9 / 37,5<br>49,9 / 50,1 / 50,1 |
| B5 · simples · 1.000 · toda | 0,7 / 0,8 / 2,2<br>16,7 / 16,8 / 16,8 | 0,6 / 0,7 / 0,7<br>16,7 / 16,7 / 16,8 | 0,9 / 1,0 / 1,1<br>16,7 / 16,8 / 16,8 | 20,1 / 21,6 / 22,0<br>83,3 / 83,4 / 83,4 |
| B6 · simples · 1.000 · perto | 0,6 / 0,7 / 0,7<br>16,7 / 16,7 / 16,8 | 0,5 / 0,7 / 2,3<br>16,7 / 16,7 / 16,8 | 0,9 / 1,1 / 1,2<br>16,7 / 16,8 / 16,8 | 19,0 / 22,1 / 23,2<br>33,4 / 50,1 / 50,1 |
| B7 · 3D · 1.000 · toda | 9,9 / 11,8 / 13,5<br>16,7 / 33,3 / 33,4 | 9,9 / 11,4 / 11,8<br>16,7 / 33,3 / 33,4 | 9,5 / 12,3 / 13,6<br>16,7 / 33,4 / 33,4 | 37,3 / 43,2 / 43,9<br>49,9 / 50,1 / 50,1 |
| B8 · 3D · 1.000 · perto | 16,7 / 24,0 / 26,0<br>33,3 / 50,0 / 50,1 | 12,9 / 15,4 / 15,7<br>33,2 / 33,4 / 33,4 | 24,8 / 28,8 / 33,5<br>33,4 / 50,1 / 50,1 | 37,9 / 41,2 / 44,3<br>66,6 / 66,7 / 66,8 |

**DPR 2**

| Caso | cima1 | cima2 | cima3 | cima4 |
| --- | ---: | ---: | ---: | ---: |
| B1 · simples · 200 · toda | 0,3 / 0,5 / 0,5<br>16,7 / 16,8 / 16,8 | 0,4 / 0,6 / 0,6<br>16,7 / 16,7 / 16,8 | 0,7 / 1,0 / 2,0<br>16,7 / 33,3 / 33,4 | 16,9 / 19,2 / 21,1<br>83,3 / 83,4 / 100,0 |
| B2 · simples · 200 · perto | 0,3 / 0,4 / 0,4<br>16,7 / 16,8 / 16,8 | 0,4 / 0,5 / 0,5<br>16,7 / 16,7 / 16,8 | 0,9 / 1,2 / 3,8<br>16,7 / 33,3 / 33,4 | 16,1 / 18,4 / 20,5<br>33,4 / 50,1 / 50,1 |
| B3 · 3D · 200 · toda | 15,2 / 17,5 / 17,6<br>33,3 / 33,4 / 33,4 | 20,0 / 23,8 / 24,6<br>33,4 / 50,0 / 50,1 | 19,1 / 22,5 / 26,9<br>49,9 / 50,1 / 66,7 | 16,5 / 23,2 / 25,9<br>33,4 / 50,1 / 66,7 |
| B4 · 3D · 200 · perto | 41,1 / 46,6 / 47,2<br>66,6 / 66,7 / 66,7 | 41,4 / 46,8 / 48,3<br>66,7 / 66,7 / 83,4 | 99,0 / 151,4 / 169,9<br>133,3 / 183,3 / 216,6 | 112,3 / 142,5 / 178,5<br>116,7 / 150,0 / 183,3 |
| B5 · simples · 1.000 · toda | 0,6 / 0,8 / 2,1<br>16,7 / 16,8 / 16,8 | 0,7 / 0,7 / 0,8<br>16,7 / 16,8 / 16,8 | 1,0 / 1,1 / 1,3<br>16,7 / 33,4 / 33,4 | 19,1 / 23,8 / 28,5<br>83,4 / 116,6 / 133,4 |
| B6 · simples · 1.000 · perto | 0,6 / 0,8 / 0,8<br>16,7 / 16,7 / 16,8 | 0,6 / 0,6 / 0,7<br>16,7 / 16,7 / 16,8 | 0,9 / 1,0 / 1,1<br>16,7 / 33,3 / 33,4 | 17,3 / 20,1 / 22,5<br>50,0 / 50,1 / 66,7 |
| B7 · 3D · 1.000 · toda | 19,5 / 22,1 / 23,0<br>33,4 / 50,0 / 50,1 | 23,9 / 27,4 / 29,2<br>50,0 / 50,1 / 66,7 | 25,0 / 28,2 / 30,2<br>66,6 / 66,7 / 66,8 | 46,3 / 51,0 / 51,2<br>50,0 / 66,7 / 66,7 |
| B8 · 3D · 1.000 · perto | 42,3 / 51,2 / 58,9<br>83,3 / 100,0 / 116,7 | 40,7 / 43,2 / 43,9<br>83,3 / 83,4 / 100,1 | 103,2 / 119,5 / 131,5<br>150,0 / 183,2 / 183,4 | 136,9 / 153,5 / 176,8<br>166,6 / 183,4 / 200,0 |

### Maratona em movimento e primeira janela de ladrilhos

| DPR | Caso | Câmera | Fase | draw p50 / p95 / p99 | rAF p50 / p95 / p99 | Ladrilhos novos | Quadros com falta |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | B5 | parada | quente | 20,1 / 21,6 / 22,0 | 83,3 / 83,4 / 83,4 | 0 | 0 |
| 1 | B5 | pan | quente | 19,4 / 20,7 / 21,1 | 83,3 / 100,0 / 100,0 | 0 | 0 |
| 1 | B5 | zoom | quente | 20,9 / 24,1 / 24,9 | 83,3 / 100,0 / 100,1 | 0 | 0 |
| 1 | B6 | parada | quente | 19,0 / 22,1 / 23,2 | 33,4 / 50,1 / 50,1 | 0 | 0 |
| 1 | B6 | pan | quente | 18,5 / 20,2 / 21,8 | 33,4 / 50,1 / 50,1 | 0 | 0 |
| 1 | B6 | zoom | quente | 18,2 / 19,5 / 20,2 | 33,4 / 50,0 / 50,1 | 0 | 0 |
| 1 | B7 | parada | frio | 42,3 / 539,0 / 632,1 | 50,0 / 533,4 / 633,3 | 50 | 15 |
| 1 | B7 | parada | quente | 37,3 / 43,2 / 43,9 | 49,9 / 50,1 / 50,1 | 0 | 0 |
| 1 | B7 | pan | frio | 35,8 / 474,0 / 492,8 | 49,9 / 483,2 / 499,9 | 43 | 12 |
| 1 | B7 | pan | quente | 31,8 / 36,3 / 37,2 | 33,3 / 50,0 / 50,1 | 0 | 0 |
| 1 | B7 | zoom | frio | 47,2 / 514,0 / 576,9 | 50,0 / 516,7 / 583,3 | 44 | 50 |
| 1 | B7 | zoom | quente | 32,1 / 47,2 / 48,2 | 49,9 / 50,1 / 66,7 | 0 | 0 |
| 1 | B8 | parada | frio | 52,8 / 148,6 / 154,5 | 83,3 / 166,6 / 166,7 | 120 | 20 |
| 1 | B8 | parada | quente | 37,9 / 41,2 / 44,3 | 66,6 / 66,7 / 66,8 | 0 | 0 |
| 1 | B8 | pan | frio | 47,7 / 126,5 / 139,5 | 66,7 / 133,3 / 166,6 | 120 | 38 |
| 1 | B8 | pan | quente | 34,6 / 38,0 / 40,0 | 50,0 / 66,7 / 66,7 | 0 | 0 |
| 1 | B8 | zoom | frio | 76,3 / 122,0 / 137,5 | 100,0 / 133,4 / 166,6 | 72 | 50 |
| 1 | B8 | zoom | quente | 72,6 / 98,7 / 110,0 | 83,5 / 116,7 / 133,4 | 0 | 0 |
| 2 | B5 | parada | quente | 19,1 / 23,8 / 28,5 | 83,4 / 116,6 / 133,4 | 0 | 0 |
| 2 | B5 | pan | quente | 19,4 / 22,7 / 24,8 | 100,0 / 116,7 / 116,8 | 0 | 0 |
| 2 | B5 | zoom | quente | 18,7 / 22,9 / 26,4 | 83,4 / 116,6 / 133,3 | 0 | 0 |
| 2 | B6 | parada | quente | 17,3 / 20,1 / 22,5 | 50,0 / 50,1 / 66,7 | 0 | 0 |
| 2 | B6 | pan | quente | 16,1 / 17,9 / 19,0 | 49,9 / 50,1 / 50,1 | 0 | 0 |
| 2 | B6 | zoom | quente | 16,1 / 19,6 / 21,3 | 49,9 / 50,1 / 66,6 | 0 | 0 |
| 2 | B7 | parada | frio | 107,0 / 653,0 / 758,2 | 116,7 / 650,0 / 766,5 | 100 | 40 |
| 2 | B7 | parada | quente | 46,3 / 51,0 / 51,2 | 50,0 / 66,7 / 66,7 | 0 | 0 |
| 2 | B7 | pan | frio | 69,1 / 466,8 / 643,7 | 100,0 / 483,3 / 650,0 | 98 | 36 |
| 2 | B7 | pan | quente | 41,6 / 52,4 / 53,2 | 50,0 / 66,7 / 66,7 | 0 | 0 |
| 2 | B7 | zoom | frio | 64,3 / 517,7 / 784,8 | 83,3 / 550,0 / 783,3 | 73 | 50 |
| 2 | B7 | zoom | quente | 47,5 / 61,5 / 67,2 | 66,6 / 83,3 / 83,3 | 0 | 0 |
| 2 | B8 | parada | frio | 125,5 / 275,4 / 314,7 | 183,3 / 333,2 / 366,6 | 120 | 50 |
| 2 | B8 | parada | quente | 136,9 / 153,5 / 176,8 | 166,6 / 183,4 / 200,0 | 0 | 0 |
| 2 | B8 | pan | frio | 109,6 / 268,2 / 290,0 | 166,7 / 316,6 / 333,3 | 130 | 50 |
| 2 | B8 | pan | quente | 122,2 / 151,0 / 185,0 | 150,0 / 183,4 / 216,6 | 10 | 0 |
| 2 | B8 | zoom | frio | 172,2 / 249,1 / 304,0 | 233,2 / 300,0 / 350,0 | 148 | 50 |
| 2 | B8 | zoom | quente | 133,7 / 196,1 / 219,7 | 166,7 / 216,7 / 250,0 | 0 | 0 |
| 2 | B8 | zoom | fallback | 52,1 / 191,6 / 202,9 | 116,7 / 250,0 / 250,1 | 0 | 35 |

## Perfil por parte do quadro

Médias síncronas em ms/quadro, separadas do ensaio de FPS. `L.*` é a construção dos ladrilhos, já contida em plataforma. Sombras de contato são separadas de bolinhas. As sombras dos saltos no simples e os desenhos de quem ainda está dentro do canhão no 3D ficam nos respectivos blocos. Um valor arredondado a zero está abaixo da precisão desta sondagem.

| Parte | Simples DPR 1, toda | 3D DPR 1, toda quente | 3D DPR 1, perto frio | Simples DPR 2, toda | 3D DPR 2, toda quente | 3D DPR 2, perto frio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cenário e recorte inicial | 0,05 | 0,04 | 0,79 | 0,03 | 0,07 | 0,28 |
| Piso / plataforma (total) | 7,49 | 3,41 | 45,91 | 7,96 | 10,86 | 131,81 |
| Recorte do piso para turbos | 7,37 | — | — | 7,87 | — | — |
| Paredes e obstáculos | 1,50 | — | — | 1,63 | — | — |
| Postes | 0,86 | 20,45 | 0,00 | 0,90 | 28,66 | 0,00 |
| Turbos | 0,09 | 0,07 | 0,01 | 0,08 | 0,08 | 0,00 |
| Canhões e marcas de pouso | 0,23 | 1,77 | 6,67 | 0,24 | 2,00 | 6,61 |
| Funis (3D dentro de plataforma) | 0,39 | — | 0,07 | 0,43 | — | 0,07 |
| Rotores | 0,09 | 0,70 | 0,86 | 0,10 | 0,71 | 0,76 |
| Caixas e bumpers | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,02 |
| Seleção e interpolação de bolinhas | — | 0,48 | 0,97 | — | 0,61 | 0,87 |
| Bolinhas e voos | 0,32 | 2,75 | 6,26 | 0,39 | 2,86 | 11,79 |
| Atlas de bolinhas | — | 0,02 | 0,48 | — | 0,02 | 0,66 |
| Sombras externas à plataforma | — | 2,04 | 2,32 | — | 2,25 | 2,24 |
| Efeitos (quedas, mortes, chegadas, choques, cacos) | 0,00 | 0,02 | 0,01 | 0,00 | 0,00 | 0,00 |
| L. busca espacial e listas | — | — | 1,93 | — | — | 1,92 |
| L. piso e textura | — | — | 0,31 | — | — | 0,27 |
| L. paredes e pedras | — | — | 0,10 | — | — | 0,16 |
| L. postes | — | — | 0,12 | — | — | 0,05 |
| L. sombra no piso | — | — | 0,01 | — | — | 0,05 |
| L. rampa e fades | — | — | 11,01 | — | — | 12,97 |

### O simples refaz a geometria que o 3D reaproveita

**Medição sem física.** Na `cima4`, DPR 1, câmera toda, o simples gasta 20,1 ms p50 na chamada, e o 3D quente gasta 37,3 ms. O intervalo de rAF inverte a ordem, 83,3 ms no simples, 49,9 ms no 3D. Em DPR 2, a cadência média foi 11,0 FPS no simples e 18,5 FPS no 3D quente.

**Perfil do quadro.** Montar/pintar o piso e montar o clip dos turbos tomaram 14,9 ms por quadro (80,7% das partes cronometradas do simples). O bloco de bolinhas custou 0,32 ms. No 3D quente, só o topo dos postes custou 20,45 ms. A plataforma já vinha desenhada, custo de 3,41 ms para copiar os ladrilhos na vista toda.

**Teste com física.** A corrida no editor repetiu a inversão, com 6,6 FPS no simples e 8,5 FPS no 3D. A mediana da física foi 67,6 / 65,5 ms, e a do desenho 22,0 / 37,4 ms. O rAF p50 ficou em 150,0 / 116,6 ms. Em 10 s, avançou 44,2% / 56,4% da física em tempo real. O valor histórico da F4 de 11,4 / 21,7 FPS usou as CPUs 4–7, outra janela de captura e outra contenção. Esta repetição usou 28–29 e seguiu o mesmo fluxo de largada em uma janela de 10 s.

**CDP em janela separada de 3 s.** No simples, `closePath` somou 303,2 ms de tempo próprio no perfil de amostragem. No 3D, `drawImage` somou 816,6 ms. `SkCanvas::drawPath` somou 943,6 ms na thread principal do renderizador no simples e 54,3 ms no 3D. `Display::DrawAndSwap` ocorreu 19 / 25 vezes na thread de composição do processo da GPU. Os acumulados do trace e do profiler têm escalas diferentes e não são parcelas aditivas.

**Inferência.** Piso, stroke e clip complexos geram mais trabalho de paths do Canvas entre quadros. O raster e a composição deixam o rAF mais longo, mesmo quando a função do simples volta antes. O 3D monta mais imagens por quadro e reutiliza a rasterização da geometria estática. A disparidade se concentra na pista grande e na câmera toda. A física no mesmo rAF amplia a perda de cadência e atrasa o relógio do jogo nos dois modos.

A F2 (`f9305b8`, `bancada/README.md` em `exp/desenho`) mediu o mesmo padrão com outra afinidade. Em GPU, `cima4` inteira e 1.000 bolinhas, Path2D mudou o tempo médio da chamada simples de 12,73 para 1,03 ms e o rAF de 46,80 para 34,72 ms. Os caminhos continuam a ser rasterizados. A comparação F2 registrou 96 casos isolados do Path2D sem diferença de pixels.

O `chrome://gpu` registrou `Canvas: Hardware accelerated` e `Rasterization: Hardware accelerated` na mesma máquina.

## Corrida, skins e efeitos

Os estados foram produzidos com o Rapier do jogo e a semente da matriz. Em cada cenário, a medição reproduziu o passo de pico observado na janela indicada, alternando o retrato completo e o mesmo retrato sem o efeito. Sete caixas foram distribuídas na linha central da pista de ensaio. O cenário de mortes chama `eliminar` no estado físico corrente, em lotes de dez. A parede da morte pertence à corrida. Um ensaio com voos inicializados em trajetórias cruzadas exercita o choque real do motor.

| Pista | Evento | Passo | Ativos | Câmera | Modo | draw p50/p95/p99 sem | draw p50/p95/p99 com | rAF p50/p95/p99 com |
| --- | --- | ---: | ---: | --- | --- | ---: | ---: | ---: |
| cima1 | quedas | 550 | 13 | toda | 3d | 13,2 / 14,1 / 14,3 | 13,5 / 17,3 / 23,2 | 33,3 / 33,4 / 33,4 |
| cima1 | quedas | 550 | 13 | toda | simples | 0,8 / 2,0 / 2,6 | 0,8 / 2,5 / 2,6 | 16,7 / 16,7 / 16,8 |
| cima1 | quedas | 550 | 13 | perto | 3d | 16,7 / 17,9 / 18,4 | 17,2 / 18,5 / 18,6 | 33,3 / 33,4 / 33,5 |
| cima1 | quedas | 550 | 13 | perto | simples | 0,8 / 1,1 / 2,7 | 0,8 / 2,9 / 4,1 | 16,7 / 16,7 / 16,8 |
| cima1 | chegadas | 3370 | 16 | toda | 3d | 12,6 / 15,6 / 19,0 | 13,4 / 19,0 / 22,0 | 16,7 / 33,4 / 49,9 |
| cima1 | chegadas | 3370 | 16 | toda | simples | 0,6 / 0,7 / 0,7 | 0,6 / 0,7 / 2,2 | 16,7 / 16,8 / 16,8 |
| cima1 | chegadas | 3370 | 16 | perto | 3d | 17,4 / 19,6 / 21,0 | 18,3 / 20,8 / 21,3 | 16,8 / 33,4 / 33,4 |
| cima1 | chegadas | 3370 | 16 | perto | simples | 0,5 / 3,0 / 3,6 | 0,5 / 0,8 / 2,3 | 16,7 / 16,8 / 16,8 |
| cima2 | quedas | 1630 | 7 | toda | 3d | 14,8 / 16,9 / 18,8 | 15,2 / 18,5 / 22,7 | 33,3 / 33,4 / 50,0 |
| cima2 | quedas | 1630 | 7 | toda | simples | 0,8 / 2,5 / 2,6 | 0,8 / 0,9 / 2,5 | 16,7 / 16,7 / 16,8 |
| cima2 | quedas | 1630 | 7 | perto | 3d | 14,0 / 19,2 / 27,4 | 14,4 / 16,8 / 22,1 | 16,7 / 33,4 / 33,4 |
| cima2 | quedas | 1630 | 7 | perto | simples | 0,7 / 0,8 / 2,0 | 0,7 / 2,3 / 2,6 | 16,7 / 16,7 / 16,8 |
| cima3 | vooCanhao | 1763 | 4 | toda | 3d | 12,7 / 15,2 / 20,4 | 12,9 / 14,7 / 25,0 | 33,3 / 33,4 / 50,0 |
| cima3 | vooCanhao | 1763 | 4 | toda | simples | 1,1 / 1,2 / 2,8 | 1,1 / 2,7 / 2,8 | 16,7 / 16,8 / 16,8 |
| cima3 | vooCanhao | 1763 | 4 | perto | 3d | 28,9 / 33,6 / 35,3 | 28,9 / 31,2 / 34,3 | 50,0 / 50,1 / 66,6 |
| cima3 | vooCanhao | 1763 | 4 | perto | simples | 0,9 / 1,2 / 2,7 | 1,0 / 1,2 / 2,5 | 16,7 / 16,7 / 16,8 |
| cima4 | voo | 1874 | 6 | toda | 3d | 34,3 / 40,3 / 46,7 | 35,1 / 50,7 / 60,9 | 33,4 / 66,7 / 66,7 |
| cima4 | voo | 1874 | 6 | toda | simples | 16,4 / 17,3 / 18,0 | 16,3 / 17,5 / 18,0 | 66,6 / 66,7 / 66,8 |
| cima4 | voo | 1874 | 6 | perto | 3d | 26,2 / 31,8 / 33,7 | 25,5 / 30,4 / 39,1 | 33,3 / 49,9 / 50,1 |
| cima4 | voo | 1874 | 6 | perto | simples | 16,0 / 16,7 / 16,7 | 16,1 / 17,5 / 17,7 | 33,3 / 33,4 / 50,0 |
| cima4 | quedas | 1929 | 13 | toda | 3d | 28,2 / 29,8 / 30,7 | 28,2 / 29,8 / 30,1 | 33,3 / 33,4 / 33,4 |
| cima4 | quedas | 1929 | 13 | toda | simples | 15,9 / 17,8 / 18,7 | 15,9 / 20,6 / 23,7 | 66,6 / 83,3 / 83,4 |
| cima4 | quedas | 1929 | 13 | perto | 3d | 24,2 / 28,8 / 32,3 | 24,0 / 27,3 / 28,1 | 33,3 / 33,4 / 33,4 |
| cima4 | quedas | 1929 | 13 | perto | simples | 15,6 / 18,0 / 19,1 | 15,8 / 19,2 / 19,4 | 33,3 / 33,4 / 50,0 |
| cima4 | tubo | 2997 | 9 | toda | 3d | 28,4 / 32,3 / 33,2 | 28,4 / 29,7 / 35,6 | 33,3 / 33,4 / 33,4 |
| cima4 | tubo | 2997 | 9 | toda | simples | 15,9 / 18,6 / 20,7 | 16,6 / 18,8 / 36,5 | 66,6 / 66,8 / 66,8 |
| cima4 | tubo | 2997 | 9 | perto | 3d | 25,6 / 45,2 / 79,8 | 26,5 / 41,2 / 48,5 | 33,4 / 50,1 / 66,7 |
| cima4 | tubo | 2997 | 9 | perto | simples | 15,6 / 17,2 / 18,2 | 15,6 / 16,0 / 17,4 | 33,3 / 33,4 / 33,4 |
| cima4 | vooCanhao | 247 | 30 | toda | 3d | 8,8 / 9,2 / 10,2 | 9,2 / 9,9 / 10,4 | 16,7 / 33,4 / 33,4 |
| cima4 | vooCanhao | 247 | 30 | toda | simples | 15,9 / 19,1 / 20,0 | 15,9 / 17,9 / 19,0 | 66,6 / 66,7 / 66,8 |
| cima4 | vooCanhao | 247 | 30 | perto | 3d | 23,8 / 25,9 / 26,2 | 24,8 / 28,4 / 30,6 | 33,3 / 49,9 / 50,0 |
| cima4 | vooCanhao | 247 | 30 | perto | simples | 15,8 / 17,8 / 18,4 | 16,3 / 20,3 / 20,6 | 33,3 / 50,0 / 50,1 |
| cima1 | mortes | 411 | 120 | toda | 3d | 8,8 / 10,4 / 13,5 | 9,7 / 10,2 / 11,6 | 16,7 / 33,4 / 33,4 |
| cima1 | mortes | 411 | 120 | toda | simples | 0,6 / 0,7 / 0,7 | 0,6 / 0,7 / 0,7 | 16,7 / 16,7 / 16,8 |
| cima1 | mortes | 411 | 120 | perto | 3d | 25,1 / 27,5 / 27,9 | 26,2 / 29,6 / 29,9 | 33,3 / 50,1 / 50,1 |
| cima1 | mortes | 411 | 120 | perto | simples | 0,5 / 0,7 / 0,7 | 0,6 / 0,7 / 0,7 | 16,7 / 16,7 / 16,8 |
| cima1 | choques | 41 | 30 | toda | 3d | 6,7 / 8,3 / 11,5 | 6,6 / 7,6 / 8,4 | 16,7 / 16,7 / 16,8 |
| cima1 | choques | 41 | 30 | toda | simples | 0,4 / 0,5 / 0,6 | 0,4 / 0,5 / 0,5 | 16,7 / 16,8 / 16,8 |
| cima1 | choques | 41 | 30 | perto | 3d | 23,9 / 25,0 / 25,6 | 23,9 / 25,5 / 25,6 | 33,3 / 33,4 / 33,4 |
| cima1 | choques | 41 | 30 | perto | simples | 0,4 / 0,5 / 0,5 | 0,4 / 0,5 / 0,5 | 16,7 / 16,8 / 16,8 |
| cima1 | pedacos | 482 | 46 | toda | 3d | 5,7 / 7,2 / 7,3 | 7,0 / 8,1 / 9,2 | 16,7 / 16,8 / 16,8 |
| cima1 | pedacos | 482 | 46 | toda | simples | 0,3 / 0,5 / 0,5 | 0,5 / 1,2 / 2,3 | 16,7 / 16,7 / 16,8 |
| cima1 | pedacos | 482 | 46 | perto | 3d | 9,4 / 11,0 / 15,7 | 10,1 / 11,9 / 12,7 | 16,7 / 16,8 / 33,3 |
| cima1 | pedacos | 482 | 46 | perto | simples | 0,3 / 0,4 / 0,4 | 0,4 / 0,5 / 1,1 | 16,7 / 16,8 / 16,8 |

A assinatura da `cima1`/1.000 no passo 3.600 foi `882d530b`, igual ao [conferidor original](../referencia-c0bf620.json).

- `cima1` · saída normal · 1000 bolinhas · 3600 passos · 66 quedas · 586 chegadas · 0 choques no ar · 0 caixas quebradas.
- `cima2` · saída normal · 1000 bolinhas · 2150 passos · 29 quedas · 5 chegadas · 0 choques no ar · 0 caixas quebradas.
- `cima3` · saída normal · 1000 bolinhas · 1800 passos · 1 quedas · 0 chegadas · 0 choques no ar · 0 caixas quebradas.
- `cima4` · saída normal · 1000 bolinhas · 3000 passos · 37 quedas · 0 chegadas · 0 choques no ar · 0 caixas quebradas.
- `cima4` · checkpoint-canhao · 30 bolinhas · 1200 passos · 0 quedas · 0 chegadas · 0 choques no ar · 0 caixas quebradas.
- `cima1` · eliminar · 1000 bolinhas · 500 passos · 7 quedas · 0 chegadas · 0 choques no ar · 0 caixas quebradas.
- `cima1` · canhoes-cruzados · 64 bolinhas · 100 passos · 57 quedas · 0 chegadas · 32 choques no ar · 0 caixas quebradas.
- `cima1` · caixas · 200 bolinhas · 1000 passos · 16 quedas · 0 chegadas · 0 choques no ar · 6 caixas quebradas.

As cinco imagens de ensaio foram fotos WebP locais do pacote de amostras do Android Studio, com carregamento pelo caminho normal `usarSkins` e recorte circular em canvas de 128 px. O editor Testar original só usa as cinco cores. O caminho da imagem de produção foi exercitado com arquivos locais.

| DPR | Câmera | Modo | Skin | Cor draw p50/p95/p99 | Imagem draw p50/p95/p99 | Cor / imagem rAF p50 |
| ---: | --- | --- | ---: | ---: | ---: | ---: |
| 1 | toda | 3d | 1 | 37,9 / 45,8 / 47,3 | 34,7 / 49,4 / 59,5 | 49,9 / 33,4 |
| 1 | toda | simples | 1 | 21,6 / 24,2 / 25,3 | 18,7 / 19,5 / 19,6 | 83,3 / 66,7 |
| 1 | toda | 3d | 5 | 34,0 / 42,0 / 43,7 | 39,3 / 42,8 / 43,6 | 33,4 / 50,0 |
| 1 | toda | simples | 5 | 18,8 / 20,7 / 22,4 | 18,9 / 21,2 / 21,4 | 66,7 / 66,7 |
| 1 | perto | 3d | 1 | 31,8 / 36,3 / 37,6 | 30,8 / 37,2 / 53,5 | 33,3 / 33,3 |
| 1 | perto | simples | 1 | 19,2 / 21,1 / 22,1 | 19,6 / 21,5 / 22,6 | 33,3 / 33,3 |
| 1 | perto | 3d | 5 | 30,4 / 38,6 / 49,9 | 33,3 / 36,4 / 56,2 | 33,3 / 33,4 |
| 1 | perto | simples | 5 | 18,6 / 20,2 / 21,2 | 22,4 / 28,3 / 31,0 | 33,3 / 33,4 |
| 2 | toda | 3d | 1 | 56,7 / 67,6 / 71,1 | 55,6 / 61,3 / 63,4 | 66,7 / 66,6 |
| 2 | toda | simples | 1 | 21,3 / 23,8 / 30,2 | 23,0 / 26,6 / 29,4 | 100,0 / 100,0 |
| 2 | toda | 3d | 5 | 49,6 / 56,5 / 81,7 | 55,6 / 62,1 / 66,5 | 66,6 / 66,7 |
| 2 | toda | simples | 5 | 21,3 / 25,0 / 25,6 | 22,1 / 24,2 / 34,1 | 100,0 / 100,0 |
| 2 | perto | 3d | 1 | 133,3 / 191,7 / 215,0 | 137,4 / 185,8 / 206,0 | 166,7 / 166,7 |
| 2 | perto | simples | 1 | 24,2 / 26,1 / 34,9 | 21,5 / 31,7 / 59,1 | 50,0 / 50,0 |
| 2 | perto | 3d | 5 | 138,4 / 170,2 / 216,0 | 137,8 / 158,0 / 166,5 | 166,7 / 166,7 |
| 2 | perto | simples | 5 | 20,5 / 22,1 / 23,2 | 20,6 / 25,2 / 25,9 | 50,0 / 50,0 |

- Cinco WebP carregaram em DPR 1, com duração de 73,8 ms. Ao substituir uma imagem pelo mesmo ID, a referência do atlas permaneceu antiga.
- Cinco WebP carregaram em DPR 2, com duração de 137,6 ms. Ao substituir uma imagem pelo mesmo ID, a referência do atlas permaneceu antiga.

## Editor, miniaturas e preparação por tema

A bancada abriu as definições oficiais completas no editor. O arrasto usou Shift para mover uma peça, com o ímã desligado nas duas condições de setas. As posições do ponteiro reproduzidas no canvas foram registradas à taxa do rAF. O quadro inclui decisão, montagem rápida, geração das setas, layout da coluna e pintura. A lista de quatro cartões chama `cartaoDaPista` isoladamente, pois a tela inicial pública oferece código e pista nova.

| Pista | DPR | Setas | Gestos | Ponteiro p50 / p95 | Montagem p50 / p95 | Setas p50 / p95 | Pintura p50 / p95 | Quadro p50 / p95 | rAF p50 / p95 |
| --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| cima1 | 1 | desligadas | 5 | 0,1 / 0,2 | 0,8 / 3,3 | 0,0 / 0,0 | 0,6 / 2,3 | 1,5 / 4,5 | 16,7 / 16,8 |
| cima1 | 1 | ligadas | 5 | 0,1 / 0,2 | 0,6 / 1,0 | 0,9 / 1,6 | 0,6 / 2,3 | 2,2 / 3,8 | 16,7 / 16,8 |
| cima4 | 1 | desligadas | 5 | 0,1 / 0,2 | 32,0 / 55,3 | 0,0 / 0,1 | 13,2 / 18,4 | 45,9 / 70,1 | 66,7 / 116,6 |
| cima4 | 1 | ligadas | 5 | 0,1 / 0,2 | 28,2 / 41,6 | 50,2 / 62,9 | 17,5 / 20,8 | 96,4 / 121,1 | 150,0 / 216,7 |
| cima1 | 2 | desligadas | 5 | 0,1 / 0,3 | 0,8 / 2,1 | 0,0 / 0,1 | 0,6 / 2,2 | 1,5 / 4,1 | 16,7 / 16,8 |
| cima1 | 2 | ligadas | 5 | 0,1 / 0,1 | 0,7 / 1,4 | 0,9 / 2,7 | 0,6 / 1,7 | 2,3 / 5,3 | 16,7 / 33,4 |
| cima4 | 2 | desligadas | 5 | 0,1 / 0,2 | 37,6 / 66,5 | 0,0 / 0,1 | 13,6 / 21,5 | 52,8 / 82,3 | 83,3 / 133,4 |
| cima4 | 2 | ligadas | 5 | 0,1 / 0,2 | 30,0 / 50,6 | 54,5 / 72,9 | 19,2 / 22,9 | 105,3 / 132,4 | 166,7 / 233,3 |

- Em `cima1` com DPR 1, o editor pintou 120/120 quadros. `precisaDesenhar` média 0,077 ms, p50/p95/p99 0,1 / 0,2 / 0,2. Pintura 0,4 / 0,7 / 1,6 ms nos quadros pintados, layout 0,0 / 0,0 / 0,1 ms.
- Em `cima1` com DPR 1, abrir 7 temas tomou 2,8 / 6,1 / 6,1 ms. A montagem dos quatro cartões levou 99,1 / 163,1 / 163,1 ms e a janela até o segundo rAF durou 199,4 / 257,0 / 257,0 ms.
- Em `cima4` com DPR 1, o editor pintou 8/120 quadros. `precisaDesenhar` média 0,077 ms, p50/p95/p99 0,1 / 0,2 / 0,3. Pintura 10,8 / 24,0 / 24,0 ms nos quadros pintados, layout 0,0 / 0,0 / 0,0 ms.
- Em `cima4` com DPR 1, abrir 7 temas tomou 148,7 / 169,4 / 169,4 ms. A montagem dos quatro cartões levou 88,7 / 121,4 / 121,4 ms e a janela até o segundo rAF durou 186,1 / 268,0 / 268,0 ms.
- Em `cima1` com DPR 2, o editor pintou 120/120 quadros. `precisaDesenhar` média 0,079 ms, p50/p95/p99 0,1 / 0,2 / 0,3. Pintura 0,4 / 0,9 / 2,0 ms nos quadros pintados, layout 0,0 / 0,0 / 0,1 ms.
- Em `cima1` com DPR 2, abrir 7 temas tomou 2,7 / 6,7 / 6,7 ms. A montagem dos quatro cartões levou 94,9 / 132,9 / 132,9 ms e a janela até o segundo rAF durou 201,2 / 245,1 / 245,1 ms.
- Em `cima4` com DPR 2, o editor pintou 8/120 quadros. `precisaDesenhar` média 0,088 ms, p50/p95/p99 0,1 / 0,2 / 0,2. Pintura 14,5 / 16,1 / 16,1 ms nos quadros pintados, layout 0,0 / 0,1 / 0,1 ms.
- Em `cima4` com DPR 2, abrir 7 temas tomou 156,7 / 183,9 / 183,9 ms. A montagem dos quatro cartões levou 105,8 / 123,3 / 123,3 ms e a janela até o segundo rAF durou 203,5 / 221,4 / 221,4 ms.
- Com DPR de dispositivo emulado 3 e janela de 1280 × 720 CSS, o canvas do editor ficou em 2560 × 1440 e o do Testar em 2560 × 1440.

| Tema | DPR 1 preparo p50 / p95 | DPR 1 texturas p50 | DPR 1 sombras p50 | DPR 2 preparo p50 / p95 |
| --- | ---: | ---: | ---: | ---: |
| classico | 68,6 / 80,6 | 9,2 | 47,7 | 76,4 / 104,6 |
| vulcanico | 82,3 / 139,5 | 31,1 | 39,6 | 104,2 / 177,7 |
| gelo | 79,6 / 156,3 | 37,6 | 41,2 | 143,2 / 174,9 |
| floresta | 150,1 / 253,6 | 82,1 | 47,1 | 177,5 / 263,0 |
| espacial | 59,4 / 113,9 | 19,8 | 36,3 | 86,6 / 134,1 |
| neon | 52,9 / 71,8 | 12,2 | 34,1 | 56,2 / 77,9 |
| praia | 92,2 / 98,2 | 39,8 | 50,0 | 123,9 / 144,0 |

## Ensaios A/B e equivalência visual

Cinco repetições por variante, ordem alternada, mesmo estado da física (passo 450) e viewport. O teste RGBA lê uma cópia do canvas após a rodada de tempo. A coluna de diferenças reúne os quadros inspecionados nas câmeras nominal e fracionária. Um zero demonstra igualdade na amostra. Os ensaios por supressão (`sem*`) medem a contribuição aparente no pipeline e mudam os pixels. O rAF é relevante no canvas visível. Para preparo e miniatura fora do DOM, a comparação de custo usa a duração síncrona. O rAF do canvas visível pode variar em saltos de 16,7 ms.

| Variante | DPR | draw base → variante (p50) | Faixas do p50 entre repetições (ms) | rAF base → variante (p50) | Máx. pixels diferentes / total |
| --- | ---: | ---: | ---: | ---: | ---: |
| A2-01/02/03 · reutilizar Path2D de piso, recorte, paredes e postes | 1 | 17,0 → 1,6 ms | 15,6–17,6 → 1,5–1,6 | 66,6 → 50,0 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-01 · pré-renderizar fundo e piso opaco na câmera atual | 1 | 17,0 → 10,2 ms | 16,1–18,6 → 10,0–10,6 | 66,7 → 50,0 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-03 · omitir o recorte de turbo | 1 | 16,2 → 10,1 ms | 15,6–16,4 → 9,3–10,7 | 66,6 → 50,0 ms | 24 / 921600 (Δ máx. 5/255) |
| A2-01 · omitir fill/stroke do piso | 1 | 15,9 → 9,6 ms | 15,4–16,8 → 9,3–10,5 | 66,6 → 50,0 ms | 25451 / 921600 (Δ máx. 77/255) |
| A2-04 · pular bolinhas visivelmente fora | 1 | 15,9 → 15,5 ms | 15,6–17,2 → 15,4–16,0 | 33,3 → 33,3 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-45 · guardar os topos dos postes num canvas transparente | 1 | 27,7 → 10,0 ms | 27,4–29,5 → 9,9–10,1 | 33,3 → 16,7 ms | 156 / 921600 (Δ máx. 1/255) |
| A2-07 · omitir sombras de contato | 1 | 27,3 → 11,7 ms | 26,8–28,3 → 11,5–12,1 | 33,3 → 33,3 ms | 61 / 921600 (Δ máx. 10/255) |
| A2-11 · usar caminho direto da plataforma | 1 | 30,0 → 591,5 ms | 27,1–34,1 → 562,8–608,1 | 33,3 → 599,9 ms | 58971 / 921600 (Δ máx. 135/255) |
| A2-12 · pré-indexar paredes, consultar e ordenar IDs | 1 | 37,8 → 36,0 ms | 31,6–38,4 → 31,6–36,7 | 49,9 → 49,9 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-13 · memorizar classificação de fade por segmento | 1 | 34,6 → 37,9 ms | 32,0–34,6 → 31,9–37,9 | 33,4 → 33,4 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-09 · LRU de até oito atlas por entrada exata de zoom/skin | 1 | 56,4 → 26,9 ms | 56,0–56,8 → 26,0–29,5 | 66,7 → 33,4 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-40 · remover as duas listas sem consumidores no recorte | 1 | 26,0 → 26,3 ms | 25,6–26,9 → 26,0–26,8 | 33,3 → 33,3 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-43 · pular rotores e canhões totalmente fora da tela | 1 | 15,7 → 15,3 ms | 15,2–16,0 → 15,0–15,5 | 33,3 → 33,3 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-34 · reutilizar a miniatura pronta por geometria/tema/dimensões | 1 | 17,0 → 0,0 ms | 16,6–17,2 → 0,0–0,1 | 33,4 → 16,7 ms | 0 / 96000 (Δ máx. 0/255) |
| A2-17/18 · compartilhar texturas e manchas por tema/material/cenário | 1 | 115,1 → 43,2 ms | 107,9–132,9 → 30,2–52,8 | 2416,5 → 2200,0 ms | 0 / 921600 (Δ máx. 0/255) |
| A2-01/02/03 · reutilizar Path2D de piso, recorte, paredes e postes | 2 | 19,7 → 1,8 ms | 18,8–22,0 → 1,7–1,9 | 83,4 → 66,7 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-01 · pré-renderizar fundo e piso opaco na câmera atual | 2 | 18,8 → 12,1 ms | 18,7–20,3 → 11,2–13,6 | 83,3 → 83,3 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-03 · omitir o recorte de turbo | 2 | 19,0 → 11,9 ms | 18,6–20,3 → 11,4–12,1 | 83,4 → 83,3 ms | 19 / 3686400 (Δ máx. 6/255) |
| A2-01 · omitir fill/stroke do piso | 2 | 19,5 → 11,8 ms | 19,0–20,0 → 11,5–12,2 | 100,0 → 83,3 ms | 66571 / 3686400 (Δ máx. 77/255) |
| A2-04 · pular bolinhas visivelmente fora | 2 | 18,5 → 18,3 ms | 18,3–21,2 → 17,9–19,1 | 33,4 → 33,4 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-45 · guardar os topos dos postes num canvas transparente | 2 | 52,4 → 22,3 ms | 49,9–54,6 → 21,0–24,0 | 66,6 → 50,0 ms | 474 / 3686400 (Δ máx. 1/255) |
| A2-07 · omitir sombras de contato | 2 | 48,4 → 21,8 ms | 45,8–52,2 → 21,0–26,9 | 50,0 → 50,0 ms | 285 / 3686400 (Δ máx. 33/255) |
| A2-11 · usar caminho direto da plataforma | 2 | 46,7 → 1300,7 ms | 43,7–50,9 → 1265,6–1339,9 | 50,0 → 1316,5 ms | 195291 / 3686400 (Δ máx. 179/255) |
| A2-12 · pré-indexar paredes, consultar e ordenar IDs | 2 | 129,4 → 123,9 ms | 113,0–171,7 → 109,5–129,6 | 166,6 → 150,0 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-13 · memorizar classificação de fade por segmento | 2 | 115,8 → 116,6 ms | 106,1–134,5 → 109,3–124,1 | 150,0 → 133,4 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-09 · LRU de até oito atlas por entrada exata de zoom/skin | 2 | 174,1 → 138,0 ms | 152,3–199,6 → 124,2–158,1 | 216,6 → 183,3 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-40 · remover as duas listas sem consumidores no recorte | 2 | 130,9 → 126,3 ms | 121,6–148,7 → 120,5–137,0 | 149,9 → 133,4 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-43 · pular rotores e canhões totalmente fora da tela | 2 | 21,7 → 20,4 ms | 20,7–24,6 → 19,7–22,4 | 50,0 → 50,0 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-34 · reutilizar a miniatura pronta por geometria/tema/dimensões | 2 | 21,8 → 0,1 ms | 21,3–22,0 → 0,0–0,1 | 66,6 → 16,7 ms | 0 / 384000 (Δ máx. 0/255) |
| A2-17/18 · compartilhar texturas e manchas por tema/material/cenário | 2 | 128,7 → 45,9 ms | 121,9–155,9 → 41,6–63,1 | 2650,0 → 2449,9 ms | 0 / 3686400 (Δ máx. 0/255) |
| A2-03 · Path2D e clip local por turbo, contra Path2D com clip global | 1 | 1,3 → 1,3 ms | 1,3–1,5 → 1,2–1,4 | 33,3 → 33,3 ms | 1 / 921600 (Δ máx. 1/255) |
| A2-03 · Path2D e clip local por turbo, contra Path2D com clip global | 2 | 1,3 → 1,3 ms | 1,3–1,6 → 1,2–1,6 | 33,4 → 33,4 ms | 0 / 3686400 (Δ máx. 0/255) |

### Parâmetros dos controles

- Renderize `cima4` com 1.000 bolinhas, semente `123456789`, após `largar` e 450 chamadas de `passo`. Use fração 0,5, câmera toda da matriz ou câmera perto com zoom 0,8. Alterne a ordem das duas variantes por repetição.
- O ensaio do atlas alterna `z = 17/21` e `18/21`, em pixels físicos por unidade do mundo, centralizado na bolinha 100 do retrato. O cache tem oito entradas e registra a escala de entrada exata além da chave original. As imagens ficam constantes nesse ensaio.
- A grade de paredes usa células de 2.048 unidades. Consulta a mesma caixa com a mesma folga do original, elimina duplicatas, ordena os índices e reaplica a interseção original. O ensaio mede a janela fria. A rampa candidata guarda apenas `esmaece(i)` por pista e segmento.
- Para comparar os pixels, fixe o relógio do desenho e do cache durante o replay. Sempre que a variante depende da progressão do cache, capture após os quadros 0, 9 e 28. Repita com deslocamento fracionário da câmera. Leia RGBA de um canvas auxiliar fora da janela de tempo.
- A camada simples guarda o fundo e o piso em um bitmap no tamanho do canvas para uma câmera, tema e escala exatos. A miniatura usa 400 × 240 CSS e margem 10 CSS. A preparação alterna o uso das três texturas imutáveis por tema, material e cenário em Floresta.

### Maiores reduções de tempo síncrono com pixels iguais nas amostras

Os valores são p50 por operação e dão a ordem de grandeza de cada oportunidade. Preparação, gesto e quadro têm frequências diferentes.

- **82,8 ms** · A2-17/18 · compartilhar texturas e manchas por tema/material/cenário, DPR 2. 128,7 → 45,9 ms.
- **36,1 ms** · A2-09 · LRU de até oito atlas por entrada exata de zoom/skin, DPR 2. 174,1 → 138,0 ms. rAF p50 216,6 → 183,3 ms.
- **21,7 ms** · A2-34 · reutilizar a miniatura pronta por geometria/tema/dimensões, DPR 2. 21,8 → 0,1 ms.
- **17,9 ms** · A2-01/02/03 · reutilizar Path2D de piso, recorte, paredes e postes, DPR 2. 19,7 → 1,8 ms. rAF p50 83,4 → 66,7 ms.
- **11,2 ms** · A2-30 · pular remontagem em pose arredondada repetida de `cima4` (com setas), DPR 2. 109,7 → 98,5 ms. rAF p50 183,3 → 166,6 ms.

### A/B de pose repetida no editor

O gesto empregou três repetições com movimentos de frações de pixel, para exercitar a deduplicação de posições iguais depois do arredondamento. A arte da animação foi avaliada com o relógio fixo. A leitura de pixels em dois quadros influencia os intervalos desse ensaio.

| Pista | DPR | Setas | Quadro base p50/p95/p99 | Quadro variante p50/p95/p99 | Hashes iguais |
| --- | ---: | --- | ---: | ---: | ---: |
| cima1 | 1 | desligadas | 1,2 / 2,6 / 8,6 | 1,1 / 2,9 / 17,8 | 6 / 6 |
| cima1 | 1 | ligadas | 2,3 / 5,1 / 9,1 | 2,2 / 4,5 / 7,1 | 6 / 6 |
| cima4 | 1 | desligadas | 42,4 / 60,3 / 75,3 | 37,0 / 51,5 / 60,2 | 6 / 6 |
| cima4 | 1 | ligadas | 99,3 / 129,8 / 161,3 | 91,5 / 135,0 / 154,1 | 6 / 6 |
| cima1 | 2 | desligadas | 1,2 / 5,2 / 8,6 | 1,2 / 3,1 / 8,2 | 6 / 6 |
| cima1 | 2 | ligadas | 2,4 / 6,8 / 12,0 | 2,2 / 5,5 / 13,2 | 6 / 6 |
| cima4 | 2 | desligadas | 47,0 / 69,5 / 92,5 | 40,1 / 65,0 / 78,8 | 6 / 6 |
| cima4 | 2 | ligadas | 109,7 / 152,3 / 155,8 | 98,5 / 131,7 / 134,1 | 6 / 6 |

No pan do editor com geometria fixa, DPR 1, guardar os paths moveu a pintura de 10,2 / 11,3 / 16,9 para 1,6 / 2,6 / 3,8 ms e alterou 0 pixels na câmera inspecionada.

No pan do editor com geometria fixa, DPR 2, guardar os paths moveu a pintura de 10,1 / 11,9 / 13,3 para 1,5 / 2,3 / 5,0 ms e alterou 0 pixels na câmera inspecionada.


## Catálogo priorizado

Todas as evidências novas abaixo são de **02/12/2026** com Canvas GPU. Os locais apontam para a base. P1 = prioridade de otimização ou teste, P2 = depois, P3 = condicionado a evidência. Esforço P/M/G. `Sim` indica identidade observada ou transformação que mantém as operações de desenho por construção. `Não` marca mudança observada ou inerente à estratégia. `Aberto` indica que falta prova. O ganho estimado por teto de bloco não é aditivo e não é previsão de FPS.

| ID | Local | Lacuna e evidência GPU | Ganho de intervenção | Pixels iguais | Esforço | Prioridade |
| --- | --- | --- | --- | --- | ---: | ---: |
| A2-01 | `externo.js:370` | O simples reconstrói e rasteriza piso e contorno inteiros. Piso 7,49 ms/quadro síncronos. O mesmo caminho alimenta o clip. | Path2D 17,0 → 1,6 ms. Camada opaca 66,7 → 50,0 ms de rAF com câmera fixa. | Path2D Sim na amostra. Camada Sim na amostra. | M | 1 |
| A2-02 | `externo.js:389` | Paredes e obstáculos 1,50 ms e postes 0,86 ms/quadro. Há caminhos separados por obstáculo. | O A/B conjunto de Path2D deu 17,0 → 1,6 ms. O ganho isolado das paredes é aberto. | Sim na amostra | M | 1 |
| A2-03 | `externo.js:378` | Clip de todos os pisos 7,37 ms, setas e placas 0,09 ms/quadro. O recorte ainda precisa ser rasterizado ao reutilizar Path2D. | Omitir o recorte alterou a cadência em 66,6 → 50,0 ms. Reutilizar o caminho foi parte do A/B do A2-01. Clip local contra Path2D global 33,3 → 33,3 ms de rAF. | Sim para Path2D. Omitir muda pixels. O clip local alterou um pixel na captura DPR 1. | M | 1 |
| A2-04 | `externo.js:437` | O simples envia todas as bolinhas vivas visíveis ou não. Bolinhas custaram 0,32 ms na vista toda. Culling ensaiado com câmera que deixa parte da corrida fora. | DPR 1 15,9 → 15,5 ms. rAF 33,3 → 33,3 ms. | Sim na amostra | P | 2 |
| A2-05 | `desenho.js:813` | O 3D interpola e percorre todas as bolinhas, descarta pelo retângulo, aloca tuplas e só depois pinta. O bloco inteiro ficou em 0,48 ms. | Até ~0,48 ms no bloco observado, estimativa. | Sim por construção se a margem, a ordem e a projeção forem mantidas. | G | 3 |
| A2-06 | `desenho.js:835` | Até 14 funis em `cima4`. Cada bolinha 3D visível testa a distância nos funis até a primeira bacia compatível. A seleção inteira custa 0,48 ms/quadro. | Até ~0,48 ms no bloco observado, estimativa. | Sim com índice que preserve ordem e teste final. | M | 3 |
| A2-07 | `desenho.js:855` | A sombra de contato desenha um sprite por bolinha antes de todas as imagens das bolinhas. O bloco custa 2,03 ms/quadro. | Suprimir o passe mudou o tempo para 27,3 → 11,7 ms. Com `ImageBitmap`, a F2 mediu 14,25 → 13,78 ms toda e 6,67 → 8,11 ms perto com imagens iguais. | Suprimir muda pixels. `ImageBitmap` manteve os pixels no controle F2. Unir com bolinha exige manter ordem. | G | 2 |
| A2-08 | `desenho.js:871` | A skin 5 usa um passe separado com alfa pulsante. Na `cima4` toda, trocar todas de cor 1 para cor 5 levou de 37,9 → 34,0 ms/quadro. | Eliminar o halo mudaria a arte. Ganho da composição equivalente em aberto. | Não ao quantizar/remover. Aberto mantendo pulso e ordem. | M | 2 |
| A2-09 | `desenho.js:1302` | Reconstruir o atlas 5 × 128 ao mudar de tamanho gera picos. Acima do limite de 48 px do atlas, a composição usa o caminho direto. Quente estável: 0,02 ms. Contrastar com a contagem de atlas no zoom da matriz. | Cache exato com oito entradas, zoom alternado, 56,4 → 26,9 ms na chamada e 66,7 → 33,4 ms no rAF. | Sim na amostra | M | 1 |
| A2-10 | `desenho.js:1310` | Trocar uma imagem pelo mesmo ID mantém a lista de chaves do atlas. Defeito reproduzido em DPR 1. | Invalidação por identidade/versão. Ganho de tempo individual em aberto. | A nova imagem deve aparecer. A arte do atlas anterior muda quando o usuário troca a skin. | P | 1 |
| A2-11 | `desenho.js:1208` | Ladrilhos reaproveitam a geometria no quente. Em B8 DPR 1 parado, 52,8 ms frio, 37,9 ms quente. O `Map` guarda 96 e pode reconstruir no movimento. | O controle com plataforma direta deu 33,3 → 599,9 ms. Replay visual do caminho de tiles tem restrições no fallback. | O caminho direto muda pixels. Reuso dos mesmos ladrilhos prontos preserva o quente. | G | 1 |
| A2-12 | `desenho.js:1136` | Cada novo ladrilho passa por pisos, postes, obstáculos e duas varreduras de paredes. Busca 1,93 ms/quadro frio de perto. | A grade de paredes deu 37,8 → 36,0 ms, com mesma ordem original. | Sim na amostra | M | 1 |
| A2-13 | `desenho.js:167` | Rampas reagrupam linhas e aplicam clips e 12 traços na construção dos ladrilhos. Toda fria 63,77 ms/quadro no perfil, com primeiro quadro mais lento. Perto fria 11,01 ms. | Memorizar apenas a classificação de fade deu 34,6 → 37,9 ms. O resto da rampa permanece como alvo. | Sim na amostra | G | 1 |
| A2-14 | `desenho.js:339` | O degradê nas pontas é produzido na sombra da rampa antes da cópia. O bloco compartilha 11,01 ms/quadro frio com os traços e máscaras. | Criar menos gradientes sob o mesmo transform pode reduzir o custo frio. Fração em aberto. | Aberto para reuso de CanvasGradient entre contextos/transformações. | M | 2 |
| A2-15 | `desenho.js:1165` | `createPattern` do piso e do funil acontece ao criar ladrilho. Os blocos frio perto foram 0,31 e 0,07 ms/quadro. | F2 mediu reuso no quente, 7,52 → 7,83 ms na cena com GPU. Ganho frio em aberto. | Sim em 6 cenas da F2. | P | 2 |
| A2-16 | `desenho.js:750` | O padrão do cenário é cacheado no contexto. Cenário e recorte juntos ficaram em 0,05 ms/quadro quente. | Potencial baixo com um canvas por instância. Alternância entre contextos não ocorre no Testar. | Sim preservando a transformação do padrão. | P | 3 |
| A2-17 | `desenho.js:587` | Preparar o mesmo tema recria texturas determinísticas. Na Floresta em DPR 1, as texturas tomaram 82,1 ms de mediana no perfil do preparo. | DPR 1 115,1 → 43,2 ms. Serve para reentradas do tema. | Sim na amostra | M | 1 |
| A2-18 | `desenho.js:470` | As 16.000 folhas da Floresta custaram 61,3 ms de mediana de preparo. Praia tem 9.000 grãos. Trabalho ocorre na abertura/reentrada do 3D. | O cache de A2-17 elimina as folhas nas reentradas. Primeira geração mantém o custo. | Sim na amostra | M | 1 |
| A2-19 | `desenho.js:396` | A cor média lê canvas uma vez por chave. A primeira preparação de Floresta teve mais custo de texturas que as demais. O perfil registra a etapa conjunta, sem atribuição somente à leitura. | Custo isolado em aberto. Reuso de texturas sozinho mantém a média já cacheada. | Sim se usar exatamente a média do visual de origem. | M | 3 |
| A2-20 | `desenho.js:601` | Três blurs só no preparo. A tabela de temas mostra as duas camadas de sombra separadas do custo de texturas. O filtro continua dependente da pista. | Teto da etapa em preparo por tema. Cache por geometria e visual ainda sem ensaio. | Aberto para composição com escalas distintas. | G | 2 |
| A2-21 | `desenho.js:706` | Ao cruzar célula de 1.024 px, a lista de postes é refeita. O recorte grosseiro inclui margem de 500 px e mais uma célula. Paredes e obstáculos estão discriminados em A2-40. | Novo índice de postes em aberto. Recorte fino já ensaiado pela F2 junto do A2-22. | Sim preservando a projeção e a margem do sprite. | M | 2 |
| A2-22 | `desenho.js:698` | Canhões e rotores fora da vista passam pelo Proxy. No perto quente, canhões 5,33 ms, rotores 0,53 ms. Microperfil F2 encontrou `get`/`set` do Proxy. | Ao eliminar o Proxy e recortar pinos, a F2 mediu no pan curto perto 9,84 → 7,63 ms na chamada, 20,56 → 18,33 ms no rAF. | Sim nas 432 capturas principais/3D adicionais da F2. | M | 1 |
| A2-23 | `desenho.js:921` | O 3D copia e ordena canhões por profundidade a cada quadro, revisita voos e testa vivas na boca. Na vista toda, o bloco custa 1,77 ms/quadro. | Até ~1,77 ms no bloco observado, estimativa. | Sim preservando ordenação, camadas e agrupamento pelo canhão. | M | 2 |
| A2-24 | `desenho.js:1362` | Turbos 3D trocam as três imagens quando muda o degrau de zoom e também sob o limite de pixels. Todo quente 0,07 ms. A matriz de zoom mede a cena, sem contador de expulsão de turbos. | Reuso de degraus em aberto. A etapa quente é pequena. | Sim para mesmas imagens, fase e escala. | M | 2 |
| A2-25 | `desenho.js:1700` | Quedas percorrem o histórico em duas passadas. Mortes/chegadas têm saída antecipada. Os controles perto registraram cima1 passo 550 (13 ativos), 16,7 → 17,2 ms, cima2 passo 1630 (7 ativos), 14,0 → 14,4 ms, cima4 passo 1929 (13 ativos), 24,2 → 24,0 ms para quedas. Mortes na cima1 passo 411 (120 ativos), 25,1 → 26,2 ms. Chegadas na cima1 passo 3370 (16 ativos), 17,4 → 18,3 ms. | Teto empírico nas diferenças com/sem. Otimização por janela ordenada e culling de efeitos permanece a testar. | Suprimir muda pixels. Filtrar efeitos vencidos mantendo ordem pode preservar. | M | 2 |
| A2-26 | `desenho.js:1556` | Cada caco ativo monta caminho e transform. O pico de caixas perto foi na cima1 passo 482 (46 ativos), 9,4 → 10,1 ms. Choques no ar têm fade de 0,35 s e percorrem o histórico até um expirado. | Teto pelo ensaio com/sem cacos. Choques no cruzamento na cima1 passo 41 (30 ativos), 23,9 → 23,9 ms. Reuso visual em aberto. | Aberto para sprite. Suprimir cacos muda pixels. | M | 2 |
| A2-27 | `externo.js:230` | DPR 2 processa quatro vezes a área em pixels. Em B5 toda, rAF p50 83,3 → 83,4 ms e p99 83,4 → 133,4 ms. O DPR do dispositivo emulado em 3 mantém o cap 2 quando registrado na seção Editor. | Cadência medida na matriz. Reduzir o DPR tem efeito visual e não é candidato autorizado. | Não ao reduzir DPR. | G | 2 |
| A2-28 | `externo.js:339` | Painel do Testar escreve três textos por quadro. A mediana da HUD junto às bandeiras no ensaio real foi de 0,1 ms simples e 0,1 ms 3D. | Parte pequena. Escrever apenas quando o valor muda reduz trabalho redundante. | Sim com a mesma informação e sem atraso na atualização. | P | 3 |
| A2-29 | `editor.js:2486` | O editor calcula a chave e verifica animações todo rAF. Na `cima4` ociosa, média 0,077 ms e 8/120 quadros pintados. | Teto da decisão acima. Invalidar por sinal precisa mapear todos os inputs da chave. | Aberto no conjunto de invalidações. | M | 3 |
| A2-30 | `editor.js:2493` | O arrasto remonta a pista no quadro e ao soltar. `cima4` sem setas, montagem p50 32,0 ms e quadro 45,9 ms. A/B subpixel na seção Editor. | Deduplicação de pose limitada a posições arredondadas iguais. Arrasto incremental completo segue aberto. | Ver hashes do ensaio subpixel. Arrasto incremental em aberto. | G | 1 |
| A2-31 | `editor.js:2441` | Setas ligadas refazem uma grade de pontos por zona. `cima4` p50 50,2 ms do bloco, contra 0,0 desligado. | O controle desligado mede o teto. Reusar setas de zonas inalteradas requer manter a precedência. | Não ao desligar a exibição. Aberto para reuso incremental. | G | 1 |
| A2-32 | `editor.js:2509` | O editor submete todos os caminhos e conexões na pintura. `cima4` em arrasto p50 13,2 ms de pintura sem setas e 17,5 com setas. | Pan com Path2D 10,2 → 1,6 ms. Durante arrasto, a geometria é recriada. Ganho incremental em aberto. | Sim no pan ensaiado. Arrasto em aberto. | G | 1 |
| A2-33 | `editor.js:2267` | A coluna chama `getBoundingClientRect` e `offsetWidth` quando os controles mudam. No ocioso `cima4`, layout 0,0 / 0,0 / 0,0 ms por quadro pintado. | Tempo do bloco limita o ganho no ocioso. Atribuição a layout forçado segue aberta. | Sim mantendo posição e visibilidade. | M | 3 |
| A2-34 | `editor.js:200` | Cartões remontam a pista. A miniatura da Maratona percorre a geometria duas vezes nos recortes começo/fim. Uma miniatura 400 × 240 levou 17,0 ms de mediana em DPR 1. | DPR 1 17,0 → 0,0 ms. Primeira renderização mantém o custo. Lista interna isolada na bancada. | Sim na amostra | M | 1 |
| A2-35 | `editor.js:559` | O seletor refaz todas as miniaturas em cada abertura. No editor com `cima4` em DPR 1, foram 148,7 ms p50 para os sete temas. | A2-34 prova cache raster na mesma geometria para uma miniatura. Ganho agregado da galeria em aberto. | Sim na amostra | M | 2 |
| A2-36 | `temas.js:80` | Os geradores de gradiente e partículas em `temas.js` não têm chamada no Testar nem no editor público da base. O perfil captura as texturas de `desenho.js`. | Zero no caminho auditado. | Sim sem alterar o runtime. | P | 3 |
| A2-37 | `bolinhas.js:28` | Gradientes de luz/halo e imagens de cor vêm prontas do carregamento. Os WebP locais passaram pelo decode e recorte de `usarSkins` em 73,8 ms na etapa DPR 1. | O custo ocorre a cada preparo da skin. A2-07/08/09 cobrem a composição por bolinha. | Sim se mantiver decode e recorte. | P | 3 |
| A2-38 | `desenho.js:1277` | O fallback 4× chama `ladrilho(..., true)` sem gastar o orçamento `novos`. Em 50 quadros da janela fria B8 parada DPR 1 surgiram 120 ladrilhos, acima de 100 para o teto aparente de 2. | Distribuir/pré-aquecer a cobertura reduz pico. Ganho individual em aberto. O cache máximo equivale a ~99 MiB de RGBA por cópia de todos os 96 canvases de 520². | Não ao só bloquear o fallback em cache vazio. Pré-cobertura em aberto. | G | 1 |
| A2-39 | `desenho.js:1305` | A chave do atlas guarda o diâmetro arredondado. `lado` e a rasterização registram o `z` da primeira entrada naquele degrau. Reutilizar por diâmetro isolado pode produzir outro tamanho ao retornar. | O A/B com a escala de entrada exata em A2-09 deu 56,4 → 26,9 ms no zoom alternado. | Sim na amostra | M | 2 |
| A2-40 | `desenho.js:714` | As listas `r.paredes` e `r.obstaculos` são construídas na troca de célula. O pintor só consome `rec.postes` e `rec.perto`. | Remover em memória durante o pan deu 26,0 → 26,3 ms. Valor pequeno deve ser lido com a faixa por repetição. | Sim na amostra | P | 2 |
| A2-41 | `desenho.js:1636` | A marca do pouso procura pisos e cria o clip em todo quadro, inclusive com pincel cego no original. Maratona tem sete canhões. Custo agregado nos canhões do perfil. | A F2 pula as marcas fora da tela. Cache de recorte da marca visível segue em aberto. | Sim para culling com margem. Cache de composição visível em aberto. | M | 2 |
| A2-42 | `externo.js:322` | Pausar usa `dt=0` e o rAF continua pintando e escrevendo HUD. A matriz congelada captura o custo na ausência de avanço. Turbos e halo podem continuar animados. | Deduplicar quadro somente quando nenhuma camada/tela precisar mudar. Economia para a cena estática limitada pelo `draw` e pelo trabalho assíncrono. | Aberto para preservar animação de relógio e interações. | M | 2 |
| A2-43 | `externo.js:414` | Simples pinta 21 rotores e sete canhões sempre. Rotores/canhões medidos em 0,09 / 0,23 ms na vista inteira. | O recorte conservador das peças perto deu 15,7 → 15,3 ms. | Sim na amostra | P | 2 |
| A2-44 | `desenho.js:906` | O 3D conta canhões na tela a cada quadro. `CANHAO_SEM_2X = 0` faz `superAmostrar` sempre retornar antes de criar a tela auxiliar. | Remover a contagem inativa reduz uma passagem curta. Custo individual em aberto. | Sim com limiar zero e API atual. | P | 3 |
| A2-45 | `desenho.js:879` | Topos de postes são cópias independentes acima das bolinhas. Na vista toda, 20,45 ms/quadro. A F2 contou 1.859 chamadas de cópia de topo por quadro. | A camada transparente com câmera parada deu 27,7 → 10,0 ms. F2 culling fino rende pouco quando todos os pinos aparecem. | Não | G | 1 |
| A2-46 | `desenho.js:1217` | O zoom perto em DPR 2 não mantém todos os níveis no cache de 96 entradas. Houve 280 quadros com fallback em 40 repetições afetadas, mesmo após aquecer os extremos. A matriz discrimina os intervalos. | Aumentar o teto ou reservar espaço para os níveis vizinhos pode reduzir fallback. Ganho isolado e impacto em memória em aberto. | Não há garantia na transição. Trocar fallback por nível nativo altera a resolução temporária. | M | 1 |

## Pendências com limite de evidência

- DPR 3 em monitor ou telefone físico, GPU integrada e medição de apresentação ao painel. O Chromium headless permite aferir o limite de DPR, intervalos de rAF e tentativas de composição. A latência ponta a ponta depende de tela e sessão gráfica.
- Skins da produção original. O fork tem o carregador e os cinco adesivos de cor. Os arquivos de skin são fornecidos pela corrida e a auditoria limitou as requisições ao loopback. A bancada validou o caminho equivalente com cinco WebP locais.
- Pico da regra de parede da morte na corrida completa e frequência de choques entre canhões em pistas de produção. A morte usa o efeito real em posições da simulação. O cruzamento dedicado força a coincidência temporal de dois voos. A tabela registra os eventos que ocorreram.
- Mudanças com equivalência visual em todas as escalas, inclusive sequências de skin e primeiras cenas frias. As variantes têm diff das amostras. O ganho da rampa sem mudar clips/12 traços, a cobertura do fallback e a reanálise incremental no editor ainda pedem ensaios conclusivos.
- Custos e ganhos individuais ainda marcados no catálogo, incluindo tempo exclusivo de `getImageData` e `createPattern`, giro e camadas de peças, reuso incremental das setas, layout forçado e upload de texturas. Os tempos por bloco e os controles já medidos limitam a prioridade dessas linhas.

## Linha de base de software da A2

Os dados anteriores, em DPR 2 no SwiftShader, permanecem no commit `5ee5f2e`. Aquela tomada coletou uma repetição com o profiler ligado e misturou a preparação entre casos no perfil agregado. A matriz acima é a referência GPU do A2b. A A2 também agregou cenários sintéticos de 200/1.000 efeitos simultâneos nas coordenadas de largada.
