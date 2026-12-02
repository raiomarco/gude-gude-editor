# Cima4: quedas e bolinhas presas impedem chegadas na amostra de 200

Medição em 02/12/2026, no surge, base `395c6fc` (`bancada`), Rapier 2D 0.14, passo de 1/60 s, semente 123456789 e largada normal. Nenhuma física ou pista foi alterada. O caminho tem 369.606,73 px e a pista montada, 276 blocos. A execução foi limitada à CPU 23.

## Resultado com 200 bolinhas

Após 3.600 s simulados, **0 chegaram, 194 caíram e 6 permaneciam vivas e paradas**. Cinco estavam na divisão de ID 74; a sexta, na divisão de ID 113. Na última amostra elas acumulavam, respectivamente, cerca de 3.481 s e 3.205 s abaixo do limiar de velocidade usado pela física. Nenhuma das seis estava em cano nem em voo. A conclusão vale para esta semente e configuração, não para todas as corridas.

| Tempo simulado (s) | Vivas | Quedas | Chegadas | Progresso das vivas em px: mín / p10 / mediana / p90 / máx | Paradas ≥10 s |
|---:|---:|---:|---:|---|---:|
| 0 | 200 | 0 | 0 | 42 / 135 / 434 / 733 / 802 | 0 |
| 60 | 148 | 52 | 0 | 7.760 / 10.341 / 10.762 / 12.942 / 14.110 | 0 |
| 120 | 142 | 58 | 0 | 20.231 / 23.799 / 27.740 / 29.273 / 30.677 | 0 |
| 300 | 17 | 183 | 0 | 22.761 / 22.761 / 58.898 / 59.678 / 61.356 | 5 |
| 600 | 6 | 194 | 0 | 22.761 / 22.761 / 22.761 / 22.761 / 75.637 | 6 |
| 1.800 | 6 | 194 | 0 | 22.761 / 22.761 / 22.761 / 22.761 / 75.637 | 6 |
| 2.400 | 6 | 194 | 0 | 22.761 / 22.761 / 22.761 / 22.761 / 75.637 | 6 |
| 3.600 | 6 | 194 | 0 | 22.761 / 22.761 / 22.761 / 22.761 / 75.637 | 6 |

Em 3.600 s, as cinco na divisão 74 estavam em torno de 22.761 px (6,16% do caminho), nas posições (7242,77; 6363,97), (7194,65; 6336,22), (7226,60; 6354,72), (7177,39; 6326,25) e (7211,03; 6345,65). A ID 48 estava na divisão 113, em (4564,13; 14309,12), 75.637 px (20,46%). As posições são em pixels do mundo.

O maior progresso **amostrado entre vivas** foi da ID 58 aos 380 s: 78.876 px (21,34%), posição (6983,01; 15740,03), associada ao salão 120. Ela caiu no passo 22.895 (381,58 s). O ponto estava a 1.249,5 px da linha central mais próxima do bloco: a projeção pode superestimar o avanço real. A amostragem de 10 s também não determina o máximo entre amostras nem o máximo de uma bolinha no instante da queda.

As 194 quedas foram associadas pelo mesmo critério ao centro dos blocos: roleta 87 (56), roleta 62 (53), salão 81 (47), roleta 95 (23), roleta 101 (9), curva 85 (3) e salão 120 (3). Essa associação espacial identifica a região da queda, não prova qual colisão a causou. Aos 60 s havia 11 em canos, nenhuma marcada como esperando; ao final não havia nenhuma em cano. O arquivo detalhado registra esses estados a cada 10 s.

## Resultado com 1.000 bolinhas

Na mesma semente, aos **1.800 s** — os aproximadamente 30 minutos citados no comentário — e também aos **3.600 s**, havia 0 chegadas, 935 quedas e 65 vivas, todas abaixo do limiar de velocidade por pelo menos 10 s. As 65 acumulavam ao fim entre 2.949 e 3.478 s nesse estado e não estavam em cano nem voo. Atribuição espacial ao fim: 31 na divisão 74, 8 na junção 75, 23 na divisão 113 e 3 na divisão 152. Pequenos deslocamentos podem mudar a associação entre blocos vizinhos. As posições individuais estão no JSONL.

