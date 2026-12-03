# Reduz o custo de refazer os ladrilhos quando os blocos caem

## Rodada 3 — v2.5

Base `d2f2987`. **Sobreposição parcial.** Candidata local `00f64b7`. O fork segue em `48597e8`.

A v2.5 reaproveita telas e limita a fila na queda. O PR também indexa as peças para selecionar o conteúdo e recorta cópias na rampa, mas muda o backend dos canvas de ladrilho. Conflito em `desenho.js` ao criar o canvas. O PR mantém o reaproveitamento, os ladrilhos fixos e a cota de reconstrução da v2.5.

**A/B em 03/12/2026.** p95 do desenho. Toda 311,1 → 316,3 ms. Segue 302,2 → 289,5 ms. Os dois pares deram piora na vista toda e ganhos pequenos seguindo. Dois pares por câmera, 180 quadros e 20 de aquecimento na Maratona com 1.000 bolinhas e DPR 1. Load1 3,45–6,50.

**Prova.** 162/162 quadros com queda e 96/96 sem queda em DPR 1 e 2. A medição teve ganho pequeno seguindo a frente e piora na vista toda. O fork conserva a branch anterior.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **p95 do desenho, toda 228,0 → 225,3 ms, segue 243,2 → 237,2 ms.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 1,57–3,62 / 1,89–3,31 / 2,28–3,13.

3D, Maratona, 1.000 bolinhas, 1.280 × 720, DPR 1, dois pares de 3.600 quadros por vista, 20 quadros de aquecimento. Um desenho por passo, com pausa do navegador a cada 300 passos. O agendador de queda é uma hipótese sobre o corrida.js fechado.

> Os resultados a seguir são da campanha de desenvolvimento.

A candidata local `48597e8` é um commit sobre a v2.0 (`6e572f1`). A mesclagem de teste com a candidata de sombra `c6d4a33` ficou limpa. O `desenho.js` resultante é idêntico ao da bancada com as duas mudanças.

## Onde estava o tempo

O perfil da F22 cobre os primeiros 480 quadros da Maratona vazia. Os marcadores medem o tempo dentro das chamadas, inclusive a rasterização que o Chromium aciona nelas. Geração e cópia dos ladrilhos também ocorrem dentro do tremor.

| Com a sombra corrigida | Pista toda | Seguindo a frente |
|---|---:|---:|
| Ladrilhos gerados em 480 quadros | 86 | 940 |
| Desses, ladrilhos velhos refeitos | 84 | 339 |
| Geração por ladrilho, média | 100,09 ms | 3,83 ms |
| ↳ Seleção de peças | 0,62 ms | 0,56 ms |
| ↳ Cópia da sombra do piso | 7,22 ms | 0,53 ms |
| ↳ Rampa junto às paredes | 81,67 ms | 2,09 ms |
| Foto do bloco quando tirada, média | 1,91 ms (36) | 10,37 ms (27) |
| Tremor nos 36 cortes, média | 5,18 ms | 51,75 ms |

Nos 24 piores quadros entre cortes, a vista inteira gerou em média 1,25 ladrilho por quadro, todos velhos. Seguindo a frente, foram 4,62 por quadro e a pressa foi consumida em 23 dos 24. O fallback pode gerar um sexto ladrilho, como ocorreu num corte desta amostra.

