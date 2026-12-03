# Queda de blocos da v2.0

## Rodada 2 — v2.0

O código público de `6e572f1` apresenta a queda de blocos como substituta da
parede da morte. `derrubarBlocos(sim, ids)` retira piso, zonas, paredes e peças
do mundo. Portais deixam de transportar se cair a entrada ou a saída. O
desenho 3D consome `d.queda`, colore e sacode os blocos, usa o fade nativo de
0,25 s e atualiza os ladrilhos atingidos. O agendador citado em `corrida.js`
fica no jogo fechado. Na live 375, Marco relatou em 03/12, às 00h56 de Brasília,
um teste com pista curta, 1.000 bolinhas e cerca de um minuto, sem lag
percebido. A bancada mede as pistas e câmeras descritas abaixo.

Os experimentos da 1.95 ficam em `exp/parede-sem-soluco` (`a764b20`) e
`exp/mapa-caindo` (`0b22fd2`).

A projeção de progresso pública ordena os checkpoints no Testar. Na v2.0,
o caminho também segue do portal azul ao trecho de pouso do portal rosa.
O Top 10 aparece nos comentários que explicam esse caminho.

### Agendador de laboratório

- **Suposição sobre o jogo fechado.** O primeiro ganhador inicia 60 s de
  simulação. Os blocos caem em intervalos iguais na ordem dos encaixes,
  começando pelo Começo. O último corte ocorre no passo 3.600. Cada bloco
  treme por até 1 s, com força crescente. O Final fica, conforme o comentário
  da API pública. Um checkpoint próximo da chegada dá a partida no relógio
  dos casos com 1.000 bolinhas. A bancada espalha as outras 999 entre 20% e
  80% do caminho para manter bolinhas em movimento depois dos primeiros
  cortes. Sem bolinhas, o relógio parte no passo 300.
- **Controle.** Mantém o mesmo agendador e o mesmo alvo da câmera, com todos
  os blocos presentes. A câmera de perto aponta para o próximo bloco
  programado para cair, com zoom 0,55. Na outra vista, a pista toda cabe em
  1.280 × 720, DPR 1.
- **3D.** O código chama o renderizador da v2.0 diretamente. Uma amostra por
  segundo da simulação significa que alguns cortes chegam juntos ao próximo
  desenho. O cronômetro mede a chamada de Canvas das quatro vistas. Os
  resultados descrevem os quadros amostrados. A rasterização, composição e
  Canvas 2D acelerados foram conferidos no Chromium.
- **Simples.** A bancada chama o desenho 2D do Testar com o recorte da
  geometria ainda de pé. Essa vista do editor não recebe `d.queda` e o
  recorte na bancada não anima tremor nem fade.

### Medições no Chromium

Foram 36 corridas no Chromium 157.0.8103.38, com ANGLE/Vulkan e GeForce RTX
4090 Laptop. A primeira rodada usou a reserva das CPUs 16–17. As duas
seguintes rodaram em paralelo, uma na CPU 16 e outra na 17, com GPU
compartilhada. Cada par de controle e queda usou a mesma afinidade.
O processo Node que dirige a coleta ficou na CPU 18.
[Dados com afinidade e assinaturas](medicoes-chromium.jsonl).

#### Física

Os tempos estão em ms, exceto a posição do primeiro corte em passos.
Cada célula é a mediana de três rodadas. O minuto contém 3.600 passos.
A média do minuto com queda inclui a redução da população viva.

| Pista | Bolinhas | Queda | n | T0 | Pior passo no 1º s | Média/p99/pior do minuto | 1º corte, passo/ms | p99/pior corte |
|---|---:|---|---:|---:|---:|---|---|---|
| cima4 | 0 | controle | 3 | 0,00 | 0,90 | 0,07 / 0,80 / 4,00 | — | — |
| cima4 | 0 | ligada | 3 | 0,00 | 12,60 | 0,29 / 5,30 / 19,30 | 13 / 12,60 | 12,60 / 19,20 |
| cima4 | 1000 | controle | 3 | 15,40 | 58,20 | 16,93 / 51,70 / 181,20 | — | — |
| cima4 | 1000 | ligada | 3 | 15,40 | 67,90 | 10,41 / 52,00 / 107,80 | 13 / 17,60 | 17,60 / 21,90 |
| longa | 0 | controle | 3 | 0,00 | 2,60 | 0,03 / 0,70 / 4,70 | — | — |
| longa | 0 | ligada | 3 | 0,00 | 21,20 | 0,39 / 10,50 / 23,20 | 18 / 21,20 | 21,20 / 23,20 |
| longa | 1000 | controle | 3 | 7,10 | 14,90 | 9,04 / 15,20 / 56,00 | — | — |
| longa | 1000 | ligada | 3 | 11,30 | 30,80 | 5,18 / 19,40 / 31,20 | 18 / 19,70 | 17,50 / 19,70 |
| diagonal | 0 | controle | 3 | 0,00 | 0,10 | 0,01 / 0,10 / 1,00 | — | — |
| diagonal | 0 | ligada | 3 | 0,00 | 17,00 | 0,12 / 2,30 / 17,00 | 18 / 17,00 | 12,20 / 17,00 |
| diagonal | 1000 | controle | 3 | 4,40 | 13,90 | 3,37 / 4,90 / 14,00 | — | — |
| diagonal | 1000 | ligada | 3 | 4,70 | 17,70 | 2,60 / 8,20 / 20,20 | 18 / 12,50 | 7,90 / 12,50 |

