# Desempenho do desenho 3D

O índice reduz o primeiro quadro nas duas pistas e nos dois rasters. O recorte economiza tempo durante o zoom em três dos quatro cenários. O pouso ganha em regime em um cenário e encarece a entrada nesse mesmo cenário. O cursor ficou dentro do ruído de tempo em todas as medições.

## Medianas em milissegundos

Em cada célula, a primeira medida corresponde à média dos dois controles de cada trio, a segunda à candidata. A tabela mostra as medianas dessas duas séries. O negrito indica ganho maior que o ruído pelo critério pareado da F109. A única regressão de tempo acima do ruído está marcada em itálico.

| Raster | Pista | Porte | Primeiro quadro | Zoom com quedas |
|---|---|---|---:|---:|
| RTX | 198 canhões | Recorte | 659,05 → 658,40 | **130,60 → 122,50** |
| RTX | 198 canhões | Canhão | **646,55 → 212,40** | 128,05 → 118,35 |
| RTX | 198 canhões | Pouso | *684,70 → 677,70* | **123,23 → 116,60** |
| RTX | 198 canhões | Quedas | 653,15 → 664,80 | 130,65 → 128,20 |
| RTX | Tudo Caro | Recorte | 210,00 → 197,30 | **28,43 → 25,55** |
| RTX | Tudo Caro | Canhão | **192,00 → 72,60** | 26,03 → 26,05 |
| RTX | Tudo Caro | Pouso | 184,10 → 171,80 | 26,33 → 24,60 |
| RTX | Tudo Caro | Quedas | 183,80 → 198,60 | 26,25 → 25,20 |
| SwiftShader | 198 canhões | Recorte | 909,60 → 944,10 | 192,18 → 181,10 |
| SwiftShader | 198 canhões | Canhão | **947,30 → 494,50** | 193,35 → 180,85 |
| SwiftShader | 198 canhões | Pouso | 920,35 → 922,40 | 186,13 → 177,70 |
| SwiftShader | 198 canhões | Quedas | 834,55 → 984,50 | 175,58 → 178,70 |
| SwiftShader | Tudo Caro | Recorte | 293,25 → 280,40 | **57,53 → 54,20** |
| SwiftShader | Tudo Caro | Canhão | **281,55 → 195,60** | 57,40 → 56,10 |
| SwiftShader | Tudo Caro | Pouso | 281,50 → 281,70 | 57,23 → 56,85 |
| SwiftShader | Tudo Caro | Quedas | 284,30 → 275,50 | 56,95 → 56,95 |

O sinal é decidido dentro de cada trio. Para A, B e A′, o ganho é (A + A′)/2 − B e o ruído é |A − A′|. Exigimos mediana do ganho maior que a do ruído e pelo menos cinco dos nove ganhos maiores que o próprio ruído. Para regressão invertemos o sinal. As [diferenças pareadas](dados/ganho.tsv) podem ter sinal diferente da subtração das duas medianas. No pouso com 198 canhões na RTX, o primeiro quadro custou mais 41,05 ms pela mediana pareada, contra 38,30 ms de ruído e seis regressões acima do próprio ruído. O ganho em regime foi 13,80 ms contra 8,30 ms de ruído.

## Memória

As medianas pareadas do heap quente após coleta de lixo mostram que o índice custa 188 e 189 KiB em 198 canhões, 360 e 359 KiB em Tudo Caro, na ordem RTX e software. O cache de pouso custa 25 e 27 KiB em 198 canhões. Em Tudo Caro, o aumento do heap quente do pouso ficou no ruído. Ao descontar o heap anterior ao primeiro quadro, o aumento foi 13 e 17 KiB. Recorte e cursor ficaram dentro do ruído no heap quente. Nenhuma mudança de buffers superou o ruído. Os números são do CDP Runtime.getHeapUsage após HeapProfiler.collectGarbage. usedSize mede o heap JavaScript e backingStorageSize inclui armazenamento externo. RSS e VRAM ficam fora da medida.

## Como foi medido

Chromium 159 em janela no Xvfb, 1280 × 720, DPR 1, RTX 4090 Laptop via Vulkan e SwiftShader. A página mede a duração da chamada a desenharQuadro na thread principal com CPU 4× pelo CDP. Cada tomada cria um desenho e limpa as seis distâncias por canhão. A montagem da pista e criarDesenho estão fora do cronômetro. O primeiro quadro inclui as consultas frias e os demais trabalham com o desenho quente. O zoom alterna 0,65 e 0,42 com centro no primeiro canhão. Usamos a mediana de oito quadros após seis de aquecimento. Como na F109, a física fica parada, com 100 bolinhas vivas, 888 quedas encerradas e 12 ainda em curso atrás da plataforma. O cenário é sintético e não mede FPS da corrida completa.

Foram 144 trios válidos, nove por combinação de raster, pista e porte. Alternamos A/B/A′ e A′/B/A e rodamos os quatro portes em ordem rotativa. Cinco trios interrompidos ficaram fora da análise. Os logs [RTX](dados/ganho-rtx.jsonl) e [software](dados/ganho-software.jsonl) incluem as frequências em MHz das CPUs 8 a 15 e a carga em cinco instantes por tomada. Nos trios aceitos, load1 de 4,11 a 9,31 e 671 a 5.100 MHz na RTX, de 1,12 a 8,76 e 797 a 5.574 MHz em software. Para recalcular, execute `node bancada/f109b/resumir.mjs` na raiz da auditoria.
