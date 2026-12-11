# F96b · Grade de 16 bits e preload dos módulos

Abertura da frente em 11/12/2026. A F96 registrou a variante exclusiva da grade otimizada no quadro 33 da Maratona em RTX, 1920 × 1080, DPR 2 e motor principal. [Relatório e hashes da F96](../f96/README.md)

O Chromium em janela Xvfb usa a RTX 4090 Laptop pela ANGLE/Vulkan, com rasterização e canvas 2D acelerados. O teste de desenho escreveu e leu o pixel RGBA `[170, 85, 0, 255]`. [Sonda local](evidencias/renderer.log)

## Leitores das grades

A investigação separa a grade grossa de zonas e pisos (`Map`), a grade fina da física (células, alteradas pela F96) e o índice de blocos caídos do desenho.

| Consumidor | Leitura no código da otimizada `609548d` |
| --- | --- |
| `fisica.js:118, 123; 175–194` | Direção e teste de chão consultam os mapas grossos, seguidos de teste geométrico. |
| `fisica.js:248–315; 338–353` | Montagem e recálculo de células consultam os mapas grossos e armazenam `((zona + 1) << 1) \| piso`. |
| `fisica.js:317–336; 1253; 1575–1576` | O índice da célula ausente é −1. O valor esparso de célula ausente é zero ou o bit de piso, dependendo do caso. O passo decodifica a zona com `(valor >>> 1) - 1` e o piso com `valor & 1`. |
| `fisica.js:450–483; 497–499; 562–574` | Preparo guarda as grades. A preparação de checkpoints lê os mapas grossos para direção e espaço sobre o chão. |
| `fisica.js:1071, 1108, 1544, 1777–1779, 1821–1825` | Direção, pedaços, rampas e pontos de pouso usam as consultas geométricas ou o mapa grosso. |
| `fisica.js:1948–1977; 2004–2020` | A queda de um bloco copia e atualiza os mapas, faz `slice()` do vetor de células e zera as células afetadas depois de decodificar zona e piso. |
| `teste-worker.js:89–102, 105–124, 165` | O Worker envia o mapa grosso de chão para o desenho. O checkpoint interno de previsão guarda uma cópia das células por `slice()` e a restaura por `.set()` no vetor da própria corrida. |
| `teste-no-worker.js:9–13, 184–198` | Reconstrói o mapa grosso recebido no retrato e guarda o mapa do preparo. |
| `externo.js:303` | Passa a pista preparada aos checkpoints. O desenho recebe o estado da simulação. |
| `desenho.js:1010, 1230, 2864–2867` | Previsão visual de pouso, sombra de bolinha voando e oclusão da bolinha que cai consultam `emCimaDoPiso`, que lê o mapa grosso. |
| `desenho.js:790–809, 1578–1587, 1913–1934` | Recorte e sombra/enchimento da plataforma usam a geometria do desenho. O índice de blocos caídos usa seu próprio `Map` por posição. |
| `editor.js:732–751, 767–797` | A geometria que avisa sobre choque entre canhões tem seu próprio mapa de pisos. |

Na esparsa (`609548d` e `83939d1`), o maior valor possível com 32.767 zonas é 65.535, que representa zona 32.766 com piso. O sentinela −1 da zona só existe depois de decodificar zero ou um. O teste `k < 0` é feito no índice da célula antes de ler o vetor. Não há consumidor convertendo o vetor em `Int32Array`, usando o bit de sinal ou esperando que o próprio vetor retorne −1.

Na densa (`c8f44ae`), `fisica.js:206–243` aloca `Int16Array` com sentinela −1, usa `Uint8Array` separado para piso e devolve o índice da célula ou −1. `fisica.js:908, 1225–1226, 1600–1613` usa comparações de índice e de zona `>= 0`. O sentinela e todos os índices até 32.767 são representáveis sem alteração. Na esparsa v2.9 (`83939d1`), as operações equivalentes estão em `fisica.js:265–343, 1017, 1334, 1708–1723`. As duas v2.9 têm no desenho as mesmas três consultas ao mapa grosso de piso (`desenho.js:930, 1148, 2535`) e um mapa separado de blocos caídos (`desenho.js:1683–1704`).

O único `Int32Array` usado para copiar os valores das células aparece no código de prova (`bancada/f96/roteiros/grade.mjs:36–40` e no roteiro desta rodada). Essa normalização guarda os valores numéricos iguais para calcular o mesmo hash.

