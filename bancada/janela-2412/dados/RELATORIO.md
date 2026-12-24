# Janela de 24/12: o que rodou

| Lote | Situação | De | Até | Resumo |
|---|---|---|---|---|
| F144 ensaio-giro | feito |  |  | ensaio OK |
| F144 G1 | feito | 02:00:13 | 02:07:21 | OK |
| F143b ensaio | feito |  |  | ensaio OK |
| F143b T1 | feito | 02:07:33 | 02:23:05 | OK |
| F143b B0 | feito | 02:23:18 | 02:24:26 | OK |
| F143b B1 | feito | 02:24:38 | 02:26:50 | OK |
| F143b T2 | feito | 02:28:15 | 02:43:41 | OK |
| F143b T3 | feito | 02:43:53 | 02:55:58 | OK |
| F144 T2 | feito | 02:56:10 | 03:14:14 | OK |
| F143b T4 | parcial | 03:35:40 | 03:50:09 | PARCIAL: tempo esgotado; repetir o comando retoma |
| F144 G2 | feito | 03:29:10 | 03:35:27 | OK |

## F144, giro

INCONCLUSIVO	16 blocos, mínimo 12; sítio 1: -5.8 ms, 7 de 16 acima de zero, teto +23.7, ruído 23.2; sítio 1 fora da posição 1: -7.0, 5 de 12; posição 1 contra o mesmo sítio fora dela: +17.3, 13 de 16, teto +34.2, ruído 18.4

| Sítio | total: P → C; mediana de d [menor..maior] | reanalisar: P → C; mediana de d [menor..maior] | lados: P → C; mediana de d [menor..maior] | gc: P → C; mediana de d [menor..maior] | gcMaior: P → C; mediana de d [menor..maior] |
|---|---|---|---|---|---|
| 0 | 347.5 → 351.4; +19.5 [-49.1..+41.2] | 258.2 → 263.9; +17.0 [-49.8..+36.2] | 78.9 → 86.1; +10.8 [-16.5..+20.9] | 12.7 → 13.1; +0.3 [-5.1..+6.5] | 0.0 → 0.0; +0.0 [-0.1..+0.0] |
| 1 | 321.5 → 326.8; -5.8 [-44.2..+68.0] | 233.0 → 241.1; +2.3 [-39.4..+60.6] | 74.9 → 78.2; -1.0 [-14.5..+33.4] | 11.6 → 12.2; +0.6 [-7.8..+9.3] | 0.0 → 0.0; +0.0 [-0.0..+0.1] |
| 2 | 310.6 → 308.3; -2.4 [-62.9..+34.3] | 227.4 → 221.0; -3.5 [-58.4..+30.6] | 75.1 → 55.4; -17.2 [-30.2..+13.6] | 11.0 → 12.7; +0.8 [-2.3..+8.7] | 0.0 → 0.0; +0.0 [-0.2..+0.1] |
| 3 | 259.3 → 199.9; -60.5 [-109.5..-22.8] | 183.2 → 120.7; -63.4 [-103.7..-28.2] | 80.9 → 23.6; -57.6 [-70.6..-42.8] | 11.2 → 8.8; -3.7 [-10.8..+4.9] | 0.0 → 0.0; +0.0 [-0.1..+0.1] |

| Posição | total: P → C; mediana de d [menor..maior] | reanalisar: P → C; mediana de d [menor..maior] | lados: P → C; mediana de d [menor..maior] | gc: P → C; mediana de d [menor..maior] | gcMaior: P → C; mediana de d [menor..maior] |
|---|---|---|---|---|---|
| 0 | 306.4 → 300.1; -14.8 [-109.5..+64.7] | 223.6 → 219.9; -14.8 [-100.1..+58.9] | 79.8 → 64.2; -16.7 [-70.1..+14.6] | 12.5 → 12.6; +0.2 [-2.6..+5.8] | 0.0 → 0.0; +0.0 [-0.1..+0.1] |
| 1 | 322.5 → 331.1; +8.5 [-62.0..+36.6] | 236.8 → 244.7; +10.2 [-69.9..+35.2] | 74.9 → 74.3; -1.8 [-63.9..+17.0] | 9.6 → 11.2; +0.8 [-8.6..+8.7] | 0.0 → 0.0; +0.0 [-0.0..+0.1] |
| 2 | 326.5 → 333.8; -1.6 [-107.2..+68.0] | 237.4 → 243.0; -1.5 [-103.7..+60.6] | 83.4 → 76.9; -5.0 [-70.6..+33.4] | 11.2 → 12.7; +0.7 [-9.8..+9.3] | 0.0 → 0.0; -0.0 [-0.2..+0.1] |
| 3 | 323.2 → 311.8; -21.1 [-77.0..+29.3] | 238.6 → 229.3; -21.5 [-81.5..+27.7] | 76.5 → 67.6; -14.5 [-65.4..+20.9] | 11.6 → 11.5; -1.6 [-10.8..+4.7] | 0.0 → 0.0; +0.0 [-0.1..+0.0] |

C, ladosQueFicaram (dentro de lados): sítio 0 8.3 ms, desistiu em 32 de 32; sítio 1 8.2 ms, desistiu em 32 de 32; sítio 2 21.7 ms, desistiu em 0 de 32; sítio 3 15.6 ms, desistiu em 0 de 32

## F144, tempo

### cima4 placa 4x: 3 bloco(s)

| Medida | P → C | V → C |
|---|---|---|
| soltar: evento até o quadro (ms) | 225.8 → 173.9; -47.3 [-73.1..-46.3], ruído 2.7 **cai** | 280.9 → 173.9; -112.9 [-114.3..-97.8], ruído 22.5 **cai** |
| soltar: reanalisar (ms) | 177.3 → 125.5; -47.1 [-74.9..-44.9], ruído 4.5 **cai** | 229.9 → 125.5; -112.1 [-112.2..-93.2], ruído 18.7 **cai** |
| girar: evento até o quadro (ms) | 265.5 → 257.2; -13.8 [-22.5..-2.0], ruído 9.3 **cai** | 300.0 → 257.2; -41.6 [-48.2..-41.2], ruído 13.5 **cai** |
| girar: reanalisar (ms) | 206.0 → 192.1; -17.3 [-22.3..-3.8], ruído 19.3 | 238.6 → 192.1; -46.5 [-58.0..-40.4], ruído 17.0 **cai** |
| desfazer: evento até o quadro (ms) | 212.2 → 181.4; -27.4 [-44.8..-23.0], ruído 8.4 **cai** | 259.5 → 181.4; -81.3 [-82.0..-57.8], ruído 8.4 **cai** |
| desfazer: reanalisar (ms) | 168.3 → 135.9; -29.7 [-44.2..-24.4], ruído 11.6 **cai** | 208.9 → 135.9; -77.4 [-79.1..-58.0], ruído 8.6 **cai** |
| soltar grupo: evento até o quadro (ms) | 244.2 → 194.7; -50.7 [-63.7..-49.5], ruído 10.4 **cai** | 284.2 → 194.7; -89.5 [-115.5..-68.9], ruído 9.7 **cai** |
| soltar grupo: reanalisar (ms) | 201.4 → 147.3; -54.1 [-68.0..-48.8], ruído 7.5 **cai** | 237.8 → 147.3; -90.5 [-112.2..-69.1], ruído 7.1 **cai** |

