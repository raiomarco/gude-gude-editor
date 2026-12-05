# Matriz D2 em janela

Medianas de três pares por cenário. O [protocolo](README.md) define as métricas e as margens. Os pares individuais podem ser lidos com `resumir.py --pares`.

## `0741412` → `20ef72f` · caminhos.jsonl.gz

16 cenários, 96 tomadas, 42 quadros por tomada. Load1 6,4–14,4.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/simples/1/perto/normal | 3,1 → 3,7 (misto) | 16,8 → 16,8 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/1/perto/queda | 12,8 → 4,0 (ganha) | 16,8 → 16,8 (empata) | 0,0 → 0,0 (empata) | 16,0 → 18,3 (misto) | 12,8 → 3,7 (ganha) |
| cima4/1000/simples/1/arrasto/normal | 2,4 → 2,7 (empata) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/1/arrasto/queda | 12,9 → 4,5 (ganha) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | 10,9 → 13,6 (misto) | 14,0 → 4,2 (ganha) |
| tudo-caro/1000/simples/1/perto/normal | 3,2 → 3,0 (empata) | 16,7 → 16,8 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/simples/1/perto/queda | 29,2 → 7,2 (ganha) | 16,8 → 16,8 (misto) | 2,4 → 0,0 (empata) | 29,2 → 19,4 (ganha) | 29,5 → 6,1 (ganha) |
| tudo-caro/1000/simples/1/arrasto/normal | 3,3 → 3,0 (empata) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/simples/1/arrasto/queda | 27,2 → 5,4 (ganha) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | 21,8 → 19,1 (misto) | 28,0 → 4,8 (ganha) |
| cima4/1000/simples/2/perto/normal | 3,2 → 2,9 (empata) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/2/perto/queda | 11,5 → 4,2 (ganha) | 16,8 → 16,8 (empata) | 0,0 → 0,0 (empata) | 12,7 → 14,7 (misto) | 11,7 → 3,9 (ganha) |
| cima4/1000/simples/2/arrasto/normal | 2,2 → 2,4 (empata) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/2/arrasto/queda | 12,1 → 3,9 (ganha) | 16,8 → 16,8 (misto) | 0,0 → 0,0 (misto) | 14,3 → 12,9 (misto) | 11,4 → 3,0 (ganha) |
| tudo-caro/1000/simples/2/perto/normal | 4,1 → 3,8 (empata) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/simples/2/perto/queda | 23,0 → 5,5 (ganha) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | 26,4 → 15,0 (ganha) | 22,1 → 5,1 (ganha) |
| tudo-caro/1000/simples/2/arrasto/normal | 3,0 → 3,7 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/simples/2/arrasto/queda | 23,3 → 6,7 (ganha) | 16,7 → 16,8 (empata) | 0,0 → 0,0 (empata) | 24,2 → 16,8 (misto) | 22,1 → 6,5 (ganha) |

## `0741412` → `7d258f1` · turbos.jsonl.gz