A inspeção não encontrou erro de sentinela ou leitura direta das células pelo desenho. O resultado visual depende das tomadas e fica registrado nas etapas abaixo.

## Grade durante as quedas

A prova no Node reproduziu a agenda de quatro cortes da F73 na Maratona, nos passos 9, 24, 40 e 95, com 30 bolinhas. Em cada par, conferiu a assinatura da física nos 300 passos e comparou os hashes dos mapas de zonas e piso, o conteúdo numérico das células e a fila de recálculo em dez estados. A fila chegou a 2.483 células e terminou vazia. As três candidatas igualaram suas bases.

| Base | Candidata | Armazenamento | Física | Estados da grade |
| --- | --- | --- | ---: | ---: |
| `a174470` | `c8f44ae` | `Int32Array` → `Int16Array` | 300/300 | 10/10 |
| `63ac6c3` | `83939d1` | `Uint32Array` → `Uint16Array` | 300/300 | 10/10 |
| `ad3970f` | `609548d` | `Uint32Array` → `Uint16Array` | 300/300 | 10/10 |

[Resultados por estado](evidencias/grades-apos-cortes.jsonl) · [Roteiro](roteiros/grades-apos-cortes.mjs)

## Caso isolado do quadro 33

Em RTX, com motor principal e janela de 1920 × 1080 em DPR 2, a Maratona usou a agenda da F96, com 1.000 bolinhas e custo alternado de 2 e 9 ms. A ordem base/candidata alternou entre os 30 pares. Cada lado abriu um contexto novo do Chromium. A câmera efetiva, as poses, as assinaturas e a agenda de cortes coincidiram nas 60 tomadas.

| Quadro 33 | `ad3970f` | `609548d` |
| --- | ---: | ---: |
| Hash frequente da F96, `04788ecd…` | 30/30 | 30/30 |
| Variante exclusiva da F96, `8a2d5e24…` | 0/30 | 0/30 |

As 60 aberturas e os 5.400 quadros de corrida produziram um único hash por posição nesta rodada. A variante exclusiva anterior segue com zero ocorrências em 332 tomadas somando os dois controles, as 300 extras e as 30 novas da base. O reteste não revoga a reprovação. Descartamos a grade de 16 bits na otimizada. As variações A/A da F96 tornam plausível uma diferença no histórico de composição acelerada. A causa da variante específica segue sem confirmação.

A edição da rotina de limpeza durante a tomada longa gerou um erro de sintaxe no encerramento da unidade. O roteiro de imagem já tinha gravado todos os 60 registros. A conferência posterior validou as 30 repetições de cada revisão, a câmera efetiva, os hashes e a agenda. A fila recebeu a próxima unidade normalmente.

[Frequências e hashes completos](evidencias/isolada.tsv) · [Tomadas](evidencias/isolada-rtx-w0.jsonl.gz) · [Saída do encerramento](evidencias/isolada-unidade.err)

## Reprovação do preload otimizado na F73

Em RTX sem Worker, `3096e50` passou em todas as 40 aberturas e em 3.298/3.300 quadros. O cenário reprovado é a Maratona com cortes, 1920 × 1080 em DPR 2. A candidata produziu hashes exclusivos nos quadros 35 e 36. O quadro 33 teve o hash mais frequente da base. A câmera efetiva, as poses, a física e a agenda de cortes coincidiram.

| Quadro | Hash da candidata | Ocorrências na base `ad3970f` |
| ---: | --- | ---: |
| 35 | `e61dda097c74ce53917b5e19f8ec7e38b91b468722a6bea3fbed7b73400fb811` | 0/302 |
| 36 | `06af7466b4fc3a570fc1e23f03db1cd1aa7898a08272ff77109477f0353b87c9` | 0/302 |

As duas ocorrências também ficaram ausentes das 302 tomadas da F96. O preload otimizado alterou apenas `index.html`. Pelo critério de RGBA, a promoção de `3096e50` está barrada.

[Frequências e câmeras](evidencias/f73-preload-reprovacao.json) · [Controles e candidata](evidencias/f73-rtx-w0-alternado-preload-otim.jsonl.gz)

Nas 302 tomadas de controle desta rodada da F73, o hash exclusivo do quadro 33 da grade ficou novamente ausente. Isso soma 634 tomadas da base entre a F96, o isolamento e a F73 do preload.

## Publicação

O readback do fork confirmou `otimizado-2.9` em `ad3970f` e `pages-2.9` em `100c702`. O GitHub Pages registrou `100c702` como o último build concluído. A página inicial, o README e `otimizado/index.html` servidos corresponderam byte a byte a esse commit.

