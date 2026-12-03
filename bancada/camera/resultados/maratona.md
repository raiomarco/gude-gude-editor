# Maratona com 1.000 bolinhas em 3D, DPR 1

Cada célula do primeiro quadro traz p50, p95, p99, máximo e número de amostras acima de 16,7 ms. Os tempos são do desenho síncrono em ms.

| Pista | Bolinhas | Visual | DPR | Queda | Roteiro | v2 | queda | otimizado | candidata |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cima4 | 1000 | 3d | 1 | 0 | pan | 13,8 / 15,8 / 24,6 / 24,6 · 2/60 | 13,8 / 16,5 / 22,1 / 22,1 · 3/60 | 12 / 15 / 17,7 / 17,7 · 2/60 | 13,7 / 15,7 / 24,3 / 24,3 · 3/60 |
| cima4 | 1000 | 3d | 1 | 0 | zoom | 15,5 / 56,2 / 168,4 / 168,4 · 36/84 | 15 / 52,5 / 145,6 / 145,6 · 35/84 | 10,6 / 53,7 / 166,1 / 166,1 · 16/84 | 14,3 / 55,8 / 154,3 / 154,3 · 33/84 |
| cima4 | 1000 | 3d | 1 | 0 | pinca | 8,5 / 101,3 / 115,6 / 115,6 · 11/33 | 8 / 102,4 / 108,1 / 108,1 · 12/33 | 7,7 / 93,2 / 106,2 / 106,2 · 10/33 | 7,6 / 96,9 / 109,8 / 109,8 · 11/33 |
| cima4 | 1000 | 3d | 1 | 0 | vai-volta | 8,1 / 12,3 / 18,5 / 18,5 · 1/26 | 7,4 / 11,8 / 21,3 / 21,3 · 1/26 | 6,4 / 10,6 / 16,8 / 16,8 · 1/26 | 7,8 / 11,6 / 18,8 / 18,8 · 1/26 |
| cima4 | 1000 | 3d | 1 | 0 | toda | 22,2 / 28,7 / 36,4 / 36,4 · 32/32 | 22,8 / 26,2 / 26,4 / 26,4 · 32/32 | 9,1 / 16 / 16,5 / 16,5 · 0/32 | 21,7 / 25,6 / 32,5 / 32,5 · 32/32 |
| cima4 | 1000 | 3d | 1 | 0 | frente | 19,3 / 52,2 / 79,5 / 79,5 · 23/32 | 18,5 / 50,1 / 74,5 / 74,5 · 20/32 | 16,1 / 47,3 / 69,7 / 69,7 · 13/32 | 18,5 / 49,2 / 82,1 / 82,1 · 19/32 |
| cima4 | 1000 | 3d | 1 | 1 | pan | 43,1 / 359,5 / 500 / 500 · 60/60 | 40 / 73,9 / 95,6 / 95,6 · 60/60 | 39 / 70,5 / 93,6 / 93,6 · 59/60 | 41,9 / 346,8 / 412,8 / 412,8 · 60/60 |
| cima4 | 1000 | 3d | 1 | 1 | zoom | 21,6 / 338,1 / 502,9 / 502,9 · 61/84 | 23,3 / 125,8 / 196,5 / 196,5 · 51/84 | 18,8 / 91,2 / 169,4 / 169,4 · 46/84 | 18,9 / 341,3 / 675,8 / 675,8 · 52/84 |
| cima4 | 1000 | 3d | 1 | 1 | pinca | 16,7 / 288,8 / 323,2 / 323,2 · 16/33 | 16,8 / 118,6 / 119,2 / 119,2 · 17/33 | 19,1 / 121,1 / 125,4 / 125,4 · 17/33 | 15,1 / 378,7 / 436,7 / 436,7 · 16/33 |
| cima4 | 1000 | 3d | 1 | 1 | vai-volta | 15,8 / 281,2 / 402,7 / 402,7 · 12/26 | 12,5 / 64,1 / 80,4 / 80,4 · 7/26 | 16 / 44 / 80,5 / 80,5 · 13/26 | 13,4 / 344,3 / 404,9 / 404,9 · 9/26 |
| cima4 | 1000 | 3d | 1 | 1 | toda | 11,6 / 410,8 / 420,6 / 420,6 · 11/32 | 11 / 63,4 / 65,6 / 65,6 · 11/32 | 9,2 / 61,3 / 63,7 / 63,7 · 12/32 | 11,7 / 387,6 / 415,8 / 415,8 · 12/32 |
| cima4 | 1000 | 3d | 1 | 1 | frente | 26 / 365,3 / 398,5 / 398,5 · 31/32 | 29,8 / 102,5 / 132,1 / 132,1 · 30/32 | 24,2 / 102,1 / 151,4 / 151,4 · 30/32 | 33,2 / 416 / 471,5 / 471,5 · 31/32 |