### tudo-caro placa 4x: 3 bloco(s)

| Medida | P → C | V → C |
|---|---|---|
| soltar: evento até o quadro (ms) | 262.6 → 192.6; -70.0 [-94.3..-64.1], ruído 6.8 **cai** | 352.4 → 192.6; -164.6 [-173.9..-159.8], ruído 4.0 **cai** |
| soltar: reanalisar (ms) | 184.2 → 112.6; -71.6 [-91.3..-57.9], ruído 2.6 **cai** | 275.5 → 112.6; -167.5 [-169.3..-160.3], ruído 2.2 **cai** |
| girar: evento até o quadro (ms) | 318.4 → 314.9; +2.0 [-6.0..+16.7], ruído 12.3 | 406.4 → 314.9; -94.0 [-97.1..-49.0], ruído 7.6 **cai** |
| girar: reanalisar (ms) | 224.8 → 230.7; +9.2 [-2.4..+22.7], ruído 12.9 | 311.8 → 230.7; -81.2 [-93.5..-44.4], ruído 1.7 **cai** |
| desfazer: evento até o quadro (ms) | 247.0 → 192.9; -51.6 [-58.4..-46.9], ruído 5.2 **cai** | 340.3 → 192.9; -147.4 [-159.4..-135.7], ruído 5.1 **cai** |
| desfazer: reanalisar (ms) | 167.3 → 117.9; -49.4 [-52.1..-49.0], ruído 8.5 **cai** | 262.3 → 117.9; -142.9 [-160.8..-133.1], ruído 7.5 **cai** |
| soltar grupo: evento até o quadro (ms) | 272.6 → 219.1; -53.7 [-58.5..-50.8], ruído 14.9 **cai** | 346.8 → 219.1; -136.3 [-141.6..-127.7], ruído 14.4 **cai** |
| soltar grupo: reanalisar (ms) | 193.1 → 140.9; -53.6 [-58.9..-52.2], ruído 13.2 **cai** | 272.3 → 140.9; -138.8 [-145.2..-131.4], ruído 12.9 **cai** |
| testar: evento até o quadro (ms) | 12701.4 → 13048.0; +190.4 [-216.3..+1332.2], ruído 499.3 | 13140.1 → 13048.0; -92.1 [-841.1..+1109.8], ruído 376.7 |
| testar: reanalisar (ms) | 5.2 → 5.1; -0.7 [-1.1..+0.6], ruído 0.7 | 249.2 → 5.1; -243.9 [-257.0..-243.2], ruído 3.8 **cai** |

Imagem cima4 software (controle): CONTROLES ACUSADOS; 57 fotos por tomada, tomadas {"P":2,"Z":1,"X":1}; imagem fora: {"X":["abrir","soltar 0","desfazer soltar 0","refazer soltar 0","desfazer de novo soltar 0","soltar grupo 0","desfazer soltar grupo 0","refazer soltar grupo 0","desfazer de novo soltar grupo 0","girar 0","desfazer girar 0","refazer girar 0","desfazer de novo girar 0","apagar 0","desfazer apagar 0","soltar 1","desfazer soltar 1","refazer soltar 1","desfazer de novo soltar 1","soltar grupo 1","desfazer soltar grupo 1","refazer soltar grupo 1","desfazer de novo soltar grupo 1","girar 1","desfazer girar 1","refazer girar 1","desfazer de novo girar 1","apagar 1","desfazer apagar 1","soltar 2","desfazer soltar 2","refazer soltar 2","desfazer de novo soltar 2","soltar grupo 2","desfazer soltar grupo 2","refazer soltar grupo 2","desfazer de novo soltar grupo 2","girar 2","desfazer girar 2","refazer girar 2","desfazer de novo girar 2","apagar 2","desfazer apagar 2","soltar 3","desfazer soltar 3","refazer soltar 3","desfazer de novo soltar 3","soltar grupo 3","desfazer soltar grupo 3","refazer soltar grupo 3","desfazer de novo soltar grupo 3","girar 3","desfazer girar 3","refazer girar 3","desfazer de novo girar 3","apagar 3","desfazer apagar 3"]}; análise fora: {"Z":["soltar 0","desfazer de novo soltar 0","soltar grupo 0","desfazer de novo soltar grupo 0","girar 0","desfazer de novo girar 0","apagar 0","desfazer apagar 0","soltar 1","desfazer soltar 1","refazer soltar 1","desfazer de novo soltar 1","soltar grupo 1","desfazer soltar grupo 1","refazer soltar grupo 1","desfazer de novo soltar grupo 1","girar 1","desfazer girar 1","refazer girar 1","desfazer de novo girar 1","apagar 1","desfazer apagar 1","soltar 2","desfazer soltar 2","refazer soltar 2","desfazer de novo soltar 2","soltar grupo 2","desfazer soltar grupo 2","refazer soltar grupo 2","desfazer de novo soltar grupo 2","girar 2","desfazer girar 2","refazer girar 2","desfazer de novo girar 2","apagar 2","desfazer apagar 2","soltar 3","desfazer soltar 3","refazer soltar 3","desfazer de novo soltar 3","soltar grupo 3","desfazer soltar grupo 3","refazer soltar grupo 3","desfazer de novo soltar grupo 3","girar 3","desfazer girar 3","refazer girar 3","desfazer de novo girar 3","apagar 3","desfazer apagar 3"]}; base instável: nenhuma

Imagem tudo-caro software (controle): CONTROLES ACUSADOS; 33 fotos por tomada, tomadas {"P":2,"Z":1,"X":1}; imagem fora: {"X":["abrir","soltar 0","desfazer soltar 0","refazer soltar 0","desfazer de novo soltar 0","soltar grupo 0","desfazer soltar grupo 0","refazer soltar grupo 0","desfazer de novo soltar grupo 0","girar 0","desfazer girar 0","refazer girar 0","desfazer de novo girar 0","apagar 0","desfazer apagar 0","soltar 1","desfazer soltar 1","refazer soltar 1","desfazer de novo soltar 1","soltar grupo 1","desfazer soltar grupo 1","refazer soltar grupo 1","desfazer de novo soltar grupo 1","girar 1","desfazer girar 1","refazer girar 1","desfazer de novo girar 1","apagar 1","desfazer apagar 1","testar 3d, quadro 10","testar 3d, quadro 20","testar 3d, quadro 30","testar 3d, quadro 40"]}; análise fora: {"Z":["soltar 0","desfazer de novo soltar 0","girar 0","desfazer de novo girar 0","apagar 0","desfazer apagar 0","soltar 1","desfazer soltar 1","refazer soltar 1","desfazer de novo soltar 1","soltar grupo 1","desfazer soltar grupo 1","refazer soltar grupo 1","desfazer de novo soltar grupo 1","girar 1","desfazer girar 1","refazer girar 1","desfazer de novo girar 1","apagar 1","desfazer apagar 1"]}; base instável: nenhuma

