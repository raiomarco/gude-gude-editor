# W164 · custo das bolinhas em 3D na v2.97

**Com 1.000 bolinhas e CPU 4×, retirar a pintura tirou 15,9 ms do intervalo mediano (39,1 → 22,8 ms), em 6 de 6 rodadas. Com CPU 1×, em DPR 1 e 2, não mudou nada: os dois lados ficam em 60 Hz.**

É o teto, não o ganho de um WebGL: ele ainda teria de desenhar as bolinhas. Em CPU 4×, só 3,4 ms dos 15,9 estão na chamada de desenho em JavaScript; o resto é trabalho do navegador depois dela. A espera de 5 ms plantada foi acusada no JS em todas as células completas e no intervalo em CPU 4×.

## Alcance da medida

Completas, com 6 rodadas: 1.000 em DPR 1 (CPU 1× e 4×) e DPR 2 (CPU 1×), e 200 em DPR 1. 200 em DPR 2 parou com 2 rodadas, de propósito, e 5.000 não foi medida: nenhuma das duas muda a decisão. Medida em duas partes, 24/12, com a regra do README, sem mudança.

## Medidas em ms

Célula indica bolinhas / DPR / CPU. V, T, V2 e A são medianas entre rodadas completas. As diferenças são medianas dos pares. R é o ruído de cada métrica. Quando ainda não há rodada completa, a linha parcial mostra as tomadas disponíveis da primeira rodada e diferenças individuais, sem decisão. A contagem mostra quantos pares superam R e ✓ marca aprovação pela regra prévia.

| Célula | Métrica | V | T | V2 | A | R | V − T | Pares | A − V | Pares |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1000/1/1 | Intervalo | 16,665 | 16,675 | 16,668 | 16,668 | 0,012 | -0,013 | 0/6 | 0,005 | 1/6 |
| 1000/1/1 | P95 | 18,175 | 18,212 | 18,255 | 18,288 | 0,125 | -0,015 | 0/6 | 0,172 | 4/6 |
| 1000/1/1 | JS | 1,719 | 0,932 | 1,701 | 6,717 | 0,053 | 0,794 | 6/6 ✓ | 4,995 | 6/6 ✓ |
| 1000/1/4 | Intervalo | 39,101 | 22,815 | 41,912 | 50,339 | 4,395 | 15,889 | 6/6 ✓ | 11,375 | 6/6 ✓ |
| 1000/1/4 | P95 | 50,953 | 33,987 | 52,922 | 58,650 | 2,978 | 15,833 | 6/6 ✓ | 7,965 | 6/6 ✓ |
| 1000/1/4 | JS | 7,243 | 3,835 | 7,958 | 12,713 | 0,873 | 3,370 | 6/6 ✓ | 5,627 | 6/6 ✓ |
| 200/1/1 | Intervalo | 16,653 | 16,713 | 16,805 | 16,798 | 0,163 | 0,015 | 2/6 | 0,107 | 2/6 |
| 200/1/1 | P95 | 22,270 | 21,930 | 21,755 | 22,350 | 0,553 | 0,362 | 3/6 | 0,178 | 2/6 |
| 200/1/1 | JS | 1,132 | 1,002 | 1,133 | 6,118 | 0,065 | 0,111 | 4/6 | 4,993 | 6/6 ✓ |
| 1000/2/1 | Intervalo | 16,730 | 16,723 | 16,740 | 16,745 | 0,160 | 0,015 | 2/6 | -0,070 | 2/6 |
| 1000/2/1 | P95 | 22,395 | 21,545 | 22,205 | 21,998 | 0,778 | 0,380 | 2/6 | -0,193 | 1/6 |
| 1000/2/1 | JS | 1,710 | 0,984 | 1,760 | 6,745 | 0,045 | 0,725 | 6/6 ✓ | 5,035 | 6/6 ✓ |
| 200/2/1 | Intervalo | 16,777 | 16,840 | 16,707 | 16,727 | 0,070 | -0,062 | 0/2 | -0,050 | 0/2 |
| 200/2/1 | P95 | 22,373 | 21,967 | 22,180 | 22,247 | 0,453 | 0,405 | 1/2 | -0,125 | 0/2 |
| 200/2/1 | JS | 1,112 | 1,132 | 1,121 | 6,115 | 0,009 | -0,020 | 1/2 | 5,003 | 2/2 |

## Conferência

Chrome 159.0.8154.6. ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Version 27.3 (Build 26C62)). Canvas 2D enabled. 106 tomadas aceitas, 75 descartadas por CPU. Máximo de CPU alheia aceito de 25%. Câmera e assinatura física do passo 500 idênticas entre tomadas válidas de cada célula. O número de passos até o fim da janela pode variar com o tempo real de cada quadro.

| Célula | Rodadas | Passos até o fim | Zoom | Canvas físico |
|---|---:|---:|---:|---:|
| 1000/1/1 | 6 | 475–479 | 0.012444956738743759 | 1280 × 720 |
| 1000/1/4 | 6 | 385–456 | 0.012444956738743759 | 1280 × 720 |
| 200/1/1 | 6 | 475–479 | 0.012444956738743759 | 1280 × 720 |
| 1000/2/1 | 6 | 476–478 | 0.012444956738743759 | 2560 × 1440 |
| 200/2/1 | 2 | 475–478 | 0.012444956738743759 | 2560 × 1440 |