#### Desenho

Cada célula mostra **p50 / p95 / p99 em ms · quadros acima de 16,67 ms**,
com a mediana das três rodadas. Cada rodada amostra 60 quadros por vista.
Nessa contagem, o p99 calculado por posto coincide com o maior tempo da
rodada. Os quadros amostrados do 3D com queda excederam 16,67 ms nas duas
câmeras das três pistas, nas duas lotações. A conclusão vale para o
agendador, a cadência e a máquina da bancada.

| Pista | Bolinhas | Vista | Controle | Queda | n controle/queda |
|---|---:|---|---|---|---:|
| cima4 | 0 | 3d/toda | 12,10 / 45,60 / 57,80 · 9 | 2294,70 / 3128,60 / 3351,80 · 60 | 3/3 |
| cima4 | 0 | 3d/segue | 88,30 / 148,40 / 197,00 · 60 | 2142,20 / 2704,20 / 2922,70 · 60 | 3/3 |
| cima4 | 0 | simples/toda | 20,10 / 23,40 / 46,60 · 54 | 7,30 / 22,70 / 26,30 · 8 | 3/3 |
| cima4 | 0 | simples/segue | 19,70 / 24,90 / 43,30 · 51 | 6,30 / 23,00 / 30,90 · 7 | 3/3 |
| cima4 | 1000 | 3d/toda | 34,50 / 72,40 / 87,60 · 56 | 2503,90 / 3381,20 / 4399,10 · 60 | 3/3 |
| cima4 | 1000 | 3d/segue | 68,60 / 119,30 / 156,40 · 60 | 2294,40 / 3510,00 / 4456,40 · 60 | 3/3 |
| cima4 | 1000 | simples/toda | 18,80 / 35,70 / 43,10 · 55 | 9,10 / 32,10 / 35,20 · 13 | 3/3 |
| cima4 | 1000 | simples/segue | 18,70 / 37,00 / 43,50 · 55 | 8,40 / 29,40 / 34,90 · 13 | 3/3 |
| longa | 0 | 3d/toda | 4,60 / 6,60 / 12,00 · 0 | 2094,30 / 2874,10 / 3476,80 · 60 | 3/3 |
| longa | 0 | 3d/segue | 84,40 / 126,50 / 140,20 · 60 | 1959,10 / 2660,70 / 2905,00 · 60 | 3/3 |
| longa | 0 | simples/toda | 56,00 / 62,80 / 85,40 · 60 | 20,90 / 68,00 / 84,00 · 35 | 3/3 |
| longa | 0 | simples/segue | 55,20 / 60,90 / 71,10 · 60 | 19,60 / 62,00 / 78,20 · 33 | 3/3 |
| longa | 1000 | 3d/toda | 8,60 / 15,80 / 44,90 · 2 | 1551,20 / 2140,30 / 2263,00 · 60 | 3/3 |
| longa | 1000 | 3d/segue | 69,60 / 111,00 / 162,50 · 60 | 1394,00 / 1847,30 / 2022,00 · 60 | 3/3 |
| longa | 1000 | simples/toda | 46,30 / 61,10 / 83,10 · 60 | 14,30 / 54,80 / 71,60 · 28 | 3/3 |
| longa | 1000 | simples/segue | 45,10 / 62,70 / 77,80 · 60 | 13,80 / 54,50 / 86,20 · 27 | 3/3 |
| diagonal | 0 | 3d/toda | 3,90 / 7,10 / 9,70 · 0 | 1439,20 / 1861,90 / 2079,00 · 60 | 3/3 |
| diagonal | 0 | 3d/segue | 29,30 / 56,70 / 84,90 · 58 | 1438,90 / 1957,10 / 2322,90 · 60 | 3/3 |
| diagonal | 0 | simples/toda | 0,50 / 0,80 / 3,10 · 0 | 0,40 / 1,00 / 5,50 · 0 | 3/3 |
| diagonal | 0 | simples/segue | 0,40 / 0,80 / 2,60 · 0 | 0,30 / 0,80 / 10,10 · 0 | 3/3 |
| diagonal | 1000 | 3d/toda | 9,00 / 21,50 / 26,40 · 4 | 1684,20 / 2356,90 / 2682,90 · 60 | 3/3 |
| diagonal | 1000 | 3d/segue | 30,00 / 61,70 / 72,70 · 58 | 1698,90 / 2361,20 / 2778,80 · 60 | 3/3 |
| diagonal | 1000 | simples/toda | 0,90 / 1,30 / 2,60 · 0 | 0,70 / 1,90 / 5,30 · 0 | 3/3 |
| diagonal | 1000 | simples/segue | 0,70 / 0,90 / 2,50 · 0 | 0,60 / 1,80 / 6,20 · 0 | 3/3 |