Imagem canhoes-198 software: IGUAL; 61 fotos por tomada, tomadas {"P":2,"C":1}; imagem fora: {}; análise fora: {}; base instável: nenhuma

Imagem cima4 software: IGUAL; 57 fotos por tomada, tomadas {"P":2,"C":1}; imagem fora: {}; análise fora: {}; base instável: nenhuma

Imagem tudo-caro software: IGUAL; 61 fotos por tomada, tomadas {"P":2,"C":1}; imagem fora: {}; análise fora: {}; base instável: nenhuma

Descartados: giro-tudo-caro-placa-4-01 (CPU de terceiros na tomada 2: 41.16%); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 1: 26.98%); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 1: 25.13%); tempo-cima4-placa-4-01 (LIMITE); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 2: 28.94%); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 1: 42.42%); tempo-cima4-placa-4-01 (LIMITE); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 4: 27.34%); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 4: 41.18%); tempo-cima4-placa-4-01 (CPU de terceiros na tomada 3: 28.6%); tempo-cima4-placa-4-01 (LIMITE); tempo-cima4-placa-4-01 (LIMITE); tempo-cima4-placa-4-02 (CPU de terceiros na tomada 5: 48.04%); tempo-cima4-placa-4-02 (CPU de terceiros na tomada 1: 53.98%); tempo-cima4-placa-4-02 (CPU de terceiros na tomada 2: 26.97%); tempo-tudo-caro-placa-4-01 (CPU de terceiros na tomada 2: 41.71%); tempo-tudo-caro-placa-4-01 (LIMITE); tempo-tudo-caro-placa-4-01 (CPU de terceiros na tomada 1: 25.09%)

## F143b, regras

FALTA	Início 4×	faltam tomadas da Tudo Caro ou da Cima4
PASSA	Quadro 4×	tudo-caro 3d checkpoint placa 4x 30 espera 0 3 s: D -1.9 (ruído 1.0); E -1.6 (ruído 1.2), 8 blocos
PASSA	Quadro 4×	cima4 simples inicio placa 4x 200 espera 0 3 s: D +0.0 (ruído 0.0); E +0.0 (ruído 0.1), 8 blocos
FALTA	Quadro 4×	tudo-caro simples inicio placa 4x 1000 espera 0 20 s: D +0.3 (ruído 0.8); E +0.2 (ruído 0.7), 2 blocos
PASSA	Quadro 4×	tudo-caro simples inicio placa 4x 200 espera 0 3 s: D -0.0 (ruído 0.1); E -0.0 (ruído 0.1), 8 blocos
PASSA	Quadro 1×	tudo-caro simples inicio placa 1x 200 espera 0 3 s: D +0.0 (ruído 0.0) / +0.0 (ruído 0.0); E +0.0 (ruído 0.0) / +0.0 (ruído 0.0), 8 blocos
FALTA	1.000 bolinhas	tudo-caro simples inicio placa 4x 1000 espera 0 20 s: física por passo 21.99 → 22.14 ms, ruído 0.96, 2 blocos
FALTA	D contra E	tudo-caro simples inicio placa 4x 1000 espera 0 20 s: física por passo depois de 3 s (ms)

## F143b, tabelas

### tudo-caro 3d checkpoint placa 4x 30 espera 0 3 s: 8 blocos

