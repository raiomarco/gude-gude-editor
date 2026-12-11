# F96 · Preload dos módulos e células da grade em 16 bits

| Candidata | Base | Commit | Diff |
| --- | --- | --- | --- |
| `v29/modulepreload` | `a174470` | `2112c42` | `index.html` +12 |
| `fix/otimizado-modulepreload` | `ad3970f` | `3096e50` | `index.html` +13 |
| `v29/grade-16bits` | `a174470` | `c8f44ae` | `fisica.js` +3/−1 |
| `v29/grade-fina-16bits` | `63ac6c3` | `83939d1` | `fisica.js` +3/−1 |
| `fix/otimizado-grade-16bits` | `ad3970f` | `609548d` | `fisica.js` +3/−1 |

O grafo da v2.9 tem doze módulos estáticos contando `externo.js`. A otimizada também importa `raster.js`. O carregamento do Rapier segue a chamada dinâmica do Testar. A grade densa usa `Int16Array` até 32.768 zonas, pois guarda índices a partir de zero e o sentinela −1. A esparsa usa `Uint16Array` até 32.767 zonas. Nela, o índice mais um ocupa os 15 bits altos e a presença de piso ocupa o bit baixo.

O Chromium em janela Xvfb confirmou a RTX 4090 Laptop GPU via `ANGLE (NVIDIA, Vulkan 1.4.357 …)`, com canvas 2D e rasterização acelerados. [Sonda do renderer](evidencias/renderer.log)

## Compatibilidade com as branches v2.9

O `git merge-tree --write-tree` usou as referências verificadas no fork. Cada candidata foi cruzada com as 24 outras branches sob `v29/`.

| Candidata | Integrações limpas | Conflitos em `fisica.js` |
| --- | ---: | --- |
| `v29/modulepreload` | 24 | 0 |
| `v29/grade-16bits` | 22 | `v29/grade-fina` e `v29/grade-fina-16bits` |
| `v29/grade-fina-16bits` | 23 | `v29/grade-16bits` |

[Resultado e referências de cada combinação](evidencias/merge-tree.tsv) · [Readback do código](evidencias/codigo-readback.tsv) · [Diff stat](evidencias/diff-stat.txt)

## Abertura a frio

Cada combinação de revisão, raster e atraso usou nove trios. A ordem alternou entre base/base/candidata e candidata/base/base, com contexto Chromium novo por abertura. O atraso é aplicado a cada subrecurso, com conexões HTTP/1.1 locais e janela Xvfb. O primeiro quadro é o fim do primeiro desenho integral do canvas após acionar Nova pista no `DOMContentLoaded`. O ganho vem da diferença entre a média dos controles de cada trio e a candidata. O A/A é a diferença absoluta entre os dois controles. A tabela usa a mediana de cada medida em milissegundos. Um trio RTX foi repetido inteiro após `ERR_NETWORK_CHANGED` no controle.

| Versão | Raster | Atraso por recurso | Ganho DCL / A/A | Ganho primeiro quadro / A/A |
| --- | --- | ---: | ---: | ---: |
| v2.9 | RTX | 0 | 0,30 / 1,60 | 0,95 / 2,50 |
| v2.9 | RTX | 40 | 36,20 / 20,10 | 35,85 / 20,40 |
| v2.9 | RTX | 80 | 86,70 / 17,00 | 86,25 / 15,50 |
| v2.9 | SwiftShader | 0 | 3,60 / 6,70 | 2,25 / 7,50 |
| v2.9 | SwiftShader | 40 | 50,80 / 5,30 | 53,25 / 10,60 |
| v2.9 | SwiftShader | 80 | 84,00 / 8,00 | 85,65 / 14,80 |
| Otimizada | RTX | 0 | 2,00 / 2,70 | 2,50 / 4,40 |
| Otimizada | RTX | 40 | 40,25 / 5,20 | 39,60 / 6,60 |
| Otimizada | RTX | 80 | 83,15 / 4,80 | 81,90 / 8,50 |
| Otimizada | SwiftShader | 0 | 5,35 / 6,10 | 8,30 / 8,20 |
| Otimizada | SwiftShader | 40 | 33,30 / 15,50 | 30,85 / 27,30 |
| Otimizada | SwiftShader | 80 | 95,20 / 30,80 | 78,05 / 33,50 |

Na otimizada, o ganho com 80 ms superou o A/A em todos os nove trios, nos dois rasters e nas duas métricas. A 40 ms em SwiftShader, quatro dos nove trios superaram o A/A em cada métrica. Sem atraso, o DCL ficou dentro do A/A. O primeiro quadro da otimizada em SwiftShader passou 0,10 ms da mediana do A/A e só dois dos nove trios passaram o seu controle pareado.

[Tempos e valores de cada lado](evidencias/abertura-tempos.tsv)

## RGBA e pedidos da abertura

Cada candidata ao preload igualou 40/40 capturas da tela inicial e do primeiro editor, cobrindo RTX, SwiftShader e DPR 1 e 2. O roteiro compara SHA-256 dos pixels decodificados em RGBA. Em SwiftShader com DPR 1, a tela inicial da otimizada teve três hashes na base, com frequências 29, 3 e 3 em 35 tomadas. A candidata teve quatro ocorrências do primeiro e uma do terceiro. O quadro do editor repetiu o mesmo hash nas 40 tomadas desse recorte.

