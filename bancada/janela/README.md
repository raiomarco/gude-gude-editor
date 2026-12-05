# M3 — O Chromium headless da bancada compõe em software

No surge, o trace da Maratona mostrou composição em software no headless e saída do Skia na GPU em janela X11. O Chromium informou `gpu_compositing: enabled` nos dois modos. A v2.7 usa Canvas 2D e registrou quads em software no headless. A leitura `GLES2::ReadPixels` apareceu no Spike 6 com Canvas WebGL, tanto em 3D quanto no simples.

## Evidência do compositor

Maratona inteira, 1.000 bolinhas, 1.280 × 720 CSS, semente 123456789. A simulação ficou no passo 90, com assinatura `8a1e1773` nas 16 tomadas. Cada trace cobre 12 quadros instrumentados e um quadro adicional do roteiro. Cada p50/p95 rAF usa 24 quadros depois de 20 de aquecimento, sem trace. O tempo de leitura é a média dos 12 quadros instrumentados. A contagem de quads cobre todo o trace. [Eventos CDP dos 16 traces](trace-eventos.json.gz).

| Renderizador | Visual | DPR | ReadPixels headless → janela (ms) | Quads em software headless → janela | rAF p50/p95 headless → janela (ms) |
| --- | --- | ---: | ---: | ---: | --- |
| v2.7 Canvas 2D | simples | 1 | 0 → 0 | 26 → 0 | 16,7/16,8 → 16,7/16,7 |
| v2.7 Canvas 2D | 3D | 1 | 0 → 0 | 26 → 0 | 16,7/16,7 → 16,7/33,3 |
| v2.7 Canvas 2D | simples | 2 | 0 → 0 | 26 → 0 | 16,7/16,7 → 16,7/16,7 |
| v2.7 Canvas 2D | 3D | 2 | 0 → 0 | 26 → 0 | 25,0/33,4 → 16,7/33,4 |
| Spike 6 WebGL | simples | 1 | 2,06 → 0 | 39 → 0 | 16,7/16,8 → 16,7/16,8 |
| Spike 6 WebGL | 3D | 1 | 4,50 → 0 | 52 → 0 | 16,7/16,7 → 16,7/16,8 |
| Spike 6 WebGL | simples | 2 | 20,26 → 0 | 39 → 0 | 33,3/50,0 → 16,7/16,7 |
| Spike 6 WebGL | 3D | 2 | 26,74 → 0 | 52 → 0 | 50,1/66,7 → 16,7/33,4 |

O Spike 6 teve 13 chamadas de leitura por trace headless, uma por quadro registrado, e zero nas quatro tomadas em janela. Os oito traces em janela tiveram 13 eventos `SkiaRenderer::SwapBuffers` cada e de 13 a 39 chamadas de `RasterDecoderImpl::DoRasterCHROMIUM`. Os traces headless registraram zero eventos com esses dois nomes.

## Protocolo dos A/Bs

Chromium 157.0.8103.38 na RTX 4090 Laptop, ANGLE/Vulkan, Xvfb 2.800 × 1.800 × 24. Chromium nas CPUs 4–11 com limite efetivo de 4 GiB, incluindo o processo GPU. Node 26.13.1 na CPU 2. Blocos headless e janela foram executados em sequência. Cada variante tem três repetições e a ordem das variantes gira ou inverte entre as repetições. O surge foi compartilhado com outros ensaios em CPUs distintas e com uso concorrente da GPU. As tomadas foram feitas entre 23h55 de 04/12 e 02h09 de 05/12, no horário de Brasília. O arquivo bruto registra a carga quando o roteiro a oferece. [Amostras dos A/Bs e controles](medidas.jsonl.gz). Os números do histórico da v2.0 e v2.5 são referências de suas próprias versões.