| Medida | P → D | P → E | E → D | P → C |
|---|---|---|---|---|
| clique até o 1º quadro (ms) | 1802.4 → 1716.6; -37.5 [-174.2..+75.7], ruído 97.9 | 1802.4 → 1702.3; -30.2 [-204.9..+173.1], ruído 81.4 | 1702.3 → 1716.6; +44.6 [-262.4..+101.3], ruído 66.0 | 1802.4 → 1723.5; -70.5 [-141.4..+61.8], ruído 80.7 |
| montagem da simulação (ms) | 202.5 → 205.3; -4.3 [-23.5..+30.5], ruído 12.5 | 202.5 → 208.0; -2.1 [-29.0..+34.3], ruído 14.8 | 208.0 → 205.3; -0.3 [-25.4..+9.2], ruído 15.3 | 202.5 → 205.4; -0.4 [-21.8..+20.0], ruído 7.9 |
| maior bloqueio até o 1º quadro (ms) | 820.3 → 795.5; -11.0 [-81.5..+22.5], ruído 59.5 | 820.3 → 782.3; -51.0 [-143.0..+199.5], ruído 47.5 | 782.3 → 795.5; +17.3 [-224.5..+131.5], ruído 59.5 | 820.3 → 768.5; -55.0 [-141.5..+35.5], ruído 50.0 |
| maior bloqueio na corrida (ms) | 581.0 → 111.8; -466.0 [-509.0..-410.0], ruído 27.0 **cai** | 581.0 → 114.3; -465.0 [-521.0..-399.5], ruído 20.5 **cai** | 114.3 → 111.8; 0.0 [-19.5..+12.0], ruído 14.5 | 581.0 → 110.8; -464.8 [-529.5..-412.0], ruído 21.0 **cai** |
| Largar (ms) | 581.0 → 2.1; -579.0 [-645.4..-510.5], ruído 2.7 **cai** | 581.0 → 2.0; -579.1 [-645.7..-510.4], ruído 2.1 **cai** | 1.97 → 2.11; +0.13 [-0.31..+1.14], ruído 0.25 | 581.0 → 2.1; -579.0 [-645.7..-510.3], ruído 2.1 **cai** |
| maior intervalo desde o clique (ms) | 1388.3 → 799.6; -590.9 [-672.3..-508.2], ruído 73.9 **cai** | 1388.3 → 786.8; -637.8 [-758.8..-364.6], ruído 66.0 **cai** | 786.8 → 799.6; +17.3 [-225.0..+131.0], ruído 60.4 | 1388.3 → 782.7; -588.4 [-775.1..-521.9], ruído 73.2 **cai** |
| intervalo da montagem (ms) | 316.5 → 316.3; -9.3 [-29.5..+48.3], ruído 15.6 | 316.5 → 320.2; -0.7 [-39.5..+51.4], ruído 24.7 | 320.2 → 316.3; -3.8 [-35.6..+29.3], ruído 26.1 | 316.5 → 320.5; -5.0 [-43.6..+39.5], ruído 17.4 |
| intervalo mediano (ms) | 21.7 → 19.9; -1.9 [-3.7..-0.1], ruído 1.0 **cai** | 21.7 → 20.5; -1.6 [-2.6..+4.9], ruído 1.2 | 20.5 → 19.9; -0.9 [-5.6..+1.5], ruído 1.1 | 21.7 → 26.9; +5.4 [+4.3..+8.0], ruído 1.1 **sobe** |
| intervalo p95 (ms) | 43.1 → 32.9; -9.5 [-15.6..-5.3], ruído 4.6 **cai** | 43.1 → 33.0; -8.6 [-14.5..+2.9], ruído 4.2 | 33.0 → 32.9; -1.1 [-8.3..+2.3], ruído 4.6 | 43.1 → 41.5; -0.5 [-7.7..+4.0], ruído 5.5 |
| maior intervalo na corrida (ms) | 581.4 → 114.3; -463.9 [-507.6..-409.3], ruído 27.8 **cai** | 581.4 → 116.4; -462.9 [-519.9..-396.5], ruído 24.3 **cai** | 116.4 → 114.3; +0.7 [-21.9..+12.3], ruído 14.4 | 581.4 → 118.3; -459.1 [-523.7..-402.9], ruído 23.3 **cai** |
| p95 no 1º segundo (ms) | 581.4 → 45.3; -537.6 [-597.2..-475.2], ruído 21.1 **cai** | 581.4 → 46.8; -534.8 [-587.3..-464.2], ruído 17.3 **cai** | 46.8 → 45.3; -0.3 [-11.1..+15.3], ruído 11.3 | 581.4 → 48.5; -528.3 [-603.1..-464.3], ruído 9.3 **cai** |
| quadros acima de 33 ms | 11.5 → 5.5; -5.5 [-8.0..+0.5], ruído 4.0 | 11.5 → 6.5; -4.8 [-8.5..+2.0], ruído 4.0 | 6.50 → 5.50; -1.50 [-7.00..+3.00], ruído 4.00 | 11.5 → 18.3; +6.8 [+5.0..+16.0], ruído 4.0 **sobe** |
| quadros acima de 50 ms | 2.75 → 1.50; -1.50 [-3.00..-0.50], ruído 1.00 **cai** | 2.75 → 1.75; -1.75 [-2.00..+1.00], ruído 1.00 | 1.75 → 1.50; -0.25 [-1.50..+1.00], ruído 1.00 | 2.75 → 1.50; -1.00 [-3.00..+0.50], ruído 1.00 |
| física por passo (ms) | 2.40 → 2.19; -0.22 [-0.38..-0.04], ruído 0.14 **cai** | 2.40 → 2.22; -0.25 [-0.33..-0.00], ruído 0.13 **cai** | 2.22 → 2.19; -0.01 [-0.18..+0.07], ruído 0.13 | 2.40 → 2.00; -0.39 [-0.60..-0.32], ruído 0.15 **cai** |
| física por passo depois de 3 s (ms) | sem dado | sem dado | sem dado | sem dado |
| quadros | 100.8 → 139.8; +37.8 [+25.0..+45.0], ruído 7.0 **sobe** | 100.8 → 134.5; +35.8 [+7.0..+47.5], ruído 7.5 **sobe** | 134.5 → 139.8; +5.8 [-8.0..+26.0], ruído 8.0 | 100.8 → 102.8; +3.3 [-5.5..+9.0], ruído 7.0 |
| passos de física | 141.8 → 176.8; +35.0 [+32.0..+40.0], ruído 2.0 **sobe** | 141.8 → 176.8; +35.3 [+31.5..+41.0], ruído 1.0 **sobe** | 176.8 → 176.8; 0.0 [-1.0..+1.0], ruído 1.0 | 141.8 → 175.5; +33.5 [+31.0..+39.0], ruído 1.0 **sobe** |
| grade cheia depois de montar (ms) | sem dado | sem dado | sem dado | sem dado |
| grade cheia depois de largar (ms) | sem dado | sem dado | sem dado | sem dado |
| folgas oferecidas na corrida | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 |
| folgas usadas na corrida | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 102.75; +102.75 [+92.00..+105.50], ruído 0.50 **sobe** |
| células confirmadas | 0.00 → 181.50; +181.50 [+181.00..+182.50], ruído 0.50 **sobe** | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 181.50; +181.50 [+181.00..+182.50], ruído 0.50 **sobe** | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 |
| maior fatia na corrida (ms) | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 16.74; +16.74 [+14.92..+20.46], ruído 0.79 **sobe** |
| soma das fatias na corrida (ms) | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 549.69; +549.69 [+512.92..+555.00], ruído 4.53 **sobe** |

### cima4 simples inicio placa 4x 200 espera 0 3 s: 8 blocos

