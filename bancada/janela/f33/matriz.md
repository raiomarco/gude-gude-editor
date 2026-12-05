# Matriz F33 em janela

São as cinco séries da D2 com os candidatos finais. Cada linha usa a mediana dos três pares em ordem alternada. As [margens da D2](../d2/README.md) definem os vereditos. Os pares individuais estão nos [dados](dados/) e podem ser conferidos com `resumir.py --pares`.

## `0741412` → `b9a55de` · caminhos.jsonl

16 cenários, 96 tomadas, 42 quadros por tomada. Load1 10,3–20,2.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/simples/1/perto/normal | 3,9 → 4,6 (misto) | 16,7 → 16,7 (misto) | 0,0 → 2,4 (misto) | — | — |
| cima4/1000/simples/1/perto/queda | 18,6 → 6,9 (ganha) | 16,7 → 16,8 (misto) | 0,0 → 0,0 (misto) | 18,4 → 18,5 (misto) | 18,4 → 6,3 (ganha) |
| cima4/1000/simples/1/arrasto/normal | 3,3 → 3,1 (misto) | 16,7 → 16,7 (misto) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/1/arrasto/queda | 24,9 → 7,8 (ganha) | 16,8 → 33,3 (misto) | 4,8 → 16,7 (misto) | 21,1 → 18,0 (misto) | 26,1 → 7,6 (ganha) |
| tudo-caro/1000/simples/1/perto/normal | 5,3 → 5,3 (misto) | 33,3 → 33,4 (misto) | 11,9 → 9,5 (misto) | — | — |
| tudo-caro/1000/simples/1/perto/queda | 57,3 → 12,3 (ganha) | 66,6 → 33,4 (misto) | 21,4 → 16,7 (misto) | 63,6 → 27,2 (ganha) | 55,6 → 10,7 (ganha) |
| tudo-caro/1000/simples/1/arrasto/normal | 6,1 → 6,2 (misto) | 33,4 → 33,4 (empata) | 19,0 → 19,0 (empata) | — | — |
| tudo-caro/1000/simples/1/arrasto/queda | 45,5 → 10,9 (ganha) | 49,9 → 33,4 (misto) | 16,7 → 19,0 (empata) | 48,5 → 28,5 (ganha) | 45,0 → 10,2 (ganha) |
| cima4/1000/simples/2/perto/normal | 4,7 → 3,6 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/2/perto/queda | 13,8 → 3,9 (ganha) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | 11,8 → 9,4 (ganha) | 14,4 → 3,9 (ganha) |
| cima4/1000/simples/2/arrasto/normal | 2,2 → 2,2 (empata) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/simples/2/arrasto/queda | 14,0 → 3,6 (ganha) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | 11,7 → 8,1 (ganha) | 14,4 → 3,2 (ganha) |
| tudo-caro/1000/simples/2/perto/normal | 3,2 → 3,0 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/simples/2/perto/queda | 30,2 → 5,6 (ganha) | 33,3 → 16,7 (misto) | 7,1 → 0,0 (empata) | 33,1 → 13,3 (ganha) | 27,8 → 5,5 (ganha) |
| tudo-caro/1000/simples/2/arrasto/normal | 3,2 → 3,4 (empata) | 16,7 → 16,7 (misto) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/simples/2/arrasto/queda | 33,8 → 9,2 (ganha) | 33,3 → 16,8 (misto) | 9,5 → 0,0 (empata) | 36,0 → 16,0 (ganha) | 33,8 → 7,9 (ganha) |

## `0741412` → `b9a55de` · primeiro-corte.jsonl

4 cenários, 24 tomadas, 42 quadros por tomada. Load1 13,0–17,8.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/simples/1/perto/queda | 22,6 → 8,0 (ganha) | 16,8 → 33,3 (misto) | 2,4 → 11,9 (misto) | 22,9 → 23,4 (misto) | 22,6 → 7,8 (ganha) |
| cima4/1000/simples/1/arrasto/queda | 22,2 → 7,1 (ganha) | 16,8 → 16,7 (misto) | 0,0 → 0,0 (empata) | 25,5 → 18,7 (ganha) | 22,5 → 6,3 (ganha) |
| cima4/1000/simples/2/perto/queda | 24,0 → 7,9 (ganha) | 33,4 → 16,8 (misto) | 19,0 → 4,8 (misto) | 26,0 → 20,3 (ganha) | 23,6 → 7,7 (ganha) |
| cima4/1000/simples/2/arrasto/queda | 23,1 → 6,6 (ganha) | 16,7 → 16,8 (empata) | 2,4 → 0,0 (empata) | 26,2 → 20,7 (ganha) | 21,8 → 6,6 (ganha) |