O servidor recebeu um pedido por módulo estático em todas as aberturas medidas. O Testar recebeu um único pedido de Rapier após o clique em todos os perfis de RGBA. [Hashes e frequências](evidencias/abertura-pixels.tsv) · [Pedidos RTX](evidencias/abertura-pixels-rtx.jsonl.gz) · [Pedidos SwiftShader](evidencias/abertura-pixels-software.jsonl.gz)

## Física e memória

As cinco candidatas e a base v2.9 foram conferidas por `conferir.mjs` de `240b787`. Cada uma passou 44/44 contra os cinco `referencia-a174470*.json`. Os logs individuais preservam as assinaturas usadas na comparação.

A memória foi medida em três trios alternados de processos Node novos por pista e revisão, retendo uma grade por processo. A tabela apresenta o ganho dos buffers das células e a variação A/A dos controles. O pico de RSS inclui o Rapier e o alocador do processo.

| Versão | Pista | Grade antes → depois (MiB) | Ganho / A/A (MiB) | Ganho pico RSS / A/A (MiB) |
| --- | --- | ---: | ---: | ---: |
| Densa v2.9 | Maratona | 41,223 → 24,734 | 16,489 / 0,000 | 10,922 / 0,457 |
| Densa v2.9 | Tudo Caro | 17,363 → 10,418 | 6,945 / 0,000 | 7,457 / 0,258 |
| Esparsa do PR 8 | Maratona | 6,537 → 3,269 | 3,269 / 0,000 | 4,352 / 0,695 |
| Esparsa do PR 8 | Tudo Caro | 4,562 → 2,281 | 2,281 / 0,000 | 2,641 / 0,633 |
| Otimizada | Maratona | 6,537 → 3,269 | 3,269 / 0,000 | 2,607 / 0,879 |
| Otimizada | Tudo Caro | 4,562 → 2,281 | 2,281 / 0,000 | 4,967 / 7,188 |

As pistas sintéticas cobriram 32.767, 32.768 e 32.769 zonas em todas as representações. O roteiro comparou a grade inteira, o piso, o sentinela, a maior zona e 300 passos com uma bolinha na última zona. A densa manteve 16 bits após passar de 32.767 para 32.768 zonas. A esparsa já usou 32 bits com 32.768. Ambas usaram 32 bits com 32.769.

[Memória com A/A](evidencias/grade-memoria.tsv) · [Tipos e hashes no limite](evidencias/grade-limite.tsv)

## Checkpoints e Recomeçar na otimizada

A grade de 16 bits repetiu os 56 checkpoints em 22 pistas, com 30 bolinhas por checkpoint. O motor principal e o Worker coincidiram no estado inicial e nos 300 passos seguintes. O Recomeçar repetiu 20 vezes por combinação de pista, cenário e motor, com 1.320 reinícios em cada motor. Foram comparados 415.800 passos por motor, incluindo as corridas iniciais.

[56 checkpoints](evidencias/checkpoints.jsonl) · [Recomeçar nos dois motores](evidencias/recomecar.jsonl)

## Seis cortes na otimizada

O preload e a grade de 16 bits passaram com 2.976/2.976 quadros cada. Foram seis cortes por abertura, em 32 aberturas por candidata, com Maratona e Tudo Caro, RTX e SwiftShader, DPR 1 e 2, Worker ligado e desligado e custo fixo de 2 e 9 ms. As duas candidatas usaram os mesmos controles, comparados com a câmera efetivamente recebida pelo desenho, as poses, a física e o RGBA. Os controles repetiram todos os hashes.

[Resumo dos cortes](evidencias/cortes-grade-otim-preload.txt)

## F73 interrompida após reprovação da grade otimizada

Na RTX sem Worker, passaram 39/40 aberturas e 3.299/3.300 quadros. O quadro 33 da Maratona com cortes em 1920 × 1080 e DPR 2 divergiu. A câmera efetiva, as poses, a assinatura de física e a agenda de cortes coincidiram. O hash da candidata, `8a2d5e240c9e210fa3cc432788e2132954100fb1fe6356d71bbf6b618e28c417`, teve zero ocorrências nas duas tomadas de controle e em 300 tomadas extras de `ad3970f`. O hash também teve zero ocorrências no registro de `c31d9cb`. A base registrou três variantes para o quadro, com frequências de 300, 1 e 1.

A execução parou conforme a regra do conjunto de hashes da base. Ficaram pendentes as outras combinações da F73, a R5 e os seis cortes das branches v2.9. A abertura dos PRs e a promoção ficaram suspensas. O readback confirmou `otimizado-2.9` em `ad3970f` e `pages-2.9` em `100c702`.

[Frequências e câmera da divergência](evidencias/f73-reprovacao.txt) · [Tomadas e controles da F73](evidencias/f73-rtx-w0-alternado.jsonl.gz) · [Readback da publicação](evidencias/publicacao-readback.tsv)