[Refs do fork](evidencias/publicacao-readback.tsv) · [Build do Pages](evidencias/pages-build-atual.json) · [Hashes do conteúdo servido](evidencias/pages-http-atual.tsv)

### A mesma variante com outro motor

A base `ad3970f` produziu o hash `06af7466…` do quadro 36 durante as tomadas extras em RTX **com** Worker. A pista, o viewport e o DPR eram os mesmos. Esse registro estabelece que a variante pode aparecer numa revisão sem preload. A prova de RGBA mantém a reprovação sem Worker porque a ocorrência veio de outro perfil.

[Ocorrência na base com Worker](evidencias/f73-variante-36-perfil-worker.json)

## Perfis e montagens das provas visuais

Cada matriz usa Chromium em janela Xvfb própria, com confirmação do raster no protocolo DevTools. A RTX usa o canvas 2D e a rasterização acelerados. No perfil SwiftShader, ambos estão em software. Cada lado da comparação abre um contexto novo. Os controles da mesma base podem ser compartilhados quando duas candidatas têm o mesmo commit pai.

| Bateria | Cobertura por perfil |
| --- | --- |
| F73 | Maratona e Tudo Caro, com e sem cortes, em cinco tamanhos de janela. Cada execução cobre DPR 1 e 2 e alterna o custo interno entre 2 e 9 ms. |
| R5 | Quinze casos e 370 quadros por raster, configuração de Worker, DPR e custo fixo de 2 ou 9 ms. Inclui editor, Testar, portas, portais, funis e fitas do Worker. |
| Seis cortes | Maratona e Tudo Caro, 93 quadros por pista, com três cortes acompanhando bolinhas e três com a câmera parada. Os dois DPRs passam pelos custos fixos de 2 e 9 ms. |

As revisões puras da v2.9 desta frente têm motor principal. O perfil com Worker usa o adaptador de bancada da F96, a partir de `6b9c0c9`, com o acionador de cortes da F94. O servidor usa `externo.js`, `desenho.js`, `teste-worker.js` e `teste-no-worker.js` desse adaptador, mantendo o HTML e a física próprios de cada commit em teste. O perfil de motor principal carrega os módulos das revisões originais. Nas provas da otimizada, os dois motores pertencem ao próprio commit em teste.

[Roteiro de preparação](roteiros/preparar.sh) · [Roteiro dos perfis](roteiros/rodar-imagem.sh) · [Verificador das matrizes](roteiros/resumir.py)

## O quadro 33 com grade de 32 bits

Em RTX **com** Worker, `3096e50` passou em 40/40 aberturas e 3.299/3.300 quadros. A divergência ficou no quadro 33 da Maratona com cortes em 1920 × 1080, DPR 2. A base do mesmo perfil gerou o hash comum 301 vezes e uma segunda variante uma vez. O hash da candidata, `8a2d5e240c9e210fa3cc432788e2132954100fb1fe6356d71bbf6b618e28c417`, teve 0/302 ocorrências na base.

Esse é exatamente o SHA-256 que reprovou a grade em 16 bits `609548d` na F96 sem Worker. Os dois casos registraram a mesma câmera efetiva em todos os quadros e a mesma agenda de cortes. Dentro da comparação com Worker, a física e as poses também coincidiram. O preload mantém a grade de 32 bits, portanto a troca do tipo de célula é dispensável para produzir a variante. O ponto exato no caminho de renderização segue sem isolamento.

[Câmera, frequência e hash](evidencias/f73-rtx-worker-reprovacao.json) · [Tomadas RTX com Worker](evidencias/f73-rtx-w1-alternado-preload-otim.jsonl.gz)

## F73 completa do preload otimizado

| Raster | Motor | Aberturas | Quadros RGBA | Resultado |
| --- | --- | ---: | ---: | --- |
| RTX | Principal | 40/40 | 3.298/3.300 | Reprovou em DPR 2 |
| RTX | Worker | 40/40 | 3.299/3.300 | Reprovou em DPR 2 |
| SwiftShader | Principal | 40/40 | 3.300/3.300 | Passou |
| SwiftShader | Worker | 40/40 | 3.300/3.300 | Passou |

Total de 160/160 aberturas e 13.197/13.200 quadros. Em SwiftShader a candidata igualou os controles em todos os quadros e o A/A foi exato. As três divergências na RTX reprovaram a candidata pelo critério do conjunto de hashes da base.