| Medida | P → D | P → E | E → D |
|---|---|---|---|
| clique até o 1º quadro (ms) | 1388.6 → 779.4; -611.0 [-682.6..-478.0], ruído 47.3 **cai** | 1388.6 → 733.4; -638.2 [-726.7..-517.5], ruído 45.0 **cai** | 733.4 → 779.4; +51.7 [-60.9..+156.4], ruído 37.1 |
| montagem da simulação (ms) | 815.2 → 208.6; -610.3 [-696.3..-566.9], ruído 23.5 **cai** | 815.2 → 199.9; -614.4 [-688.3..-558.4], ruído 27.6 **cai** | 199.9 → 208.6; +11.1 [-9.9..+32.7], ruído 19.9 |
| maior bloqueio até o 1º quadro (ms) | 456.5 → 472.0; +6.8 [-30.0..+69.0], ruído 26.0 | 456.5 → 438.3; -25.8 [-36.5..+40.0], ruído 20.0 | 438.3 → 472.0; +40.8 [-62.5..+105.5], ruído 17.0 |
| maior bloqueio na corrida (ms) | 82.5 → 86.5; +4.3 [-4.0..+14.0], ruído 8.0 | 82.5 → 80.5; +3.5 [-9.5..+58.5], ruído 11.0 | 80.5 → 86.5; +3.5 [-57.0..+10.5], ruído 13.0 |
| Largar (ms) | 1.90 → 1.81; -0.09 [-0.69..+0.32], ruído 0.21 | 1.90 → 1.66; -0.21 [-0.80..+0.13], ruído 0.18 | 1.66 → 1.81; +0.17 [-0.32..+0.70], ruído 0.30 |
| maior intervalo desde o clique (ms) | 827.0 → 471.4; -361.2 [-429.5..-295.9], ruído 20.4 **cai** | 827.0 → 438.5; -383.4 [-473.1..-310.0], ruído 18.5 **cai** | 438.5 → 471.4; +39.3 [-62.1..+105.6], ruído 17.1 |
| intervalo da montagem (ms) | 827.0 → 216.4; -609.6 [-695.1..-560.8], ruído 20.4 **cai** | 827.0 → 207.6; -617.9 [-692.3..-558.2], ruído 23.6 **cai** | 207.6 → 216.4; +12.6 [-11.0..+38.1], ruído 19.4 |
| intervalo mediano (ms) | 9.65 → 9.66; +0.02 [-0.02..+0.09], ruído 0.04 | 9.65 → 9.66; +0.02 [-0.08..+0.07], ruído 0.08 | 9.66 → 9.66; +0.05 [-0.08..+0.07], ruído 0.04 |
| intervalo p95 (ms) | 11.1 → 11.6; +0.5 [-1.1..+1.3], ruído 0.7 | 11.1 → 11.5; +0.3 [-0.4..+1.6], ruído 0.6 | 11.5 → 11.6; -0.1 [-1.1..+1.2], ruído 0.7 |
| maior intervalo na corrida (ms) | 83.2 → 87.3; +4.3 [-3.8..+14.0], ruído 8.3 | 83.2 → 81.4; +3.6 [-8.7..+59.1], ruído 10.4 | 81.4 → 87.3; +3.3 [-58.1..+10.3], ruído 13.5 |
| p95 no 1º segundo (ms) | 10.6 → 10.7; +0.1 [-2.2..+2.9], ruído 0.3 | 10.6 → 10.8; +0.2 [-1.3..+3.3], ruído 0.3 | 10.8 → 10.7; -0.2 [-3.5..+3.3], ruído 0.3 |
| quadros acima de 33 ms | 1.00 → 1.00; 0.00 [-0.50..+0.50], ruído 0.00 | 1.00 → 1.00; 0.00 [-0.50..+0.50], ruído 0.00 | 1.00 → 1.00; 0.00 [-0.50..+0.50], ruído 0.00 |
| quadros acima de 50 ms | 1.00 → 1.00; 0.00 [0.00..0.00], ruído 0.00 | 1.00 → 1.00; 0.00 [0.00..+0.50], ruído 0.00 | 1.00 → 1.00; 0.00 [-0.50..0.00], ruído 0.00 |
| física por passo (ms) | 3.32 → 3.80; +0.45 [+0.05..+0.93], ruído 0.24 **sobe** | 3.32 → 3.79; +0.43 [+0.24..+0.60], ruído 0.14 **sobe** | 3.79 → 3.80; -0.04 [-0.37..+0.53], ruído 0.19 |
| física por passo depois de 3 s (ms) | sem dado | sem dado | sem dado |
| quadros | 301.3 → 300.3; -1.3 [-4.0..+1.5], ruído 2.0 | 301.3 → 300.8; -1.3 [-10.0..+2.5], ruído 2.0 | 300.8 → 300.3; -1.0 [-2.5..+10.5], ruído 2.0 |
| passos de física | 179.3 → 179.0; -0.3 [-1.5..+0.5], ruído 1.0 | 179.3 → 179.0; -0.3 [-4.5..+1.0], ruído 1.0 | 179.0 → 179.0; -0.5 [-1.0..+4.5], ruído 1.0 |
| grade cheia depois de montar (ms) | sem dado | 0.00 → 3169.88; +3169.88 [+3169.88..+3169.88], ruído 39.46 **sobe** | sem dado |
| grade cheia depois de largar (ms) | sem dado | 0.00 → 3146.05; +3146.05 [+3146.05..+3146.05], ruído 38.11 **sobe** | sem dado |
| folgas oferecidas na corrida | 0.00 → 195.75; +195.75 [+179.50..+232.50], ruído 13.50 **sobe** | 0.00 → 194.25; +194.25 [+162.50..+240.00], ruído 2.50 **sobe** | 194.3 → 195.8; +8.0 [-46.0..+45.0], ruído 28.0 |
| folgas usadas na corrida | 0.00 → 128.75; +128.75 [+101.50..+154.00], ruído 10.50 **sobe** | 0.00 → 119.00; +119.00 [+94.00..+183.50], ruído 2.00 **sobe** | 119.0 → 128.8; +4.8 [-65.5..+52.5], ruído 32.5 |
| células confirmadas | 0.00 → 3696.75; +3696.75 [+1961.00..+3922.00], ruído 0.00 **sobe** | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 3696.75; +3696.75 [+1961.00..+3922.00], ruído 0.00 **sobe** |
| maior fatia na corrida (ms) | 0.00 → 6.83; +6.83 [+4.12..+9.22], ruído 0.01 **sobe** | 0.00 → 4.50; +4.50 [+4.15..+12.92], ruído 0.02 **sobe** | 4.50 → 6.83; +0.15 [-7.59..+4.48], ruído 1.06 |
| soma das fatias na corrida (ms) | 0.00 → 344.24; +344.24 [+245.50..+426.19], ruído 27.25 **sobe** | 0.00 → 308.86; +308.86 [+225.39..+537.08], ruído 3.47 **sobe** | 308.9 → 344.2; +10.0 [-231.3..+184.3], ruído 94.2 |

### tudo-caro simples inicio placa 1x 200 espera 0 3 s: 8 blocos

