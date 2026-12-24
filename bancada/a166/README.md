# A166 · as mesmas bolinhas em 3D por menos

Protocolo escrito antes de qualquer número de protótipo. Base V = v2.97 = `d0b95eca`. Lote derivado do da W164 (`origin/aud/w164`, `bancada/w164/`): Maratona (`cima4`), Testar em 3D, 1280 × 720, semente 123456789, janela de 3 s a 8 s depois de Largar, Chrome sem janela novo por tomada, ANGLE Metal, CPU alheia acima de 25% invalida a tomada.

## Regra de tempo dos protótipos

Seis rodadas espelhadas V P V2 (V2 = segunda tomada da v2.97), 1.000 bolinhas, DPR 1, CPU 4× e 1×. Por tomada, mediana do intervalo entre inícios de quadro. Ruído R = mediana de |V − V2| nos seis pares. **Há ganho se a mediana de V − P superar R e pelo menos 5 das 6 diferenças superarem R.** O tempo em JavaScript e o P95 são informados, mas não decidem.

## Regra de imagem (vem antes do tempo)

RGBA da tela inteira, quadro a quadro, relógio e semente fixos: protótipo contra V, V contra V e V com um pixel plantado. Com placa (Metal) e em software; 2D de fora, 3D com a pista toda e 3D de perto. A prova só vale se acusar o pixel plantado. Um hash que nenhuma tomada de V deu reprova o protótipo.

## Regra da ablação

Três rodadas por braço em CPU 4×: S sem sombras de contato, B sem brilho da skin 5, K sem as cópias do atlas, SBK sem os três, T como na W164 (também sem quedas, mortes, chegadas e bolinhas no ar), V e V2. Parte que custa menos que o ruído (mediana de |V − V2|) fica de fora.

## Mudança registrada às 20h36 de 24/12, antes do primeiro número da medida pareada

A máquina ficou ocupada por outros agentes: 30 min deram 13 tomadas válidas. O lote de cinco braços parou de propósito. Duas trocas:

1. **Medida pareada (complementar, não substitui a regra de tempo).** `pareado.mjs`: numa página só, os braços V, BMP, ENXUTO, TUDO e V2 se alternam quadro a quadro, cada um com o seu módulo e o seu desenho. Custo de um quadro = CPU da thread principal (`tdur` do rastro) no desenho em JavaScript, mais `RasterCHROMIUM`, mais `Commit`. Um protótipo só baixa o custo se a mediana de V − P for maior que |V − V2| nas quatro repetições.
2. **Regra de tempo**: o lote segue só com V, TUDO e V2. Com menos de seis rodadas não há decisão por ela, só descrição.