[Tabela por raster, motor e DPR](evidencias/f73-preload-otim.tsv) · [Tomadas em software sem Worker](evidencias/f73-software-w0-alternado-preload-otim.jsonl.gz) · [Tomadas em software com Worker](evidencias/f73-software-w1-alternado-preload-otim.jsonl.gz)

A R5 começou com tomadas extras em sequência. A partir da RTX com Worker, o roteiro guarda o hash fora do controle assim que ele aparece e agrupa as repetições da base em lotes de até três contextos, no mesmo Chromium e no mesmo escopo de memória da rodada. A prova mantém as verificações de estado e câmera e a coleta de até 300 tomadas extras por caso.

[Ajuste do registro e dos lotes da R5](roteiros/r5-extras.patch)

## R5 do preload otimizado

`3096e50` igualou `ad3970f` em 240/240 casos e 5.920/5.920 quadros nos 16 perfis. Na RTX, a base reproduziu as cinco variantes contadas no conjunto de hashes. Em software o A/A foi exato e todos os quadros da candidata coincidiram com a base. [Tabela e contagem por perfil](evidencias/r5-preload-otim.tsv)

## Seis cortes do preload otimizado

A nova rodada de `3096e50` contra `ad3970f` passou em 2.976/2.976 quadros e 32/32 aberturas. Foram 192 cortes, com RGBA aceito nos 16 perfis. As poses, a assinatura da física e a câmera efetiva coincidiram. A variante da Maratona em RTX, motor principal, DPR 2 e 2 ms reapareceu nas tomadas de controle desse perfil. [Tabela por raster, motor, DPR e custo](evidencias/cortes-preload-otim.tsv)

## Reprovação do preload v2.9 na R5

A R5 de `2112c42` contra `a174470` teve um hash fora do conjunto da base no arrasto de peça `editor/peca/9`, na RTX em DPR 1. O desvio foi no índice 6 da fita. O perfil carrega o adaptador de Worker e o caso de editor usa o motor principal. Os estados e a câmera efetiva coincidiram. As 302 tomadas da base geraram o mesmo hash nesse quadro.

O hash da candidata, `9327f74af0be6ab8fbf3ae6c7001d9453036c4060c32f8e9daf1eeb640579533`, teve 0/302 ocorrências. O preload v2.9 reprovou pelo critério de RGBA. [Tomada, câmeras e frequências](evidencias/r5-preload-v29-reprovacao.json)

## R5 de `2112c42` e `c8f44ae`

| Candidata | Base | RTX | SwiftShader | Total |
| --- | --- | ---: | ---: | ---: |
| Preload `2112c42` | `a174470` | 2.959/2.960 | 2.960/2.960 | 5.919/5.920 |
| Grade densa `c8f44ae` | `a174470` | 2.960/2.960 | 2.960/2.960 | 5.920/5.920 |

A grade densa passou nos 16 perfis, com os desvios da RTX cobertos pelos controles do perfil. No preload, 239/240 casos passaram. O desvio no editor foi a única reprovação dessa bateria. [Tabela por configuração](evidencias/r5-v29.tsv)

## Seis cortes de `2112c42` e `c8f44ae`

Cada candidata passou em 2.976/2.976 quadros, 32 aberturas e 192 cortes, em RTX e SwiftShader, DPR 1 e 2, motor principal e Worker de bancada, a 2 e 9 ms. As câmeras efetivas, as poses e a física coincidiram com `a174470`. A grade densa passou nas duas baterias previstas para a v2.9. O preload v2.9 tem a reprovação da R5 registrada acima. [Tabela dos seis cortes](evidencias/cortes-v29.tsv)

## R5 da grade esparsa v2.9

`83939d1` igualou `63ac6c3` em 240/240 casos e 5.920/5.920 quadros. Cada raster teve 2.960/2.960 quadros. Todos os hashes da RTX foram cobertos pelas tomadas de controle dos respectivos perfis e os controles em software foram exatos. [Tabela por configuração](evidencias/r5-grade-fina.tsv)

## Seis cortes da grade esparsa v2.9

`83939d1` contra `63ac6c3` passou em 2.976/2.976 quadros, nas 32 aberturas e nos 192 cortes. As duas grades v2.9 passaram na R5 e nos seis cortes, incluindo RTX, software, DPR 1 e 2, motor principal e Worker de bancada. Nenhum hash ficou exclusivo dessas grades nas baterias pedidas. [Tabela da grade esparsa](evidencias/cortes-grade-fina.tsv) · [Saída das unidades](evidencias/unidades-matriz.tsv)