| Medida | P → D | P → E | E → D |
|---|---|---|---|
| clique até o 1º quadro (ms) | 330.7 → 221.4; -105.8 [-122.9..-94.5], ruído 14.2 **cai** | 330.7 → 221.5; -112.4 [-124.5..-82.0], ruído 11.2 **cai** | 221.5 → 221.4; -0.9 [-14.6..+25.0], ruído 8.4 |
| montagem da simulação (ms) | 175.8 → 68.0; -108.9 [-119.3..-95.8], ruído 10.8 **cai** | 175.8 → 66.8; -112.0 [-126.0..-90.7], ruído 7.8 **cai** | 66.8 → 68.0; +1.6 [-14.7..+17.6], ruído 6.5 |
| maior bloqueio até o 1º quadro (ms) | 116.8 → 117.3; +0.8 [-6.0..+7.5], ruído 3.5 | 116.8 → 118.3; +1.0 [-4.5..+6.0], ruído 2.0 | 118.3 → 117.3; -1.0 [-5.0..+5.5], ruído 2.0 |
| maior bloqueio na corrida (ms) | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 |
| Largar (ms) | 0.38 → 0.33; -0.05 [-0.14..+0.08], ruído 0.05 | 0.38 → 0.33; -0.05 [-0.16..+0.03], ruído 0.06 | 0.33 → 0.33; +0.02 [-0.06..+0.11], ruído 0.05 |
| maior intervalo desde o clique (ms) | 182.3 → 117.8; -62.1 [-67.6..-51.6], ruído 5.6 **cai** | 182.3 → 118.6; -63.7 [-72.7..-48.6], ruído 4.4 **cai** | 118.6 → 117.8; -1.1 [-5.3..+5.1], ruído 2.4 |
| intervalo da montagem (ms) | 182.3 → 73.1; -109.9 [-122.1..-92.7], ruído 13.5 **cai** | 182.3 → 72.3; -112.2 [-129.0..-88.0], ruído 8.5 **cai** | 72.3 → 73.1; +3.4 [-19.8..+21.9], ruído 8.5 |
| intervalo mediano (ms) | 9.57 → 9.60; +0.03 [-0.09..+0.14], ruído 0.03 | 9.57 → 9.59; +0.01 [-0.03..+0.09], ruído 0.02 | 9.59 → 9.60; +0.03 [-0.06..+0.11], ruído 0.03 |
| intervalo p95 (ms) | 10.1 → 10.1; +0.0 [-0.1..+0.1], ruído 0.0 | 10.1 → 10.1; +0.0 [-0.0..+0.1], ruído 0.0 | 10.1 → 10.1; -0.0 [-0.1..+0.0], ruído 0.1 |
| maior intervalo na corrida (ms) | 16.4 → 17.5; +1.4 [-0.6..+3.8], ruído 1.1 | 16.4 → 16.6; +0.3 [-0.7..+3.3], ruído 0.5 | 16.6 → 17.5; +0.4 [-2.2..+4.5], ruído 1.4 |
| p95 no 1º segundo (ms) | 10.2 → 10.2; -0.0 [-0.2..+0.3], ruído 0.2 | 10.2 → 10.1; -0.0 [-0.1..+0.1], ruído 0.1 | 10.1 → 10.2; +0.0 [-0.1..+0.2], ruído 0.1 |
| quadros acima de 33 ms | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 |
| quadros acima de 50 ms | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 |
| física por passo (ms) | 0.78 → 0.78; +0.00 [-0.05..+0.04], ruído 0.03 | 0.78 → 0.78; +0.00 [-0.04..+0.03], ruído 0.02 | 0.78 → 0.78; +0.00 [-0.04..+0.02], ruído 0.03 |
| física por passo depois de 3 s (ms) | sem dado | sem dado | sem dado |
| quadros | 311.5 → 310.0; -1.3 [-2.5..+0.5], ruído 0.5 | 311.5 → 311.0; -0.5 [-1.5..+0.5], ruído 0.5 | 311.0 → 310.0; -0.8 [-2.0..+1.5], ruído 1.0 |
| passos de física | 180.0 → 180.0; 0.0 [0.0..0.0], ruído 0.0 | 180.0 → 180.0; 0.0 [0.0..0.0], ruído 0.0 | 180.0 → 180.0; 0.0 [0.0..0.0], ruído 0.0 |
| grade cheia depois de montar (ms) | 0.01 → 227.75; +227.74 [+218.31..+235.32], ruído 0.34 **sobe** | 0.01 → 222.53; +222.53 [+219.40..+233.94], ruído 1.77 **sobe** | 222.5 → 227.8; +1.9 [-2.6..+12.2], ruído 6.6 |
| grade cheia depois de largar (ms) | 0.00 → 216.22; +216.22 [+206.78..+222.69], ruído 0.48 **sobe** | 0.00 → 210.77; +210.77 [+207.58..+222.06], ruído 2.27 **sobe** | 210.8 → 216.2; +2.0 [-2.2..+13.0], ruído 5.9 |
| folgas oferecidas na corrida | 0.00 → 20.50; +20.50 [+20.00..+22.00], ruído 0.00 **sobe** | 0.00 → 20.50; +20.50 [+19.50..+21.00], ruído 0.00 **sobe** | 20.5 → 20.5; +0.5 [-1.0..+2.0], ruído 1.0 |
| folgas usadas na corrida | 0.00 → 20.00; +20.00 [+19.50..+21.00], ruído 0.00 **sobe** | 0.00 → 20.00; +20.00 [+19.50..+20.50], ruído 0.00 **sobe** | 20.0 → 20.0; +0.3 [-0.5..+1.0], ruído 1.0 |
| células confirmadas | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 |
| maior fatia na corrida (ms) | 0.00 → 6.43; +6.43 [+6.24..+8.28], ruído 0.00 **sobe** | 0.00 → 6.73; +6.73 [+6.27..+8.49], ruído 0.01 **sobe** | 6.73 → 6.43; -0.20 [-1.36..+0.69], ruído 0.49 |
| soma das fatias na corrida (ms) | 0.00 → 109.00; +109.00 [+106.75..+109.98], ruído 0.18 **sobe** | 0.00 → 107.87; +107.87 [+105.65..+111.60], ruído 0.23 **sobe** | 107.9 → 109.0; -0.3 [-3.0..+4.2], ruído 2.1 |

### tudo-caro simples inicio placa 4x 1000 espera 0 20 s: 2 blocos

