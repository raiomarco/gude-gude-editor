# K210 · modo leve automático na v3.0

**Recomendação: descartar.** No aparelho fraco simulado, o 3D perde para o desenho, mas o último degrau do modo leve é o 2D, e no 2D a Maratona e a Tudo Caro com 500 e 1.000 bolinhas já atrasam porque a física estoura o teto de ~25 ms por quadro. Baixar resolução, sombra ou passar ao 2D não devolve o relógio.

Medição de 27/12/2026 no surge, Chrome 159, CPU 4× e 6× (`Emulation.setCPUThrottlingRate`), desenho por software (SwiftShader), janela X11 no Xvfb, viewport 1280×720, DPR 1, câmera na pista toda. v3.0 pura `4c7ba5b6`. Load1 entre 13 e 54 nas tomadas válidas; duas tomadas 2D da Tudo Caro em 6× passaram de 60 e ficam só como aviso. Os tempos são dimensionamento: a máquina estava carregada. A/A da v3.0 contra ela mesma: ritmo da Maratona 200 em 2D 4× variou 0,55–0,57; o da Circuito 1.000 em 3D 4× variou 0,34–0,14.

## Como repetir

```sh
bash bancada/k210/gude-rodar.sh smoke --lote smoke
bash bancada/k210/gude-rodar.sh matriz --lote matriz
bash bancada/k210/gude-rodar.sh aa --lote aa
bash bancada/k210/gude-rodar.sh isolar --lote isolar
bash bancada/k210/gude-rodar.sh matriz3d --lote matriz3d
node bancada/k210/gude-resumir.mjs
```

Pistas: Maratona (`cima4`), Tudo Caro (`tudo-caro`) e Circuito Espacial (`cima1`). Bolinhas: 200, 500 e 1.000. 3D em regime (`matriz3d`) espera 3 quadros antes de medir, para o primeiro quadro do `criarDesenho` não entrar na cadência. A matriz 2D está em `dados/matriz-1.jsonl`.

## 2D: ritmo da corrida contra o relógio

Ritmo 1,00 = tempo real. Física e desenho em ms medianos por quadro.

| Pista | N | CPU | FPS | Ritmo | Física | Desenho |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 200 | 4× | 19,3 | 0,89 | 6,6 | 3,4 |
| Maratona | 500 | 4× | 11,8 | 0,62 | 26,6 | 6,1 |
| Maratona | 1.000 | 4× | 9,4 | 0,34 | 35,4 | 8,9 |
| Tudo Caro | 200 | 4× | 11,3 | 0,72 | 13,9 | 6,0 |
| Tudo Caro | 500 | 4× | 8,9 | 0,52 | 25,4 | 7,1 |
| Tudo Caro | 1.000 | 4× | 10,4 | 0,60 | 26,5 | 6,2 |
| Circuito | 200 | 4× | 35,9 | 1,00 | 2,5 | 1,4 |
| Circuito | 1.000 | 4× | 19,9 | 0,87 | 22,0 | 2,7 |
| Maratona | 1.000 | 6× | 4,2 | 0,08 | 44,4 | 23,6 |
| Circuito | 1.000 | 6× | 11,6 | 0,50 | 33,6 | 4,8 |

No 2D pesado a física é 3 a 8 vezes o desenho. Abaixo de ~0,90 o relógio já escapa, e o 2D não segura 500 nem 1.000 bolinhas na Maratona nem na Tudo Caro.

## 3D em regime

| Pista | N | CPU | FPS | Ritmo | Física | Desenho |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 200 | 4× | 6,2 | 0,38 | 22,1 | 58,8 |
| Maratona | 1.000 | 4× | 4,1 | 0,16 | 33,5 | 170,6 |
| Tudo Caro | 200 | 4× | 4,5 | 0,27 | 22,9 | 93,9 |
| Tudo Caro | 1.000 | 4× | 4,1 | 0,19 | 28,8 | 179,6 |
| Circuito | 200 | 4× | 11,6 | 0,68 | 18,2 | 7,3 |
| Circuito | 1.000 | 4× | 7,2 | 0,32 | 32,3 | 21,3 |
| Maratona | 1.000 | 6× | 3,1 | 0,09 | 30,5 | 249,6 |

No 3D da Maratona e da Tudo Caro o desenho passa a física. Passar ao 2D sobe o ritmo (Maratona 200 em 4×: 0,38 → 0,89 na primeira matriz), mas 0,89 ainda não é tempo real, e com 1.000 bolinhas o 2D fica em 0,34.

## Isolamento (física parada / desenho parado)

| Pista | N | CPU | Física ms/passo | Passos/s | Desenho 2D ms | Desenho 3D ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 200 | 4× | 5,2 | 192 | 7,6 | 153 |
| Maratona | 1.000 | 4× | 16,7 | 60 | 10,1 | 139 |
| Tudo Caro | 1.000 | 4× | 11,6 | 86 | 7,8 | 207 |
| Circuito | 1.000 | 4× | 16,7 | 60 | 6,0 | 122 |
| Maratona | 1.000 | 6× | 30,2 | 33 | 14,5 | 237 |

A 4× com 1.000 bolinhas a física sozinha já usa o passo de 16,7 ms. A 6× na Maratona 1.000 ela cai a 33 passos/s: mesmo com desenho zero a corrida não acompanha o relógio.

## O que não foi feito

O protótipo `v300/modo-leve` não foi escrito. Sem gancho no código da v3.0, a prova de física idêntica e de imagem em aparelho folgado não se aplica. Não houve medida em celular real nem com placa.