## `0741412` → `5334890` · turbos.jsonl

12 cenários, 72 tomadas, 42 quadros por tomada. Load1 6,4–13,7.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/3d/1/toda/normal | 33,9 → 28,6 (misto) | 49,9 → 33,4 (misto) | 78,6 → 71,4 (empata) | — | — |
| cima4/1000/3d/1/toda/queda | 70,3 → 53,5 (ganha) | 116,6 → 116,7 (misto) | 73,8 → 78,6 (misto) | 125,9 → 67,3 (ganha) | 63,2 → 38,1 (ganha) |
| cima4/1000/3d/1/zoom/normal | 21,9 → 22,9 (misto) | 33,4 → 33,3 (empata) | 16,7 → 21,4 (misto) | — | — |
| tudo-caro/1000/3d/1/toda/normal | 38,5 → 36,0 (misto) | 50,0 → 50,0 (misto) | 83,3 → 83,3 (misto) | — | — |
| tudo-caro/1000/3d/1/toda/queda | 93,9 → 57,5 (ganha) | 116,7 → 116,7 (misto) | 88,1 → 83,3 (empata) | 90,6 → 39,7 (misto) | 96,3 → 57,1 (ganha) |
| tudo-caro/1000/3d/1/zoom/normal | 15,4 → 15,6 (empata) | 16,7 → 16,8 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/3d/2/toda/normal | 21,0 → 21,1 (misto) | 33,4 → 33,4 (empata) | 23,8 → 26,2 (empata) | — | — |
| cima4/1000/3d/2/toda/queda | 30,4 → 23,4 (ganha) | 66,6 → 50,0 (misto) | 47,6 → 40,5 (empata) | 51,3 → 36,9 (misto) | 26,0 → 17,6 (ganha) |
| cima4/1000/3d/2/zoom/normal | 13,4 → 12,7 (misto) | 16,7 → 16,8 (misto) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/3d/2/toda/normal | 22,0 → 21,4 (misto) | 33,4 → 33,4 (empata) | 38,1 → 42,9 (empata) | — | — |
| tudo-caro/1000/3d/2/toda/queda | 36,6 → 39,4 (misto) | 50,0 → 50,1 (misto) | 69,0 → 76,2 (misto) | 26,3 → 45,1 (misto) | 32,1 → 29,9 (misto) |
| tudo-caro/1000/3d/2/zoom/normal | 13,6 → 17,4 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |

## `0741412` → `5334890` · sem-turbo.jsonl

4 cenários, 24 tomadas, 42 quadros por tomada. Load1 4,5–5,5.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| portal-e-encontro/1000/3d/1/toda/normal | 5,8 → 7,0 (misto) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| portal-e-encontro/1000/3d/1/zoom/normal | 10,0 → 9,2 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| portal-e-encontro/1000/3d/2/toda/normal | 6,9 → 7,4 (misto) | 16,8 → 33,3 (misto) | 2,4 → 16,7 (misto) | — | — |
| portal-e-encontro/1000/3d/2/zoom/normal | 8,2 → 7,6 (misto) | 16,8 → 16,8 (misto) | 2,4 → 2,4 (misto) | — | — |

## `0741412` → `5334890` · zoom-turbo.jsonl

4 cenários, 24 tomadas, 42 quadros por tomada. Load1 4,9–6,5.

| Cenário | Principal p95 (ms) | rAF p95 (ms) | rAF >20 ms (%) | Primeiro corte (ms) | Demais cortes (ms) |
| --- | --- | --- | --- | --- | --- |
| cima4/1000/3d/1/zoom/normal | 9,1 → 9,3 (empata) | 16,8 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/3d/1/zoom/normal | 14,5 → 12,5 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| cima4/1000/3d/2/zoom/normal | 8,7 → 9,6 (misto) | 16,7 → 16,7 (empata) | 0,0 → 0,0 (empata) | — | — |
| tudo-caro/1000/3d/2/zoom/normal | 13,0 → 13,9 (misto) | 16,7 → 16,8 (empata) | 0,0 → 0,0 (empata) | — | — |