| Medida | P → D | P → E | E → D |
|---|---|---|---|
| clique até o 1º quadro (ms) | 1370.4 → 865.9; -504.4 [-544.0..-464.8], ruído 42.3 **cai** | 1370.4 → 839.9; -530.4 [-542.5..-518.3], ruído 42.3 **cai** | 839.9 → 865.9; +26.0 [-1.5..+53.6], ruído 36.9 |
| montagem da simulação (ms) | 749.6 → 225.1; -524.5 [-544.2..-504.8], ruído 34.9 **cai** | 749.6 → 214.6; -534.9 [-546.8..-523.0], ruído 29.2 **cai** | 214.6 → 225.1; +10.4 [+2.6..+18.3], ruído 19.3 |
| maior bloqueio até o 1º quadro (ms) | 485.5 → 500.5; +15.0 [+2.0..+28.0], ruído 8.0 **sobe** | 485.5 → 484.0; -1.5 [-3.0..0.0], ruído 0.0 | 484.0 → 500.5; +16.5 [+2.0..+31.0], ruído 20.0 |
| maior bloqueio na corrida (ms) | 94.8 → 116.0; +21.3 [+15.0..+27.5], ruído 19.5 **sobe** | 94.8 → 102.0; +7.3 [+3.0..+11.5], ruído 19.5 | 102.0 → 116.0; +14.0 [+3.5..+24.5], ruído 17.0 |
| Largar (ms) | 3.16 → 3.46; +0.30 [+0.23..+0.37], ruído 0.59 | 3.16 → 3.18; +0.02 [-0.03..+0.07], ruído 0.57 | 3.18 → 3.46; +0.28 [+0.16..+0.40], ruído 0.70 |
| maior intervalo desde o clique (ms) | 758.3 → 500.3; -258.0 [-277.6..-238.5], ruído 36.1 **cai** | 758.3 → 483.6; -274.7 [-279.4..-270.0], ruído 28.8 **cai** | 483.6 → 500.3; +16.7 [+1.8..+31.5], ruído 20.3 |
| intervalo da montagem (ms) | 758.3 → 234.2; -524.1 [-544.3..-503.9], ruído 35.4 **cai** | 758.3 → 224.5; -533.8 [-545.3..-522.2], ruído 31.0 **cai** | 224.5 → 234.2; +9.7 [+1.0..+18.3], ruído 20.5 |
| intervalo mediano (ms) | 37.6 → 37.9; +0.3 [-0.7..+1.4], ruído 0.8 | 37.6 → 37.8; +0.2 [-0.2..+0.5], ruído 0.7 | 37.8 → 37.9; +0.1 [-0.6..+0.8], ruído 0.4 |
| intervalo p95 (ms) | 56.4 → 57.5; +1.0 [+0.6..+1.5], ruído 1.6 | 56.4 → 56.3; -0.1 [-0.3..+0.1], ruído 1.1 | 56.3 → 57.5; +1.1 [+0.9..+1.4], ruído 0.6 **sobe** |
| maior intervalo na corrida (ms) | 96.0 → 117.5; +21.5 [+16.1..+27.0], ruído 19.1 **sobe** | 96.0 → 103.4; +7.4 [+2.4..+12.3], ruído 19.1 | 103.4 → 117.5; +14.2 [+3.8..+24.6], ruído 18.5 |
| p95 no 1º segundo (ms) | 17.4 → 17.5; +0.2 [-0.2..+0.5], ruído 2.4 | 17.4 → 20.6; +3.3 [+2.6..+4.0], ruído 2.0 **sobe** | 20.6 → 17.5; -3.1 [-3.5..-2.7], ruído 2.4 **cai** |
| quadros acima de 33 ms | 376.0 → 380.3; +4.3 [+1.0..+7.5], ruído 6.5 | 376.0 → 382.3; +6.3 [+6.0..+6.5], ruído 4.0 **sobe** | 382.3 → 380.3; -2.0 [-5.0..+1.0], ruído 8.0 |
| quadros acima de 50 ms | 87.3 → 88.5; +1.3 [-8.5..+11.0], ruído 11.0 | 87.3 → 95.3; +8.0 [-1.0..+17.0], ruído 7.5 | 95.3 → 88.5; -6.8 [-7.5..-6.0], ruído 6.5 **cai** |
| física por passo (ms) | 19.3 → 19.6; +0.4 [-0.1..+0.8], ruído 0.7 | 19.3 → 20.5; +1.2 [+0.9..+1.5], ruído 0.6 **sobe** | 20.5 → 19.6; -0.9 [-1.0..-0.7], ruído 0.6 **cai** |
| física por passo depois de 3 s (ms) | 22.0 → 22.1; +0.2 [-0.7..+1.0], ruído 1.0 | 22.0 → 23.5; +1.5 [+1.1..+1.9], ruído 1.0 **sobe** | 23.5 → 22.1; -1.4 [-1.8..-1.0], ruído 0.7 **cai** |
| quadros | 575.8 → 574.3; -1.5 [-14.0..+11.0], ruído 23.5 | 575.8 → 577.3; +1.5 [+1.5..+1.5], ruído 13.5 | 577.3 → 574.3; -3.0 [-15.5..+9.5], ruído 6.0 |
| passos de física | 785.3 → 778.3; -7.0 [-34.5..+20.5], ruído 32.0 | 785.3 → 745.8; -39.5 [-54.0..-25.0], ruído 26.5 **cai** | 745.8 → 778.3; +32.5 [+19.5..+45.5], ruído 24.0 **sobe** |
| grade cheia depois de montar (ms) | sem dado | sem dado | sem dado |
| grade cheia depois de largar (ms) | sem dado | sem dado | sem dado |
| folgas oferecidas na corrida | 0.00 → 17.25; +17.25 [+17.00..+17.50], ruído 0.50 **sobe** | 0.00 → 17.00; +17.00 [+16.50..+17.50], ruído 2.50 **sobe** | 17.0 → 17.3; +0.3 [-0.5..+1.0], ruído 8.0 |
| folgas usadas na corrida | 0.00 → 7.50; +7.50 [+5.50..+9.50], ruído 0.50 **sobe** | 0.00 → 9.25; +9.25 [+8.00..+10.50], ruído 3.00 **sobe** | 9.25 → 7.50; -1.75 [-2.50..-1.00], ruído 6.50 |
| células confirmadas | 0.00 → 7364.75; +7364.75 [+5999.00..+8730.50], ruído 13.50 **sobe** | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 7364.75; +7364.75 [+5999.00..+8730.50], ruído 13.50 **sobe** |
| maior fatia na corrida (ms) | 0.00 → 4.93; +4.93 [+4.74..+5.13], ruído 0.09 **sobe** | 0.00 → 4.58; +4.58 [+4.54..+4.63], ruído 0.01 **sobe** | 4.58 → 4.93; +0.35 [+0.20..+0.49], ruído 0.39 |
| soma das fatias na corrida (ms) | 0.00 → 17.60; +17.60 [+13.37..+21.84], ruído 0.34 **sobe** | 0.00 → 21.30; +21.30 [+18.00..+24.60], ruído 5.11 **sobe** | 21.3 → 17.6; -3.7 [-4.6..-2.8], ruído 13.9 |

### tudo-caro simples inicio placa 4x 200 espera 0 3 s: 8 blocos

