# Matriz do Spike 5 com o mesmo desenho da v2.7

Maratona e Longa com 1.000 bolinhas. Pico e p95 em ms no meio da fase. A medida de pausa é o maior tempo síncrono de desenho. A medida de RAF é o maior intervalo entre dois quadros nas mesmas pausas.

Cada combinação usa uma tomada de tempo em janela X11, iniciada após o encerramento da M3. Os hashes do RGBA inteiro usam uma tomada independente por combinação, com pose, passo e relógio iguais.

| Pista | DPR | Queda | Gesto | v2.7 pico / p95 | Spike 5 pico / p95 | Pico das pausas | Pico de RAF nas pausas | Durante | Parado |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | não | Arrasto | 13,8 / 12,8 | 14,3 / 13,4 | 23,5 → 21,0 | 50,1 → 83,3 | 60/60 | — |
| Maratona | 1 | não | Zoom | 74,0 / 30,4 | 72,5 / 20,1 | 37,2 → 28,3 | 99,9 → 83,3 | 66/66 | — |
| Maratona | 1 | não | Pinça | 26,1 / 25,1 | 22,2 / 21,4 | 88,1 → 33,2 | 133,4 → 50,1 | 24/24 | — |
| Maratona | 1 | não | Vai e volta | 36,4 / 30,0 | 24,5 / 20,8 | 20,8 → 22,4 | 66,6 → 50,1 | 26/26 | 1/1 |
| Maratona | 1 | não | Pista toda | 65,0 / 59,1 | 38,9 / 38,6 | 29,1 → 31,7 | 66,7 → 50,1 | 33/33 | 1/1 |
| Maratona | 1 | sim | Arrasto | 70,6 / 59,9 | 49,9 / 41,5 | 48,5 → 54,4 | 133,3 → 149,9 | 60/60 | 1/1 |
| Maratona | 1 | sim | Zoom | 105,1 / 51,1 | 109,0 / 35,0 | 133,3 → 108,2 | 416,6 → 333,4 | 66/66 | 3/3 |
| Maratona | 1 | sim | Pinça | 85,1 / 42,1 | 69,9 / 38,9 | 112,5 → 74,5 | 350,0 → 300,1 | 24/24 | 2/2 |
| Maratona | 1 | sim | Vai e volta | 32,4 / 28,3 | 33,4 / 27,8 | 38,1 → 53,0 | 166,7 → 150,1 | 26/26 | 1/1 |
| Maratona | 1 | sim | Pista toda | 129,4 / 127,6 | 150,6 / 124,9 | 111,1 → 156,8 | 183,4 → 300,0 | 33/33 | 1/1 |
| Maratona | 2 | não | Arrasto | 27,2 / 19,1 | 25,9 / 22,5 | 38,2 → 37,5 | 66,7 → 83,3 | 60/60 | — |
| Maratona | 2 | não | Zoom | 120,6 / 88,5 | 71,8 / 46,7 | 60,0 → 37,8 | 150,0 → 100,0 | 66/66 | — |
| Maratona | 2 | não | Pinça | 75,9 / 37,2 | 43,3 / 36,7 | 57,4 → 56,5 | 133,3 → 83,4 | 24/24 | — |
| Maratona | 2 | não | Vai e volta | 39,0 / 23,7 | 36,6 / 36,1 | 53,5 → 17,3 | 149,9 → 116,7 | 26/26 | 1/1 |
| Maratona | 2 | não | Pista toda | 66,1 / 63,5 | 58,7 / 45,1 | 50,8 → 38,2 | 83,3 → 66,7 | 33/33 | 1/1 |
| Maratona | 2 | sim | Arrasto | 170,6 / 69,8 | 101,3 / 50,8 | 73,4 → 72,4 | 183,3 → 83,3 | 60/60 | 1/1 |
| Maratona | 2 | sim | Zoom | 94,1 / 57,3 | 185,9 / 48,3 | 64,9 → 92,0 | 216,7 → 316,8 | 66/66 | 3/3 |
| Maratona | 2 | sim | Pinça | 46,1 / 39,2 | 32,0 / 27,4 | 40,5 → 37,8 | 299,8 → 83,4 | 24/24 | 2/2 |
| Maratona | 2 | sim | Vai e volta | 26,7 / 25,3 | 23,1 / 14,1 | 29,6 → 12,5 | 133,4 → 116,7 | 26/26 | 1/1 |
| Maratona | 2 | sim | Pista toda | 48,0 / 39,3 | 80,2 / 49,4 | 81,6 → 67,9 | 116,6 → 333,3 | 33/33 | 1/1 |
| Longa | 1 | não | Arrasto | 10,2 / 9,5 | 10,3 / 9,1 | 6,8 → 5,7 | 33,4 → 33,4 | 60/60 | — |
| Longa | 1 | não | Zoom | 42,5 / 27,0 | 36,6 / 24,6 | 13,1 → 7,2 | 66,6 → 50,0 | 56/56 | — |
| Longa | 1 | não | Pinça | 37,6 / 37,4 | 32,9 / 25,5 | 8,0 → 5,9 | 50,0 → 33,4 | 24/24 | — |
| Longa | 1 | não | Vai e volta | 10,1 / 9,7 | 7,1 / 6,6 | 7,3 → 6,4 | 33,4 → 33,4 | 26/26 | 1/1 |
| Longa | 1 | não | Pista toda | 17,9 / 13,8 | 11,3 / 9,5 | 8,7 → 11,2 | 50,0 → 50,1 | 33/33 | 1/1 |
| Longa | 1 | sim | Arrasto | 35,1 / 32,7 | 65,4 / 34,8 | 41,0 → 38,0 | 66,6 → 50,0 | 60/60 | 1/1 |
| Longa | 1 | sim | Zoom | 86,6 / 49,4 | 75,6 / 35,7 | 118,6 → 78,6 | 116,7 → 233,2 | 56/56 | 3/3 |
| Longa | 1 | sim | Pinça | 74,2 / 31,7 | 66,7 / 27,6 | 100,0 → 86,1 | 116,7 → 83,3 | 24/24 | 2/2 |
| Longa | 1 | sim | Vai e volta | 76,9 / 67,2 | 70,2 / 67,1 | 65,6 → 62,4 | 66,6 → 100,1 | 26/26 | 1/1 |
| Longa | 1 | sim | Pista toda | 79,9 / 64,5 | 97,6 / 65,7 | 68,7 → 78,2 | 66,7 → 149,9 | 33/33 | 1/1 |
| Longa | 2 | não | Arrasto | 11,5 / 10,6 | 17,8 / 10,6 | 8,4 → 16,4 | 33,4 → 50,0 | 60/60 | — |
| Longa | 2 | não | Zoom | 240,5 / 106,2 | 261,5 / 106,3 | 28,8 → 26,2 | 66,7 → 66,7 | 56/56 | — |
| Longa | 2 | não | Pinça | 22,7 / 15,6 | 15,8 / 15,7 | 6,7 → 7,6 | 33,4 → 50,0 | 24/24 | — |
| Longa | 2 | não | Vai e volta | 7,6 / 7,3 | 9,4 / 7,6 | 6,1 → 6,4 | 33,4 → 33,3 | 26/26 | 1/1 |
| Longa | 2 | não | Pista toda | 8,5 / 7,1 | 20,6 / 17,9 | 6,4 → 7,6 | 50,0 → 66,7 | 33/33 | 1/1 |
| Longa | 2 | sim | Arrasto | 68,4 / 43,3 | 63,5 / 46,8 | 30,2 → 27,1 | 50,1 → 50,1 | 60/60 | 1/1 |
| Longa | 2 | sim | Zoom | 210,8 / 50,2 | 235,2 / 52,0 | 45,8 → 19,5 | 183,4 → 133,4 | 56/56 | 3/3 |
| Longa | 2 | sim | Pinça | 22,0 / 19,0 | 54,6 / 36,4 | 101,8 → 26,7 | 183,3 → 200,0 | 24/24 | 2/2 |
| Longa | 2 | sim | Vai e volta | 15,9 / 15,1 | 18,7 / 14,8 | 132,2 → 13,3 | 149,9 → 99,9 | 26/26 | 1/1 |
| Longa | 2 | sim | Pista toda | 153,5 / 13,5 | 24,3 / 7,6 | 125,7 → 101,4 | 299,9 → 166,7 | 33/33 | 1/1 |

Dados de tempo no Xvfb. [Matriz pós-M3](x11-final-spike5.jsonl.gz) · [Repetição pós-M3](x11-confirmacao-spike5.jsonl.gz) · [Rodada de seleção com a GPU compartilhada](x11-paridade-spike5.jsonl.gz)

Hashes do RGBA. [Zoom, pinça e arrasto sem queda](hashes-gestos-spike5.jsonl.gz) · [Demais roteiros](hashes-complemento-spike5.jsonl.gz)