12 cenários, 72 tomadas, 42 quadros por tomada. Load1 5,2–13,7.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/3d/1/toda/normal | 19,2 → 18,1 (misto) | 16,8 → 33,4 (misto) | 4,8 → 16,7 (misto) | — | — |
| cima4/1000/3d/1/toda/queda | 45,5 → 40,3 (misto) | 66,7 → 66,7 (empata) | 42,9 → 47,6 (empata) | 64,5 → 63,3 (misto) | 43,9 → 37,1 (ganha) |
| cima4/1000/3d/1/zoom/normal | 17,2 → 13,1 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/3d/1/toda/normal | 25,3 → 28,0 (misto) | 33,4 → 33,4 (empata) | 33,3 → 57,1 (misto) | — | — |
| tudo-caro/1000/3d/1/toda/queda | 52,2 → 49,7 (ganha) | 66,7 → 66,7 (misto) | 64,3 → 69,0 (empata) | 48,7 → 50,1 (misto) | 52,4 → 44,1 (misto) |
| tudo-caro/1000/3d/1/zoom/normal | 23,0 → 19,7 (misto) | 33,3 → 16,8 (misto) | 14,3 → 4,8 (misto) | — | — |
| cima4/1000/3d/2/toda/normal | 24,1 → 21,7 (ganha) | 33,4 → 33,4 (empata) | 35,7 → 21,4 (misto) | — | — |
| cima4/1000/3d/2/toda/queda | 33,5 → 32,6 (misto) | 50,0 → 66,6 (misto) | 52,4 → 57,1 (misto) | 58,8 → 54,2 (misto) | 30,7 → 31,7 (misto) |
| cima4/1000/3d/2/zoom/normal | 17,3 → 14,1 (misto) | 33,3 → 16,7 (misto) | 7,1 → 4,8 (misto) | — | — |
| tudo-caro/1000/3d/2/toda/normal | 28,8 → 25,2 (misto) | 33,4 → 33,4 (empata) | 47,6 → 33,3 (misto) | — | — |
| tudo-caro/1000/3d/2/toda/queda | 30,8 → 40,4 (perde) | 50,0 → 50,0 (misto) | 64,3 → 78,6 (misto) | 29,5 → 39,9 (misto) | 28,5 → 31,2 (misto) |
| tudo-caro/1000/3d/2/zoom/normal | 16,1 → 16,5 (misto) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |

## `0741412` → `7d258f1` · sem-turbo.jsonl.gz

4 cenários, 24 tomadas, 42 quadros por tomada. Load1 7,6–12,5.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| portal-e-encontro/1000/3d/1/toda/normal | 7,2 → 6,2 (misto) | 33,3 → 16,8 (misto) | 7,1 → 4,8 (empata) | — | — |
| portal-e-encontro/1000/3d/1/zoom/normal | 13,1 → 10,3 (misto) | 33,2 → 16,8 (misto) | 7,1 → 4,8 (misto) | — | — |
| portal-e-encontro/1000/3d/2/toda/normal | 10,9 → 11,7 (misto) | 33,4 → 33,4 (misto) | 61,9 → 52,4 (misto) | — | — |
| portal-e-encontro/1000/3d/2/zoom/normal | 13,5 → 15,9 (misto) | 33,4 → 33,4 (empata) | 50,0 → 45,2 (misto) | — | — |

## `0741412` → `20ef72f` · primeiro-corte.jsonl.gz

4 cenários, 24 tomadas, 42 quadros por tomada. Load1 14,7–18,2.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/simples/1/perto/queda | 17,4 → 4,1 (ganha) | 16,7 → 16,8 (misto) | 0,0 → 0,0 (misto) | 15,9 → 17,7 (perde) | 19,0 → 4,0 (ganha) |
| cima4/1000/simples/1/arrasto/queda | 17,1 → 3,8 (ganha) | 16,8 → 16,7 (misto) | 0,0 → 0,0 (empata) | 14,7 → 15,9 (misto) | 18,1 → 3,8 (ganha) |
| cima4/1000/simples/2/perto/queda | 16,9 → 5,9 (ganha) | 16,7 → 16,7 (misto) | 0,0 → 0,0 (empata) | 18,1 → 19,2 (misto) | 17,8 → 5,8 (ganha) |
| cima4/1000/simples/2/arrasto/queda | 20,1 → 5,8 (ganha) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | 20,9 → 19,6 (misto) | 20,5 → 5,5 (ganha) |

## `0741412` → `7d258f1` · zoom-turbo.jsonl.gz

4 cenários, 24 tomadas, 42 quadros por tomada. Load1 10,2–14,6.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/3d/1/zoom/normal | 10,1 → 10,9 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/3d/1/zoom/normal | 18,1 → 15,9 (misto) | 16,8 → 16,7 (empata) | 2,4 → 0,0 (empata) | — | — |
| cima4/1000/3d/2/zoom/normal | 11,0 → 9,3 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/3d/2/zoom/normal | 12,9 → 15,1 (misto) | 16,7 → 16,8 (empata) | 0,0 → 0,0 (empata) | — | — |
