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

### Onde o trabalho se concentra

No início da Maratona vazia, foram perfilados sete quadros com queda. Na
vista da pista toda, a mediana foi de 171,1 ms acumulados em chamadas aos
ladrilhos e 277,7 ms na sobreposição de queda e tremor. Seguindo a frente,
foram 42,5 ms nos ladrilhos e 156,1 ms na sobreposição. As chamadas são
aninhadas. O perfil cobre parte do quadro (p50 de 2.230,1 ms e 1.973,2 ms
nessas duas vistas). A contribuição dos demais trechos ficou sem atribuição.
[Dados do perfil](perfil-desenho.jsonl).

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
```