- **Navegador.** Entrada real do Testar, pista toda, 2 s de aquecimento e 8 s de coleta da M2. As células trazem v2.7 `0741412` → otimizado-2.7 `40fba21` → o mesmo otimizado com Worker.
- **Queda.** Primeiros 180 quadros após o primeiro vencedor por checkpoint, 20 de aquecimento, 3D, DPR 1. As células trazem `0741412` → `5b96bea` (sombra) → `0d429dc` (rampa) → `40fba21`. Os dois patches isolados têm o mesmo `desenho.js` dos heads locais dos PRs e são aplicados sobre a v2.7. A integração usa sua física. A simulação de queda segue o agendador da bancada, com foco a 0,55× quando acompanha o próximo bloco.
- **Cache.** `0741412` → `c772c8a`, Cima1 e Maratona, 1.000 bolinhas, DPR 1, vista perto. Três pares de 20 amostras com 5 de aquecimento. Preparo inclui leitura das texturas; miniaturas incluem a leitura dos pixels; o zoom alterna 0,85× e 1,025×. Mantivemos o mesmo trecho de cada chamada do ensaio da descrição.
- **Gestos.** `0741412` → `c798a46` (código do Spike 4), Maratona e Longa, 1.000 bolinhas, 3D, DPR 1 e 2, sem queda. Roteiros de zoom, pinça e pan, com 64 quadros de pausa final. O p95 de desenho cobre os quadros intermediários do gesto. A pausa inclui a maior chamada de desenho nas pausas internas e finais. rAF também inclui física, composição e entrega do evento.

## Testar no navegador

Cada célula traz as três medianas na ordem v2.7 → otimizado → otimizado com Worker. Há 288 tomadas na matriz final. A Cima1 com 1.000 em 3D e a Maratona com 200 no simples foram repetidas em janela DPR 1 após a sobreposição com outro ensaio nas CPUs reservadas. A tabela usa as repetições. O arquivo bruto preserva as primeiras tomadas, p50/p95/p99, intervalos de rAF e avanço da simulação em tempo real.