| Pista | Bolinhas | Visual | DPR | Queda | Roteiro | Versão | Pior início | Pior no meio | Pior troca de nível |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cima4 | 1000 | 3d | 1 | 0 | pan | v2 | 24,6 · passo 101, pan-lento-ida, k=-1 | 16,9 · passo 107, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 0 | pan | queda | 22,1 · passo 101, pan-lento-ida, k=-1 | 17,1 · passo 135, pan-lento-volta, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 0 | pan | otimizado | 15 · passo 122, pan-lento-volta, k=-1 | 17,7 · passo 111, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 0 | pan | candidata | 24,3 · passo 101, pan-lento-ida, k=-1 | 19,2 · passo 107, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 0 | zoom | v2 | 24,4 · passo 171, zoom-aproxima, k=-6 | 168,4 · passo 237, zoom-abre, k=-4 | 35,8 · passo 192, zoom-aproxima, k=-1 |
| cima4 | 1000 | 3d | 1 | 0 | zoom | queda | 24,5 · passo 171, zoom-aproxima, k=-6 | 145,6 · passo 237, zoom-abre, k=-4 | 34,5 · passo 192, zoom-aproxima, k=-1 |
| cima4 | 1000 | 3d | 1 | 0 | zoom | otimizado | 11,7 · passo 171, zoom-aproxima, k=-6 | 166,1 · passo 237, zoom-abre, k=-4 | 31,5 · passo 192, zoom-aproxima, k=-1 |
| cima4 | 1000 | 3d | 1 | 0 | zoom | candidata | 25 · passo 171, zoom-aproxima, k=-6 | 154,3 · passo 237, zoom-abre, k=-4 | 33,3 · passo 192, zoom-aproxima, k=-1 |
| cima4 | 1000 | 3d | 1 | 0 | pinca | v2 | 7,3 · passo 265, pinca-abre, k=-5 | 115,6 · passo 275, pinca-abre, k=-3 | 22,5 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 0 | pinca | queda | 7,8 · passo 265, pinca-abre, k=-5 | 108,1 · passo 275, pinca-abre, k=-3 | 25,6 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 0 | pinca | otimizado | 8,6 · passo 265, pinca-abre, k=-5 | 106,2 · passo 275, pinca-abre, k=-3 | 13,6 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 0 | pinca | candidata | 7,5 · passo 265, pinca-abre, k=-5 | 109,8 · passo 275, pinca-abre, k=-3 | 23,5 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 0 | vai-volta | v2 | 10,3 · passo 308, vai-volta-longe, k=-5 | 18,5 · passo 309, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 0 | vai-volta | queda | 10,8 · passo 308, vai-volta-longe, k=-5 | 21,3 · passo 309, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 0 | vai-volta | otimizado | 8,7 · passo 308, vai-volta-longe, k=-5 | 16,8 · passo 309, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 0 | vai-volta | candidata | 10,5 · passo 308, vai-volta-longe, k=-5 | 18,8 · passo 309, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 0 | toda | v2 | 22,4 · passo 344, toda, k=-6 | 36,4 · passo 354, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 0 | toda | queda | 22,3 · passo 344, toda, k=-6 | 26,4 · passo 358, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 0 | toda | otimizado | 11,4 · passo 344, toda, k=-6 | 16,5 · passo 358, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 0 | toda | candidata | 22,5 · passo 344, toda, k=-6 | 32,5 · passo 368, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 0 | frente | v2 | 79,5 · passo 386, frente, k=0 | 52,2 · passo 404, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 0 | frente | queda | 74,5 · passo 386, frente, k=0 | 50,1 · passo 404, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 0 | frente | otimizado | 69,7 · passo 386, frente, k=0 | 47,3 · passo 404, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 0 | frente | candidata | 82,1 · passo 386, frente, k=0 | 49,2 · passo 404, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 1 | pan | queda | 47 · passo 143, pan-rapido-ida, k=-1 | 95,6 · passo 105, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 1 | pan | otimizado | 43,5 · passo 143, pan-rapido-ida, k=-1 | 93,6 · passo 105, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 1 | pan | candidata | 48,6 · passo 122, pan-lento-volta, k=-1 | 412,8 · passo 105, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 1 | pan | v2 | 43,1 · passo 122, pan-lento-volta, k=-1 | 500 · passo 105, pan-lento-ida, k=-1 | — |
| cima4 | 1000 | 3d | 1 | 1 | zoom | queda | 126,2 · passo 171, zoom-aproxima, k=-6 | 196,5 · passo 235, zoom-abre, k=-4 | 172,7 · passo 234, zoom-abre, k=-4 |
| cima4 | 1000 | 3d | 1 | 1 | zoom | otimizado | 38,3 · passo 171, zoom-aproxima, k=-6 | 169,4 · passo 235, zoom-abre, k=-4 | 156,3 · passo 234, zoom-abre, k=-4 |
| cima4 | 1000 | 3d | 1 | 1 | zoom | candidata | 39,5 · passo 171, zoom-aproxima, k=-6 | 675,8 · passo 235, zoom-abre, k=-4 | 341,3 · passo 234, zoom-abre, k=-4 |
| cima4 | 1000 | 3d | 1 | 1 | zoom | v2 | 38,1 · passo 171, zoom-aproxima, k=-6 | 471,8 · passo 183, zoom-aproxima, k=-3 | 179,1 · passo 234, zoom-abre, k=-4 |
| cima4 | 1000 | 3d | 1 | 1 | pinca | queda | 20,3 · passo 265, pinca-abre, k=-5 | 118,6 · passo 276, pinca-abre, k=-3 | 102,6 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 1 | pinca | otimizado | 19,1 · passo 265, pinca-abre, k=-5 | 113,4 · passo 276, pinca-abre, k=-3 | 95,9 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 1 | pinca | candidata | 24,7 · passo 265, pinca-abre, k=-5 | 436,7 · passo 287, pinca-fecha, k=-3 | 139 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 1 | pinca | v2 | 20,5 · passo 265, pinca-abre, k=-5 | 323,2 · passo 274, pinca-abre, k=-3 | 113,3 · passo 297, pinca-fecha, k=-6 |
| cima4 | 1000 | 3d | 1 | 1 | vai-volta | queda | 11,4 · passo 308, vai-volta-longe, k=-5 | 80,4 · passo 313, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 1 | vai-volta | otimizado | 10,7 · passo 321, vai-volta-perto, k=-5 | 80,5 · passo 313, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 1 | vai-volta | candidata | 11,7 · passo 308, vai-volta-longe, k=-5 | 404,9 · passo 313, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 1 | vai-volta | v2 | 12,1 · passo 321, vai-volta-perto, k=-5 | 402,7 · passo 313, vai-volta-longe, k=-5 | — |
| cima4 | 1000 | 3d | 1 | 1 | toda | queda | 36,3 · passo 344, toda, k=-6 | 65,6 · passo 352, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 1 | toda | otimizado | 35,6 · passo 344, toda, k=-6 | 63,7 · passo 352, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 1 | toda | candidata | 42 · passo 344, toda, k=-6 | 415,8 · passo 352, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 1 | toda | v2 | 38,8 · passo 344, toda, k=-6 | 420,6 · passo 365, toda, k=-6 | — |
| cima4 | 1000 | 3d | 1 | 1 | frente | queda | 47,7 · passo 386, frente, k=0 | 132,1 · passo 417, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 1 | frente | otimizado | 47,7 · passo 386, frente, k=0 | 151,4 · passo 417, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 1 | frente | candidata | 51,3 · passo 386, frente, k=0 | 471,5 · passo 417, frente, k=0 | — |
| cima4 | 1000 | 3d | 1 | 1 | frente | v2 | 57,6 · passo 386, frente, k=0 | 398,5 · passo 417, frente, k=0 | — |