| Tempo simulado (s) | Vivas | Quedas | Chegadas | Progresso das vivas em px: mín / p10 / mediana / p90 / máx | Paradas ≥10 s |
|---:|---:|---:|---:|---|---:|
| 300 | 535 | 465 | 0 | 22.749 / 54.331 / 58.861 / 60.840 / 63.871 | 39 |
| 600 | 111 | 889 | 0 | 22.749 / 22.761 / 76.041 / 118.051 / 121.866 | 62 |
| 900 | 65 | 935 | 0 | 22.749 / 22.761 / 23.165 / 76.041 / 128.514 | 65 |
| 1.800 | 65 | 935 | 0 | 22.749 / 22.761 / 23.165 / 76.041 / 128.514 | 65 |
| 2.400 | 65 | 935 | 0 | 22.749 / 22.761 / 23.165 / 76.041 / 128.514 | 65 |
| 3.600 | 65 | 935 | 0 | 22.749 / 22.761 / 23.165 / 76.041 / 128.514 | 65 |

O maior progresso entre amostras das vivas foi da ID 998 aos 860 s: 154.976 px (41,93%), em (4045,36; 24619,56), perto do salão 172. Caiu no passo 51.803 (863,38 s), perto da roleta 173. Entre as 935 quedas, as associações mais frequentes foram roletas 87 (184), 101 (132), 95 (120), 126 (114) e 134 (90). A associação indica proximidade, não causa. A corrida com 1.000 avançou mais que a de 200, mas nesta semente também não houve chegada.

## Interpretação e limites

**Fato medido:** neste ensaio, não é simplesmente uma corrida ainda em andamento por ser longa: após 600 s restavam seis bolinhas, todas com `parada` acima de 10 s, e elas permaneceram no mesmo grupo até 3.600 s. O contador `parada` mede passos consecutivos com velocidade abaixo de 0,15 m/s, e não significa posição matematicamente imóvel. A física interrompe a atualização desse contador em alguns estados, como dentro do cano; por isso o relatório também registra cano, espera e voo separadamente. Todas as 194 saídas registradas foram quedas.

**Hipótese:** o aprisionamento por mais de 53 minutos em divisões sugere um defeito ou interação indesejada da geometria com a física. Não foi isolada a causa nem demonstrado que o comportamento seja contrário à intenção de desenho; o comentário da pista prevê muitas mortes. As quedas concentradas nas proximidades de roletas e de um salão também merecem investigação causal, mas localização não é prova de causa. O resultado com 1.000 foi medido separadamente; nenhuma das duas amostras demonstra o comportamento de outras sementes.

O comentário em `blocos.js` descreve uma maratona pretendida de aproximadamente 30 min com 1.000 bolinhas e muitas mortes. É intenção histórica documentada, não um resultado medido nem garantia de chegada. A rodada F0 informou que 30 bolinhas chegaram em 15 s quando iniciadas no checkpoint final; esse dado é relato anterior, não reproduzido aqui, e não demonstra a transitabilidade desde a largada.

## Reprodução e dados

```bash
taskset -c 23 node bancada/achados/medir-cima4.mjs 200 3600 > bancada/achados/cima4-200.jsonl
taskset -c 23 node bancada/achados/medir-cima4.mjs 1000 3600 > bancada/achados/cima4-1000.jsonl
```

O JSONL contém metadados, amostras de 10 em 10 s e registro final das quedas. Percentis usam o elemento de índice `floor((n-1)*p)` das vivas ordenadas; não há interpolação. Cada amostra inclui os percentis em px e %, líder, posições das paradas, blocos mais próximos e contagens de cano/espera. `distanciaNoCaminho` projeta na linha central mais próxima e pode saltar entre trechos próximos ou se afastar bastante da trajetória real, especialmente nos desvios. A associação a bloco usa a linha central de cada bloco mais próxima, sem teste de pertencimento; é indicativa. Os tempos de parada vêm de `b.parada * PASSO`.