## Base perturbada no caso da Maratona

A prova usa `ad3970f` na RTX, com a cena da F73 em 1920 × 1080, DPR 2 e seus cortes. As quatro perturbações são atraso de 40 ou 80 ms por subrecurso, Chromium nos CPUs 16–23 em lugar dos 4–11 e injeção no servidor das 13 linhas de preload no HTML da base. O HTML com overlay coincide byte a byte com o de `3096e50`. Os módulos vêm de `ad3970f`. A meta tem limite de 300 tomadas por perturbação, dividido entre os dois motores.

Cada rodada confirma a câmera contra a execução histórica da F73. Os controles fixam o mesmo relógio, as mesmas poses e assinaturas e a mesma agenda de cortes. O roteiro executa todos os quadros até o 36 sem mudar os desenhos, leituras de RGBA ou passos anteriores. Toda tomada que encontra um dos três hashes segue até o quadro 90, assim como a primeira referência de cada rodada. As novas aberturas usam até dois contextos no mesmo Chromium em janela Xvfb, com o mesmo limite de memória.

No piloto, 40 ms por subrecurso com Worker produziu duas ocorrências do hash procurado no quadro 36 em cinco tomadas. O piloto do preload injetado sem Worker produziu zero ocorrências dos três hashes em cinco tomadas. [Piloto](evidencias/perturbacoes-piloto.tsv) · [Roteiro](roteiros/medir-perturbar.mjs)

No motor principal, a perturbação nativa de 40 ms por subrecurso reproduziu o hash do quadro 36 duas vezes em 30 tomadas de `ad3970f`. Os matches passaram pelos 90 quadros e pela agenda completa de cortes. O hash tinha aparecido no preload sem Worker, mas não nas 302 tomadas da base sem atraso desse perfil. [Tomadas sem Worker com 40 ms](evidencias/p-inicial-rede40-w0.jsonl.gz)

A primeira etapa fechou com 30 tomadas por combinação de perturbação e motor. Em 240 tomadas, os quadros 33 e 35 ficaram em zero. O quadro 36 apareceu 45 vezes, cinco sem Worker e 40 com Worker. Na ampliação, toda primeira ocorrência de um hash ainda sem validação completa segue até o quadro 90. Ocorrências repetidas de hashes já validados na mesma perturbação e motor são contadas no prefixo de 36 quadros. [Frequências da primeira etapa](evidencias/perturbacoes-inicial.tsv)

O preload injetado encerrou 300 tomadas. O quadro 36 apareceu 1/150 vezes no motor principal e 66/150 no Worker. Os quadros 33 e 35 ficaram em 0/150 nos dois motores. [Motor principal](evidencias/p-ampliada-preload-w0.jsonl.gz) · [Worker](evidencias/p-ampliada-preload-w1.jsonl.gz)

A troca de afinidade do Chromium para os CPUs 16–23 fechou 300 tomadas com o HTML nativo. A variante do quadro 36 apareceu 73/150 vezes no Worker. No motor principal, os três hashes ficaram em 0/150. Os quadros 33 e 35 também ficaram em 0/150 no Worker. [Motor principal](evidencias/p-ampliada-cpu-w0.jsonl.gz) · [Worker](evidencias/p-ampliada-cpu-w1.jsonl.gz)

## Encerramento com a v2.95

A liderança encerrou a F96b após o lançamento da v2.95, `b340a53`. A última unidade fechou o lote em andamento da base com 40 ms sem Worker, que somou 139 tomadas contando a etapa inicial. O total validado foi de 829 tomadas nas quatro perturbações.

| Quadro | Ocorrências do hash procurado |
| --- | ---: |
| 33 | 0/829 |
| 35 | 0/829 |
| 36 | 159/829 |

O quadro 36 apareceu em 7/469 tomadas sem Worker e 152/360 com Worker. A campanha terminou durante a ampliação dos atrasos, e os totais por perfil estão na tabela de encerramento. Os resultados da F96b descrevem a v2.9. A questão sobre as perturbações de tempo segue para a rodada da v2.95.

O readback final confirmou `otimizado-2.9` em `ad3970f` e `pages-2.9` em `100c702`. [Frequências ao encerrar](evidencias/perturbacoes-encerramento.tsv) · [Unidades da prova](evidencias/perturbacoes-unidades.tsv) · [Refs publicadas](evidencias/publicacao-readback-final.tsv)