| Pista | Bolinhas | Visual | DPR | Headless FPS | Janela FPS | Headless p95 na principal (ms) | Janela p95 na principal (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| cima1 | 200 | 3d | 1 | 58,6 → 59,5 → 59,8 | 58,7 → 55,4 → 58,2 | 5,1 → 4,3 → 3,0 | 5,1 → 6,2 → 3,5 |
| cima1 | 200 | simples | 1 | 60,0 → 60,0 → 60,0 | 57,7 → 58,6 → 59,1 | 3,1 → 3,0 → 0,9 | 5,4 → 4,6 → 1,0 |
| cima1 | 1000 | 3d | 1 | 42,3 → 48,5 → 59,5 | 48,9 → 47,9 → 53,5 | 20,8 → 17,8 → 5,3 | 27,8 → 26,2 → 7,5 |
| cima1 | 1000 | simples | 1 | 59,4 → 59,8 → 60,0 | 58,9 → 52,2 → 57,2 | 12,2 → 10,6 → 1,6 | 19,4 → 32,7 → 3,2 |
| cima4 | 200 | 3d | 1 | 53,7 → 55,1 → 60,0 | 32,3 → 40,2 → 37,3 | 11,3 → 14,5 → 6,8 | 23,5 → 18,8 → 15,8 |
| cima4 | 200 | simples | 1 | 60,0 → 60,0 → 60,0 | 60,0 → 59,5 → 59,9 | 3,9 → 3,5 → 1,3 | 3,5 → 4,2 → 1,5 |
| cima4 | 1000 | 3d | 1 | 15,3 → 20,2 → 32,5 | 18,8 → 21,1 → 40,0 | 81,2 → 47,9 → 19,3 | 67,7 → 51,0 → 16,1 |
| cima4 | 1000 | simples | 1 | 40,4 → 40,6 → 57,9 | 42,7 → 58,6 → 46,2 | 37,3 → 30,1 → 3,5 | 39,6 → 18,0 → 6,0 |
| cima1 | 200 | 3d | 2 | 39,0 → 41,2 → 37,5 | 59,9 → 60,0 → 60,0 | 25,9 → 21,5 → 26,5 | 4,3 → 4,0 → 2,3 |
| cima1 | 200 | simples | 2 | 59,3 → 56,5 → 58,5 | 59,8 → 60,0 → 60,0 | 3,0 → 3,6 → 0,9 | 3,6 → 2,9 → 0,9 |
| cima1 | 1000 | 3d | 2 | 18,5 → 16,8 → 33,4 | 52,1 → 57,0 → 59,4 | 54,4 → 64,8 → 25,4 | 27,4 → 19,2 → 6,0 |
| cima1 | 1000 | simples | 2 | 30,7 → 32,1 → 58,1 | 47,4 → 57,4 → 60,0 | 30,7 → 29,7 → 1,5 | 38,7 → 17,1 → 2,0 |
| cima4 | 200 | 3d | 2 | 22,3 → 18,8 → 32,1 | 40,5 → 46,4 → 46,6 | 35,5 → 37,6 → 18,4 | 18,6 → 13,7 → 11,1 |
| cima4 | 200 | simples | 2 | 35,2 → 42,0 → 43,8 | 59,9 → 60,0 → 59,5 | 8,5 → 6,7 → 1,7 | 5,5 → 4,9 → 2,1 |
| cima4 | 1000 | 3d | 2 | 16,7 → 17,9 → 30,5 | 23,8 → 25,4 → 39,2 | 70,7 → 49,0 → 20,6 | 54,9 → 43,0 → 16,2 |
| cima4 | 1000 | simples | 2 | 20,0 → 20,3 → 38,8 | 42,0 → 46,3 → 51,1 | 40,7 → 38,4 → 2,8 | 40,6 → 36,0 → 5,0 |

- **Otimizado sem Worker.** Na Maratona com 200 em 3D e DPR 2, piorou o FPS nos três pares headless e melhorou nos três em janela. O p95 da principal acompanhou a inversão. Na Cima1 com 1.000 em 3D e DPR 2, o p95 da principal também passou de piora a ganho. Com 1.000 no simples e DPR 1 na Cima1, o p95 fez o caminho inverso.
- **Worker em 3D.** Na Maratona com 1.000, deu mais FPS nos três pares de cada modo de saída, nos dois DPRs, frente ao otimizado com a física na principal. Em janela com DPR 2, a simulação passou de 89,6% a 97,3% do tempo real nessa comparação.
- **Worker no simples.** Na Maratona com 1.000 e DPR 1, o ganho de FPS em todos os pares headless virou resultado misto em janela. O p95 da principal caiu nos três pares dos dois modos. Na Maratona com 200 e DPR 2, o FPS em janela ficou perto de 60 com as três variantes.

### Worker isolado

Maratona, 1.000 bolinhas, DPR 1. Ordem v2.7 → PR `5047756` com Worker desligado → mesmo PR com Worker ligado. As três rodadas por cenário usam 2 s de aquecimento e 8 s de coleta. Em 3D, ativar o Worker reduziu o p95 na principal e elevou o FPS em todos os pares dos dois modos, tanto diante da v2.7 como diante do PR com o Worker desligado. No simples, o ganho de FPS em relação à v2.7 desaparece com as três variantes perto de 60 FPS em janela.

| Visual | Headless FPS | Janela FPS | Headless p95 na principal (ms) | Janela p95 na principal (ms) |
| --- | --- | --- | --- | --- |
| 3D | 20,8 → 23,9 → 47,6 | 29,2 → 22,5 → 39,8 | 58,8 → 58,9 → 26,8 | 47,2 → 60,6 → 26,8 |
| Simples | 54,9 → 59,6 → 60,0 | 59,8 → 59,1 → 60,0 | 19,6 → 10,9 → 1,9 | 16,9 → 16,9 → 2,2 |

## Queda em lotes

Mediana do p95 do desenho síncrono, em ms. Cada célula traz v2.7 → sombra → rampa → otimizado. Há um desenho por passo, no modo em lotes do roteiro da queda usado na Rodada 4. Todas as tomadas registraram o primeiro ganhador no passo 71, os mesmos 13 cortes e a assinatura `e5e38cd7`.

| Vista | Headless | Janela |
| --- | --- | --- |
| toda | 548,3 → 175,9 → 532,9 → 133,8 | 61,0 → 59,4 → 43,9 → 46,9 |
| segue | 496,4 → 121,4 → 461,2 → 135,9 | 15,0 → 10,9 → 14,6 → 45,0 |

- **Sombra.** O p95 caiu nos três pares headless das duas vistas. Em janela, a diferença variou de −5,4 a +1,4 ms com a pista toda e de −5,0 a +0,3 ms seguindo. A queda forte do p95 deixa de se sustentar.
- **Rampa.** Com a pista toda, melhorou nos três pares em janela, com redução mediana de 28% no p95. Seguindo a frente, os pares variaram. Em headless, a mediana da vista toda mudou pouco.
- **Otimizado.** Com a pista toda, melhorou nos três pares dos dois modos. Seguindo a frente, melhorou nos três pares headless e piorou nos três em janela.

### Controle da queda com um desenho por rAF

Maratona seguindo a frente, v2.7 → otimizado. Os mesmos 180 passos e 13 cortes foram desenhados com espera por rAF entre os quadros. A inversão no p95 de desenho apareceu nos três pares. Em janela, o p95 do intervalo entre quadros piorou em dois pares e empatou no outro.

| Métrica | Headless | Janela |
| --- | --- | --- |
| P95 de desenho (ms) | 545,4 → 141,4 | 11,2 → 38,0 |
| P95 do intervalo rAF (ms) | 583,3 → 183,4 | 33,4 → 50,0 |

### Perfil seguindo a frente

O p95 do desenho cresceu na geração dos ladrilhos. Em todas as tomadas instrumentadas, cada versão gerou 311 ladrilhos, dos quais 112 foram refeitos, com a mesma assinatura física. O perfil usa a mediana dos p95 de três tomadas, em ms.

| Trecho | v2.7 | Otimizado | Otimizado com contexto padrão do ladrilho |
| --- | ---: | ---: | ---: |
| Desenho do quadro inteiro | 9,1 | 30,4 | 16,4 |
| Desenho dos ladrilhos por quadro | 4,1 | 28,5 | 15,4 |
| Composição da sombra da plataforma por quadro | 0,1 | 0,1 | 0,1 |
| Geração de um ladrilho | 1,8 | 16,9 | 7,5 |
| Seleção das peças por ladrilho gerado | 0,9 | 0,1 | 0,1 |
| Recorte e cópia da sombra do piso por ladrilho gerado | 0,1 | 9,4 | 0,1 |
| Rampa por ladrilho gerado | 0,6 | 7,5 | 6,8 |

A integração `59fd0f2` cria o canvas do ladrilho com `willReadFrequently: true`. Na fase medida como sombra, `desenharPlataforma` chama `ctx.drawImage` para compor `sombrasDoPiso.canvas` no ladrilho. Trocar somente o contexto do ladrilho pelo padrão eliminou o degrau nessa fase e deixou o custo residual concentrado na rampa. O custo medido na chamada inclui espera por trabalho anterior do Chromium. O controle preservou a física e os cortes. A comparação visual desse controle está fora do ensaio.

## Cache de desenho

Mediana das três médias de cada variante, em ms. A ordem é v2.7 → PR.

| Pista | Métrica | Headless | Janela |
| --- | --- | --- | --- |
| cima1 | texturas | 15,72 → 9,42 | 29,31 → 2,06 |
| cima1 | atlas | 32,36 → 13,39 | 9,77 → 15,75 |
| cima1 | miniaturas | 2,49 → 0,18 | 1,92 → 17,43 |
| cima4 | texturas | 35,12 → 42,13 | 31,36 → 24,90 |
| cima4 | atlas | 30,45 → 12,78 | 10,66 → 15,62 |
| cima4 | miniaturas | 41,94 → 0,15 | 46,72 → 2,26 |

O tempo síncrono do quadro com zoom alternado caiu nos três pares headless de cada pista e subiu nos três pares em janela. A miniatura da Maratona continuou mais barata nos dois modos. Na Cima1, a miniatura com leitura de pixels ficou mais cara nos três pares em janela. O preparo das texturas melhorou nas duas pistas em janela.

### Controle com apenas o zoom alternado

O controle alternou as mesmas escalas e manteve a câmera perto, em quadros separados por rAF, sem as leituras de textura e miniatura do ensaio combinado. O p95 de desenho caiu nos três pares de cada pista e modo de saída. Em janela, a mediana das médias caiu de 13,29 para 7,21 ms na Maratona e de 8,88 para 3,25 ms na Cima1. Na Maratona, o p95 de rAF em janela também caiu cerca de um intervalo de 60 Hz nos três pares. Tempos em ms, v2.7 → PR.

| Pista | Headless desenho p95 | Janela desenho p95 | Headless rAF p95 | Janela rAF p95 |
| --- | --- | --- | --- | --- |
| cima1 | 38,8 → 19,9 | 13,6 → 4,7 | 50,0 → 33,4 | 33,4 → 16,7 |
| cima4 | 51,1 → 30,4 | 20,0 → 11,1 | 66,7 → 50,1 | 33,3 → 16,7 |

## Zoom, pinça e pan

Medianas das três repetições, em ms. Em cada célula, v2.7 → Spike 4. No roteiro, `cima4` é a Maratona e `pinca` é o gesto de pinça. As poses e os passos coincidiram entre as variantes em cada par.

| Pista | DPR | Gesto | Headless pico / p95 | Headless pausa | Headless rAF p95 | Janela pico / p95 | Janela pausa | Janela rAF p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cima4 | 1 | pan | 31,2 / 28,2 → 29,8 / 20,2 | 30,0 → 26,8 | 83,4 → 83,4 | 8,2 / 6,9 → 6,7 / 5,3 | 10,1 → 5,7 | 50,0 → 50,1 |
| cima4 | 1 | zoom | 248,3 / 104,6 → 42,0 / 35,7 | 44,7 → 167,7 | 199,9 → 116,7 | 29,6 / 13,8 → 13,6 / 10,3 | 21,9 → 89,9 | 83,4 → 83,3 |
| cima4 | 1 | pinca | 184,6 / 137,2 → 21,3 / 18,8 | 86,3 → 35,3 | 149,9 → 66,7 | 12,0 / 10,6 → 7,2 / 7,1 | 15,0 → 18,5 | 50,0 → 50,0 |
| cima4 | 2 | pan | 107,8 / 91,6 → 54,8 / 50,9 | 73,6 → 63,3 | 166,6 → 116,7 | 11,2 / 10,0 → 46,0 / 22,2 | 14,7 → 18,3 | 50,1 → 83,3 |
| cima4 | 2 | zoom | 320,6 / 181,9 → 47,7 / 34,6 | 59,6 → 108,5 | 233,3 → 116,7 | 55,8 / 34,4 → 26,3 / 15,5 | 47,5 → 92,9 | 100,1 → 83,4 |
| cima4 | 2 | pinca | 179,3 / 115,0 → 25,9 / 25,1 | 73,0 → 21,6 | 183,3 → 83,4 | 17,4 / 16,2 → 12,4 / 7,5 | 34,8 → 11,9 | 83,3 → 50,0 |
| longa | 1 | pan | 20,0 / 14,0 → 16,5 / 16,0 | 15,9 → 15,7 | 83,4 → 83,4 | 6,0 / 4,3 → 8,5 / 6,5 | 4,7 → 7,2 | 50,0 → 83,3 |
| longa | 1 | zoom | 153,6 / 98,5 → 31,8 / 29,7 | 24,5 → 153,5 | 183,3 → 116,6 | 29,5 / 19,8 → 17,4 / 15,1 | 6,4 → 147,3 | 116,6 → 100,0 |
| longa | 1 | pinca | 192,6 / 173,3 → 12,4 / 10,2 | 37,0 → 20,2 | 216,6 → 66,7 | 23,8 / 20,5 → 6,4 / 5,6 | 7,0 → 10,6 | 66,7 → 50,1 |
| longa | 2 | pan | 90,0 / 76,3 → 43,2 / 37,5 | 68,4 → 72,0 | 133,4 → 100,0 | 8,0 / 7,5 → 71,5 / 17,0 | 5,5 → 15,1 | 50,1 → 100,1 |
| longa | 2 | zoom | 587,3 / 301,9 → 60,4 / 50,1 | 146,8 → 130,5 | 383,3 → 150,0 | 179,7 / 72,6 → 19,2 / 16,0 | 16,9 → 66,1 | 183,4 → 99,9 |
| longa | 2 | pinca | 117,4 / 88,8 → 27,9 / 27,3 | 48,3 → 27,2 | 149,9 → 99,9 | 13,5 / 12,3 → 5,5 / 4,2 | 8,2 → 11,9 | 66,7 → 50,1 |

- **Pan em DPR 2.** O p95 do desenho caiu em todos os pares headless e subiu em todos os pares em janela nas duas pistas. O p95 de rAF também piorou nos três pares da Maratona em janela. Na Longa, os pares em janela variaram.
- **Zoom e pinça.** O p95 do desenho durante o gesto caiu em todos os pares nos dois modos de saída. Em janela, o ganho de rAF do zoom variou nos pares da Maratona e na Longa DPR 1. Na Longa DPR 2, caiu nos três pares.
- **Pausas.** Em janela, o maior tempo de desenho nas pausas do zoom aumentou em todos os pares. Na pinça da Longa, a pausa melhorou em todos os pares headless e piorou em todos em janela, nos dois DPRs.

## Descrições dos PRs

| PR | Resultado contra a v2.7 em janela | Atualizar na descrição |
| --- | --- | --- |
| 3 · queda-sombra | **Empate prático neste recorte.** P95 de 61,0 → 59,4 ms na pista toda e 15,0 → 10,9 ms seguindo. As diferenças dos pares mudaram de sinal nas duas vistas. | Acrescentar o teste v2.7 em janela e identificar a grande redução anterior como headless. |
| 12 · queda-rampa | **Ganha na pista toda, empata seguindo.** P95 de 61,0 → 43,9 e 15,0 → 14,6 ms. | Acrescentar o A/B v2.7 em janela, com as duas vistas e seus sinais. |
| 13 · desenho-cache | **Ganha no zoom isolado e nas miniaturas da Maratona.** O p95 do zoom isolado foi de 20,0 → 11,1 ms. Na Maratona, preparo 31,36 → 24,90 ms e miniatura 46,72 → 2,26 ms. No ensaio da descrição, zoom alternado 10,66 → 15,62 ms. Na Cima1, a miniatura com leitura passou de 1,92 → 17,43 ms. | Substituir as cifras de desempenho da v2.7 e separar o ensaio com leituras do controle que mede só o zoom. |
| 16 · diagnostico-testar | **Ganha na recuperação.** Com `628d4e0`, reinício durante a carga de 2 → 1 simulação, ausência de Wasm de 1 → 0 pedido do Rapier e falha 3D recuperada em 2D. Os 14 cenários funcionais por lado passaram no conferidor em janela. | As contagens da descrição foram reproduzidas. |
| 17 · worker-testar | **Ganha no trabalho da principal, ganha FPS em 3D e empata em FPS no simples.** Com 1.000 na Maratona em DPR 1, 3D de 29,2 → 39,8 FPS e 47,2 → 26,8 ms de p95 na principal. No simples, 59,8 → 60,0 FPS e 16,9 → 2,2 ms. | Atualizar o desempenho na v2.7 com o ensaio isolado de `5047756` e identificar a duração e o percentil da amostra. |

As descrições antigas da v2.0 e da v2.5 servem como histórico headless de suas versões. O Spike 4 permanece como ensaio de gesto, com p95 menor no zoom e na pinça em janela e pan em DPR 2 mais caro nas duas pistas.

## Reproduzir

Aponte `PLAYWRIGHT_MODULE` para a instalação local. O [roteiro](medir.sh) usa só os objetos do Git local e serve o editor no loopback. A sondagem usa o roteiro de `877c2cc` e o renderizador WebGL de `4394849`. Para reproduzir o controle metodológico desta rodada, use o mesmo comando com `headless`.

```sh
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
saida=/tmp/gude-m3-medidas
bancada/janela/medir.sh trace janela "$saida/traces"
for ensaio in navegador queda queda-raf queda-perfil cache atlas gestos worker-isolado diagnostico; do
  bancada/janela/medir.sh "$ensaio" janela "$saida"
done
```