### Onde o trabalho se concentra

No início da Maratona vazia, foram perfilados sete quadros com queda. Na
vista da pista toda, a mediana foi de 171,1 ms acumulados em chamadas aos
ladrilhos e 277,7 ms na sobreposição de queda e tremor. Seguindo a frente,
foram 42,5 ms nos ladrilhos e 156,1 ms na sobreposição. As chamadas são
aninhadas. O perfil cobre parte do quadro (p50 de 2.230,1 ms e 1.973,2 ms
nessas duas vistas).
[Dados do perfil](perfil-desenho.jsonl).

Numa segunda tomada curta de sete quadros, a cópia da camada de sombra
do cenário consumiu mediana de 1.559,6 ms na pista toda e 1.405,0 ms
seguindo a frente. Um recorte experimental no apagamento da sombra
reduziu essas medianas para 1,5 ms e 1,6 ms. O recorte mudou 5 dos 28
quadros comparados, inclusive após alinhá-lo aos pixels do Canvas.
A candidata com igualdade de pixels é o patch de física.
[Dados do perfil da sombra](perfil-sombra.jsonl).

Na física, a implementação pública monta listas de vértices da pista
inteira no momento de cada corte. Na Maratona, são 3.909.125 entradas
visitadas nessas listas ao longo dos 275 cortes. A candidata pega os
vértices sob demanda em 14.189 entradas e só insere no conjunto de
deduplicação as células que vai recalcular. O mesmo recorte na Longa vai
de 4.609.835 a 23.141 entradas. A varredura que localiza os índices dos
blocos continua usando a ordem original.

O conferidor da R2 deu `IGUAL` nos oito casos oficiais, oito extras e dez
de estresse. O extra Apocalipse exercita a remoção de nove blocos. No
agendador de bancada, base e candidata bateram nas 3.601 assinaturas por
pista e na lista ordenada de quedas, chegadas e blocos removidos, com
1.000 bolinhas na Maratona, na Longa e na Diagonal. [Hashes da prova](prova-fisica.json).

Na Maratona com 1.000, os 28 quadros comparados deram o mesmo SHA-256
dos pixels RGBA. São sete quadros por vista, com relógio de desenho
fixado e leitura de pixels no Canvas. [Hashes dos quadros](prova-pixels.json).

### Candidata de física

Tempos em ms. Cada célula mostra a mediana base → candidata em três
rodadas sem desenho no Node 26.13.1, CPU 18. P99 e pior corte medem a etapa
de remoção no agendador. A média do minuto inclui o motor inteiro e também
oscila com a carga do surge. [Dados das 18 corridas](medicoes-cortes-ab.jsonl).

| Pista | Bolinhas | n por variante | 1º corte | p50/p99 dos cortes | Pior corte | Média do minuto |
|---|---:|---:|---|---|---|---|
| cima4 | 0 | 3/3 | 11,82 → 5,71 | 1,87 / 11,82 → 0,85 / 3,64 | 24,35 → 5,71 | 0,23 → 0,13 |
| cima4 | 1000 | 3/3 | 13,75 → 7,14 | 1,96 / 7,37 → 0,79 / 4,10 | 13,75 → 10,08 | 9,89 → 8,10 |
| longa | 0 | 3/3 | 16,64 → 9,21 | 3,42 / 19,38 → 1,89 / 14,81 | 52,38 → 21,42 | 0,36 → 0,16 |

### Reprodução

Rode a partir do repositório com Node 26. O argumento `BASE` aponta para uma
exportação local de `bancada-2.0`. O executável indicado por `CHROMIUM` roda
`taskset -c 16-17 /usr/bin/chromium "$@"`. `PLAYWRIGHT` pode apontar para o
`index.mjs` da instalação local. O roteiro ativa ANGLE/Vulkan e usa os
traçados Longa e Diagonal de [pistas de estresse](../pistas-estresse/README.md).

```sh
taskset -c 18 node bancada/queda/medir-queda.mjs "$BASE" queda.jsonl chromium 3
GUDE_QUEDA_COMPARAR="$PWD" taskset -c 18 node bancada/queda/medir-queda.mjs "$BASE" corte-ab.jsonl node 3 'cima4|longa/0'
GUDE_QUEDA_COMPARAR="$PWD" taskset -c 24-27 node bancada/queda/medir-queda.mjs "$BASE" prova.jsonl prova-node 1 '^cima4/1000$'
taskset -c 18 node bancada/queda/medir-queda.mjs "$BASE" pixels-base.jsonl prova 1 '^cima4/1000$' 361
taskset -c 18 node bancada/queda/medir-queda.mjs "$PWD" pixels-candidata.jsonl prova 1 '^cima4/1000$' 361
jq -s -e '.[0].pixels == .[1].pixels' pixels-base.jsonl pixels-candidata.jsonl
```
