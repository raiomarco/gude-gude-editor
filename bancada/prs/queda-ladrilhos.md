# Reduz o custo de refazer os ladrilhos quando os blocos caem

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

O pior quadro da vista inteira levou 350,9 ms. A chamada principal dos ladrilhos tomou 309,0 ms. Seguindo a frente, o pico de 202,7 ms incluiu 55,5 ms na chamada principal dos ladrilhos, 102,5 ms no tremor e 39,5 ms compondo a sombra do cenário. O pico de 3.272 ms registrado na F22 ocorreu em outra coleta. [Perfil por quadro](../queda/perfil-ladrilhos.jsonl.gz)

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

**37 de 60 corridas completas, com 24 da F22 e 13 da F23.** A tabela usa rodadas com as três variantes concluídas. [Corridas da F23](../queda/quadros-ladrilhos.jsonl.gz) · [Corridas da F22](../queda/quadros-sombra.jsonl.gz)

| Pista | Bolinhas | Câmera | n | v2.0 | Sombra | Sombra + ladrilhos |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Maratona | 0 | Toda | 1 | 38,3 / 480 / 710,1 / 1.200,5 · 3.580 | 42,7 / 256,4 / 406,6 / 663,7 · 3.599 | 29 / 141,9 / 224,6 / 367,3 · 3.348 |
| Maratona | 0 | Segue | 1 | 45,7 / 573,8 / 740,4 / 1.013,4 · 3.600 | 70,2 / 341,7 / 689,7 / 3.272,1 · 3.600 | 31,4 / 140 / 210,5 / 342,6 · 3.600 |
| Maratona | 1.000 | Toda | 1 | 34,6 / 439,5 / 560,9 / 846,8 · 3.599 | 34,2 / 178,4 / 280 / 442,5 · 3.599 | 35,8 / 166,2 / 276,8 / 613,9 · 3.599 |
| Maratona | 1.000 | Segue | 1 | 31,4 / 423,7 / 556,9 / 884,5 · 3.599 | 31,7 / 156,8 / 262,6 / 477,3 · 3.600 | 30,6 / 149 / 236,8 / 529,3 · 3.598 |
| Longa | 0 | Toda | 1 | 43 / 325 / 415,6 / 533,7 · 3.007 | 45 / 152,1 / 254,1 / 371,9 · 3.050 | 42,4 / 135,1 / 243 / 376,7 · 2.955 |
| Longa | 0 | Segue | 1 | 33,5 / 362,4 / 414,5 / 621,7 · 3.597 | 34,1 / 127,6 / 257,1 / 387,3 · 3.597 | 30,6 / 98 / 221,4 / 360,6 · 3.596 |
| Longa | 1.000 | Toda | 1 | 49,1 / 318,6 / 424,9 / 723,2 · 3.529 | 42,5 / 134,4 / 208,2 / 320,7 · 3.476 | 43,4 / 134,4 / 206 / 299,8 · 3.527 |
| Longa | 1.000 | Segue | 1 | 28,8 / 335 / 378,3 / 454,2 · 3.598 | 28,8 / 96,9 / 212,6 / 313,5 · 3.599 | 28,7 / 98,3 / 214,9 / 318,3 · 3.598 |
| Circuito Espacial | 1.000 | Toda | 1 | 20,6 / 52,7 / 100,7 / 839,4 · 2.289 | 18,6 / 47,4 / 82 / 923,5 · 2.110 | 10 / 19,1 / 28,4 / 121 · 527 |
| Circuito Espacial | 1.000 | Segue | 1 | 17,3 / 44 / 101,4 / 746,2 · 1.918 | 14,3 / 23,5 / 43,9 / 182,6 · 859 | 12,6 / 18 / 34,8 / 138,3 · 306 |

<!-- matriz:fim -->

## Provas

As duas versões recebem a mesma simulação, câmera, interpolação e leituras de relógio de desenho. A bancada compara RGBA e verifica a escala, a posição, a ordem e o estado velho de cada ladrilho copiado. O orçamento de 8 ms da v2.0 usa relógio de parede na execução normal. Um quadro pode tomar decisões diferentes com durações de execução diferentes.

<!-- provas:inicio -->

**RGBA.** Zero pixels diferentes em 550 quadros. As amostras incluem 126 de tremor, 126 de corte, 122 de fade e 48 sem queda, em DPR 1 e 2. [Hashes e diferenças por quadro](../queda/pixels-ladrilhos.jsonl)

**Ladrilhos.** A ordem das cópias coincidiu em 5.504 quadros. Foram 2.574 cópias de ladrilhos velhos, em 257 quadros.

**F21.** O conferidor deu `IGUAL` nos 42 casos de física das 4 referências, incluindo 16 com queda. Os 162 quadros da referência independente também bateram. [Saída dos conferidores](../queda/prova-f21-ladrilhos.txt)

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