| Medida | P → D | P → E | E → D |
|---|---|---|---|
| clique até o 1º quadro (ms) | 1422.8 → 873.1; -554.5 [-659.6..-403.5], ruído 67.2 **cai** | 1422.8 → 885.7; -535.1 [-662.8..-470.2], ruído 61.6 **cai** | 885.7 → 873.1; -18.6 [-65.9..+111.3], ruído 43.7 |
| montagem da simulação (ms) | 763.1 → 215.6; -546.7 [-623.7..-482.4], ruído 21.3 **cai** | 763.1 → 222.5; -541.8 [-615.3..-512.7], ruído 34.8 **cai** | 222.5 → 215.6; -6.7 [-34.0..+43.3], ruído 13.8 |
| maior bloqueio até o 1º quadro (ms) | 511.0 → 515.0; -3.0 [-22.5..+65.0], ruído 36.0 | 511.0 → 516.3; +13.5 [-40.5..+34.0], ruído 33.5 | 516.3 → 515.0; -5.8 [-33.5..+56.0], ruído 30.0 |
| maior bloqueio na corrida (ms) | 84.3 → 85.3; +4.8 [-21.5..+11.5], ruído 8.5 | 84.3 → 88.0; +1.0 [-19.0..+24.5], ruído 9.0 | 88.0 → 85.3; +0.3 [-17.5..+12.5], ruído 10.0 |
| Largar (ms) | 1.99 → 1.92; -0.04 [-0.44..+0.45], ruído 0.38 | 1.99 → 2.00; -0.12 [-0.35..+0.28], ruído 0.35 | 2.00 → 1.92; +0.00 [-0.30..+0.30], ruído 0.37 |
| maior intervalo desde o clique (ms) | 774.9 → 514.8; -268.0 [-312.7..-197.2], ruído 36.6 **cai** | 774.9 → 515.7; -259.0 [-330.3..-228.5], ruído 34.1 **cai** | 515.7 → 514.8; -5.4 [-33.5..+55.9], ruído 30.3 |
| intervalo da montagem (ms) | 774.9 → 225.6; -548.0 [-624.5..-480.8], ruído 21.9 **cai** | 774.9 → 232.4; -543.6 [-615.6..-509.6], ruído 34.4 **cai** | 232.4 → 225.6; -6.8 [-37.6..+44.8], ruído 13.8 |
| intervalo mediano (ms) | 9.80 → 9.76; -0.02 [-0.16..+0.09], ruído 0.06 | 9.80 → 9.75; -0.00 [-0.24..+0.13], ruído 0.08 | 9.75 → 9.76; -0.03 [-0.14..+0.11], ruído 0.06 |
| intervalo p95 (ms) | 14.2 → 14.3; +0.1 [-1.8..+1.1], ruído 1.2 | 14.2 → 14.4; -0.1 [-2.0..+0.9], ruído 0.7 | 14.4 → 14.3; +0.2 [-1.6..+0.7], ruído 0.9 |
| maior intervalo na corrida (ms) | 85.1 → 86.5; +4.8 [-21.3..+12.5], ruído 8.6 | 85.1 → 88.8; +1.0 [-19.4..+26.8], ruído 9.3 | 88.8 → 86.5; +0.6 [-19.5..+14.9], ruído 10.3 |
| p95 no 1º segundo (ms) | 12.8 → 12.8; +0.3 [-1.1..+1.4], ruído 1.5 | 12.8 → 12.8; -0.1 [-2.3..+1.5], ruído 1.0 | 12.8 → 12.8; +0.7 [-2.2..+2.1], ruído 1.3 |
| quadros acima de 33 ms | 1.00 → 1.00; 0.00 [-0.50..0.00], ruído 0.00 | 1.00 → 1.00; 0.00 [0.00..0.00], ruído 0.00 | 1.00 → 1.00; 0.00 [-0.50..0.00], ruído 0.00 |
| quadros acima de 50 ms | 1.00 → 1.00; 0.00 [0.00..0.00], ruído 0.00 | 1.00 → 1.00; 0.00 [0.00..0.00], ruído 0.00 | 1.00 → 1.00; 0.00 [0.00..0.00], ruído 0.00 |
| física por passo (ms) | 3.96 → 4.19; +0.26 [-0.07..+0.66], ruído 0.15 | 3.96 → 4.28; +0.30 [+0.02..+0.40], ruído 0.18 **sobe** | 4.28 → 4.19; -0.07 [-0.26..+0.31], ruído 0.23 |
| física por passo depois de 3 s (ms) | sem dado | sem dado | sem dado |
| quadros | 288.8 → 288.8; -0.5 [-12.0..+12.0], ruído 6.0 | 288.8 → 290.8; +2.0 [-5.5..+13.5], ruído 7.0 | 290.8 → 288.8; -0.3 [-7.5..+5.0], ruído 6.0 |
| passos de física | 178.5 → 178.8; 0.0 [-0.5..+1.5], ruído 1.0 | 178.5 → 178.5; 0.0 [-0.5..+1.0], ruído 1.0 | 178.5 → 178.8; 0.0 [-0.5..+1.0], ruído 0.5 |
| grade cheia depois de montar (ms) | sem dado | sem dado | sem dado |
| grade cheia depois de largar (ms) | sem dado | sem dado | sem dado |
| folgas oferecidas na corrida | 0.00 → 109.50; +109.50 [+73.00..+156.00], ruído 2.00 **sobe** | 0.00 → 104.75; +104.75 [+72.50..+145.00], ruído 0.50 **sobe** | 104.8 → 109.5; -2.5 [-47.0..+50.0], ruído 24.5 |
| folgas usadas na corrida | 0.00 → 56.50; +56.50 [+26.00..+84.50], ruído 0.50 **sobe** | 0.00 → 51.50; +51.50 [+29.00..+90.50], ruído 1.00 **sobe** | 51.5 → 56.5; -2.5 [-39.0..+26.5], ruído 16.5 |
| células confirmadas | 0.00 → 909.50; +909.50 [+615.00..+2626.50], ruído 79.50 **sobe** | 0.00 → 0.00; 0.00 [0.00..0.00], ruído 0.00 | 0.00 → 909.50; +909.50 [+615.00..+2626.50], ruído 79.50 **sobe** |
| maior fatia na corrida (ms) | 0.00 → 4.78; +4.78 [+4.53..+5.65], ruído 0.11 **sobe** | 0.00 → 4.88; +4.88 [+4.41..+5.88], ruído 0.00 **sobe** | 4.88 → 4.78; +0.05 [-1.26..+0.62], ruído 0.42 |
| soma das fatias na corrida (ms) | 0.00 → 121.16; +121.16 [+57.30..+197.62], ruído 0.48 **sobe** | 0.00 → 114.12; +114.12 [+60.07..+199.60], ruído 3.16 **sobe** | 114.1 → 121.2; -2.0 [-96.6..+62.1], ruído 37.2 |

### Imagem

| Caso | Quadros | Tomadas P / candidatas | Base instável em | Hash da candidata que a P não deu | Física ou câmera diferente |
|---|---|---|---|---|---|
| canhoes-2d software DPR 1 | 98 | 2 / 2 | 0 | nenhum | nenhum |
| tc-2d-inicio software DPR 1 | 98 | 2 / 2 | 0 | nenhum | nenhum |
| tc-3d-checkpoint software DPR 1 | 98 | 2 / 2 | 0 | nenhum | nenhum |
Controle canhoes-2d software DPR 1: CONTROLES ACUSADOS; quadros acusados Z 96, X 36

Descartados: PCDE-tudo-caro-3d-checkpoint-placa-4-30-0-3-01 (CPU de terceiros na tomada 1: 26.44%); PCDE-tudo-caro-3d-checkpoint-placa-4-30-0-3-01 (CPU de terceiros na tomada 2: 43.29%); PCDE-tudo-caro-3d-checkpoint-placa-4-30-0-3-07 (CPU de terceiros na tomada 3: 33.46%); PCDE-tudo-caro-3d-checkpoint-placa-4-30-0-3-08 (CPU de terceiros na tomada 2: 51.45%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-01 (CPU de terceiros na tomada 2: 25.07%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-01 (CPU de terceiros na tomada 2: 28.33%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-01 (CPU de terceiros na tomada 1: 31.75%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-05 (CPU de terceiros na tomada 4: 26.83%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-05 (CPU de terceiros na tomada 6: 44.13%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-05 (CPU de terceiros na tomada 4: 26.34%); PDE-tudo-caro-2d-inicio-placa-1-200-0-3-06 (CPU de terceiros na tomada 1: 30.39%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (CPU de terceiros na tomada 6: 37.3%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (CPU de terceiros na tomada 6: 31.77%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (CPU de terceiros na tomada 3: 33.66%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (CPU de terceiros na tomada 4: 32.22%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (CPU de terceiros na tomada 5: 34.37%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (LIMITE); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-01 (CPU de terceiros na tomada 1: 25.84%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-03 (CPU de terceiros na tomada 5: 38.31%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-03 (CPU de terceiros na tomada 2: 36.08%); PDE-tudo-caro-2d-inicio-placa-4-1000-0-20-03 (LIMITE); PDE-tudo-caro-2d-inicio-placa-4-200-0-3-06 (CPU de terceiros na tomada 1: 39.14%)