O pior quadro da vista inteira levou 350,9 ms. A chamada principal dos ladrilhos tomou 309,0 ms. Seguindo a frente, o pico de 202,7 ms incluiu 55,5 ms na chamada principal dos ladrilhos, 102,5 ms no tremor e 39,5 ms compondo a sombra do cenário. O pico de 3.272 ms registrado na F22 ocorreu em outra coleta. [Perfil por quadro](https://github.com/raiomarco/gude-gude-editor/blob/e0cadbd/bancada/queda/perfil-ladrilhos.jsonl.gz)

## O que muda

O índice da F18 consulta caixas de trechos da pista e percorre os resultados na ordem original. A consulta aplica `d.semBlocos` e `d.soBloco` no fim. Assim, o mesmo índice serve aos ladrilhos, à foto de cada bloco e aos blocos que ainda estão de pé. A rampa continua usando os índices originais de parede.

A foto e os ladrilhos reaproveitam seus próprios conjuntos de telas da rampa. As telas pequenas dos ladrilhos usam o contexto da CPU. Cada ponta da rampa copia apenas a área que os traços alcançam. O restante da camada é branco opaco e não altera a composição `darken`.

Na sondagem de 240 quadros, a seleção média caiu de 0,55 para 0,01 ms seguindo a frente. Na vista inteira, o custo por ladrilho caiu de 99,64 para 83,58 ms, com 81,54 → 65,93 ms na rampa.

## Comparação do minuto

A bancada chama o 3D uma vez por passo de simulação de 1/60 s em 1.280 × 720, DPR 1. Cronometra a chamada de desenho, com uma pausa para o navegador a cada 300 passos. A física roda antes do desenho e tem cronômetro próprio. O controle curto é o Circuito Espacial (`cima1`).

**Hipótese da bancada.** O agendador representa uma suposição sobre o `corrida.js` fechado. Ele inicia a queda no primeiro vencedor ou, com a pista vazia, no passo 300. Os cortes seguem os encaixes durante 60 s, com o Final preservado. A câmera próxima aponta para o próximo bloco, com zoom 0,55.

Surge, Chromium 157.0.8103.38 em ANGLE/Vulkan e RTX 4090 Laptop. Chromium nas CPUs 16–17 e Node na CPU 18. Cada rodada mede 3.600 quadros. A matriz reaproveita as corridas de v2.0 e F22 já válidas no mesmo protocolo e preenche os casos restantes.

Cada célula tem **p50 / p95 / p99 / pior**, em ms, e **quadros acima de 16,7 ms**. Os percentis e a contagem são medianas por rodada. O pior é o máximo observado.

<!-- matriz:inicio -->

**60 de 60 corridas completas, com 24 da F22 e 36 da F23.** A tabela usa rodadas com as três variantes concluídas. [Corridas da F23](https://github.com/raiomarco/gude-gude-editor/blob/e0cadbd/bancada/queda/quadros-ladrilhos.jsonl.gz) · [Corridas da F22](https://github.com/raiomarco/gude-gude-editor/blob/e0cadbd/bancada/queda/quadros-sombra.jsonl.gz)

| Pista | Bolinhas | Câmera | n | v2.0 | Sombra | Sombra + ladrilhos |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Maratona | 0 | Toda | 2 | 33,9 / 466,3 / 667,5 / 1.200,5 · 3.580 | 36,1 / 210,5 / 337,6 / 663,7 · 3.597,5 | 28,6 / 140,1 / 216,4 / 367,3 · 3.377 |
| Maratona | 0 | Segue | 2 | 39,6 / 500,7 / 623,9 / 1.013,4 · 3.600 | 51,3 / 245,9 / 466,8 / 3.272,1 · 3.600 | 30,5 / 135,8 / 204,7 / 342,6 · 3.600 |
| Maratona | 1.000 | Toda | 2 | 34,3 / 437,2 / 572 / 1.037,9 · 3.599,5 | 34,1 / 176,9 / 277,6 / 442,5 · 3.599,5 | 33,6 / 155,3 / 244,9 / 613,9 · 3.599 |
| Maratona | 1.000 | Segue | 2 | 30,1 / 388,1 / 488,9 / 884,5 · 3.599 | 31,3 / 153,1 / 253,8 / 477,3 · 3.600 | 29,7 / 139,6 / 217 / 529,3 · 3.598 |
| Longa | 0 | Toda | 2 | 41,2 / 307,4 / 391,3 / 533,7 · 2.981 | 42,1 / 140,3 / 228,1 / 371,9 · 2.992,5 | 41,2 / 130,9 / 223,8 / 376,7 · 2.947 |
| Longa | 0 | Segue | 2 | 32,2 / 345,6 / 395 / 621,7 · 3.597 | 32,3 / 112,2 / 235,7 / 387,3 · 3.597 | 30,9 / 98,1 / 221,2 / 398,6 · 3.596 |
| Longa | 1.000 | Toda | 2 | 47 / 312,1 / 403,1 / 723,2 · 3.497 | 42,8 / 133,9 / 209,7 / 342,3 · 3.478 | 43,4 / 134 / 210,6 / 313,2 · 3.502 |
| Longa | 1.000 | Segue | 2 | 29,1 / 335,8 / 384,3 / 508,6 · 3.598 | 29,1 / 100,1 / 221,2 / 577,8 · 3.598,5 | 29,3 / 101,5 / 213,9 / 345,3 · 3.598 |
| Circuito Espacial | 1.000 | Toda | 2 | 15,2 / 33,7 / 63,8 / 839,4 · 1.188,5 | 14,6 / 31,2 / 54,6 / 923,5 · 1.093 | 10,6 / 17,5 / 27,5 / 121 · 324 |
| Circuito Espacial | 1.000 | Segue | 2 | 14,8 / 30,7 / 67,8 / 746,2 · 1.079,5 | 13,5 / 21,4 / 39,8 / 182,6 · 610 | 13,1 / 19,6 / 36,2 / 201,8 · 461 |

<!-- matriz:fim -->

## Provas

As duas versões recebem a mesma simulação, câmera, interpolação e leituras de relógio de desenho. A bancada compara RGBA e verifica a escala, a posição, a ordem e o estado velho de cada ladrilho copiado. O orçamento de 8 ms da v2.0 usa relógio de parede na execução normal. Um quadro pode tomar decisões diferentes com durações de execução diferentes.

<!-- provas:inicio -->

**RGBA.** Zero pixels diferentes em 550 quadros. As amostras incluem 126 de tremor, 126 de corte, 122 de fade e 48 sem queda, em DPR 1 e 2. [Hashes e diferenças por quadro](https://github.com/raiomarco/gude-gude-editor/blob/e0cadbd/bancada/queda/pixels-ladrilhos.jsonl)

**Ladrilhos.** A ordem das cópias coincidiu em 5.504 quadros. Foram 2.574 cópias de ladrilhos velhos, em 257 quadros.

**F21.** O conferidor deu `IGUAL` nos 42 casos de física das 4 referências, incluindo 16 com queda. Os 162 quadros da referência independente também bateram. [Saída dos conferidores](https://github.com/raiomarco/gude-gude-editor/blob/e0cadbd/bancada/queda/prova-f21-ladrilhos.txt)

<!-- provas:fim -->

## Reprodução

`CHROMIUM` aponta para um executável que chama `taskset -c 16-17 /usr/bin/chromium "$@"`. `PLAYWRIGHT` pode apontar para uma instalação local. Rode na `exp/queda-ladrilhos`.

```sh
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida matriz.jsonl --perfil \
  --lados base,sombra,candidata --repeticoes 2 --pistas cima4,longa,cima1 \
  --casos '^(cima4|longa)/|^cima1/1000/'
taskset -c 18 node bancada/queda/resumir-cadencia-sombra.mjs matriz.jsonl
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida perfil.jsonl --perfilLadrilhos \
  --lados sombra --pistas cima4 --bolinhas 0 --repeticoes 1 --quadros 480
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida perfil.jsonl --perfilLadrilhos \
  --lados candidata --pistas cima4 --bolinhas 0 --repeticoes 1 --quadros 240

provar() {
  taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida pixels.jsonl \
    --prova --trilha --cameraFracionaria --orcamentoVariavel --repeticoes 1 "$@"
}
provar --pistas cima4 --bolinhas 0 --dpr 1,2 --quadros 96
provar --pistas cima4,longa,cima1 --bolinhas 1000 --dpr 1,2 --quadros 300
provar --pistas cima4,longa --bolinhas 1000 --dpr 1,2 --quadros 120 --semQueda
provar --comparar base,ladrilhos --pistas cima4,longa --bolinhas 1000 --dpr 1,2 \
  --quadros 140 --vistas segue --zoomMovel
```

Use o `conferir.mjs` de `bancada-2.0-queda` (`2d30ef1`) com as quatro referências de física `referencia-6e572f1*.json` e o checkout da candidata. Para os 162 quadros independentes, use `bancada/queda/pixels.mjs comparar` na mesma branch de referência, passando o checkout e `bancada/referencia-6e572f1-queda-pixels.json`.

## Reversão

`git revert 48597e8` restaura o desenho dos ladrilhos da v2.0.
